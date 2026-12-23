# SPDX-License-Identifier: MIT
"""Trusted local grant decisions on real stores; no external execution."""
import json

from backend.core import work_surfaces
from domains.work.control import control_service
from domains.work.workflow_core import repair_state
from tests.conftest import seed_issue


def _write(path, specs):
    path.write_text(json.dumps({"grants": specs}), encoding="utf-8")


def test_control_and_repair_match_instants_and_refuse_ambiguous_grants(
        server, monkeypatch):
    plane = work_surfaces.control_plane(server.api)
    path = server.local_root / control_service.TRUSTED_GRANTS_PATH
    expected_scope = "work-unit:scope-test"
    moment = "2026-12-23T03:00:00.250000Z"
    _write(path, [
        {"grant_id": "legacy-missing", "scope": expected_scope},
        {"grant_id": "legacy-null", "scope": expected_scope, "expires_at": None},
        {"grant_id": "future-z", "scope": expected_scope,
         "expires_at": "2026-12-23T03:00:00.250001Z"},
        {"grant_id": "future-offset", "scope": expected_scope,
         "expires_at": "2026-12-23T01:00:00.250001-02:00"},
        {"grant_id": "past-offset", "scope": "*",
         "expires_at": "2026-12-23T04:00:00+02:00"},
        {"grant_id": "equal", "scope": "*",
         "expires_at": "2026-12-23T03:00:00.250000+00:00"},
        {"grant_id": "impossible-date", "scope": "*", "expires_at": "2099-02-30T00:00:00Z"},
        {"grant_id": "naive-time", "scope": "*", "expires_at": "2099-01-01T00:00:00"},
        {"grant_id": "not-a-date", "scope": "*", "expires_at": "NOT_AN_INSTANT"},
        {"grant_id": "blank", "scope": "*", "expires_at": "   "},
        {"grant_id": "number", "scope": "*", "expires_at": 123},
        {"grant_id": "object", "scope": "*", "expires_at": {"at": "2099-01-01T00:00:00Z"}},
        {"grant_id": 34, "scope": "*"},
        {"grant_id": "bool-scope", "scope": True},
        {"grant_id": "dupe", "scope": expected_scope},
        {"grant_id": "dupe", "scope": "*"},
        {"grant_id": "dupe-bad-expiry", "scope": expected_scope},
        {"grant_id": "dupe-bad-expiry", "scope": "*", "expires_at": []},
    ])
    monkeypatch.setattr(control_service, "_now", lambda: moment)
    from_control, control_state = plane._trusted_grants()
    from_repair, repair = repair_state.load_grants(path, now=moment)
    assert from_control == from_repair == {name: expected_scope for name in (
        "legacy-missing", "legacy-null", "future-z", "future-offset")}
    assert control_state["expired"] == repair["expired"] == 2
    assert control_state["malformed"] == repair["malformed"] == 12


