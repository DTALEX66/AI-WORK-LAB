# SPDX-License-Identifier: MIT
"""Optional real CLI + desktop Chrome test for manual fixed large PSD return."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
from threading import Thread
from types import SimpleNamespace
from urllib.parse import urlencode, urlsplit

REPO = Path(__file__).resolve().parents[3]


def browser(origin, project, task, attempt, source, preview, output, chrome):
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
        url = origin + "/workbench#/handoffs?" + urlencode({"project": project, "task": task})
        assert page.goto(url).status == 200
        page.get_by_text("单独保全可编辑原件", exact=True).click()
        picker = page.get_by_label("本轮 PSD 或 XCF 文件（最多 64 MiB）")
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
        expect(page.get_by_text("大原件已核对摘要并登记。附到成果后，才能从固定版本取回；登记不是验收。")).to_be_visible()
        page.screenshot(path=output / "01-registration-default.png")

        page.get_by_label("将已登记的原件附到本轮成果").check()
        page.get_by_label("返回原件（PNG / JPEG，或不超过 8 MiB 的 MP4）").set_input_files(preview)
        page.get_by_label("交付说明").fill("合成样例：原件与预览独立")
        with page.expect_response(lambda r: r.request.method == "POST" and attempt + "/results" in r.url) as linked:
            page.get_by_role("button", name="导入这一版").click()
        assert linked.value.status == 201, linked.value.text()
        result = linked.value.json()["result"]
        assert result["raw"]["returnedEditableOriginal"]["id"] == data["artifact"]["id"]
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
        (output / "browser.json").write_text(json.dumps({
            "app": cdp.send("Browser.getVersion"), "normal": normal, "fullscreen": full,
            "result": result["result_id"], "sha256": expected, "errors": errors,
            "served_js_sha256": hashlib.sha256(page.request.get(origin + "/workbench/main.js").body()).hexdigest(),
        }, indent=2), encoding="utf-8")
        browser.close()


def run(output, chrome, browser_python):
    sys.path.insert(0, str(REPO))
    from tests.unified.test_v04_psd_return import fixture
    from tests.unified.test_native_upload_stage import _blocks
    from tests.unified.test_v04_design_loop import _synthetic_png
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
                                    ctx["attempt_id"], str(source), str(preview)])], check=True)
    finally:
        _stop(second)
    third, _, client = _boot(workspace, secrets.token_hex(32))
    try:
        evidence = json.loads((output / "browser.json").read_text(encoding="utf-8"))
        fixed = "/api/v1/results/" + evidence["result"]
        status, state = client.get(fixed + "?view=attachments")
        assert status == 200 and state["roles"]["preview"]["state"] == "AVAILABLE"
        assert state["roles"]["editable_original"]["host_validation"] == "NOT_RUN"
        status, read = client.get(fixed + "?view=editable-original")
        assert status == 200 and read["content_state"] == "REQUIRES_FIXED_RESULT_STREAM"
        assert read["asset"]["sha256"] == "sha256:" + evidence["sha256"]
        assert read["asset"]["byte_size"] == source.stat().st_size
        evidence["cold_processes"] = [first.pid, second.pid, third.pid]
        (output / "cold-receipt.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
    finally:
        _stop(third)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--chrome", required=True)
    parser.add_argument("--browser-python")
    parser.add_argument("--ui", help=argparse.SUPPRESS)
    args = parser.parse_args()
    output = args.output.resolve()
    if args.ui:
        origin, project, task, attempt, source, preview = json.loads(args.ui)
        browser(origin, project, task, attempt, Path(source), Path(preview), output, args.chrome)
    else:
        output.mkdir(parents=True, exist_ok=False)
        run(output, args.chrome, args.browser_python or sys.executable)
