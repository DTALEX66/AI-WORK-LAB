# SPDX-License-Identifier: MIT
"""Real Windows Chromium: optional selection, honest readiness and restart."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
from types import SimpleNamespace
from urllib.parse import urlencode

REPO = Path(__file__).resolve().parents[3]


def ui(base, project, old_task, plan, output, chrome):
    from playwright.sync_api import expect, sync_playwright

    errors = []
    domain_reads = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, headless=False, args=["--window-size=1440,920"])
        ctx = browser.new_context(no_viewport=True)
        page = ctx.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda req: domain_reads.append(req.url) if req.url.endswith("/api/domains") else None)
        url = base + "/workbench#/handoffs?" + urlencode({"project":project,"task":old_task})
        assert page.goto(url).status == 200
        creation = page.get_by_text("新建交接任务", exact=True)
        expect(creation).to_be_visible()
        assert not domain_reads
        if not creation.evaluate("summary => summary.parentElement.open"):
            creation.click()
        page.get_by_text("包装交付合同（可选）", exact=True).click()
        expect(page.get_by_text("默认不绑定行业交付合同。只有主动确认时才锁定版本。")).to_be_visible()
        assert not domain_reads
        with page.expect_response(lambda r: r.url.endswith("/api/domains")) as catalogue:
            page.get_by_role("button",name="查看正式包装合同").click()
        offer = catalogue.value.json()["packagingHandoffContract"]
        assert catalogue.value.status==200 and offer["state"]=="AVAILABLE" and len(domain_reads)==1
        expect(page.get_by_text("可核对 PSD、独立刀线及印刷 PDF 字节；ZIP 未接入，刀线可编辑性与 PDF/X 未验证。")).to_be_visible()
        page.screenshot(path=output/"01-opt-in-default.png")
        page.get_by_role("button",name="确认锁定此合同").click()
        page.get_by_label("交接方案").select_option(plan)
        page.get_by_label("任务名称").fill("包装合同合成任务")
        page.get_by_label("验收要求").fill("合成合同证明：不等于实际印刷签字")
        with page.expect_response(lambda r: r.request.method=="POST" and r.url.endswith("/api/v1/tasks")) as created:
            page.get_by_role("button",name="创建任务",exact=True).click()
        assert created.value.status==201,created.value.text()
        snapshot=created.value.json()["acceptance"]["handoff_contract_snapshot"]
        assert snapshot["ref"]==offer["ref"] and len(domain_reads)==1
        expect(page.get_by_text("固定的包装交付合同",exact=True)).to_be_visible()
        expect(page.get_by_text("独立刀线模板：未附本版",exact=True)).to_be_visible()
        expect(page.get_by_text("ZIP 交付包：目前未接入；此项必需",exact=True)).to_be_visible()
        expect(page.get_by_text("PDF/X 与专业验收未运行；整份合同未完成。",exact=True)).to_be_visible()
        cdp=ctx.new_cdp_session(page)
        win=cdp.send("Browser.getWindowForTarget")["windowId"]
        normal=cdp.send("Browser.getWindowBounds",{"windowId":win})["bounds"]
        cdp.send("Browser.setWindowBounds",{"windowId":win,"bounds":{"windowState":"fullscreen"}})
        page.wait_for_function("outerWidth===screen.width && outerHeight===screen.height")
        full=cdp.send("Browser.getWindowBounds",{"windowId":win})["bounds"]
        assert full["windowState"]=="fullscreen"
        page.screenshot(path=output/"02-incomplete-fullscreen.png")
        page.wait_for_load_state("domcontentloaded")
        assert not errors, errors
        (output/"browser.json").write_text(json.dumps({
            "result":created.value.json()["task_id"],"snapshot_ref":snapshot["ref"],"default_window":normal,
            "fullscreen":full,"errors":errors,"catalogue_reads":len(domain_reads),
            "served_js_sha256":hashlib.sha256(page.request.get(base+"/workbench/main.js").body()).hexdigest(),
        },indent=2),encoding="utf8")
        browser.close()


def run(output, chrome, browser_python):
    sys.path.insert(0,str(REPO))
    from tests.unified.test_v04_psd_return import fixture
    from tests.unified.test_native_upload_stage import _boot_with_drained_logs, _stop

    workspace=output/"synthetic-workspace"
    env=dict(os.environ,PYTHONPATH=str(REPO),PYTHONUTF8="1")
    env.pop("PROJECT_LOCAL_ROOT",None)
    common=[sys.executable,"-B","-m","backend","--workspace",str(workspace)]
    subprocess.run(common+["--init"],cwd=REPO,env=env,check=True,capture_output=True)
    first,_,client=_boot_with_drained_logs(workspace)
    try:
        setup,_,attempt=fixture(SimpleNamespace(client=client),"old-unbound-browser-task")
        _,task=client.get("/api/v1/tasks/"+attempt["task_id"])
        assert "handoff_contract_snapshot" not in task["acceptance"]
    finally:
        _stop(first)
    with (output/"workbench-stderr.log").open("w",encoding="utf8") as log:
        second=subprocess.Popen(common+["--port","0","--workbench"],cwd=REPO,env=env,stdout=subprocess.PIPE,
                                stderr=log,text=True,encoding="utf8")
        try:
            for line in second.stdout:
                info=json.loads(line)
                if info.get("status")=="LISTENING":break
            else: raise RuntimeError("No isolated workbench")
            args=[f"http://127.0.0.1:{info['port']}",task["project_id"],task["task_id"],setup["plan_id"]]
            subprocess.run([browser_python,str(Path(__file__).resolve()),str(output),"--chrome",chrome,
                            "--ui",json.dumps(args)],check=True)
        finally:
            _stop(second)
    third,_,client=_boot_with_drained_logs(workspace)
    try:
        receipt=json.loads((output/"browser.json").read_text(encoding="utf8"))
        task_route="/api/v1/tasks/"+receipt["result"]
        status, new=client.get(task_route)
        assert status==200 and new["acceptance"]["handoff_contract_snapshot"]["ref"]==receipt["snapshot_ref"]
        status, read=client.get(task_route+"/completion")
        assert status==200 and not read["supported"] and not read["handoff_contract"]["ready"]
        assert not client.get("/api/v1/tasks/"+task["task_id"]+"/completion")[1].get("handoff_contract")
        receipt["cold_processes"]=[first.pid,second.pid,third.pid]
        (output/"cold-receipt.json").write_text(json.dumps(receipt,indent=2),encoding="utf8")
    finally:
        _stop(third)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output",type=Path)
    parser.add_argument("--chrome",required=True)
    parser.add_argument("--browser-python")
    parser.add_argument("--ui",help=argparse.SUPPRESS)
    args=parser.parse_args()
    folder=args.output.resolve()
    if args.ui:
        ui(*json.loads(args.ui),folder,args.chrome)
    else:
        folder.mkdir(parents=True,exist_ok=False)
        run(folder,args.chrome,args.browser_python or sys.executable)
