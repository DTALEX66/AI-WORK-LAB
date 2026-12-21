"""Opaque native-return bytes, not GIMP validation or professional evidence."""
import base64
import hashlib
from urllib.parse import urlencode

from tests.unified.test_v04_design_loop import _design_result_document, _handed_off_attempt


def test_xcf_registration_scope_and_exact_historical_read(server):
    ctx = _handed_off_attempt(server, "native-return")
    attempt_id = ctx["attempt_id"]
    path = f"/api/v1/attempts/{attempt_id}"
    status, attempt = server.client.get(path)
    assert status == 200
    route = path + "/attachments/editable-original"
    # Deliberately no claim that this synthetic byte sequence opens in GIMP.
    pixels = b"gimp xcf v022\0opaque synthetic bytes"
    digest = "sha256:" + hashlib.sha256(pixels).hexdigest()
    form = {"confirmed": True, "file_format": "xcf",
            "binding_sha256": attempt["binding_sha256"],
            "content_base64": base64.b64encode(pixels).decode(),
            "expected_sha256": digest}
    assert server.client.post(route, form, token=None)[0] == 401
    for patch, expected, reason in [
        ({"confirmed": False}, 422, "NATIVE_RETURN_REQUIRES_EXPLICIT_CONFIRMATION"),
        ({"binding_sha256": "0" * 64}, 409, "NATIVE_RETURN_BINDING_MISMATCH"),
        ({"file_format": "png"}, 415, "NATIVE_RETURN_FORMAT_UNSUPPORTED"),
        ({"expected_sha256": "sha256:" + "0" * 64}, 422, "NATIVE_RETURN_DIGEST_MISMATCH"),
        ({"content_base64": "?"}, 422, "NATIVE_RETURN_BASE64_INVALID"),
    ]:
        code, answer = server.client.post(route, {**form, **patch})
        assert (code, answer["error"]) == (expected, reason)
    status, ready = server.client.post(route, form)
    assert status == 201, ready
    assert ready["state"] == "REGISTERED_ARTIFACT_ONLY"
    artifact = ready["artifact"]
    assert artifact["sha256"] == digest and artifact["attempt_id"] == attempt_id
    assert artifact["task_id"] == attempt["task_id"]
    assert artifact["binding_sha256"] == attempt["binding_sha256"]
    assert artifact["original_validation"] == "HEADER_RECOGNIZED_BYTES_VERIFIED"
    assert server.client.post(route, form) == (200, ready)
    status, conflict = server.client.post(route, {**form,
        "content_base64": base64.b64encode(pixels + b"more").decode(),
        "expected_sha256": None})
    assert (status, conflict["error"]) == (409, "NATIVE_RETURN_SLOT_OCCUPIED")
    status, unchanged = server.client.get(path)
    assert status == 200 and unchanged == attempt
    ref = urlencode({"id": artifact["id"], "sha256": digest})
    assert server.client.get(route + "?" + ref, token=None)[0] == 401
    read_status, read = server.client.get(route + "?" + ref)
    assert read_status == 200 and base64.b64decode(read["content_base64"]) == pixels
    assert read["asset"] == artifact
    other = _handed_off_attempt(server, "native-other")
    status, wrong = server.client.get(f"/api/v1/attempts/{other['attempt_id']}/attachments/editable-original?" + ref)
    assert (status, wrong["error"]) == (404, "NATIVE_RETURN_NOT_FOUND")
    # The normal result write is independent; readback remains pinned even
    # after a result advances the attempt, and unchanged exact replay is safe.
    status, result = server.client.post(path + "/results", {
        "result": _design_result_document(ctx, "native-staged-only"), "data_origin": "test"})
    assert status == 201, result
    assert server.client.get(route + "?" + ref) == (200, read)
    assert server.client.post(route, form) == (200, ready)
    assert "editable_original_ref" not in result["result"]["binding"]


