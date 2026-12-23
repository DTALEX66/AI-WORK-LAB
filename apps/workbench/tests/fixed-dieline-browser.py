# SPDX-License-Identifier: MIT
"""Optional real CLI + desktop Chrome test for independent fixed dieline and print PDF."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
from pathlib import Path
import secrets
import subprocess
import sys
from threading import Thread
from types import SimpleNamespace
from urllib.parse import urlencode, urlsplit

REPO = Path(__file__).resolve().parents[3]
LONG_TITLE = "包装联动长标题 · PREPRESSPACKAGEVALIDATIONMIXEDTITLE20261223V001WITHOUTBREAKS · 刀线印刷修订"


def geometry(panel):
    return panel.evaluate("""root => {
      const summary = root.querySelector(".handoff-fixed-files");
      const rows = Array.from(summary.querySelectorAll("li")).map(x => {
        const r = x.getBoundingClientRect();
        return {text:x.textContent, x:r.x, y:r.y, width:r.width, height:r.height,
          right:r.right, bottom:r.bottom, scroll:x.scrollWidth, client:x.clientWidth}
      });
      const outer = root.getBoundingClientRect();
      return {width:outer.width, height:outer.height, x:outer.x, right:outer.right, rows,
        vw:innerWidth, docWidth:document.documentElement.scrollWidth};
    }""")


def browser(origin, project, task, attempt, source, preview, native, cutting, output, chrome):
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
        page.get_by_label("本轮 PSD 或 XCF 文件（最多 64 MiB）").set_input_files(native)
        page.get_by_label("确认只登记到这轮，不提交验收").check()
        with page.expect_response(lambda r: r.request.method == "POST" and r.url.endswith("/attachments/editable-original")) as psd:
            page.get_by_role("button", name="登记本轮原件", exact=True).click()
        assert psd.value.status == 201
        page.get_by_label("将已登记的原件附到本轮成果").check()
        page.get_by_text("PDF 印刷交付档", exact=True).click()
        picker = page.get_by_label("PDF 交付原件（最多 64 MiB）")
        expect(picker).to_be_visible()
        picker.set_input_files(source)
        page.get_by_label("确认只登记本轮印刷交付档").check()
        with page.expect_response(lambda r: r.request.method == "POST" and
                                  attempt + "/print-upload-staging/" in r.url and r.url.endswith("/seal")) as registration:
            page.get_by_role("button", name="登记 PDF 印刷交付档", exact=True).click()
        assert registration.value.status == 201, registration.value.text()
        data = registration.value.json()
        assert data["state"] == "REGISTERED_ARTIFACT_ONLY"
        assert data["artifact"]["format"] == "pdf" and data["artifact"]["sha256"] == "sha256:" + expected
        expect(page.get_by_text("PDF 字节已核对并登记。勾选后才能随本轮成果交付；未做 PDF/X 验收。")).to_be_visible()
        page.screenshot(path=output / "01-registration-default.png")

        page.get_by_label("把已登记的 PDF 附到本轮成果").check()
        page.get_by_text("独立刀线 PDF", exact=True).click()
        page.get_by_label("刀线 PDF 原件（最多 64 MiB）").set_input_files(cutting)
        page.get_by_label("确认只登记本轮刀线 PDF").check()
        with page.expect_response(lambda r: "/dieline-upload-staging/" in r.url and r.url.endswith("/seal")) as cut_receipt:
            page.get_by_role("button",name="登记独立刀线 PDF",exact=True).click()
        assert cut_receipt.value.status == 201,cut_receipt.value.text()
        assert cut_receipt.value.json()["artifact"]["role"]=="dieline_template"
        page.get_by_label("把已登记的刀线附到本轮成果").check()
        page.screenshot(path=output/"01b-dieline-selected-default.png")
        page.get_by_label("返回原件（PNG / JPEG，或不超过 8 MiB 的 MP4）").set_input_files(preview)
        page.get_by_label("交付说明").fill("合成样例：原件与预览独立")
        with page.expect_response(lambda r: r.request.method == "POST" and attempt + "/results" in r.url) as linked:
            page.get_by_role("button", name="导入这一版").click()
        assert linked.value.status == 201, linked.value.text()
        result = linked.value.json()["result"]
        assert result["raw"]["returnedPrintExport"]["id"] == data["artifact"]["id"]
        assert result["raw"]["returnedDieline"]["id"] == cut_receipt.value.json()["artifact"]["id"]
        assert result["raw"]["returnedEditableOriginal"]["id"] == psd.value.json()["artifact"]["id"]
        assert result["raw"]["returnedAsset"]["sha256"] != data["artifact"]["sha256"]
        check = page.get_by_role("button", name="下载此版本 PDF 印刷交付档")
        expect(check).to_be_visible()
        expect(page.get_by_text("独立刀线模板：刀线 PDF 字节已核对；可编辑性未验证", exact=True)).to_be_visible()
        expect(page.get_by_text("ZIP 交付包：目前未接入；此项必需", exact=True)).to_be_visible()
        page.get_by_role("button", name="核对本轮文件").click()
        expect(page.get_by_text("印刷交付 PDF：登记版本的 PDF 字节可读；PDF/X 未验证", exact=True)).to_be_visible()
        expect(page.get_by_text("栅格预览：登记版本的栅格字节可读", exact=True)).to_be_visible()
        expect(page.get_by_text("刀线 PDF：登记版本的 PDF 字节可读；可编辑性未验证", exact=True)).to_be_visible()
        expect(page.get_by_text("可编辑原件：登记原件字节可读，未用专业软件打开验证", exact=True)).to_be_visible()
        role_panel=page.locator('[data-packaging-files="true"][data-review-result="'+result["result_id"]+'"]').first
        view_image=role_panel.get_by_role("button",name=re.compile(r"^查看本版栅格预览"))
        source_button=role_panel.get_by_role("button",name="下载此版本可编辑原稿",exact=True)
        expect(source_button).to_be_visible()
        view_image.click()
        preview_link=role_panel.get_by_role("link",name="下载本版栅格预览",exact=True)
        with page.expect_download() as raster_result:
            preview_link.click()
        saved_preview=output/"independent-raster.png"
        raster_result.value.save_as(saved_preview)
        assert saved_preview.read_bytes() == preview.read_bytes()
        with page.expect_response(lambda r: result["result_id"] + "?view=editable-original" in r.url) as native_meta:
            with page.expect_download() as original:
                source_button.click()
        assert native_meta.value.status == 200 and original.value.suggested_filename.endswith(".psd")
        saved_psd=output/"independent-source.psd"
        original.value.save_as(saved_psd)
        assert saved_psd.read_bytes() == native.read_bytes()
        role_panel.scroll_into_view_if_needed()
        default_geometry=geometry(role_panel)
        page.screenshot(path=output/"02-all-four-roles-default.png")
        title=page.get_by_role("heading",name=LONG_TITLE,exact=True).first
        expect(title).to_be_visible()
        title.scroll_into_view_if_needed()
        title_default=title.evaluate("x => ({width:x.clientWidth, scroll:x.scrollWidth, height:x.clientHeight})")
        page.screenshot(path=output/"02b-long-title-default.png")
        cdp = ctx.new_cdp_session(page)
        window_id = cdp.send("Browser.getWindowForTarget")["windowId"]
        normal = cdp.send("Browser.getWindowBounds", {"windowId": window_id})["bounds"]
        cdp.send("Browser.setWindowBounds", {"windowId": window_id, "bounds": {"windowState": "fullscreen"}})
        page.wait_for_function("outerWidth===screen.width && outerHeight===screen.height")
        full = cdp.send("Browser.getWindowBounds", {"windowId": window_id})["bounds"]
        assert full["windowState"] == "fullscreen"
        with page.expect_response(lambda r: result["result_id"] + "?view=exchange" in r.url) as reply:
            with page.expect_response(lambda r: result["result_id"] + "/print-export-content" in r.url) as streamed:
                with page.expect_download(timeout=90_000) as download:
                    check.click()
        assert reply.value.status == 200 and reply.value.json()["pdf_x_validation"] == "NOT_RUN"
        assert reply.value.json()["asset"]["format"] == "pdf"
        assert reply.value.json()["asset"]["transport"] == "FIXED_BINARY_STREAM"
        assert download.value.suggested_filename.endswith(".pdf")
        assert int(streamed.value.headers["content-length"]) == source.stat().st_size
        target = output / "02-fixed-downloaded.pdf"
        download.value.save_as(target)
        with target.open("rb") as data:
            assert target.stat().st_size == source.stat().st_size > 63 * 1024 * 1024
            assert hashlib.file_digest(data, "sha256").hexdigest() == expected
        expect(page.get_by_text("固定 PDF 已核对摘要并发起下载；未做 PDF/X 或专业印刷验收。")).to_be_visible()
        page.screenshot(path=output / "03-fixed-read-fullscreen.png")
        with page.expect_response(lambda r: result["result_id"] + "/dieline-content" in r.url) as cut_stream:
            with page.expect_download(timeout=90_000) as cut_download:
                page.get_by_role("button",name="下载此版本刀线 PDF").click()
        assert cut_stream.value.status == 200 and cut_download.value.suggested_filename.endswith(".pdf")
        cut_path=output/"04-fixed-dieline.pdf"
        cut_download.value.save_as(cut_path)
        with cut_path.open("rb") as reader, cutting.open("rb") as expected_cut:
            cut_hash=hashlib.file_digest(reader,"sha256").hexdigest()
            assert cut_hash == hashlib.file_digest(expected_cut,"sha256").hexdigest()
        role_panel.scroll_into_view_if_needed()
        full_geometry=geometry(role_panel)
        page.screenshot(path=output/"05-dieline-fullscreen.png")
        title.scroll_into_view_if_needed()
        title_full=title.evaluate("x => ({width:x.clientWidth, scroll:x.scrollWidth, height:x.clientHeight})")
        page.screenshot(path=output/"06-long-title-fullscreen.png")
        for measured in (default_geometry,full_geometry):
            assert len(measured["rows"]) == 4 and measured["docWidth"] <= measured["vw"] + 1, measured
            for row in measured["rows"]:
                assert row["width"] > 0 and row["height"] > 0 and row["x"] >= measured["x"], row
                assert row["right"] <= measured["right"] + 1 and row["scroll"] <= row["client"] + 1, row
            assert all(a["bottom"] <= b["y"] + 1 for a,b in zip(measured["rows"],measured["rows"][1:])), measured
        assert all(x["scroll"] <= x["width"] + 1 and x["height"] > 0 for x in (title_default,title_full))
        assert not errors, errors
        (output / "browser.json").write_text(json.dumps({
            "app": cdp.send("Browser.getVersion"), "normal": normal, "fullscreen": full,
            "result": result["result_id"], "sha256": expected, "dieline_sha256": cut_hash, "errors": errors,
            "four_role_geometry": [default_geometry,full_geometry], "long_title_geometry":[title_default,title_full],
            "native_and_raster_matched_exact_bytes":True,
            "served_js_sha256": hashlib.sha256(page.request.get(origin + "/workbench/main.js").body()).hexdigest(),
        }, indent=2), encoding="utf-8")
        browser.close()


def run(output, chrome, browser_python):
    sys.path.insert(0, str(REPO))
    from tests.unified.test_v04_psd_return import psd
    from tests.unified.test_print_export import write_pdf
    from tests.unified.test_fixed_dieline import start_packaged
    from tests.unified.test_native_upload_stage import LIMIT
    from tests.unified.test_v04_design_loop import _synthetic_png
    from tests.unified.test_v17_process_restart import _boot, _stop

    source, preview, native = output / "source.pdf", output / "preview.png", output / "source.psd"
    native.write_bytes(psd())
    cutting = output / "dieline.pdf"
    write_pdf(cutting, 1500000)
    write_pdf(source, LIMIT - 1024)
    preview.write_bytes(_synthetic_png(8, 8, (2, 40, 230)))
    workspace = output / "isolated-workspace"
    env = dict(os.environ, PYTHONPATH=str(REPO), PYTHONUTF8="1")
    env.pop("PROJECT_LOCAL_ROOT", None)
    common = [sys.executable, "-B", "-m", "backend", "--workspace", str(workspace)]
    subprocess.run(common + ["--init"], cwd=REPO, env=env, check=True, capture_output=True)
    first, _, client = _boot(workspace, secrets.token_hex(32))
    try:
        task, (ctx, _, attempt) = start_packaged(client, title=LONG_TITLE)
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
                                    ctx["attempt_id"], str(source), str(preview), str(native), str(cutting)])], check=True)
    finally:
        _stop(second)
    third, _, client = _boot(workspace, secrets.token_hex(32))
    try:
        evidence = json.loads((output / "browser.json").read_text(encoding="utf-8"))
        fixed = "/api/v1/results/" + evidence["result"]
        status, state = client.get(fixed + "?view=attachments")
        assert status == 200 and state["roles"]["preview"]["state"] == "AVAILABLE"
        assert state["roles"]["editable_original"]["host_validation"] == "NOT_RUN"
        assert state["roles"]["exchange"]["pdf_x_validation"] == "NOT_RUN"
        assert state["roles"]["dieline"]["editability_validation"] == "NOT_RUN"
        code, file = client.get(fixed + "?view=dieline")
        assert code == 200 and file["asset"]["sha256"] == "sha256:" + evidence["dieline_sha256"]
        status, read = client.get(fixed + "?view=exchange")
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
        origin, project, task, attempt, source, preview, native, cutting = json.loads(args.ui)
        browser(origin, project, task, attempt, Path(source), Path(preview), Path(native), Path(cutting), output, args.chrome)
    else:
        output.mkdir(parents=True, exist_ok=False)
        run(output, args.chrome, args.browser_python or sys.executable)
