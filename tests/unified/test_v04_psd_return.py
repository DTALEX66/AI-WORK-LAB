"""PSD manual preservation via the real service (not Photoshop validation)."""
import base64
import hashlib
import struct

from tests.unified.test_v04_design_loop import _design_result_document


def psd(rgb=b"rgb", version=1):
    return (struct.pack(">4sH6sHIIHH", b"8BPS", version, bytes(6), 3, 1, 1, 8, 3)
            + bytes(12) + bytes(2) + rgb)


def fixture(server, name):
    client = server.client
    def post(path, body, code=201):
        status, response = client.post(path, body)
        assert status == code, response
        return response
    project = post("/api/v1/projects", {"name": name, "source": "design", "data_origin": "test"})
    design = project["root_path"]
    plan_id = post(f"/api/projects/{design}/assistance-plans", {
        "objective": "Synthetic original preservation", "output_type": "STORYBOARD", "created_by": "user",
        "neutral_creative": "", "brand_constraints": [], "role_constraints": [], "lens": "", "sound": "",
        "references": [], "external_steps": [], "known_gaps": [], "limits": [],
    })["plan"]["plan_id"]
    task = post("/api/v1/tasks", {
        "project_id": project["project_id"], "kind": "design", "title": name,
        "input_refs": [{"kind": "design_plan_ref", "design_project_id": design, "plan_id": plan_id}],
        "acceptance": {"professional_required": True, "returned_asset_required": False,
                       "delivery": "preservation fixture", "data_origin": "test"},
    })
    attempt_id = post(f"/api/v1/tasks/{task['task_id']}/attempts", {"idempotency_key": "initial"})["attempt_id"]
    path = f"/api/v1/attempts/{attempt_id}"
    revision = post(path + "/pack", {})["pack_ref"]["plan_revision"]
    version = f"plan-r{revision}"
    handoff = post(path + "/handoff-declarations", {"claim": "userDeclaredHandoff",
                    "actor": "user", "target_version": version, "channel": "manual-file"}, 200)
    status, attempt = client.get(path)
    assert status == 200
    return {"attempt_id": attempt_id, "handoff": handoff, "plan_id": plan_id,
            "revision": revision, "design_project_id": design, "target_version": version}, path, attempt


def packet(attempt, contents, format="psd"):
    return {"confirmed": True, "file_format": format, "binding_sha256": attempt["binding_sha256"],
            "expected_sha256": "sha256:" + hashlib.sha256(contents).hexdigest(),
            "content_base64": base64.b64encode(contents).decode()}


def test_psd_roundtrip_and_negative_scope(server):
    ctx, path, attempt = fixture(server, "manual-psd")
    route = path + "/attachments/editable-original"
    body = psd()
    assert server.client.post(route, packet(attempt, body), token=None)[0] == 401
    for malformed in [b"8BPS", b"8BPS" + bytes(100), psd(version=2),
                      body[:26] + b"\xff\xff\xff\xff" + body[30:], body[:-1]]:
        status, error = server.client.post(route, packet(attempt, malformed))
        assert (status, error["error"]) == (400, "NATIVE_RETURN_PSD_HEADER_REQUIRED")
    status, error = server.client.post(route, {**packet(attempt, body), "expected_sha256": "sha256:" + "0" * 64})
    assert (status, error["error"]) == (422, "NATIVE_RETURN_DIGEST_MISMATCH")
    status, stored = server.client.post(route, packet(attempt, body))
    assert status == 201, stored
    assert stored["artifact"]["format"] == "psd"
    assert server.client.post(route, packet(attempt, body)) == (200, stored)
    other_ctx, other_path, _ = fixture(server, "manual-psd-other")
    ref = {key: stored["artifact"][key] for key in ("id", "sha256")}
    status, error = server.client.post(other_path + "/results", {
        "result": _design_result_document(other_ctx, "wrong-owner"), "data_origin": "test",
        "editable_original_ref": ref})
    assert (status, error["error"]) == (404, "NATIVE_RETURN_NOT_FOUND")
    status, error = server.client.post(route, packet(attempt, psd(b"xyz")))
    assert (status, error["error"]) == (409, "NATIVE_RETURN_SLOT_OCCUPIED")
    status, result = server.client.post(path + "/results", {
        "result": _design_result_document(ctx, "linked-psd"), "data_origin": "test",
        "editable_original_ref": ref})
    assert status == 201, result
    pinned = "/api/v1/results/" + result["result"]["result_id"]
    status, read = server.client.get(pinned + "?view=editable-original")
    assert status == 200 and read["host_validation"] == "NOT_RUN"
    assert read["asset"]["format"] == "psd" and base64.b64decode(read["content_base64"]) == body
    assert server.client.get(pinned + "?view=attachments")[1]["roles"]["preview"]["state"] == "NOT_REGISTERED"
    status, check = server.client.post(pinned + "/verifications", {"axis": "technical"})
    assert status == 201 and check["outcome"] == "BLOCKED"
    assert check["checks"]["editable_original_bytes_verified"] is True
    assert check["checks"]["editable_original_host_validation"] == "NOT_RUN"


