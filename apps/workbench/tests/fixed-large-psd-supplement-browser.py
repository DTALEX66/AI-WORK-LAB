# SPDX-License-Identifier: MIT
"""Optional real CLI + desktop Chrome test for manual fixed large PSD supplement."""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import secrets
import sqlite3
import subprocess
import sys
from threading import Thread
from types import SimpleNamespace
from urllib.parse import urlencode, urlsplit

REPO = Path(__file__).resolve().parents[3]


def browser(origin, project, task, attempt, base_result, source, preview, output, chrome, inject_receipt_loss):
    from playwright.sync_api import expect, sync_playwright

    with source.open("rb") as data:
        expected = hashlib.file_digest(data, "sha256").hexdigest()
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, headless=False, args=["--window-size=1440,920"])
        ctx = browser.new_context(no_viewport=True)
        page = ctx.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        http_path = output / "browser-loopback-http.jsonl"
        def record(event, method, url, status=None):
            row = {"event": event, "method": method, "path": urlsplit(url).path, "status": status}
            with http_path.open("a", encoding="utf-8") as log:
                log.write(json.dumps(row, ensure_ascii=True) + "\n")
        page.on("requestfailed", lambda request: record("requestfailed", request.method, request.url, request.failure))
        page.on("response", lambda response: record("response", response.request.method, response.url, response.status))
        replay = []
        if inject_receipt_loss:
            # A controlled network fixture: the real server commits the PUT,
            # then the browser receives only a connection failure. The second
            # PUT is forwarded in full and must be the same real server receipt.
            block_size = 1024 * 1024
            damaged_offset = 62 * block_size
            upload_route = origin + "/api/v1/attempts/" + attempt + "/native-upload-staging/*"
            def deliver(route):
                request = route.request
                if request.method != "PUT" or request.headers.get("x-upload-offset") != str(damaged_offset):
                    route.continue_()
                    return
                body = request.post_data_buffer
                assert body is not None and len(body) == block_size
                response = route.fetch(max_retries=0)
                assert response.status == 200
                confirmed = response.json()
                assert confirmed["state"] == "STAGED_ONLY" and confirmed["next_offset"] == damaged_offset + block_size
                observed = {"path": urlsplit(request.url).path, "offset": damaged_offset,
                            "byte_sha256": hashlib.sha256(body).hexdigest(), "actual_receipt": confirmed}
                replay.append(observed)
                if len(replay) == 1:
                    route.abort("connectionfailed")
                else:
                    assert len(replay) == 2 and replay[0] == observed, replay
                    route.fulfill(response=response)
            page.route(upload_route, deliver)
        url = origin + "/workbench#/handoffs?" + urlencode({"project": project, "task": task})
        assert page.goto(url).status == 200
        page.get_by_text("补交本轮可编辑原件", exact=True).click()
        picker = page.get_by_label("本轮 PSD 或 XCF 补件（最多 64 MiB）")
        expect(picker).to_be_visible()
        picker.set_input_files(source)
        page.get_by_label("确认只登记到这轮，不提交验收").check()
        with page.expect_response(lambda r: r.request.method == "POST" and
                                  attempt + "/native-upload-staging/" in r.url and r.url.endswith("/seal")) as registration:
            page.get_by_role("button", name="登记本轮原件", exact=True).click()
        assert registration.value.status == 201, registration.value.text()
        data = registration.value.json()
        assert data["state"] == "REGISTERED_ARTIFACT_ONLY"
        assert data["artifact"]["format"] == "psd" and data["artifact"]["sha256"] == "sha256:" + expected
        assert data["artifact"]["amend_result_id"] == base_result
        expect(page.get_by_text("大原件已按该版本登记。确认补交后才生成新版；旧版和验收记录不变。")).to_be_visible()
        page.screenshot(path=output / "01-registration-default.png")

        with page.expect_response(lambda r: r.request.method == "POST" and attempt + "/results" in r.url) as linked:
            page.get_by_role("button", name="确认补交，生成同轮新版本").click()
        assert linked.value.status == 201, linked.value.text()
        result = linked.value.json()["result"]
        assert result["raw"]["returnedEditableOriginal"]["id"] == data["artifact"]["id"]
        assert result["binding"]["amends_result_id"] == base_result and result["result_id"] != base_result
        assert not result["verifications"]
        assert result["raw"]["returnedAsset"]["sha256"] != data["artifact"]["sha256"]
        check = page.get_by_role("button", name="取回该成果的固定原件")
        expect(check).to_be_visible()
        cdp = ctx.new_cdp_session(page)
        window_id = cdp.send("Browser.getWindowForTarget")["windowId"]
        normal = cdp.send("Browser.getWindowBounds", {"windowId": window_id})["bounds"]
        cdp.send("Browser.setWindowBounds", {"windowId": window_id, "bounds": {"windowState": "fullscreen"}})
        page.wait_for_function("outerWidth===screen.width && outerHeight===screen.height")
        full = cdp.send("Browser.getWindowBounds", {"windowId": window_id})["bounds"]
        assert full["windowState"] == "fullscreen"
        with page.expect_response(lambda r: result["result_id"] + "?view=editable-original" in r.url) as reply:
            with page.expect_response(lambda r: result["result_id"] + "/editable-original-content" in r.url) as streamed:
                with page.expect_download(timeout=90_000) as download:
                    check.click()
        assert reply.value.status == 200 and reply.value.json()["host_validation"] == "NOT_RUN"
        assert reply.value.json()["asset"]["format"] == "psd"
        assert reply.value.json()["asset"]["transport"] == "FIXED_BINARY_STREAM"
        assert download.value.suggested_filename.endswith(".psd")
        assert int(streamed.value.headers["content-length"]) == source.stat().st_size
        target = output / "02-fixed-downloaded.psd"
        download.value.save_as(target)
        with target.open("rb") as data:
            assert target.stat().st_size == source.stat().st_size == 64 * 1024 * 1024
            assert hashlib.file_digest(data, "sha256").hexdigest() == expected
        expect(page.get_by_text("已核对固定原件完整字节并发起下载。未通过宿主打开验证，不代表可编辑或已验收。")).to_be_visible()
        page.screenshot(path=output / "03-fixed-read-fullscreen.png")
        assert not errors, errors
        assert len(replay) == (2 if inject_receipt_loss else 0), replay
        (output / "browser.json").write_text(json.dumps({
            "app": cdp.send("Browser.getVersion"), "normal": normal, "fullscreen": full,
            "result": result["result_id"], "sha256": expected, "errors": errors,
            "served_js_sha256": hashlib.sha256(page.request.get(origin + "/workbench/main.js").body()).hexdigest(),
            "injected_receipt_loss": inject_receipt_loss, "same_chunk_replay": replay,
        }, indent=2), encoding="utf-8")
        browser.close()