def test_invalid_grant_cannot_materialize_and_valid_grant_cannot_dispatch(server):
    # Call the real ControlPlane, not the unified HTTP envelope (that envelope
    # currently refuses the nonempty operation body before reaching the plane).
    plane = work_surfaces.control_plane(server.api)
    path = server.local_root / control_service.TRUSTED_GRANTS_PATH
    task_id = "WU-REJ"
    grant = {"grant_id": "fixture-grant", "scope": "work-unit:" + task_id}
    candidate = {"planningSoftware": "web-gpt", "workUnitId": task_id, "taskRevision": 1,
                 "baseline": {"commit": "0" * 40}, "contextRef": "capsule-grant-fixture",
                 "contextDigest": "d" * 64, "changes": [{"path": "docs/fixture.md", "op": "edit"}],
                 "verification": ["check the fixture"], "authorizationRef": grant["grant_id"]}
    request = {
        "schema_version": "worklab/control-operation/v1", "operation": "work-unit.materialize",
        "project_id": "grant-boundary-fixture", "task_id": task_id,
        "revision": 1, "attempt": 1, "scope": {"boundaries": ["docs/"], "granted_by": "owner-probe"},
        "expected_version": None, "idempotency_key": "grant-materialize-key", "actor": "probe",
        "requested_at": "2026-12-22T17:50:00Z", "payload": {"candidate": candidate},
    }
    for invalid in ([dict(grant, expires_at="not-a-valid-instant")],
                    [dict(grant, expires_at=False)],
                    [grant, grant],
                    [dict(grant, expires_at="2000-01-01T00:00:00Z")]):
        _write(path, invalid)
        refused = plane.execute(request)
        assert (refused["status"], refused["reason_code"], refused["receipt"]) == (
            "REFUSED", "CANDIDATE_NOT_AUTHORIZED", None), refused
        assert not plane.receipts_for(task_id)
        assert not any(row["task_id"] == task_id for row in plane.store.list_tasks())
    _write(path, [dict(grant, scope="work-unit:wrong-task")])
    refused = plane.execute(request)
    assert (refused["status"], refused["reason_code"]) == ("REFUSED", "GRANT_SCOPE_MISMATCH")
    _write(path, [dict(grant, expires_at="2099-12-31T23:59:59.000001+00:00")])
    allowed = plane.execute(request)
    assert (allowed["status"], allowed["reason_code"]) == (
        "ACCEPTED", "CANDIDATE_MATERIALIZED"), allowed
    assert allowed["receipt"]["kind"] == "WORK_UNIT_QUEUED"
    assert allowed["readback"]["planExecuted"] is False
    assert len(plane.receipts_for(task_id)) == 1
    [saved] = [row for row in plane.store.list_tasks() if row["task_id"] == task_id]
    assert saved["status"] == "QUEUED"
    _write(path, [])
    assert plane.execute(request)["reason_code"] == "CANDIDATE_NOT_AUTHORIZED"
    assert len(plane.receipts_for(task_id)) == 1
    excluded = plane.execute(dict(request, operation="work-unit.dispatch"))
    assert (excluded["status"], excluded["reason_code"], excluded["receipt"]) == (
        "NOT_IMPLEMENTED", "EXECUTOR_NOT_IMPLEMENTED", None), excluded


def test_bad_or_ambiguous_expiry_cannot_keep_manual_handoff_active(server, work_project):
    seed_issue(server.work.store, name="grant-decimal-fixture")
    status, task = server.client.post("/api/v1/tasks", {
        "project_id": work_project["project_id"], "kind": "work", "title": "Grant expiry fixture",
        "input_refs": [{"kind": "work_project", "project_id": work_project["project_id"]}]})
    assert status == 201, task
    status, attempt = server.client.post(f"/api/v1/tasks/{task['task_id']}/attempts",
                                         {"idempotency_key": "grant-expiry-shape"})
    assert status == 201, attempt
    base = f"/api/v1/attempts/{attempt['attempt_id']}"
    status, created = server.client.post(base + "/pack", {})
    assert status == 201, created
    pack_id = created["pack"]["packId"]
    path = server.local_root / "trusted-grants.json"
    grant = {"grant_id": "fixture-ref", "scope": f"work-unit:{pack_id}"}
    _write(path, [dict(grant, expires_at=None)])
    status, approval = server.client.post(base + "/approval", {
        "authorization_ref": grant["grant_id"], "expected_version": 1})
    assert status == 200, approval

    def declare():
        return server.client.post(base + "/handoff-declarations", {
            "claim": "copiedByUser", "target_version": "fixture-v1",
            "actor": "user", "expected_version": 2})

    for invalid in ([dict(grant, expires_at=123)], [grant, grant],
                    [dict(grant, expires_at="unknown")], [],
                    [dict(grant, scope="work-unit:other-pack")]):
        _write(path, invalid)
        status, refused = declare()
        assert (status, refused.get("error")) == (
            409, "WORK_HANDOFF_AUTHORIZATION_UNAVAILABLE"), refused
        row = server.work.read_record(pack_id)
        assert row["version"] == 2
        assert row["payload"]["handoffRecord"]["copiedByUser"]["declared"] is False
        status, projected = server.client.get(base + "?view=manual-pack")
        assert (status, projected["authorization_state"]) == (200, "UNAVAILABLE")
        assert grant["grant_id"] not in json.dumps(projected)

    _write(path, [dict(grant, expires_at="2099-12-31T23:59:59Z")])
    assert declare()[0] == 200
    assert server.work.read_record(pack_id)["version"] == 3
