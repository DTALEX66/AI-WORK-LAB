"""Real CLI process restart, synthetic prompt, knowledge and opaque original only.

Neither local candidate approval nor an XCF header proves an external execution
or professional host acceptance.
"""
from __future__ import annotations

import base64
import hashlib
import secrets
from types import SimpleNamespace

from tests.unified.test_v17_process_restart import _boot, _stop, _cli, _first_json
from tests.unified.test_v04_design_loop import (
    _design_project, _brief, _direction, _compose, _envelope, _review,
    _candidate_route, _candidate_body, _read_back, _assert_never_sent,
    _design_result_document,
)
from tests.unified.test_v06_knowledge import _entry


def test_resources_and_revocations_survive_process_restart(tmp_path):
    workspace = tmp_path / "resources"
    initialized = _first_json(_cli("--init", "--workspace", str(workspace)))
    assert initialized["status"] == "WORKSPACE_INITIALIZED", initialized
    token = secrets.token_hex(32)
    first, _, client = _boot(workspace, token)
    first_pid = first.pid
    try:
        server = SimpleNamespace(client=client)
        project_id = _design_project(server, "Synthetic resource history")
        brief = _brief(server, project_id, "Synthetic design brief", ["Preserve content"], "restart-brief")
        direction = _direction(server, project_id, brief["brief_id"], "Synthetic direction", "restart-dir")
        code, prompt = _compose(server, project_id, brief["brief_id"], direction_id=direction["direction_id"])
        assert code == 201, prompt
        pid = prompt["document"]["composition_id"]
        assert prompt["document"]["model"]["executed"] is False
        assert _review(server, project_id, pid, reviewer_kind="agent")[0] == 400
        assert _review(server, project_id, pid)[0] == 201
        prompt_rows = _envelope(server, project_id)
        assert prompt_rows["accepted_count"] == 1 and prompt_rows["result_count"] == 1
        assert prompt_rows["results"][0]["executed"] is False

        entry_route = "/api/knowledge-entries"
        body = _entry(entry_type="PROMPT", title="合成提示词 V1", body="固定第一版内容")
        code, created = client.post(entry_route, body)
        assert code == 201, created
        eid = created["entry"]["knowledge_entry_id"]
        entry_route += "/" + eid
        code, old = client.get(entry_route)
        assert code == 200, old
        revision = dict(body, title="合成提示词 V2", body="固定第二版内容", expected_revision=1)
        revision.pop("supersedes")
        code, revised = client.post(entry_route + "/revisions", revision)
        assert code == 201, revised
        code, conflict = client.post(entry_route + "/revisions", revision)
        assert code == 409, conflict
        code, detail = client.get(entry_route)
        assert code == 200, detail
        assert [r["revision"] for r in detail["revisions"]] == [1, 2]
        assert detail["revisions"][0]["content_sha256"] == old["revisions"][0]["content_sha256"]
        assert detail["revisions"][1]["content_sha256"] != detail["revisions"][0]["content_sha256"]

        route = _candidate_route(project_id)
        cid = "synthetic-restart"
        assert client.post(route, _candidate_body(cid))[0] == 201
        assert client.get(route + "/" + cid + "/export")[0] == 409
        review = {"decision": "APPROVE", "reviewer_id": "synthetic fixture", "reviewer_kind": "human",
                  "reviewed_at": "2026-09-13T00:00:00Z", "note": None, "reason": None}
        assert client.post(route + "/" + cid + "/review", review)[0] == 200
        code, export = client.get(route + "/" + cid + "/export")
        assert code == 200 and export["outbound"]["sent_count"] == 0, export
        revoke = {"reason": "synthetic revoke", "revoked_by": "synthetic fixture",
                  "revoked_at": "2026-09-14T00:00:00Z"}
        code, receipt = client.post(route + "/" + cid + "/revoke", revoke)
        assert code == 200, receipt
        assert client.get(route + "/" + cid + "/export")[0] == 409
        candidates = _read_back(server, project_id)
        _assert_never_sent(candidates, where="revoked before restart")
        assert candidates["revoked_count"] == 1

        # Opaque XCF artifact, not a real GIMP file or a GIMP pass. Use only HTTP
        # to create design plan, pack and handoff in this separate process.
        code, project = client.post("/api/v1/projects", {"name":"Synthetic XCF restart","source":"design","data_origin":"test"})
        assert code == 201, project
        dp = project["root_path"]
        code, plan = client.post(f"/api/projects/{dp}/assistance-plans", {
            "objective":"Synthetic native original", "output_type":"STORYBOARD", "created_by":"user",
            "neutral_creative":"", "brand_constraints":[], "role_constraints":[],
            "lens":"", "sound":"", "references":[], "external_steps":[], "known_gaps":[], "limits":[]})
        assert code == 201, plan
        plan_id=plan["plan"]["plan_id"]
        code, task = client.post("/api/v1/tasks", {"project_id":project["project_id"],"kind":"design","title":"Synthetic native return",
            "input_refs":[{"kind":"design_plan_ref","design_project_id":dp,"plan_id":plan_id},
                          {"kind":"target_profile_ref","profile_key":"minimax-h3--api--video-reference","entry_mode":"MANUAL_COPY"}],
            "acceptance":{"professional_required":True,"delivery":"Synthetic output","data_origin":"test"}})
        assert code == 201, task
        code, attempt = client.post(f"/api/v1/tasks/{task['task_id']}/attempts", {"idempotency_key":"restart-native"})
        assert code == 201, attempt
        path="/api/v1/attempts/"+attempt["attempt_id"]
        code, pack=client.post(path+"/pack",{})
        assert code == 201, pack
        plan_revision=pack["pack_ref"]["plan_revision"]
        target_version="plan-r"+str(plan_revision)
        code,handoff=client.post(path+"/handoff-declarations",{"claim":"userDeclaredHandoff","target_version":target_version,
            "claimed_recipient":"synthetic manual copy","actor":"user"})
        assert code == 200,handoff
        code,initial=client.get(path)
        assert code==200,initial
        content=b"gimp xcf v022\0synthetic immutable opaque bytes"
        digest="sha256:"+hashlib.sha256(content).hexdigest()
        code,registered=client.post(path+"/attachments/editable-original",{"confirmed":True,"file_format":"xcf",
            "binding_sha256":initial["binding_sha256"],"content_base64":base64.b64encode(content).decode(),"expected_sha256":digest})
        assert code==201,registered
        ref={"id":registered["artifact"]["id"],"sha256":digest}
        ctx={"design_project_id":dp,"plan_id":plan_id,"revision":plan_revision,"target_version":target_version,"handoff":handoff}
        code,returned=client.post(path+"/results",{"result":_design_result_document(ctx,"restart-opaque"),"data_origin":"test","editable_original_ref":ref})
        assert code==201,returned
        result_route="/api/v1/results/"+returned["result"]["result_id"]
        code, original=client.get(result_route+"?view=editable-original")
        assert code==200 and base64.b64decode(original["content_base64"])==content,original
        assert original["host_validation"]=="NOT_RUN"
    finally:
        _stop(first)
    second, _, client = _boot(workspace, token)
    try:
        assert second.pid != first_pid
        server=SimpleNamespace(client=client)
        assert _envelope(server, project_id)==prompt_rows
        code,replayed=_compose(server,project_id,brief["brief_id"],direction_id=direction["direction_id"])
        assert code==201 and replayed==prompt
        assert _envelope(server,project_id)==prompt_rows
        assert client.get(entry_route)==(200,detail)
        assert client.get(route+"/"+cid+"/export")[0]==409
        assert _read_back(server,project_id)==candidates
        assert client.post(route+"/"+cid+"/revoke",revoke)==(200,receipt)
        assert client.post(route+"/"+cid+"/revoke",{**revoke,"reason":"another reason"})[0]==409
        assert client.get(result_route+"?view=editable-original")== (200,original)
        assert client.get(result_route)==(200,returned["result"])
    finally:
        _stop(second)
