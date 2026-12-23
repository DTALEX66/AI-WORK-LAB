# SPDX-License-Identifier: MIT
"""Fault injection into the isolated persisted result, never through live data."""
import json
import pytest

from backend.core.unified_store import DIGEST_V1, DIGEST_V2, StoreError, result_digest
from tests.unified.test_v04_design_loop import (
    _handed_off_attempt, _design_result_document, _import_asset, _synthetic_png, _fixture_approval,
)


@pytest.mark.parametrize("raster", [False, True])
def test_fixed_result_digest_corruption_refuses_current_evidence(server, raster):
    ctx = _handed_off_attempt(server, "fixed-digest-" + str(raster))
    path = "/api/v1/attempts/" + ctx["attempt_id"]
    document = _design_result_document(ctx, "fixed-digest")
    if raster:
        asset = _import_asset(server, ctx["design_project_id"], _synthetic_png(4, 3, (10, 60, 100)), "optional-raster")["asset"]
        document["returnedAsset"] = {k: asset[k] for k in ("id", "version_id", "sha256")}
    status, imported = server.client.post(path + "/results", {"result": document, "data_origin": "test"})
    assert status == 201, imported
    result = imported["result"]
    rid, tid = result["result_id"], result["task_id"]
    route, completion = "/api/v1/results/" + rid, "/api/v1/tasks/" + tid + "/completion"
    status, tech = server.client.post(route + "/verifications", {"axis": "technical"})
    assert status == 201 and tech["outcome"] == "PASS"
    approval = _fixture_approval(server, rid, result["content_sha256"])
    pro_request = {"axis": "professional", "professional_verdict": "PASS", "approval_ref": approval}
    status, pro = server.client.post(route + "/verifications", pro_request)
    assert status == 201 and pro["task_lifecycle_after"] == "COMPLETED"
    assert server.client.get(completion)[1]["supported"]
    db = server.unified
    old_tech, old_pro = db.get_verification(tech["verification_id"]), db.get_verification(pro["verification_id"])
    before_text = db.conn.execute("SELECT raw FROM results WHERE result_id=?", (rid,)).fetchone()[0]
    invalid = json.loads(before_text)
    assert invalid.get("returnedAsset") if raster else "returnedAsset" not in invalid
    if raster:
        del invalid["returnedAsset"]
        assert not db.get_task(tid)["acceptance"].get("returned_asset_required")
    else:
        invalid["summary"] = "SYNTHETIC damaged actual value"
    assert result_digest(invalid, result["digest_vocabulary"]) != result["content_sha256"]
    try:
        db.conn.execute("UPDATE results SET raw=? WHERE result_id=?", (json.dumps(invalid), rid)); db.conn.commit()
        before = db.conn.total_changes
        rc, s = server.client.get(completion)
        direct = db.completion_support(tid)
        assert rc == 200 and s["historical_fact"] and direct["historical_fact"]
        code, attachments = server.client.get(route + "?view=attachments")
        oc, o = server.client.get(route + "?view=original")
        pc, p = server.client.get(route + "?view=preview")
        assert db.conn.total_changes == before
        direct_before = db.conn.total_changes
        with pytest.raises(StoreError, match="COMPLETION_UNSUPPORTED.*RESULT_FIXED_DIGEST_MISMATCH"):
            db.set_task_lifecycle(tid, "COMPLETED")
        assert db.conn.total_changes == direct_before
        report = db.integrity_report()
        assert any(row["kind"] == "COMPLETION_UNSUPPORTED" and row["id"] == tid for row in report["problems"])
        assert any(row["kind"] == "RESULT_DIGEST_MISMATCH" and row["id"] == rid for row in report["problems"])
        refusal, reply = server.client.post(route + "/verifications", pro_request)
        delta = db.conn.total_changes - before
        tcode, verdict = server.client.post(route + "/verifications", {"axis": "technical"})
        assert tcode == 201
        digest_error = "RETURNED_ASSET_BINDING_INVALID" if raster else "RESULT_FIXED_DIGEST_MISMATCH"
        observed = (s["supported"], direct["supported"], code, oc, pc, refusal,
                    verdict["outcome"], delta)
        print("observed", raster, observed, flush=True)
        assert observed == (False, False, 200 if raster else 422, 422, 422, 422, "FAIL", 0)
        assert s["chain"]["fixed_result_validity"] == "UNVERIFIABLE"
        assert any("RESULT_FIXED_DIGEST_MISMATCH" in str(x) for x in direct["problems"])
        assert o["error"] == p["error"] == reply["error"] == digest_error
        if raster:
            assert attachments["roles"]["preview"] == {"state":"UNREADABLE","reason":digest_error}
        else:
            assert attachments["error"] == digest_error
        assert verdict["current_validity"] == "UNVERIFIABLE"
        assert db.get_verification(old_tech["verification_id"]) == old_tech
        assert db.get_verification(old_pro["verification_id"]) == old_pro
    finally:
        db.conn.execute("UPDATE results SET raw=? WHERE result_id=?", (before_text, rid)); db.conn.commit()
    # Old failures are facts too: only a new explicit technical verification restores support.
    assert not server.client.get(completion)[1]["supported"]
    code, readback = server.client.post(route + "/verifications", {"axis":"technical"})
    assert code == 201 and readback["outcome"] == "PASS"
    assert server.client.get(completion)[1]["supported"]
    assert db.get_verification(old_tech["verification_id"]) == old_tech
    assert db.get_verification(old_pro["verification_id"]) == old_pro


def test_declared_digest_vocabularies_do_not_guess_unknown():
    from backend.core.unified_store import result_digest_matches
    raw = {"z":"雪","a":[1,True,{"ä":"ñ"}]}
    for vocab in (DIGEST_V1, DIGEST_V2):
        record = {"digest_vocabulary":vocab,"content_sha256":result_digest(raw,vocab),"raw":raw}
        assert result_digest_matches(record)
        assert not result_digest_matches({**record,"raw":{**raw,"z":"別"}})
        assert not result_digest_matches({**record,"digest_vocabulary":"future-unknown"})
        assert not result_digest_matches({**record,"digest_vocabulary":None})