def run(output, chrome, browser_python, inject_receipt_loss):
    sys.path.insert(0, str(REPO))
    from tests.unified.test_v04_psd_return import fixture
    from tests.unified.test_native_upload_stage import _blocks
    from tests.unified.test_v04_design_loop import _synthetic_png, _import_asset, _design_result_document
    from tests.unified.test_v17_process_restart import _boot, _stop

    source, preview = output / "source.psd", output / "preview.png"
    with source.open("wb") as disk:
        for block in _blocks():
            disk.write(block)
    preview.write_bytes(_synthetic_png(8, 8, (2, 40, 230)))
    workspace = output / "isolated-workspace"
    env = dict(os.environ, PYTHONPATH=str(REPO), PYTHONUTF8="1")
    env.pop("PROJECT_LOCAL_ROOT", None)
    common = [sys.executable, "-B", "-m", "backend", "--workspace", str(workspace)]
    subprocess.run(common + ["--init"], cwd=REPO, env=env, check=True, capture_output=True)
    first, _, client = _boot(workspace, secrets.token_hex(32))
    try:
        ctx, _, attempt = fixture(SimpleNamespace(client=client), "browser-native-psd")
        _, task = client.get("/api/v1/tasks/" + attempt["task_id"])
        project = task["project_id"]
        recorded_preview = _import_asset(SimpleNamespace(client=client), ctx["design_project_id"],
                                         preview.read_bytes(), "large-browser-fixture")["asset"]
        raster = {key: recorded_preview[key] for key in ("id","version_id","sha256")}
        code, initial = client.post("/api/v1/attempts/" + ctx["attempt_id"] + "/results", {
            "result": _design_result_document(ctx,"large-browser-before",returnedAsset=raster), "data_origin":"test"})
        assert code == 201, initial
        base_result = initial["result"]["result_id"]
        base_path = "/api/v1/results/" + base_result
        assert client.post(base_path+"/verifications", {"axis":"technical"})[0] == 201
        code, old = client.get(base_path)
        assert code == 200 and old["verifications"]
    finally:
        _stop(first)
    backend_stderr = (output / "workbench-stderr.log").open("wb")
    try:
        second = subprocess.Popen(common + ["--port", "0", "--workbench"], cwd=REPO, env=env,
                                  stdout=subprocess.PIPE, stderr=backend_stderr, text=True)
    finally:
        backend_stderr.close()
    try:
        for line in second.stdout:
            record = json.loads(line)
            if record.get("status") == "LISTENING":
                break
        else:
            raise RuntimeError("No isolated local workbench")
        # All chunks and read-backs log requests. Keep the real CLI stdout
        # draining after the startup record so a Windows pipe cannot block it.
        def drain():
            with (output / "workbench-http.log").open("w", encoding="utf-8") as log:
                for line in second.stdout:
                    log.write(line)
        drain_thread = Thread(target=drain, daemon=True)
        drain_thread.start()
        subprocess.run([browser_python, str(Path(__file__).resolve()), str(output), "--chrome", chrome, "--ui",
                        json.dumps([f"http://127.0.0.1:{record['port']}", project, task["task_id"],
                                    ctx["attempt_id"], base_result, str(source), str(preview), inject_receipt_loss])],
                       check=True)
    finally:
        _stop(second)
    third, _, client = _boot(workspace, secrets.token_hex(32))
    try:
        evidence = json.loads((output / "browser.json").read_text(encoding="utf-8"))
        fixed = "/api/v1/results/" + evidence["result"]
        assert client.get(base_path) == (200, old)
        assert client.get(base_path + "?view=editable-original")[0] == 404
        for path in (base_path, fixed):
            status, actual_preview = client.get(path + "?view=preview")
            assert status == 200 and base64.b64decode(actual_preview["content_base64"]) == preview.read_bytes()
        status, new = client.get(fixed)
        assert status == 200 and new["binding"]["amends_result_id"] == base_result
        assert new["raw"]["returnedAsset"] == raster and not new["verifications"]
        evidence["unchanged_base_result"] = base_result
        evidence["unchanged_base_digest"] = old["content_sha256"]
        evidence["unchanged_preview_sha256"] = hashlib.sha256(preview.read_bytes()).hexdigest()
        status, state = client.get(fixed + "?view=attachments")
        assert status == 200 and state["roles"]["preview"]["state"] == "AVAILABLE"
        assert state["roles"]["editable_original"]["host_validation"] == "NOT_RUN"
        status, read = client.get(fixed + "?view=editable-original")
        assert status == 200 and read["content_state"] == "REQUIRES_FIXED_RESULT_STREAM"
        assert read["asset"]["sha256"] == "sha256:" + evidence["sha256"]
        assert read["asset"]["byte_size"] == source.stat().st_size
        evidence["cold_processes"] = [first.pid, second.pid, third.pid]
        db = workspace / ".project-local/ai-work-lab/unified.sqlite3"
        with sqlite3.connect(db.as_uri() + "?mode=ro", uri=True) as stored:
            blocks = stored.execute("SELECT COUNT(*), SUM(c.size) FROM native_upload_chunk c "
                                    "JOIN native_upload_seal s USING(upload_id) WHERE s.artifact_id=?",
                                    (read["asset"]["id"],)).fetchone()
        assert blocks == (64, source.stat().st_size), blocks
        evidence["stored_binary_block_count"] = blocks[0]
        (output / "cold-receipt.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
    finally:
        _stop(third)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--chrome", required=True)
    parser.add_argument("--browser-python")
    parser.add_argument("--inject-lost-chunk-receipt", action="store_true",
                        help="Discard one actual synthetic SQLite PUT receipt; no substitute success response")
    parser.add_argument("--ui", help=argparse.SUPPRESS)
    args = parser.parse_args()
    output = args.output.resolve()
    if args.ui:
        origin, project, task, attempt, base_result, source, preview, inject_receipt_loss = json.loads(args.ui)
        browser(origin, project, task, attempt, base_result, Path(source), Path(preview), output, args.chrome,
                inject_receipt_loss)
    else:
        output.mkdir(parents=True, exist_ok=False)
        run(output, args.chrome, args.browser_python or sys.executable, args.inject_lost_chunk_receipt)