def test_xcf_reference_binds_to_atomic_result_and_not_a_host_pass(server):
    from backend.core.binding import canonical_digest

    ctx = _handed_off_attempt(server, "native-linked")
    path = f"/api/v1/attempts/{ctx['attempt_id']}"
    _, initial = server.client.get(path)
    content = b"gimp xcf v022\0synthetic opaque payload"
    sha256 = "sha256:" + hashlib.sha256(content).hexdigest()
    status, registration = server.client.post(path + "/attachments/editable-original", {
        "confirmed": True, "file_format": "xcf", "binding_sha256": initial["binding_sha256"],
        "content_base64": base64.b64encode(content).decode()})
    assert status == 201, registration
    ref = {"id": registration["artifact"]["id"], "sha256": sha256}
    raw = _design_result_document(ctx, "linked-opaque")
    packet = {"result": raw, "data_origin": "test", "editable_original_ref": ref}

    status, refusal = server.client.post(path + "/results", {
        **packet, "editable_original_ref": {**ref, "sha256": "sha256:" + "0" * 64}})
    assert (status, refusal["error"]) == (422, "NATIVE_RETURN_DIGEST_MISMATCH")
    status, refusal = server.client.post(path + "/results", {
        **packet, "result": {**raw, "returnedEditableOriginal": ref}})
    assert (status, refusal["error"]) == (422, "NATIVE_RETURN_RESULT_FIELD_RESERVED")
    assert server.client.get(path) == (200, initial)
    other = _handed_off_attempt(server, "native-linked-other")
    other_path = f"/api/v1/attempts/{other['attempt_id']}"
    status, refusal = server.client.post(other_path + "/results", {
        **packet, "result": _design_result_document(other, "linked-other")})
    assert (status, refusal["error"]) == (404, "NATIVE_RETURN_NOT_FOUND")
    status, accepted = server.client.post(path + "/results", packet)
    assert status == 201, accepted
    assert "automatic_technical" not in accepted
    result = accepted["result"]
    expected_raw = {**raw, "returnedEditableOriginal": ref}
    assert result["raw"] == expected_raw
    assert result["binding"]["editable_original_ref"] == ref
    assert result["content_sha256"] == canonical_digest(expected_raw) != canonical_digest(raw)
    route = "/api/v1/results/" + result["result_id"]
    status, roles = server.client.get(route + "?view=attachments")
    assert status == 200
    assert roles["roles"]["preview"] == {"state": "NOT_REGISTERED"}
    available = roles["roles"]["editable_original"]
    assert available["state"] == "AVAILABLE" and available["host_validation"] == "NOT_RUN"
    status, original = server.client.get(route + "?view=editable-original")
    assert status == 200 and base64.b64decode(original["content_base64"]) == content
    assert original["host_validation"] == "NOT_RUN"
    assert server.client.get(route + "?view=original")[0] == 404
    status, verdict = server.client.post(route + "/verifications", {"axis": "technical"})
    assert status == 201 and verdict["outcome"] == "BLOCKED"
    assert verdict["checks"]["editable_original_bytes_verified"] is True
    assert verdict["checks"]["editable_original_host_validation"] == "NOT_RUN"
    assert verdict["task_lifecycle_after"] != "COMPLETED"
    status, unapproved = server.client.post(route + "/verifications", {
        "axis": "professional", "professional_verdict": "PASS"})
    assert status == 409 and unapproved["error"].startswith("PROFESSIONAL_VERDICT_NEEDS_LOCAL_APPROVAL")


