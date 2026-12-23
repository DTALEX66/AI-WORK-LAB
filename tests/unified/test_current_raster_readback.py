# SPDX-License-Identifier: MIT
"""Fixed raster evidence: source readback is not historical professional acceptance."""
import io
import base64
import json
import pytest
from pathlib import Path
from PIL import Image
from design_lab.image_assets import ImageAssets
from tests.unified.test_v04_design_loop import (
    _handed_off_attempt, _design_result_document, _import_asset, _publish_next_version,
    _artifact_row, _synthetic_png, _fixture_approval,
)


@pytest.mark.parametrize("fmt", ["PNG", "JPEG"])
def test_current_fixed_raster_readback_and_recovery(server, fmt):
    ctx = _handed_off_attempt(server, "raster-current-" + fmt)
    project = ctx["design_project_id"]
    buf = io.BytesIO()
    Image.new("RGB", (5, 4), (80, 90, 110)).save(buf, format=fmt)
    pixels = buf.getvalue()
    asset = _import_asset(server, project, pixels, "raster-v1-" + fmt)["asset"]
    ref = {k: asset[k] for k in ("id", "version_id", "sha256")}
    path = f"/api/v1/attempts/{ctx['attempt_id']}"
    status, imported = server.client.post(path + "/results", {
        "result": _design_result_document(ctx, "raster-current", returnedAsset=ref),
        "data_origin": "test"})
    assert status == 201, imported
    rid, tid = imported["result"]["result_id"], imported["result"]["task_id"]
    route, completion = "/api/v1/results/" + rid, "/api/v1/tasks/" + tid + "/completion"
    status, tech = server.client.post(route + "/verifications", {"axis": "technical"})
    assert status == 201 and tech["outcome"] == "PASS" and tech["data_origin"] == "test"
    approval = _fixture_approval(server, rid, imported["result"]["content_sha256"])
    status, pro = server.client.post(route + "/verifications", {
        "axis": "professional", "professional_verdict": "PASS", "approval_ref": approval})
    assert status == 201 and pro["outcome"] == "PASS" and pro["data_origin"] == "test"
    assert pro["task_lifecycle_after"] == "COMPLETED"
    db = server.unified
    original = db.get_result(rid)
    old_tech = db.get_verification(tech["verification_id"])
    old_pro = db.get_verification(pro["verification_id"])
    ledger = server.local_root / "human-approvals.json"
    ledger_before = ledger.read_bytes()
    _publish_next_version(server, project, asset["id"], kind="raster",
                          data=_synthetic_png(6, 4, (10, 80, 90)),
                          idempotency_key="raster-v2-" + fmt, artifact_name="reference.png", scope="image-import")
    image = ImageAssets(server.design_service)
    latest, latest_bytes = image.verified_asset(project, asset["id"])
    assert latest["version_id"] != ref["version_id"] and latest_bytes != pixels
    fixed_path = Path(_artifact_row(server.design_service, asset["id"], asset["version_id"])[2])
    assert fixed_path.is_relative_to(server.workspace) and fixed_path.read_bytes() == pixels
    assert server.client.get(completion)[1]["supported"] is True
    digest_metadata = image.verified_asset_digest(project, asset["id"], asset["version_id"])
    assert digest_metadata == {k:asset[k] for k in ("id", "version_id", "sha256", "byte_size", "rights")}
    observed = []
    try:
        for mode in ("corrupt", "missing", "restore"):
            if mode == "corrupt":
                fixed_path.write_bytes(b"!" * len(pixels))
            elif mode == "missing":
                fixed_path.unlink()
            else:
                fixed_path.write_bytes(pixels)
            before = db.conn.total_changes
            rc, body = server.client.get(route + "?view=original")
            status, support = server.client.get(completion)
            assert status == 200
            observed.append((mode, rc, support["supported"], support["historical_fact"],
                             support["chain"].get("returned_raster_validity")))
            print(observed[-1])
            if mode != "restore":
                refused, reason = server.client.post(route + "/verifications", {
                    "axis": "professional", "professional_verdict": "PASS", "approval_ref": approval})
                assert refused == 422 and reason["error"] == "RETURNED_ASSET_UNREADABLE"
            assert db.conn.total_changes == before
            assert image.verified_asset(project, asset["id"])[1] == latest_bytes
            assert db.get_result(rid) == original
            assert db.get_verification(old_tech["verification_id"]) == old_tech
            assert db.get_verification(old_pro["verification_id"]) == old_pro
            assert db.get_task(tid)["lifecycle"] == "COMPLETED" and ledger.read_bytes() == ledger_before
            if mode == "restore":
                assert base64.b64decode(body["content_base64"]) == pixels
    finally:
        fixed_path.write_bytes(pixels)
    # Inject a damaged reference into the isolated DB, never through product APIs.
    raw_text = db.conn.execute("SELECT raw FROM results WHERE result_id=?", (rid,)).fetchone()[0]
    wrong = json.loads(raw_text)
    wrong["returnedAsset"] = {k: latest[k] for k in ("id", "version_id", "sha256")}
    try:
        db.conn.execute("UPDATE results SET raw=? WHERE result_id=?", (json.dumps(wrong), rid))
        db.conn.commit()
        before = db.conn.total_changes
        original_status, original_body = server.client.get(route + "?view=original")
        preview_status, _ = server.client.get(route + "?view=preview")
        attachments_status, attachments = server.client.get(route + "?view=attachments")
        completion_status, support = server.client.get(completion)
        assert attachments_status == completion_status == 200
        replacement = (original_status, preview_status, attachments["roles"]["preview"]["state"],
                       support["supported"], support["historical_fact"])
        print("replacement", replacement)
        assert db.conn.total_changes == before
        assert db.get_verification(old_pro["verification_id"]) == old_pro
        if original_status == 200:
            assert base64.b64decode(original_body["content_base64"]) == latest_bytes
    finally:
        db.conn.execute("UPDATE results SET raw=? WHERE result_id=?", (raw_text, rid))
        db.conn.commit()
    assert replacement == (422, 422, "UNREADABLE", False, True)
    assert server.client.get(completion)[1]["supported"] is True
    assert observed == [("corrupt", 422, False, True, "UNVERIFIABLE"),
                        ("missing", 422, False, True, "UNVERIFIABLE"),
                        ("restore", 200, True, True, "CURRENT")]