def test_legacy_database_migrates_and_both_formats_survive_cold_start(tmp_path):
    from contextlib import closing
    from pathlib import Path
    import secrets
    import sqlite3
    from types import SimpleNamespace
    from backend.workspace import init as init_workspace
    from backend.core.native_return_store import _SCHEMA
    from tests.unified.test_v17_process_restart import _boot, _stop

    workspace = tmp_path / "workspace"
    init_workspace(workspace, Path(__file__).resolve().parents[2])
    first, _, cli = _boot(workspace, secrets.token_hex(32))
    db = workspace / ".project-local/ai-work-lab/unified.sqlite3"
    def store(client, ctx, attempt_path, attempt, contents, fmt):
        status, stored = client.post(attempt_path + "/attachments/editable-original", packet(attempt, contents, fmt))
        assert status == 201, stored
        ref = {key: stored["artifact"][key] for key in ("id", "sha256")}
        status, answer = client.post(attempt_path + "/results", {
            "result": _design_result_document(ctx, "cold-" + fmt), "data_origin": "test",
            "editable_original_ref": ref})
        assert status == 201, answer
        return answer["result"]["result_id"], stored["artifact"]

    xcf = b"gimp xcf v022\x00opaque pre-upgrade fixture"
    try:
        with closing(sqlite3.connect(db, timeout=5)) as conn, conn:
            legacy = _SCHEMA.replace("CHECK(file_format IN ('xcf', 'psd'))", "CHECK(file_format = 'xcf')")
            conn.execute(legacy)
        holder = SimpleNamespace(client=cli)
        xcf_id, xcf_artifact = store(cli, *fixture(holder, "legacy-xcf"), xcf, "xcf")
        psd_id, psd_artifact = store(cli, *fixture(holder, "schema-upgrade-psd"), psd(), "psd")
    finally:
        _stop(first)
    second, _, cli = _boot(workspace, secrets.token_hex(32))
    try:
        assert first.pid != second.pid
        for result_id, artifact, body in [(xcf_id, xcf_artifact, xcf), (psd_id, psd_artifact, psd())]:
            status, read = cli.get(f"/api/v1/results/{result_id}?view=editable-original")
            assert (status, read["asset"], base64.b64decode(read["content_base64"])) == (200, artifact, body)
            assert read["host_validation"] == "NOT_RUN"
        # A fully recognizable different PSD is not valid for this digest.
        with closing(sqlite3.connect(db, timeout=5)) as conn, conn:
            assert conn.execute("UPDATE manual_native_returns SET body=? WHERE artifact_id=?",
                                (psd(b"XYZ"), psd_artifact["id"])).rowcount == 1
        status, error = cli.get(f"/api/v1/results/{psd_id}?view=editable-original")
        assert (status, error["error"]) == (409, "NATIVE_RETURN_BYTES_UNVERIFIED")
        assert cli.get(f"/api/v1/results/{xcf_id}?view=editable-original")[0] == 200
    finally:
        _stop(second)

def test_psd_supplement_keeps_old_result_preview_and_native_roles_distinct(server):
    from tests.unified.test_v04_design_loop import _import_asset, _synthetic_png

    ctx, path, attempt = fixture(server, "manual-psd-supplement")
    preview = _import_asset(server, ctx["design_project_id"], _synthetic_png(3, 2, (1, 2, 3)), "fixture")["asset"]
    raster = {key: preview[key] for key in ("id", "version_id", "sha256")}
    status, v1 = server.client.post(path + "/results", {
        "result": _design_result_document(ctx, "missing-native-v1", returnedAsset=raster), "data_origin": "test"})
    assert status == 201, v1
    old = "/api/v1/results/" + v1["result"]["result_id"]
    route = path + "/attachments/editable-original"
    status, staged = server.client.post(route, {
        **packet(attempt, psd()), "amend_result_id": v1["result"]["result_id"]})
    assert status == 201, staged
    ref = {key: staged["artifact"][key] for key in ("id", "sha256")}
    status, v2 = server.client.post(path + "/results", {
        "amend_result_id": v1["result"]["result_id"], "editable_original_ref": ref})
    assert status == 201, v2
    fixed = "/api/v1/results/" + v2["result"]["result_id"]
    assert v2["result"]["result_id"] != v1["result"]["result_id"]
    assert v2["result"]["raw"]["returnedAsset"] == raster
    assert not v2["result"]["verifications"]
    assert server.client.get(old + "?view=editable-original")[0] == 404
    _, attachments = server.client.get(fixed + "?view=attachments")
    assert attachments["roles"]["preview"]["state"] == "AVAILABLE"
    assert attachments["roles"]["editable_original"]["asset"]["format"] == "psd"
    assert attachments["roles"]["editable_original"]["host_validation"] == "NOT_RUN"
