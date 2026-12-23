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
        browser = pw.chromium.launch(executable_path=chrome, headless=True)
        ctx = browser.new_context(viewport={"width":1536,"height":840})
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        url = base + "/workbench#/handoffs?" + urlencode({"project": project, "task": task})
        assert page.goto(url).status == 200
        route=page.locator('.handoff-media-route')
        expect(route).to_have_count(1)
        expect(route.locator('.handoff-page-title h2')).to_have_text('合成宣传片审阅')
        assert '测试项目' in route.locator('.handoff-media-route-context').inner_text()
        overview=route.locator('.handoff-media-context-detail')
        expect(overview).to_have_count(1)
        assert not overview.evaluate('e=>e.open')
        overview.locator('summary').click()
        expect(overview.get_by_text('交付要求',exact=False)).to_be_visible()
        overview.locator('summary').click()
        assert not overview.evaluate('e=>e.open')
        nav=route.locator('.handoff-nav-toggle')
        index=route.locator('.handoff-index')
        expect(nav).to_have_attribute('aria-expanded','false')
        expect(index).not_to_be_visible()
        assert route.locator('.handoff-detail').evaluate("e=>e.getBoundingClientRect().width/e.parentElement.getBoundingClientRect().width>.90")
        for i, result_id in enumerate(ids):
            card = page.locator("section.handoff-card", has=page.get_by_role("heading", name=f"返回版本 v{i+1}", exact=True))
            button = card.get_by_role("button", name="读取此固定视频")
            marks = card.locator('button[data-review-marker]')
            expect(marks).to_have_count(1 if i == 0 else 0)
            if i == 0:
                expect(card.get_by_role('heading',name='历史版本记录')).to_have_count(1)
                expect(card.locator('.review-marker-panel h4')).to_have_text('返回版本 v1 · 历史退回时码 · 1')
                expect(marks).to_be_disabled()
            with page.expect_response(lambda r: result_id + "?view=returned-video" in r.url) as response:
                button.click()
            payload = response.value.json()
            assert payload["result_id"] == result_id
            assert hashlib.sha256(base64.b64decode(payload["content_base64"])).hexdigest() == hashes[i]
            video = card.locator("video")
            expect(video).to_be_visible()
            page.wait_for_function("(id)=>[...document.querySelectorAll('video')][id].readyState>=1", arg=i)
            assert video.evaluate("(v)=>v.videoWidth===1280 && v.videoHeight===720")
            assert abs(video.evaluate("v=>v.duration")-(30 if i==0 else 20))<.1
            if i == 0:
                expect(marks).to_be_enabled(timeout=15000)
                assert marks.get_attribute('data-review-start-ms')=='2250'
                assert marks.get_attribute('data-review-end-ms')=='5750'
                assert abs(float(marks.locator('.review-marker-fill').evaluate("e=>parseFloat(e.style.getPropertyValue('--review-marker-left'))"))-7.5)<1e-8
                action_requests=[]
                def track_marker(req): action_requests.append((req.method,req.url))
                page.on('request',track_marker)
                marks.click()
                page.wait_for_function("()=>{const v=document.querySelector('video');return v.paused&&!v.seeking&&Math.abs(v.currentTime-2.25)<.01}")
                page.wait_for_timeout(100)
                page.remove_listener('request',track_marker)
                assert not [r for r in action_requests if r[0]=='POST' or 'returned-video' in r[1]],action_requests
                # Media route must reclaim the index width without detaching the live
                # fixed video or writing/re-fetching it when the index is toggled.
                video.evaluate("v=>{window.__mediaVideo=v;window.__mediaIndex=document.querySelector('.handoff-index');window.__mediaTime=v.currentTime}")
                box=nav.bounding_box()
                if not (box and nav.evaluate("e=>{const r=e.getBoundingClientRect();return r.y>=0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}")):
                    output.joinpath("navigator-hit-failure.json").write_text(json.dumps(nav.evaluate("""e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2),anc=[];for(let p=e;p;p=p.parentElement){const st=getComputedStyle(p);anc.push({class:p.className,rect:p.getBoundingClientRect().toJSON(),overflow:st.overflow,position:st.position,z:st.zIndex})}return {scrollY,rect:r.toJSON(),hit:hit?.outerHTML?.slice(0,200),anc}}"""),indent=2))
                    page.screenshot(path=str(output/"navigator-hit-failure.png"))
                    raise AssertionError("Scrolled media navigator not actually clickable")
                toggle_requests=[]
                def track_toggle(req): toggle_requests.append((req.method,req.url))
                page.on('request',track_toggle)
                nav.click()
                expect(nav).to_have_attribute('aria-expanded','true')
                expect(index).to_be_visible()
                assert video.evaluate("v=>v===window.__mediaVideo&&Math.abs(v.currentTime-window.__mediaTime)<.01&&document.querySelector('.handoff-index')===window.__mediaIndex")
                nav.click()
                expect(nav).to_have_attribute('aria-expanded','false')
                expect(index).not_to_be_visible()
                assert video.evaluate("v=>v===window.__mediaVideo&&Math.abs(v.currentTime-window.__mediaTime)<.01")
                page.remove_listener('request',track_toggle)
                assert not toggle_requests,toggle_requests
                marks.scroll_into_view_if_needed()
                page.screenshot(path=str(output / 'marker-1536.png'))
                page.set_viewport_size({'width':1920,'height':1080})
                page.screenshot(path=str(output / 'marker-1920.png'))
                page.set_viewport_size({'width':1536,'height':840})
            before_play = video.evaluate("v=>v.currentTime")
            video.evaluate("v=>{v.muted=true;return v.play()}")
            page.wait_for_function("([i,t])=>document.querySelectorAll('video')[i].currentTime>t+.15", arg=[i,before_play])
            video.evaluate("v=>v.pause()")
            # Seek uses the bounded immutable local Blob; it never requests a
            # URL or a different result. No claimed HTTP Range/streaming.
            video.evaluate("(v)=>{v.currentTime=13.375}")
            page.wait_for_function("(id)=>{const v=document.querySelectorAll('video')[id];return !v.seeking && Math.abs(v.currentTime-13.375)<.01}", arg=i)
            if i == 0:
                expect(card.locator(".handoff-review").get_by_text("00:02.250 – 00:05.750", exact=False)).to_be_visible()
            else:
                expect(card.get_by_text("00:02.250 – 00:05.750", exact=False)).to_have_count(0)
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
                page.set_viewport_size({"width":1920,"height":1080})
                fullscreen_bounds = {"scope":"headless-large-desktop-not-native-fullscreen","width":1920,"height":1080}
                page.screenshot(path=str(output / "large-desktop-timecode.png"))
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
                expect(page.locator(".handoff-review").get_by_text("00:13.375 – 00:14.125", exact=False)).to_be_visible()
                page.get_by_role("link", name="返回任务交接").click()
                expect(card.locator(".handoff-review").get_by_text("00:13.375 – 00:14.125", exact=False)).to_be_visible()
                expect(focus).to_be_focused()
        page.goto(url)
        page.get_by_text("对比两个固定视频版本",exact=True).click()
        left=page.get_by_role("combobox",name="左侧固定视频")
        right=page.get_by_role("combobox",name="右侧固定视频")
        shared=page.get_by_role("slider",name="两版共同经过时间（毫秒）")
        open_pair=page.get_by_role("button",name="打开两版审片")
        grid=page.locator(".handoff-video-compare-grid")
        page.evaluate("() => { window.__revoked=[]; const revoke=URL.revokeObjectURL.bind(URL); URL.revokeObjectURL=u=>{window.__revoked.push(u);revoke(u)} }")
        def read_pair():
            expect(left).to_have_value(ids[0]); expect(right).to_have_value(ids[1])
            for i,rid in enumerate(ids):
                with page.expect_response(lambda r: rid+"?view=returned-video" in r.url) as resp:
                    grid.get_by_role("button",name="读取此固定视频").nth(i).click()
                body=resp.value.json()
                assert resp.value.status==200 and body["result_id"]==rid
                assert hashlib.sha256(base64.b64decode(body["content_base64"])).hexdigest()==hashes[i]
            expect(shared).to_be_enabled(timeout=30000)
        def play_old():
            grid.locator("video").evaluate_all("async vs=>{window.__old=vs;window.__oldUrls=vs.map(v=>v.getAttribute('src'));await Promise.all(vs.map(v=>{v.muted=true;return v.play()}))}")
            page.wait_for_function("()=>window.__old.every(v=>!v.paused)")
        def released(n):
            page.wait_for_function("n=>window.__old.every(v=>v.paused&&!v.getAttribute('src')&&v.readyState===0&&v.networkState===0&&!v.isConnected)&&window.__oldUrls.every(u=>window.__revoked.includes(u))&&window.__revoked.length===n",arg=n)
            # This separate same-origin tab isolates expected revoked-blob network errors from the app console.
            probe=ctx.new_page()
            try:
                probe.goto(base+"/workbench")
                urls=page.evaluate("()=>window.__oldUrls")
                assert len(set(urls))==2 and all(u.startswith("blob:") for u in urls)
                assert probe.evaluate("async urls=>{const out=await Promise.all(urls.map(async u=>{try{await fetch(u);return false}catch{return true}}));return out.every(Boolean)}",urls)
            finally:
                probe.close()
            expect(shared).to_be_disabled()
        writes=[]
        def record_write(req):
            if req.method not in ("GET","HEAD"): writes.append(req.method+" "+req.url)
        ctx.on("request",record_write)
        open_pair.click();read_pair()
        assert 19000<=int(shared.get_attribute("max"))<=20000
        grid.scroll_into_view_if_needed()
        shared.evaluate("i=>{i.value='1250';i.dispatchEvent(new Event('input',{bubbles:true}))}")
        page.wait_for_function("()=>[...document.querySelectorAll('.handoff-video-compare-grid video')].every(v=>v.paused&&!v.seeking&&Math.abs(v.currentTime-1.25)<.08)")
        dual_decoded=grid.locator("video").evaluate_all("vs=>vs.map(v=>({time:v.currentTime,duration:v.duration,width:v.videoWidth,height:v.videoHeight}))")
        # A paused seek can decode without scheduling a compositor callback;
        # preserve honest pending, then exercise real playback separately.
        preproof=grid.locator('.handoff-video-frame-proof').evaluate_all("xs=>xs.map(e=>({state:e.dataset.frameState,ms:e.dataset.frameMs||null}))")
        output.joinpath("paused-seek-proof.json").write_text(json.dumps(preproof,indent=2))
        assert all(x["state"] in ("pending","presented") for x in preproof)
        # An explicit short presentation (not synthesized a fake callback) if
        # the browser does not produce a frame receipt while paused.
        for i,proof in enumerate(preproof):
            if proof["state"] != 'presented' or abs(int(proof["ms"])-1250)>125:
                v=grid.locator('video').nth(i)
                v.evaluate("async v=>{v.muted=true;await v.play();await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('no frame')),3000);v.requestVideoFrameCallback(()=>{clearTimeout(timer);v.pause();resolve(null)})})}")
        try:
            page.wait_for_function("()=>{const m=[...document.querySelectorAll('.handoff-video-frame-proof')];return m.length===2&&m.every(e=>e.dataset.frameState==='presented'&&Number.isFinite(Number(e.dataset.frameMs))&&Math.abs(Number(e.dataset.frameMs)-1250)<=125)}", timeout=15000)
        except Exception:
            output.joinpath("frame-timeout.json").write_text(json.dumps(grid.evaluate("""g=>({proof:[...g.querySelectorAll('.handoff-video-frame-proof')].map(e=>({state:e.dataset.frameState,ms:e.dataset.frameMs,text:e.textContent})),videos:[...g.querySelectorAll('video')].map(v=>({time:v.currentTime,ready:v.readyState,network:v.networkState,seeking:v.seeking,paused:v.paused,vc:typeof v.requestVideoFrameCallback,rect:v.getBoundingClientRect().toJSON(),quality:v.getVideoPlaybackQuality()})),view:[innerWidth,innerHeight]})"""),indent=2))
            page.screenshot(path=str(output/"frame-timeout.png"))
            raise
        frame_receipts=grid.locator('.handoff-video-frame-proof').evaluate_all("xs=>xs.map(x=>({state:x.dataset.frameState,media_ms:Number(x.dataset.frameMs),label:x.textContent}))")
        assert all(r['state']=='presented' for r in frame_receipts)
        checks=grid.locator('.handoff-video-checksum')
        for i,check in enumerate(checks.all()):
            assert len(check.locator('summary').inner_text())<30
            expect(check.locator('code')).not_to_be_visible()
            check.locator('summary').click()
            expect(check.locator('code')).to_have_text('sha256:'+hashes[i])
            check.locator('summary').click()
        zoom=page.get_by_role('combobox',name='双版预览缩放')
        grid.locator('video').evaluate_all('vs=>{window.__samePair=vs}')
        zoom.select_option('150')
        assert grid.locator('.handoff-video-compare-viewport').evaluate_all('xs=>xs.every(x=>x.scrollWidth>x.clientWidth)')
        assert grid.locator('video').evaluate_all('vs=>vs.every((v,i)=>v===window.__samePair[i])')
        page.get_by_role('button',name='进入双版专注审片').click()
        stage=page.get_by_role('dialog',name='固定视频并排审片')
        expect(stage).to_be_visible()
        expect(stage.get_by_role('combobox',name='双版预览缩放')).to_have_value('150')
        assert stage.locator('video').evaluate_all('vs=>vs.every((v,i)=>v===window.__samePair[i])')
        assert stage.get_by_role('slider',name='两版共同经过时间（毫秒）').evaluate('e=>{const r=e.getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0}')
        page.screenshot(path=str(output/'dual-focus-150.png'))
        # Markers stay inside the individual disclosure, so the shared control remains above the fold.
        get_markers=stage.locator('.handoff-video-independent-track')
        expect(get_markers).to_have_count(2)
        for n,ms in enumerate(['2250','13375']):
            track=get_markers.nth(n)
            assert not track.evaluate('e=>e.open')
            track.locator('summary').click()
            expect(track.locator('button[data-review-marker]')).to_have_attribute('data-review-start-ms',ms)
            track.locator('summary').click()

        stage.get_by_role('button',name='退出专注评审').click()
        expect(stage).to_have_count(0)
        expect(zoom).to_have_value('150')
        zoom.select_option('100')
        assert grid.locator('video').evaluate_all('vs=>vs.every((v,i)=>v===window.__samePair[i])')
        assert shared.evaluate('e=>getComputedStyle(e).accentColor!=="auto"&&e.getBoundingClientRect().width>320')
        # Normal 100% desktop review keeps the actual shared slider on screen,
        # without changing either frame's immutable bytes or the explicit zoom.
        for w,h in [(1536,840),(1920,1080)]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("window.scrollTo(0,0)")
            page.wait_for_timeout(150)
            if not shared.evaluate("e=>{const r=e.getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0}"):
                page.screenshot(path=str(output/f"dual-fit-failure-{w}.png"))
                raise AssertionError(f"default comparison timeline outside {w}x{h}")
            video_metrics=grid.locator('video').evaluate_all("vs=>vs.map(v=>({rect:v.getBoundingClientRect().toJSON(),natural:[v.videoWidth,v.videoHeight],fit:getComputedStyle(v).objectFit}))")
            output.joinpath(f"dual-fit-geometry-{w}.json").write_text(json.dumps(video_metrics,indent=2))
            # Full natural video frame and actual shared timebar, not scroll/crop or shrink.
            if not all(v['rect']['top']<=470 and v['rect']['bottom']<=h+1 and v['rect']['width']>500 for v in video_metrics):
                page.screenshot(path=str(output/f"dual-frame-failure-{w}.png"))
                raise AssertionError(f"normal frame geometry not yet usable at {w}x{h}: {video_metrics}")
            page.screenshot(path=str(output/f"dual-fit-{w}.png"))
        page.screenshot(path=str(output/"dual-real-video.png"))
        play_old();left.select_option(ids[1]);released(2)
        left.select_option(ids[0]);open_pair.click();read_pair()
        play_old();open_pair.click();released(4)
        assert not writes,writes
        output.joinpath("dual-compare.json").write_text(json.dumps({"scope":"real CLI HTTP + headless desktop Chrome","ids":ids,"verified_sha256":hashes,"decoded":dual_decoded,"presented_frame_receipts":frame_receipts,"revoked_blob_urls":4,"write_requests":writes},indent=2),encoding="utf-8")
        ctx.remove_listener("request",record_write)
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
            "large_desktop_viewport_not_native_fullscreen":fullscreen_bounds,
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
    temp = output / 'tmp'; temp.mkdir()
    for key in ('TMPDIR','TMP','TEMP'):
        env[key] = os.environ[key] = str(temp)
    os.environ.pop('PROJECT_LOCAL_ROOT',None)
    common = [sys.executable, "-B", "-m", "backend", "--workspace", str(workspace)]
    subprocess.run(common + ["--init"], cwd=REPO, env=env, check=True, capture_output=True)

    def post(c, path, body, code=201):
        status, row = c.post(path, body)
        assert status == code, (path, status, row)
        return row

    short = output / 'synthetic-short-v2.mp4'
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-f','lavfi','-i','color=c=blue:s=1280x720:r=24:d=20','-f','lavfi','-i','sine=frequency=660:sample_rate=44100:duration=20','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-shortest','-movflags','+faststart',str(short)],cwd=output,check=True,timeout=60)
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
            fixture = ((REPO/"docs/aiwork-v3-desktop-reference/assets/cut1.mp4") if i == 1 else short).read_bytes()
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
            assert result["raw"]["returnedVideo"]["duration_ms"] == (30000 if i==1 else 20000)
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
        assert out.is_relative_to((REPO/'.project-local').resolve()), 'isolated project-local evidence only'
        out.mkdir(parents=True,exist_ok=False)
        run(out,args.chrome,args.browser_python or sys.executable)
