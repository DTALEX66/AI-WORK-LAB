# SPDX-License-Identifier: MIT
"""Optional Windows real Chrome + CLI test: immutable returned video and timed review."""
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
import time
from contextlib import closing
from types import SimpleNamespace
from urllib.parse import urlencode

REPO = Path(__file__).resolve().parents[3]


def ui(base, project, task, ids, hashes, upload, output, chrome):
    from playwright.sync_api import expect, sync_playwright
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, headless=False,
                                     args=["--window-size=1600,1000"])
        ctx = browser.new_context(no_viewport=True)
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        url = base + "/workbench#/handoffs?" + urlencode({"project": project, "task": task})
        assert page.goto(url).status == 200
        for i, result_id in enumerate(ids):
            card = page.locator("section.handoff-card", has=page.get_by_role("heading", name=f"返回版本 v{i+1}", exact=True))
            button = card.get_by_role("button", name="读取此固定视频")
            with page.expect_response(lambda r: result_id + "?view=returned-video" in r.url) as response:
                button.click()
            payload = response.value.json()
            assert payload["result_id"] == result_id
            assert hashlib.sha256(base64.b64decode(payload["content_base64"])).hexdigest() == hashes[i]
            video = card.locator("video")
            expect(video).to_be_visible()
            page.wait_for_function("(id)=>[...document.querySelectorAll('video')][id].readyState>=1", arg=i)
            assert video.evaluate("(v)=>v.videoWidth===1280 && v.videoHeight===720 && v.duration===30")
            before_play = video.evaluate("v=>v.currentTime")
            video.evaluate("v=>{v.muted=true;return v.play()}")
            page.wait_for_function("([i,t])=>document.querySelectorAll('video')[i].currentTime>t+.15", arg=[i,before_play])
            video.evaluate("v=>v.pause()")
            # Seek uses the bounded immutable local Blob; it never requests a
            # URL or a different result. No claimed HTTP Range/streaming.
            video.evaluate("(v)=>{v.currentTime=13.375}")
            page.wait_for_function("(id)=>{const v=document.querySelectorAll('video')[id];return !v.seeking && Math.abs(v.currentTime-13.375)<.01}", arg=i)
            if i == 0:
                expect(card.locator(".handoff-review small").filter(has_text="00:02.250 – 00:05.750")).to_have_count(1)
                expect(card.locator(".review-marker-time").filter(has_text="00:02.250 – 00:05.750")).to_have_count(1)
            else:
                expect(card.locator(".handoff-review small").filter(has_text="00:02.250 – 00:05.750")).to_have_count(0)
                expect(card.locator(".review-marker-time").filter(has_text="00:02.250 – 00:05.750")).to_have_count(0)
                focus = card.get_by_role("button", name="进入专注审片")
                focus.scroll_into_view_if_needed()
                before_scroll = page.evaluate("window.scrollY")
                focus.click()
                stage = page.get_by_role("dialog", name="审片 · 返回版本 v2")
                expect(stage).to_be_visible()
                assert stage.locator("video").evaluate("(v)=>Math.abs(v.currentTime-13.375)<.01")
                page.keyboard.press("Escape")
                expect(stage).to_have_count(0)
                expect(focus).to_be_focused()
                page.wait_for_function("(y)=>Math.abs(window.scrollY-y)<3", arg=before_scroll)
                assert card.locator("video").evaluate("(v)=>Math.abs(v.currentTime-13.375)<.01")
                focus.click()
                expect(stage).to_be_visible()
                stage.get_by_text("退回此版本", exact=True).click()
                stage.get_by_role("button", name="取当前为起点").click()
                expect(stage.get_by_label("起点（秒）")).to_have_value("13.375")
                stage.get_by_label("终点（秒）").fill("14.125")
                stage.get_by_label("修改意见").fill("合成测试：核对蓝色片段旁白")
                page.screenshot(path=str(output / "default-timecode.png"))
                geometry_normal = page.evaluate("() => ({ inner:[innerWidth,innerHeight], outer:[outerWidth,outerHeight], dpr:devicePixelRatio })")
                cdp = ctx.new_cdp_session(page)
                wid = cdp.send("Browser.getWindowForTarget")["windowId"]
                cdp.send("Browser.setWindowBounds", {"windowId":wid,"bounds":{"windowState":"fullscreen"}})
                page.wait_for_function("outerWidth===screen.width && outerHeight===screen.height")
                fullscreen_bounds = cdp.send("Browser.getWindowBounds", {"windowId": wid})["bounds"]
                assert fullscreen_bounds["windowState"] == "fullscreen", fullscreen_bounds
                page.screenshot(path=str(output / "fullscreen-timecode.png"))
                with page.expect_response(lambda r: r.request.method=="POST" and result_id+"/verifications" in r.url) as save:
                    stage.get_by_role("button", name="保存退回意见").click()
                assert save.value.status == 201, save.value.text()
                review = save.value.json()
                assert review["result_id"] == result_id
                assert review["checks"]["video_range"] == {
                    "start_ms":13375, "end_ms":14125, "sha256":"sha256:"+hashes[i]}
                expect(page.get_by_role("heading", name="专注评审", exact=True)).to_be_visible()
                expect(page.locator("[data-review-result]")).to_have_count(1)
                expect(page.locator("[data-review-result]")).to_have_attribute("data-review-result", result_id)
                review_panel = page.locator("[data-review-result]")
                expect(review_panel.locator(".handoff-review small").filter(has_text="00:13.375 – 00:14.125")).to_have_count(1)
                expect(review_panel.locator(".review-marker-time").filter(has_text="00:13.375 – 00:14.125")).to_have_count(1)
                page.get_by_role("link", name="返回任务交接").click()
                expect(card.locator(".handoff-review small").filter(has_text="00:13.375 – 00:14.125")).to_have_count(1)
                expect(card.locator(".review-marker-time").filter(has_text="00:13.375 – 00:14.125")).to_have_count(1)
                expect(focus).to_be_focused()
        page.goto(base + "/workbench#/handoffs?" + urlencode({"project":project,"task":upload["task"]}))
        page.get_by_label("返回原件（PNG / JPEG，或不超过 8 MiB 的 MP4）").set_input_files(
            REPO/"docs/aiwork-v3-desktop-reference/assets/cut1.mp4")
        page.get_by_label("交付说明").fill("合成外部送审文件")
        with page.expect_response(lambda r: r.request.method=="POST" and
                                  upload["attempt"]+"/video-result" in r.url) as submit:
            page.get_by_role("button", name="导入这一版").click()
        assert submit.value.status==201, submit.value.text()
        result=submit.value.json()["result"]
        assert result["raw"]["returnedVideo"]["sha256"]=="sha256:"+hashes[0]
        expect(page.get_by_role("heading", name="返回版本 v1", exact=True)).to_be_visible()
        assert not errors, errors
        output.joinpath("browser.json").write_text(json.dumps({
            "bundle_sha256": hashlib.sha256(page.request.get(base+"/workbench/main.js").body()).hexdigest(),
            "css_sha256": hashlib.sha256(page.request.get(base+"/workbench/style.css").body()).hexdigest(),
            "browser": cdp.send("Browser.getVersion"), "normal_geometry":geometry_normal,
            "fullscreen_native_bounds":fullscreen_bounds,
            "real_video_items": len(ids), "viewport": page.evaluate("()=>[innerWidth,innerHeight]"),
            "visible_file_picker_registered_result":result["result_id"],
            "errors":errors, "persisted_v2_video_range":review["checks"]["video_range"],
        }, indent=2), encoding="utf-8")
        browser.close()


