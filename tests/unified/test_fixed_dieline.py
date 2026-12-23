"""Real HTTP: fixed independent PDF dieline, never a print-export alias."""
import base64
import hashlib
import sqlite3
import subprocess
import sys
from pathlib import Path
from types import SimpleNamespace
from urllib.request import Request, urlopen

from tests.unified.test_native_upload_stage import _boot_with_drained_logs, _put, _stop
from tests.unified.test_print_export import _start, write_pdf
from tests.unified.test_v04_design_loop import _design_result_document, _import_asset, _synthetic_png
from tests.unified.test_v04_psd_return import fixture


def start_packaged(client, title="Explicit packaging dieline"):
    ctx, path, attempt = fixture(SimpleNamespace(client=client),"seed-design-brief")
    _, legacy = client.get("/api/v1/tasks/"+attempt["task_id"])
    _, directory = client.get("/api/domains")
    offer = directory["packagingHandoffContract"]["ref"]
    payload = {"confirmed": True,"file_format":"pdf","byte_size":200,
               "expected_sha256":"sha256:"+"a"*64,"binding_sha256":attempt["binding_sha256"]}
    assert client.post(path+"/dieline-upload-staging",payload)==(409,{"error":"DIELINE_REQUIRES_FIXED_PACKAGING_CONTRACT"})
    code, task = client.post("/api/v1/tasks",{"project_id":legacy["project_id"],
        "kind":"design","title":title,"input_refs":legacy["input_refs"],
        "acceptance":{"data_origin":"test","professional_required":True,
                      "returned_asset_required":True,"handoff_contract_ref":offer}})
    assert code==201,task
    return task, prepare(client, task,"dieline-v1","")


def prepare(client, task, key, fingerprint):
    task_url = "/api/v1/tasks/"+task["task_id"]
    code, attempt = client.post(task_url+"/attempts", {"idempotency_key":key,"base_fingerprint":fingerprint})
    assert code==201,attempt
    endpoint="/api/v1/attempts/"+attempt["attempt_id"]
    code, pack=client.post(endpoint+"/pack",{})
    assert code==201,pack
    pack=pack["pack_ref"]
    version="plan-r"+str(pack["plan_revision"])
    code,handoff=client.post(endpoint+"/handoff-declarations", {
        "claim":"userDeclaredHandoff","actor":"user","target_version":version,"channel":"manual-file"})
    assert code==200,handoff
    ctx={"attempt_id":attempt["attempt_id"],"design_project_id":pack["design_project_id"],"plan_id":pack["plan_id"],
         "revision":pack["plan_revision"],"target_version":version,"handoff":handoff}
    return ctx, endpoint, client.get(endpoint)[1]


def register(client, root, attempt, contents):
    digest = "sha256:"+hashlib.sha256(contents).hexdigest()
    code, staged = _start(client,root,attempt,len(contents),digest)
    assert code==201,staged
    upload=root+"/"+staged["upload_id"]
    assert _put(client,upload,0,contents)[0] == 200
    status, receipt = client.post(upload+"/seal",{"confirmed":True})
    assert status==201,receipt
    assert client.post(upload+"/seal",{"confirmed":True})==(200,receipt)
    return {k:receipt["artifact"][k] for k in ("id","sha256")},staged