def test_missing_editable_original_appends_same_round_result_without_upgrading_preview(server):
    from backend.core.binding import canonical_digest
    from tests.unified.test_v04_design_loop import _import_asset, _synthetic_png

    ctx = _handed_off_attempt(server, "native-recovery")
    path = f"/api/v1/attempts/{ctx['attempt_id']}"
    png = _synthetic_png(5, 4, (20, 40, 80))
    asset = _import_asset(server, ctx["design_project_id"], png, "native-recovery-preview")["asset"]
    raster = {key: asset[key] for key in ("id", "version_id", "sha256")}
    raw = _design_result_document(ctx, "preview-only-v1", returnedAsset=raster)
    status, answer = server.client.post(path + "/results", {"result": raw, "data_origin": "test"})
    assert status == 201, answer
    v1 = answer["result"]
    v1_route = "/api/v1/results/" + v1["result_id"]
    assert server.client.get(v1_route + "?view=attachments")[1]["roles"]["editable_original"] == {
        "state": "NOT_REGISTERED"}
    assert server.client.get(v1_route + "?view=editable-original")[0] == 404
    attempt = answer["attempt"]
    xcf = b"gimp xcf v022\0opaque same-round recovery content"
    fields = {"binding_sha256": attempt["binding_sha256"], "confirmed": True,
              "file_format": "xcf", "content_base64": base64.b64encode(xcf).decode()}
    register = path + "/attachments/editable-original"
    status, error = server.client.post(register, fields)
    assert (status, error["error"]) == (409, "NATIVE_RETURN_STATE_CONFLICT")
    other = _handed_off_attempt(server, "native-recovery-other")
    other_path = f"/api/v1/attempts/{other['attempt_id']}"
    status, second = server.client.post(other_path + "/results", {
        "result": _design_result_document(other, "preview-other"), "data_origin": "test"})
    assert status == 201, second
    id_other = second["result"]["result_id"]
    status, error = server.client.post(register, {**fields, "amend_result_id": id_other})
    assert (status, error["error"]) == (409, "NATIVE_RETURN_AMENDMENT_BASE_STALE")
    status, stored = server.client.post(register, {**fields, "amend_result_id": v1["result_id"]})
    assert status == 201 and stored["state"] == "REGISTERED_ARTIFACT_ONLY"
    assert server.client.get(v1_route) == (200, v1)
    assert server.client.get(v1_route + "?view=editable-original")[0] == 404
    ref = {key: stored["artifact"][key] for key in ("id", "sha256")}
    amendment = {"amend_result_id": v1["result_id"], "editable_original_ref": ref}
    status, error = server.client.post(path + "/results", {**amendment, "result": raw})
    assert (status, error["error"]) == (400, "INVALID_PROJECT_FIELDS")
    status, error = server.client.post(path + "/results", {
        **amendment, "editable_original_ref": {**ref, "sha256": "sha256:" + "0" * 64}})
    assert (status, error["error"]) == (422, "NATIVE_RETURN_DIGEST_MISMATCH")
    # A staged file cannot bypass a real return-for-revision on its base result.
    other_attempt = second["attempt"]
    other_register = other_path + "/attachments/editable-original"
    other_fields = {**fields, "binding_sha256": other_attempt["binding_sha256"], "amend_result_id": id_other}
    status, staged_other = server.client.post(other_register, other_fields)
    assert status == 201, staged_other
    revision = {"axis": "professional", "professional_verdict": "REQUEST_CHANGES", "statement": "Keep the output version history."}
    assert server.client.post("/api/v1/results/" + id_other + "/verifications", revision)[0] == 201
    assert server.client.post(other_register, other_fields)[0] == 409
    other_ref = {key: staged_other["artifact"][key] for key in ("id", "sha256")}
    status, refused = server.client.post(other_path + "/results", {
        "amend_result_id": id_other, "editable_original_ref": other_ref})
    assert (status, refused["error"]) == (409, "NATIVE_RETURN_AMENDMENT_REVISION_REQUESTED")

    status, accepted = server.client.post(path + "/results", amendment)
    assert status == 201, accepted
    v2 = accepted["result"]
    assert v2["attempt_id"] == v1["attempt_id"] and v2["pack_id"] == v1["pack_id"]
    assert accepted["attempt"] == attempt
    assert v2["result_id"] != v1["result_id"] and v2["verifications"] == []
    status, refused = server.client.post(v1_route + "/verifications", revision)
    assert (status, refused["error"]) == (409, "REVIEW_SUBJECT_NOT_CURRENT")
    assert v2["raw"] == {**raw, "amendsResultId": v1["result_id"], "returnedEditableOriginal": ref}
    assert v2["binding"]["amends_result_id"] == v1["result_id"]
    assert v2["content_sha256"] == canonical_digest(v2["raw"]) != v1["content_sha256"]
    assert server.client.get(v1_route) == (200, v1)
    assert server.client.get(v1_route + "?view=editable-original")[0] == 404
    v2_route = "/api/v1/results/" + v2["result_id"]
    status, reply = server.client.get(v2_route + "?view=editable-original")
    assert status == 200 and base64.b64decode(reply["content_base64"]) == xcf
    assert reply["host_validation"] == "NOT_RUN"
    assert server.client.get(v2_route + "?view=preview") == server.client.get(v1_route + "?view=preview")
    status, conflict = server.client.post(path + "/results", amendment)
    assert (status, conflict["error"]) == (409, "NATIVE_RETURN_AMENDMENT_BASE_STALE")
    status, blocked = server.client.post(v2_route + "/verifications", {"axis": "technical"})
    assert status == 201 and blocked["outcome"] == "BLOCKED"
    assert blocked["checks"]["editable_original_host_validation"] == "NOT_RUN"
    # Attachment evidence is read from the named return, not from the newest
    # result in a task. A PNG preview never implies an exchange-file lane.
    for result_id, native_state in [(v1["result_id"], "NOT_REGISTERED"),
                                    (v2["result_id"], "AVAILABLE"),
                                    (v1["result_id"], "NOT_REGISTERED")]:
        result_route = f"/api/v1/results/{result_id}"
        status, manifest = server.client.get(result_route + "?view=attachments")
        assert status == 200 and manifest["result_id"] == result_id
        assert manifest["roles"]["preview"]["state"] == "AVAILABLE"
        assert manifest["roles"]["editable_original"]["state"] == native_state
        if native_state == "AVAILABLE":
            assert manifest["roles"]["editable_original"]["host_validation"] == "NOT_RUN"
        assert manifest["roles"]["exchange"] == {"state": "NOT_REGISTERED"}
        status, absent = server.client.get(result_route + "?view=exchange")
        assert (status, absent["error"]) == (404, "RESULT_EXCHANGE_ABSENT")

    status, detail = server.client.get(path)
    assert status == 200 and [row["result_id"] for row in detail["results"]] == [
        v1["result_id"], v2["result_id"]]
    import sqlite3
    with sqlite3.connect(server.unified.path.absolute().as_uri() + "?mode=ro", uri=True) as conn:
        stored_rows = conn.execute(
            "SELECT result_id, content_sha256 FROM results WHERE attempt_id=? ORDER BY rowid",
            (attempt["attempt_id"],)).fetchall()
    assert [tuple(row) for row in stored_rows] == [(row["result_id"], row["content_sha256"]) for row in (v1, v2)]