def run(output, chrome, browser_python):
    sys.path.insert(0, str(REPO))
    from tests.unified.test_v17_process_restart import _boot, _stop
    from tests.unified.test_v04_design_loop import _fixture_approval

    workspace = output / "synthetic-video-workspace"
    env = dict(os.environ, PYTHONPATH=str(REPO), PYTHONUTF8="1")
    if os.environ.get("AIWORK_FFPROBE"):
        env["AIWORK_FFPROBE"]=os.environ["AIWORK_FFPROBE"]
    env.pop("PROJECT_LOCAL_ROOT", None)
    common = [sys.executable, "-B", "-m", "backend", "--workspace", str(workspace)]
    subprocess.run(common + ["--init"], cwd=REPO, env=env, check=True, capture_output=True)

    def post(c, path, body, code=201):
        status, row = c.post(path, body)
        assert status == code, (path, status, row)
        return row

    first, _, c = _boot(workspace, secrets.token_hex(32))
    ids, hashes, verdicts = [], [], []
    try:
        project = post(c, "/api/v1/projects", {"name":"合成外部审片","source":"design","data_origin":"test"})
        dp = project["root_path"]
        plan = post(c, f"/api/projects/{dp}/assistance-plans", {
            "objective":"Synthetic video inspection", "output_type":"STORYBOARD", "created_by":"user",
            "neutral_creative":"", "brand_constraints":[], "role_constraints":[],
            "lens":"", "sound":"", "references":[], "external_steps":[], "known_gaps":[], "limits":[]
        })["plan"]["plan_id"]
        task = post(c, "/api/v1/tasks", {"project_id":project["project_id"],"kind":"design","title":"合成宣传片审阅",
            "input_refs":[{"kind":"design_plan_ref","design_project_id":dp,"plan_id":plan}],
            "acceptance":{"professional_required":True,"returned_asset_required":True,"delivery":"合成视频两轮","data_origin":"test"}})
        task_url = "/api/v1/tasks/" + task["task_id"]
        review_id = ""
        for i in (1,2):
            attempt = post(c, task_url + "/attempts", {"idempotency_key":f"video-return-{i}",
                           "base_fingerprint":review_id})
            prefix = "/api/v1/attempts/" + attempt["attempt_id"]
            pack = post(c, prefix+"/pack", {})["pack_ref"]
            ver = "plan-r" + str(pack["plan_revision"])
            post(c, prefix+"/handoff-declarations", {"claim":"userDeclaredHandoff","actor":"test-user",
                 "channel":"manual-file","target_version":ver}, 200)
            fixture = (REPO/"docs/aiwork-v3-desktop-reference/assets"/f"cut{i}.mp4").read_bytes()
            digest = hashlib.sha256(fixture).hexdigest()
            hashes.append(digest)
            envelope = {"data_origin":"test","result":{
                "schemaVersion":"ai-work-lab/design-result/v1","resultId": f"video-return-{i}",
                "taskId":task["task_id"],"attemptId":attempt["attempt_id"],"designProjectId":dp,
                "planId":plan,"planRevision":pack["plan_revision"],"targetVersion":ver,
                "filename":f"synthetic-{i}.mp4","summary":f"合成视频外部回件 {i}","evidenceRefs":[],
            },"video":{"media_type":"video/mp4","content_base64":base64.b64encode(fixture).decode()}}
            route = prefix + "/video-result"
            if i == 1:
                assert post(c, route, {**envelope,"video":{**envelope["video"],"media_type":"image/png"}},422)["error"] == "VIDEO_RETURN_MEDIA_TYPE_UNSUPPORTED"
                assert post(c, route, {**envelope,"video":{**envelope["video"],"content_base64":"not-base64!"}},422)["error"] == "VIDEO_RETURN_BASE64_INVALID"
                assert post(c, route, {**envelope,"video":{**envelope["video"],"content_base64":base64.b64encode(fixture[:32]).decode()}},422)["error"] == "VIDEO_RETURN_PROBE_REJECTED"
                assert post(c, route, {**envelope,"result":{**envelope["result"],"returnedVideo":{}}},422)["error"] == "VIDEO_RETURN_SERVER_FIELD_RESERVED"
                code, state = c.get(prefix)
                assert code == 200 and state["execution_state"]=="HANDOFF_DECLARED" and state["results"]==[]
            result = post(c, route, envelope)["result"]
            rid = result["result_id"]
            ids.append(rid)
            assert result["raw"]["returnedVideo"]["sha256"] == "sha256:"+digest
            assert result["raw"]["returnedVideo"]["duration_ms"] == 30000
            result_url = "/api/v1/results/" + rid
            status, read = c.get(result_url+"?view=returned-video")
            assert status == 200 and read["result_id"] == rid and base64.b64decode(read["content_base64"]) == fixture
            assert c.get(result_url+"?view=returned-video",token=None)[0] == 401
            assert c.get(result_url+"?view=preview")[0] == 404
            vroute = result_url+"/verifications"
            verdict = post(c,vroute,{"axis":"technical"})
            assert verdict["checks"]["returned_video_bytes_verified"] is True
            verdicts.append(verdict["outcome"])
            if i == 1:
                # A raster/XCF supplement would clone VIDEO metadata into a
                # new result row without its BLOB. Both staging and linking
                # must refuse that combination without shadowing the actual V1.
                attachment = {"confirmed": True, "file_format": "xcf", "amend_result_id": rid,
                              "binding_sha256": pack["binding_sha256"],
                              "content_base64": base64.b64encode(b"gimp xcf v022\0opaque test fixture").decode()}
                exception = "VIDEO_RESULT_NATIVE_AMENDMENT_UNSUPPORTED"
                assert post(c, prefix+"/attachments/editable-original", attachment, 409)["error"]==exception
                assert post(c, prefix+"/results", {"amend_result_id": rid,
                    "editable_original_ref":{"id":"native-return-"+"a"*32,"sha256":"sha256:"+"b"*64}}, 409)["error"]==exception
                assert c.get(result_url+"?view=returned-video")== (200, read)
                shape = c.get(prefix)[1]["results"]
                assert len(shape)==1 and shape[0]["result_id"]==rid
                approve = _fixture_approval(SimpleNamespace(local_root=workspace/".project-local/ai-work-lab"),
                    rid,result["content_sha256"])
                payload = {"axis":"professional","professional_verdict":"REQUEST_CHANGES","statement":"合成旧版时码反馈",
                           "video_range":{"start_ms":2250,"end_ms":5750,"sha256":"sha256:"+digest}}
                for bad in ({"end_ms":30001},{"start_ms":True},{"sha256":"sha256:"+"0"*64}):
                    assert post(c,vroute,{**payload,"video_range":{**payload["video_range"],**bad}},422)["error"] == "VIDEO_REVIEW_RANGE_INVALID"
                review = post(c,vroute,payload)
                assert review["checks"]["video_range"] == payload["video_range"]
                review_id = review["verification_id"]
            else:
                rejected = post(c,vroute,{"axis":"professional","professional_verdict":"PASS","approval_ref":approve},409)
                assert rejected["error"].startswith("APPROVAL_"), rejected
                assert post(c,"/api/v1/results/"+ids[0]+"/verifications",payload,409)["error"]=="REVIEW_SUBJECT_NOT_CURRENT"
        upload_task=post(c,"/api/v1/tasks",{"project_id":project["project_id"],"kind":"design","title":"合成浏览器回件",
            "input_refs":[{"kind":"design_plan_ref","design_project_id":dp,"plan_id":plan}],
            "acceptance":{"professional_required":True,"returned_asset_required":True,"delivery":"浏览器选择文件","data_origin":"test"}})
        upload_attempt=post(c,"/api/v1/tasks/"+upload_task["task_id"]+"/attempts",{"idempotency_key":"ui-visible-file"})
        upload={"task":upload_task["task_id"],"attempt":upload_attempt["attempt_id"]}
        ui_prefix="/api/v1/attempts/"+upload["attempt"]
        ui_pack=post(c,ui_prefix+"/pack",{})["pack_ref"]
        post(c,ui_prefix+"/handoff-declarations",{"claim":"userDeclaredHandoff","actor":"test-user",
             "channel":"manual-file","target_version":"plan-r"+str(ui_pack["plan_revision"])},200)
    finally:
        _stop(first)
    second = subprocess.Popen(common+["--port","0","--workbench"], cwd=REPO, env=env,
                              stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    try:
        for line in second.stdout:
            record=json.loads(line)
            if record.get("status") == "LISTENING":
                break
        else:
            raise RuntimeError("No local workbench")
        subprocess.run([browser_python, str(Path(__file__).resolve()), str(output), "--chrome", chrome,
                        "--ui", json.dumps([f"http://127.0.0.1:{record['port']}",
                                           project["project_id"],task["task_id"],ids,hashes,upload])],check=True)
    finally:
        _stop(second)
    # Deliberate corruption only inside this synthetic workdir. A third process
    # must refuse V1 independently while still reading the legitimate V2.
    db = workspace/".project-local/ai-work-lab/unified.sqlite3"
    # Windows may keep WAL mapping alive briefly after a forced CLI stop.
    # Keep the corruption assertion mandatory, but reopen the synthetic DB on
    # a transient IO error instead of modifying the app's real startup path.
    for retry in range(6):
        try:
            with closing(sqlite3.connect(db, timeout=2)) as tx, tx:
                changed = tx.execute("UPDATE result_video_returns SET bytes=zeroblob(length(bytes)) WHERE result_id=?", (ids[0],))
                assert changed.rowcount == 1
            break
        except sqlite3.OperationalError as exc:
            if getattr(exc,"sqlite_errorcode",0) & 0xff != sqlite3.SQLITE_IOERR or retry == 5:
                raise
            time.sleep(.35)
    third, _, c = _boot(workspace,secrets.token_hex(32))
    try:
        assert c.get("/api/v1/results/"+ids[0]+"?view=returned-video") == (422,{"error":"VIDEO_RETURN_UNREADABLE"})
        code, manifest=c.get("/api/v1/results/"+ids[0]+"?view=attachments")
        assert code==200 and manifest["roles"]["returned_video"]["state"]=="UNREADABLE"
        assert c.get("/api/v1/results/"+ids[1]+"?view=returned-video")[0]==200
        code, v2=c.get("/api/v1/results/"+ids[1])
        assert code == 200 and v2["verifications"][-1]["checks"]["video_range"]["start_ms"]==13375
    finally:
        _stop(third)
    output.joinpath("cli.json").write_text(json.dumps({"video_sha256":hashes,"ids":ids,"technical":verdicts,
        "refusals":["wrong MIME","bad base64","truncated container","caller-owned integrity fields",
                    "out-of-range","boolean timestamp","mismatched SHA","old approval","old result write",
                    "unauthorized read","modified persisted V1 rejected; V2 unchanged"],
        "real_cli_starts":[first.pid,second.pid,third.pid]},indent=2),encoding="utf-8")


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("output",type=Path)
    p.add_argument("--chrome",required=True)
    p.add_argument("--browser-python")
    p.add_argument("--ffprobe",help="Explicit ffprobe executable for container inspection")
    p.add_argument("--ui",help=argparse.SUPPRESS)
    args=p.parse_args()
    out=args.output.resolve()
    if args.ffprobe:
        probe=Path(args.ffprobe).resolve()
        assert probe.is_file(), probe
        version=subprocess.run([str(probe),"-version"],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,check=False)
        assert version.returncode==0 and version.stdout.strip(), ("ffprobe launcher cannot start",probe)
        os.environ["AIWORK_FFPROBE"]=str(probe)
    if args.ui:
        ui(*json.loads(args.ui), out, args.chrome)
    else:
        out.mkdir(parents=True,exist_ok=False)
        run(out,args.chrome,args.browser_python or sys.executable)