def test_dieline_fixed_independent_across_restart_new_attempt_and_wrong_roles(tmp_path):
    repo=Path(__file__).resolve().parents[2]
    workspace=tmp_path/"workspace"
    subprocess.run([sys.executable,"-B","-m","backend","--workspace",str(workspace),"--init"],
                   cwd=repo,check=True,capture_output=True)
    first,_,client=_boot_with_drained_logs(workspace)
    try:
        task,(ctx,path,attempt)=start_packaged(client)
        png=_synthetic_png(5,4,(20,50,70))
        asset=_import_asset(SimpleNamespace(client=client),ctx["design_project_id"],png,"dieline-preview")["asset"]
        raster={k:asset[k] for k in ("id","version_id","sha256")}
        print_pdf=tmp_path/"print.pdf"; cut_pdf=tmp_path/"dieline.pdf"
        write_pdf(print_pdf);write_pdf(cut_pdf, 1024)
        printed, cutting=print_pdf.read_bytes(),cut_pdf.read_bytes()
        printing,_=register(client,path+"/print-upload-staging",attempt,printed)
        dieline, staged=register(client,path+"/dieline-upload-staging",attempt,cutting)
        doc=_design_result_document(ctx,"return-with-two-pdfs",returnedAsset=raster)
        base={"data_origin":"test","result":doc}
        code, rejected=client.post(path+"/results",{**base,"print_export_ref":dieline,"dieline_ref":printing})
        assert (code,rejected["error"])==(400,"PRINT_EXPORT_REF_INVALID")
        code, rejected=client.post(path+"/results",{**base,"print_export_ref":printing,"dieline_ref":printing})
        assert (code,rejected["error"])==(409,"DIELINE_MUST_DIFFER_FROM_PRINT_EXPORT")
        status, result=client.post(path+"/results",{**base,"print_export_ref":printing,"dieline_ref":dieline})
        assert status==201,result
        old=result["result"]
        v1="/api/v1/results/"+old["result_id"]
        roles=client.get(v1+"?view=attachments")[1]["roles"]
        assert roles["dieline"]["editability_validation"]=="NOT_RUN"
        assert roles["dieline"]["asset"]["role"]=="dieline_template"
        assert roles["exchange"]["asset"]["role"]=="print_export"
        assert roles["preview"]["state"]=="AVAILABLE"
        technical=client.post(v1+"/verifications",{"axis":"technical"})[1]
        assert technical["outcome"]=="BLOCKED"
        by_role={r["name"]:r["state"] for r in technical["checks"]["handoff_contract"]["roles"]}
        assert by_role["die-cut-template"]=="BYTES_VERIFIED_EDITABILITY_NOT_RUN" and by_role["handoff-package"]=="NOT_IMPLEMENTED"
        status, changes=client.post(v1+"/verifications",{"axis":"professional","professional_verdict":"REQUEST_CHANGES",
                                                        "statement":"Synthetic second version without attached dieline"})
        assert status==201,changes
    finally:
        _stop(first)
    second,_,client=_boot_with_drained_logs(workspace)
    try:
        next_ctx,next_path,_=prepare(client,task,"dieline-v2",changes["verification_id"])
        next_body={"data_origin":"test","result":_design_result_document(next_ctx,"no-inherited-pdf",returnedAsset=raster)}
        assert client.post(next_path+"/results",{**next_body,"dieline_ref":dieline})[0]==404
        status,new=client.post(next_path+"/results",next_body)
        assert status==201,new
        v2="/api/v1/results/"+new["result"]["result_id"]
        assert client.get(v2+"?view=dieline")[0]==404 and client.get(v2+"?view=exchange")[0]==404
    finally:
        _stop(second)
    third,_,client=_boot_with_drained_logs(workspace)
    try:
        assert len({first.pid,second.pid,third.pid})==3
        assert client.get(v1+"?view=dieline")[1]["asset"]["sha256"]==dieline["sha256"]
        assert client.get(v1+"?view=exchange")[1]["asset"]["sha256"]==printing["sha256"]
        assert client.get(v1)[1]["content_sha256"]==old["content_sha256"]
        assert base64.b64decode(client.get(v1+"?view=preview")[1]["content_base64"])==png
        for endpoint,contents in [("dieline-content",cutting),("print-export-content",printed)]:
            url=f"http://127.0.0.1:{client.port}{v1}/{endpoint}"
            with urlopen(Request(url,headers={"Authorization":"Bearer "+client.token}),timeout=8) as stream:
                assert stream.headers["Content-Type"] == "application/octet-stream"
                assert stream.read()==contents
        with sqlite3.connect(workspace/".project-local/ai-work-lab/unified.sqlite3") as conn:
            conn.execute("UPDATE dieline_upload_chunk SET body=zeroblob(size) WHERE upload_id=?",(staged["upload_id"],))
        assert client.get(v1+"?view=dieline")[0]==409
        assert client.get(v1+"?view=exchange")[0]==200
    finally:
        _stop(third)
