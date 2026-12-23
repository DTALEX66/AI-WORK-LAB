"""Opt-in packaging requirements, not editable or printable host qualification."""
import hashlib
import json
import sqlite3
from pathlib import Path
from types import SimpleNamespace
import shutil
import subprocess
import sys

import pytest

from backend.core.binding import canonical_digest
from design_lab import packaging_contract as policy
from tests.unified.test_native_upload_stage import _boot_with_drained_logs, _put, _stop
from tests.unified.test_print_export import _start, write_pdf
from tests.unified.test_v04_design_loop import (_design_result_document, _fixture_approval,
                                               _import_asset, _synthetic_png)
from tests.unified.test_v04_psd_return import fixture, packet, psd


def test_authority_strict_snapshot_never_follows_changed_source(tmp_path):
    path = tmp_path/policy.PACK_ROOT_REL/"packaging-design"
    path.mkdir(parents=True)
    authoritative = policy.packaged_root()/policy.PACK_ROOT_REL/"packaging-design"
    for name in ("manifest.json", "handoff-contract.json"):
        shutil.copyfile(authoritative/name, path/name)
    pinned = policy.snapshot(policy.REF, root=tmp_path)
    (path/"handoff-contract.json").write_bytes((path/"handoff-contract.json").read_bytes() + b" ")
    with pytest.raises(policy.ContractError, match="HANDOFF_CONTRACT_BYTES_UNVERIFIED"):
        policy.snapshot(policy.REF, root=tmp_path)
    assert policy.read_snapshot(pinned)["version"] == "1.0.0"
    with pytest.raises(policy.ContractError, match="HANDOFF_CONTRACT_SNAPSHOT_UNVERIFIED"):
        policy.read_snapshot({**pinned, "content": pinned["content"] + " "})


