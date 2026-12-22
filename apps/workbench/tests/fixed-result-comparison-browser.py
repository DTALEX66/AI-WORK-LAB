# SPDX-License-Identifier: MIT
"""Manual real-browser/HTTP smoke for two synthetically returned fixed design versions."""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import secrets
from pathlib import Path
import subprocess
import sys
from types import SimpleNamespace
from urllib.parse import urlencode

REPO = Path(__file__).resolve().parents[3]


def browser(base, project, task, ids, specs, output, chrome):
    from playwright.sync_api import expect, sync_playwright
    writes, page_errors, bad_responses = [], [], []
    route = base + "/workbench#/handoffs?" + urlencode({"project": project, "task": task})
    with sync_playwright() as pw:
        app = pw.chromium.launch(executable_path=chrome, headless=False,
                                 args=["--window-size=1600,1000"])
        ctx = app.new_context(no_viewport=True)
        page = ctx.new_page()
        page.on("request", lambda r: writes.append(r.method) if r.method != "GET" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("console", lambda m: print("CONSOLE", m.type, m.text))
        page.on("response", lambda r: bad_responses.append(r.status) if r.status >= 400 else None)
        assert page.goto(route).status == 200
        left, right = page.get_by_label("左侧固定版本"), page.get_by_label("右侧固定版本")
        compare = page.get_by_role("button", name="并排读取固定版本")
        images = page.locator(".handoff-compare-grid img")
        fold = page.get_by_text("对比两个返回版本", exact=True)
        fold.click()
        expect(left).to_have_value(ids[0])
        expect(right).to_have_value(ids[1])
        compare.click()
        expect(page.get_by_text("已核对 2/2 份登记原件。", exact=False)).to_be_visible()
        expect(images).to_have_count(2)
        for i, spec in enumerate(specs):
            src = images.nth(i).get_attribute("src")
            assert hashlib.sha256(base64.b64decode(src.split(",", 1)[1])).hexdigest() == spec
            assert images.nth(i).evaluate("(img)=>img.complete&&img.naturalWidth>0")
        expect(page.get_by_role("article", name="返回版本 v1")).to_contain_text("该版已退回")
        expect(page.get_by_role("article", name="返回版本 v2")).not_to_contain_text("该版已退回")
        panel = page.locator("details", has=fold)
        panel.screenshot(path=str(output / "default-comparison.png"))
        with page.expect_download() as download:
            page.get_by_role("article", name="返回版本 v1").get_by_role("link", name="保存本版原件").click()
        assert hashlib.sha256(download.value.path().read_bytes()).hexdigest() == specs[0]
        geometry_normal = page.evaluate("() => ({ inner:[innerWidth,innerHeight], outer:[outerWidth,outerHeight], dpr:devicePixelRatio })")
        focus = panel.get_by_role("button", name="进入并排专注评审")
        focus.scroll_into_view_if_needed()
        scroll_state = "() => { const c=document.querySelector('#content'); return {win: window.scrollY, host: c ? c.scrollTop : null}; }"
        # Keyboard activation, not a synthetic mouse click: Chromium's own
        # click path scrolls the document to the pointer target, which would
        # rewrite the very position this probe is about to measure.
        focus.focus()
        saved_scroll = page.evaluate(scroll_state)
        opener_before = focus.evaluate("e => { const r = e.getBoundingClientRect(); return {top: r.top, docY: r.top + window.scrollY}; }")
        page.keyboard.press("Enter")
        stage = page.get_by_role("dialog", name="固定版本并排评审")
        expect(stage).to_be_visible()
        expect(stage.locator("img")).to_have_count(2)
        assert page.url == route
        zoom = stage.get_by_label("同步缩放")
        zoom.select_option("150")
        assert stage.evaluate("d=>d.scrollWidth<=d.clientWidth+2"), "The modal overflowed instead of the image panes"
        for img in stage.locator("img").all():
            ratio = img.evaluate("i=>i.getBoundingClientRect().width/i.parentElement.clientWidth")
            assert 1.49 <= ratio <= 1.53, ratio
        page.screenshot(path=str(output / "default-focus-comparison.png"))
        scroll_open = page.evaluate("() => ({win: window.scrollY, docH: document.documentElement.scrollHeight, innerH: window.innerHeight, scrollingTop: document.scrollingElement ? document.scrollingElement.scrollTop : null, hash: location.hash, scrolls: window.__scrolls || []})")
        page.keyboard.press("Escape")
        expect(stage).to_have_count(0)
        expect(focus).to_be_focused()
        expect(left).to_have_value(ids[0])
        expect(right).to_have_value(ids[1])
        expect(images).to_have_count(2)
        scroll_closed = page.evaluate("() => ({win: window.scrollY, docH: document.documentElement.scrollHeight, innerH: window.innerHeight, scrollingTop: document.scrollingElement ? document.scrollingElement.scrollTop : null, hash: location.hash})")
        opener_after = focus.evaluate("e => { const r = e.getBoundingClientRect(); return {top: r.top, docY: r.top + window.scrollY}; }")
        assert abs(opener_after["top"] - opener_before["top"]) <= 4, (opener_before, opener_after)
        try:
            page.wait_for_function("(s)=>{ const c=document.querySelector('#content'); const max=Math.max(0, document.documentElement.scrollHeight-window.innerHeight); const target=Math.min(s.win, max); const win=Math.abs(window.scrollY-target)<3; const host=s.host===null||!c ? true : Math.abs(c.scrollTop-s.host)<3; return win&&host; }", arg=saved_scroll, timeout=15000)
        except Exception as exc:
            diag = page.evaluate("() => { const c=document.querySelector('#content'); return {win: window.scrollY, bodyH: document.body.scrollHeight, docH: document.documentElement.scrollHeight, host: c ? c.scrollTop : null, active: document.activeElement ? document.activeElement.tagName : null}; }")
            raise AssertionError("scroll not restored: before=%r open=%r closed=%r after=%r opener=%r->%r" % (saved_scroll, scroll_open, scroll_closed, diag, opener_before, opener_after)) from exc
        scroll_after = page.evaluate(scroll_state)
        # Native Chromium global fullscreen; not viewport-only. The evidence
        # records the current desktop, not a hard-coded screen resolution.
        cdp = ctx.new_cdp_session(page)
        window_id = cdp.send("Browser.getWindowForTarget")["windowId"]
        cdp.send("Browser.setWindowBounds", {"windowId":window_id, "bounds":{"windowState":"fullscreen"}})
        page.wait_for_function("() => Math.abs(outerWidth-screen.width)<=2 && Math.abs(outerHeight-screen.height)<=2")
        geometry = page.evaluate("() => [outerWidth,outerHeight,screen.width,screen.height]")
        assert all(abs(a-b) <= 2 for a, b in zip(geometry[:2], geometry[2:])), geometry
        panel.screenshot(path=str(output / "full-comparison.png"))
        focus.click()
        expect(stage).to_be_visible()
        page.screenshot(path=str(output / "full-focus-comparison.png"))
        stage.get_by_role("button", name="退出专注评审").click()
        expect(stage).to_have_count(0)
        expect(images).to_have_count(2)
        left.select_option(ids[1])
        expect(images).to_have_count(0)
        compare.click()
        expect(page.get_by_text("请选择两个不同的已登记返回版本。")).to_be_visible()
        expect(images).to_have_count(0)
        left.select_option(ids[0])
        # Browser test fixture only: hold the two read operations while
        # selections change; release the genuine intercepted HTTP responses.
        def delayed(route):
            left.select_option(ids[1])
            route.continue_()
        page.route("**/api/v1/results/" + ids[0] + "?view=preview", delayed, times=1)
        with page.expect_response(lambda r: ids[0] + "?view=preview" in r.url):
            compare.click()
        expect(images).to_have_count(0)
        expect(page.get_by_text("选择已更改。请重新读取所选两版。")).to_be_visible()
        page.unroute_all()
        left.select_option(ids[0])
        # Fault-injected browser-side negatives only. The right result still uses the real API.
        endpoint = "**/api/v1/results/" + ids[0] + "?view=preview"
        left_pane = page.get_by_role("article", name="返回版本 v1")
        fault_outcomes = []
        for fault, explanation in [("digest", "固定原件的字节核验不符"),
                                   ("content_type", "固定原件不是 PNG 或 JPEG"),
                                   ("missing", "本版原件未通过读回")]:
            def fault_response(route):
                if fault == "missing":
                    route.fulfill(status=404, json={"error": "SYNTHETIC_MISSING_FIXED_RESULT"})
                    return
                response = route.fetch()
                assert response.status == 200
                value = response.json()
                if fault == "digest":
                    value["content_base64"] = base64.b64encode(b"synthetic invalid image bytes").decode()
                else:
                    value["asset"]["media_type"] = "text/plain"
                route.fulfill(response=response, json=value)
            page.route(endpoint, fault_response, times=1)
            compare.click()
            expect(left_pane).to_contain_text(explanation)
            expect(left_pane.locator("img")).to_have_count(0)
            expect(left_pane.get_by_role("link", name="保存本版原件")).to_have_count(0)
            expect(page.get_by_role("article", name="返回版本 v2").locator("img")).to_have_count(1)
            expect(page.get_by_text("已核对 1/2 份登记原件。", exact=False)).to_be_visible()
            fault_outcomes.append(fault)
        compare.click()
        expect(images).to_have_count(2)
        page.get_by_role("article", name="返回版本 v1").get_by_role("link", name="查看该版记录").click()
        expect(page.get_by_text("本页只读，显示返回版本 v1。不会替换为最新版。")).to_be_visible()
        focused = dict(project=project, task=task, review="1", focus=ids[0])
        page.goto(base + "/workbench#/handoffs?" + urlencode(focused))
        expect(page.get_by_role("heading", name="专注评审", exact=True)).to_be_visible()
        expect(page.locator("[data-review-result]")).to_have_count(1)
        expect(page.locator("[data-review-result]")).to_have_attribute("data-review-result", ids[0])
        expect(page.get_by_role("button", name="保存退回意见")).to_have_count(0)
        page.get_by_role("link", name="返回任务交接").click()
        expect(page.get_by_text("对比两个返回版本", exact=True)).to_be_visible()
        page.goto(base + "/workbench#/handoffs?" + urlencode(dict(focused, focus="f"*32)))
        expect(page.get_by_text("该成果不属于链接中的任务，未改用最新版本。")).to_be_visible()
        expect(page.locator("[data-review-result]")).to_have_count(0)
        page.goto(base + "/workbench#/handoffs?" + urlencode(focused) + "&focus=" + ids[1])
        expect(page.get_by_role("heading", name="无法打开专注评审")).to_be_visible()
        assert not writes and not page_errors and bad_responses == [404], (writes, page_errors, bad_responses)
        output.joinpath("receipt.json").write_text(json.dumps({
            "candidate_js_sha256": hashlib.sha256(page.request.get(base + "/workbench/main.js").body()).hexdigest(),
            "candidate_css_sha256": hashlib.sha256(page.request.get(base + "/workbench/style.css").body()).hexdigest(),
            "browser": cdp.send("Browser.getVersion"), "normal_geometry": geometry_normal,
            "fullscreen_native_bounds": cdp.send("Browser.getWindowBounds", {"windowId": window_id})["bounds"],
            "result_ids": ids, "image_sha256": specs, "fullscreen_geometry": geometry,
            "scroll_before": saved_scroll, "scroll_after": scroll_after,
            "browser_mutating_requests": writes, "page_errors": page_errors,
            "injected_negative_cases": fault_outcomes, "expected_injected_http_status": bad_responses,
            "checks": ["exact bytes twice", "per-version review history", "same version refused",
                       "stale reply discarded", "old result deep link", "focus and both choices survive close",
                       "same-route scroll restored", "focused exact old record is read-only",
                       "downloaded first version has exact original bytes", "both panes zoom together",
                       "unknown and duplicate focus IDs refused"],
        }, indent=2), encoding="utf-8")
        app.close()


def run(python_browser, chrome, output):
    # Imported only in the repository's backend Python environment.
    sys.path.insert(0, str(REPO))
    from tests.unified.test_v17_process_restart import _boot, _stop
    from tests.unified.test_v04_design_loop import _import_asset, _synthetic_png
    workspace = output / "synthetic-workspace"
    env = dict(os.environ, PYTHONPATH=str(REPO), PYTHONUTF8="1")
    env.pop("PROJECT_LOCAL_ROOT", None)
    common = [sys.executable, "-B", "-m", "backend", "--workspace", str(workspace)]
    subprocess.run(common + ["--init"], cwd=REPO, env=env, check=True, capture_output=True)

    def post(client, path, data, code=201):
        status, row = client.post(path, data)
        assert status == code, (path, status, row)
        return row

    first, _, c = _boot(workspace, secrets.token_hex(32))
    try:
        project = post(c, "/api/v1/projects", {"name":"合成展厅样本","source":"design","data_origin":"test"})
        dp = project["root_path"]
        plan = post(c, f"/api/projects/{dp}/assistance-plans", {
            "objective":"Synthetic external poster", "output_type":"STORYBOARD", "created_by":"user",
            "neutral_creative":"", "brand_constraints":[], "role_constraints":[],
            "lens":"", "sound":"", "references":[], "external_steps":[], "known_gaps":[], "limits":[]
        })["plan"]["plan_id"]
        task = post(c, "/api/v1/tasks", {"project_id": project["project_id"], "kind":"design", "title":"合成展厅海报",
            "input_refs":[{"kind":"design_plan_ref","design_project_id":dp,"plan_id":plan}],
            "acceptance":{"professional_required":True,"delivery":"合成海报两轮","data_origin":"test"}})
        task_url = "/api/v1/tasks/" + task["task_id"]
        ids, specs = [], []
        verification = ""
        for v, color in enumerate([(70, 90, 160), (150, 70, 25)], 1):
            attempt = post(c, task_url + "/attempts", {"idempotency_key":"comparison-" + str(v),
                           "base_fingerprint":verification})
            prefix = "/api/v1/attempts/" + attempt["attempt_id"]
            pack = post(c, prefix + "/pack", {})["pack_ref"]
            version = "plan-r" + str(pack["plan_revision"])
            post(c, prefix + "/handoff-declarations", {"claim":"userDeclaredHandoff","actor":"test-user",
                 "channel":"manual-file","target_version":version}, 200)
            pixels = _synthetic_png(640, 360, color)
            asset = _import_asset(SimpleNamespace(client=c), dp, pixels, "comparison-raster-" + str(v))["asset"]
            specs.append(hashlib.sha256(pixels).hexdigest())
            result = post(c, prefix+"/results", {"data_origin":"test","result":{
                "schemaVersion":"ai-work-lab/design-result/v1","resultId":"comparison-v"+str(v),
                "taskId":task["task_id"],"attemptId":attempt["attempt_id"],"designProjectId":dp,
                "planId":plan,"planRevision":pack["plan_revision"],"targetVersion":version,
                "filename":"synthetic-v"+str(v)+".png","summary":"合成返回稿 "+str(v),
                "returnedAsset":{k:asset[k] for k in ("id","version_id","sha256")},
                "evidenceRefs":[asset["sha256"]],
            }})["result"]
            ids.append(result["result_id"])
            if v == 1:
                verification = post(c, "/api/v1/results/"+ids[-1]+"/verifications", {
                    "axis":"professional","professional_verdict":"REQUEST_CHANGES",
                    "statement":"合成测试：第二版换色"})["verification_id"]
    finally:
        _stop(first)
    # Second actual process serves the browser, which uses only its own
    # same-origin local session and reads back both saved result identities.
    second = subprocess.Popen(common + ["--port","0","--workbench"], cwd=REPO, env=env,
                              stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    try:
        for line in second.stdout:
            record = json.loads(line)
            if record.get("status") == "LISTENING":
                break
        else:
            raise RuntimeError("Backend did not listen")
        subprocess.run([python_browser, str(Path(__file__).resolve()), "--browser", chrome,
                        str(output), "--run-browser", json.dumps([f"http://127.0.0.1:{record['port']}",
                        project["project_id"], task["task_id"], ids, specs])], check=True)
    finally:
        _stop(second)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--browser", required=True, help="Chrome executable")
    parser.add_argument("--browser-python", help="Python with Playwright, optional when same as backend")
    parser.add_argument("--run-browser", help=argparse.SUPPRESS)
    args = parser.parse_args()
    output = args.output.resolve()
    if args.run_browser:
        browser(*json.loads(args.run_browser), output, args.browser)
    else:
        output.mkdir(parents=True, exist_ok=False)
        run(args.browser_python or sys.executable, args.browser, output)
