# SPDX-License-Identifier: MIT
"""HTTP contract checks; header-shaped bytes are not Blender execution evidence."""
import base64
import hashlib

from tests.unified.test_v04_design_loop import (
    _design_result_document, _handed_off_attempt, _import_asset, _synthetic_png,
)


def test_native_blend_returns_as_inert_version_bound_attachment(server):
    ctx = _handed_off_attempt(server, "native-blend")
    preview = _synthetic_png(5, 4, (80, 90, 110))
    row = _import_asset(server, ctx["design_project_id"], preview, "native-preview")["asset"]
    ref = {key: row[key] for key in ("id", "version_id", "sha256")}
    doc = _design_result_document(ctx, "blend-v1", returnedAsset=ref)
    route = f"/api/v1/attempts/{ctx['attempt_id']}/results"
    envelope = {"data_origin": "test", "result": doc}
    native = b"BLENDER-v430" + b"fixture payload only" * 3
    encoded = base64.b64encode(native).decode("ascii")

    cases = [
        ({**envelope, "native_blend_base64": "not base64!"}, "NATIVE_BLEND_SIZE_OR_ENCODING"),
        ({**envelope, "native_blend_base64": base64.b64encode(b"not a blend" * 8).decode()},
         "NATIVE_BLEND_UNCOMPRESSED_REQUIRED"),
        ({**envelope, "result": {**doc, "returnedNative": {}}}, "NATIVE_METADATA_SERVER_OWNED"),
        ({**envelope, "result": {k: v for k, v in doc.items() if k != "returnedAsset"},
          "native_blend_base64": encoded}, "NATIVE_PREVIEW_REQUIRED"),
    ]
    for payload, error in cases:
        status, body = server.client.post(route, payload)
        assert (status, body["error"]) == (422, error)
        assert not server.unified.list_results(attempt_id=ctx["attempt_id"])

    status, body = server.client.post(route, {**envelope, "native_blend_base64": encoded})
    assert status == 201, body
    result = body["result"]
    result_id = result["result_id"]
    url = "/api/v1/results/" + result_id
    meta = {"filename": "Blender-original.blend", "byte_size": len(native),
            "sha256": "sha256:" + hashlib.sha256(native).hexdigest()}
    assert result["raw"]["returnedNative"] == meta
    assert server.client.get(url + "?view=native") == (200, {
        "native": meta, "content_base64": encoded})
    assert server.client.get(url + "?view=native", token=None)[0] == 401
    assert server.client.get(url + "?view=original")[1]["content_base64"] == base64.b64encode(preview).decode()
    status, check = server.client.post(url + "/verifications", {"axis": "technical"})
    assert status == 201 and check["outcome"] == "PASS"
    assert check["checks"]["native_original_matches_readback"] is True

    with server.unified.conn:
        server.unified.conn.execute(
            "UPDATE design_native_originals SET content=? WHERE result_id=?", (b"wrong", result_id))
    status, body = server.client.get(url + "?view=native")
    assert (status, body["error"]) == (422, "RESULT_NATIVE_READBACK_MISMATCH")
    status, check = server.client.post(url + "/verifications", {"axis": "technical"})
    assert status == 201 and check["outcome"] == "FAIL"
    assert check["checks"]["native_original_matches_readback"] is False