def test_selected_contract_is_fixed_after_real_cold_restart_and_blocks_false_pass(tmp_path):
    repo = Path(__file__).resolve().parents[2]
    workspace = tmp_path/"workspace"
    subprocess.run([sys.executable,"-B","-m","backend","--workspace",str(workspace),"--init"],
                   cwd=repo,check=True,capture_output=True)

    p1, _, c = _boot_with_drained_logs(workspace)
    try:
        service = SimpleNamespace(client=c)
        _, legacy_path, legacy_attempt = fixture(service, "without-packaging-contract")
        code, legacy = c.get("/api/v1/tasks/"+legacy_attempt["task_id"])
        assert code == 200 and "handoff_contract_ref" not in legacy["acceptance"]
        assert "handoff_contract" not in c.get("/api/v1/tasks/"+legacy_attempt["task_id"]+"/completion")[1]
        code, directory = c.get("/api/domains")
        offer = directory["packagingHandoffContract"]
        assert code==200 and offer["state"]=="AVAILABLE" and offer["ref"]==policy.REF
        assert all(r["required"] for r in offer["deliverables"])
        old_attempt = c.get(legacy_path)[1]
        submitted = {"project_id": legacy["project_id"], "kind":"design", "title":"explicit packaging",
                     "input_refs":legacy["input_refs"], "acceptance":{
                         "data_origin":"test","professional_required":True,"returned_asset_required":True}}
        def select(ref, **extra):
            return c.post("/api/v1/tasks", {**submitted,"acceptance":{
                **submitted["acceptance"],"handoff_contract_ref":ref,**extra}})
        for ref in ({**offer["ref"],"sha256":"sha256:"+"0"*64}, {**offer["ref"],"contract_version":"next"}):
            assert select(ref) == (409,{"error":"HANDOFF_CONTRACT_REF_UNKNOWN"})
        assert select(offer["ref"],handoff_contract_snapshot={"forged":True})[0]==400
        code, task = select(offer["ref"])
        assert code==201,task
        task_path = "/api/v1/tasks/"+task["task_id"]
        snapshot = task["acceptance"]["handoff_contract_snapshot"]
        assert snapshot["ref"] == policy.REF and policy.read_snapshot(snapshot)["id"] == policy.REF["contract_id"]
        reports = c.get(task_path+"/completion")[1]["handoff_contract"]
        assert not reports["ready"] and len(reports["roles"])==4
        code, attempt = c.post(task_path+"/attempts",{"idempotency_key":"packaging-initial"})
        assert code==201,attempt
        path = "/api/v1/attempts/"+attempt["attempt_id"]
        code, pack = c.post(path+"/pack",{})
        assert code==201,pack
        assert pack["pack_ref"]["handoff_contract_snapshot"] == snapshot
        assert pack["pack_ref"]["binding"]["acceptanceRefDigest"] == canonical_digest(task["acceptance"])
        revision = pack["pack_ref"]["plan_revision"]
        version = f"plan-r{revision}"
        code, handoff = c.post(path+"/handoff-declarations",{"claim":"userDeclaredHandoff",
                           "actor":"user","target_version":version,"channel":"manual-file"})
        assert code==200,handoff
        assert c.get(legacy_path)==(200,old_attempt)
    finally:
        _stop(p1)

    p2, _, c = _boot_with_drained_logs(workspace)
    try:
        assert p1.pid != p2.pid
        assert c.get(task_path)[1]["acceptance"]["handoff_contract_snapshot"]==snapshot
        assert c.get(path)[1]["pack_ref"]["handoff_contract_snapshot"]==snapshot
        saved = c.get(path)[1]
        design_id=pack["pack_ref"]["design_project_id"]
        asset = _import_asset(SimpleNamespace(client=c),design_id,_synthetic_png(4,5,(10,30,50)),"packing-preview")["asset"]
        raster = {key:asset[key] for key in ("id","version_id","sha256")}
        ctx={"attempt_id":attempt["attempt_id"],"design_project_id":design_id,"plan_id":pack["pack_ref"]["plan_id"],
             "revision":revision,"target_version":version,"handoff":handoff}
        native=c.post(path+"/attachments/editable-original",packet(saved,psd()))
        assert native[0]==201,native
        local_pdf=tmp_path/"print.pdf"
        write_pdf(local_pdf)
        data=local_pdf.read_bytes()
        root=path+"/print-upload-staging"
        code,stage=_start(c,root,saved,len(data),"sha256:"+hashlib.sha256(data).hexdigest())
        assert code==201,stage
        url=root+"/"+stage["upload_id"]
        assert _put(c,url,0,data)[0]==200
        code,pdf=c.post(url+"/seal",{"confirmed":True})
        assert code==201,pdf
        ref=lambda artifact:{k:artifact["artifact"][k] for k in ("id","sha256")}
        code, reply = c.post(path+"/results",{"data_origin":"test","editable_original_ref":ref(native[1]),
                           "print_export_ref":ref(pdf),"result":_design_result_document(ctx,"partial-print",returnedAsset=raster)})
        assert code == 201,reply
        result=reply["result"]
        endpoint="/api/v1/results/"+result["result_id"]+"/verifications"
        code, check=c.post(endpoint,{"axis":"technical"})
        assert code==201 and check["outcome"]=="BLOCKED",check
        projection=check["checks"]["handoff_contract"]
        assert [(r["name"],r["state"]) for r in projection["roles"]]==[
            ("source-editable","BYTES_VERIFIED"),("die-cut-template","MISSING"),
            ("export-print","BYTES_VERIFIED_PDF_X_NOT_RUN"),("handoff-package","NOT_IMPLEMENTED")]
        response=c.get(task_path+"/completion")[1]
        assert not response["supported"] and response["handoff_contract"]==projection
        assert response["lifecycle"]!="COMPLETED"
        signed=_fixture_approval(SimpleNamespace(local_root=workspace/".project-local/ai-work-lab"),
                                 result["result_id"], result["content_sha256"])
        before=c.get("/api/v1/results/"+result["result_id"])
        assert c.post(endpoint,{"axis":"professional","professional_verdict":"PASS","approval_ref":signed})==(
            409,{"error":"HANDOFF_CONTRACT_INCOMPLETE"})
        assert c.get("/api/v1/results/"+result["result_id"])==before
        # Damaged persisted copies are not repaired from the live directory.
        # Retain the old result and exact pack so a mismatch remains observable.
        tampered = dict(new_acceptance := c.get(task_path)[1]["acceptance"])
        tampered["handoff_contract_snapshot"] = {**new_acceptance["handoff_contract_snapshot"],
                                                  "content": snapshot["content"] + "\n"}
        database = workspace/".project-local/ai-work-lab/unified.sqlite3"
        with sqlite3.connect(database) as conn:
            conn.execute("UPDATE tasks SET acceptance=? WHERE task_id=?",
                         (json.dumps(tampered,ensure_ascii=False),task["task_id"]))
        report = c.get(task_path+"/completion")[1]
        assert report["handoff_contract"]["state"]=="UNVERIFIABLE" and not report["supported"]
        assert c.get(path)[1]["pack_ref"]["handoff_contract_snapshot"]==snapshot
        assert c.get("/api/v1/results/"+result["result_id"])==before
    finally:
        _stop(p2)
