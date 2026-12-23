"""Real CLI fixed large supplement, including restart and immutable base."""
from pathlib import Path
import hashlib
import sqlite3
import subprocess
import sys
from types import SimpleNamespace
from urllib.request import Request, urlopen

from backend.core.native_upload_stage import BLOCK, LIMIT, _SCHEMA
from tests.unified.test_native_upload_stage import _blocks, _boot_with_drained_logs, _put, _stop
from tests.unified.test_v04_design_loop import _design_result_document, _import_asset, _synthetic_png
from tests.unified.test_v04_psd_return import fixture


def test_large_supplement_binds_exact_current_base_across_three_cli_processes(tmp_path):
    repo = Path(__file__).resolve().parents[2]
    workspace = tmp_path / "workspace"
    subprocess.run([sys.executable, "-B", "-m", "backend", "--workspace", str(workspace), "--init"],
                   cwd=repo, check=True, capture_output=True)
    hasher = hashlib.sha256()
    for chunk in _blocks():
        hasher.update(chunk)
    expected = "sha256:" + hasher.hexdigest()
    p1, _, client = _boot_with_drained_logs(workspace)
    try:
        server = SimpleNamespace(client=client)
        ctx, attempt_url, attempt = fixture(server, "large-native-supplement")
        preview = _import_asset(server, ctx["design_project_id"], _synthetic_png(5, 4, (10, 70, 120)), "fixture")["asset"]
        raster = {key: preview[key] for key in ("id", "version_id", "sha256")}
        code, reply = client.post(attempt_url + "/results", {"result":
            _design_result_document(ctx,"unamended-preview",returnedAsset=raster), "data_origin": "test"})
        assert code == 201, reply
        old_id = reply["result"]["result_id"]
        v1_url = "/api/v1/results/" + old_id
        assert client.post(v1_url + "/verifications", {"axis": "technical"})[0] == 201
        code, base = client.get(v1_url)
        assert code == 200 and base["verifications"] and not base["raw"].get("returnedEditableOriginal")
        # A real pre-existing Phase 4 staging schema, without the new base column.
        db = workspace / ".project-local/ai-work-lab/unified.sqlite3"
        with sqlite3.connect(db) as conn:
            conn.execute(_SCHEMA[0].replace(", amend_result_id TEXT",""))
        root = attempt_url + "/native-upload-staging"
        request = {"confirmed": True, "file_format": "psd", "binding_sha256": attempt["binding_sha256"],
                   "byte_size": LIMIT, "expected_sha256": expected, "amend_result_id": old_id}
        assert client.post(root, request, token=None)[0] == 401
        code, error = client.post(root, {**request, "amend_result_id": "1"*32})
        assert (code, error["error"]) == (409, "NATIVE_RETURN_AMENDMENT_BASE_STALE")
        code, stage = client.post(root, request)
        assert code == 201 and stage["amend_result_id"] == old_id, stage
        staged = root + "/" + stage["upload_id"]
        blocks = _blocks()
        assert _put(client, staged, 0, next(blocks))[0] == 200
        assert client.post(staged + "/seal", {"confirmed": True})[0] == 409
    finally:
        _stop(p1)
    p2, _, client = _boot_with_drained_logs(workspace)
    try:
        code, resume = client.get(staged)
        assert (code, resume["next_offset"], resume["amend_result_id"]) == (200, BLOCK, old_id)
        for i, chunk in enumerate(blocks, 1):
            assert _put(client, staged, i * BLOCK, chunk)[0] == 200
        code, sealed = client.post(staged + "/seal", {"confirmed": True})
        assert code == 201 and sealed["artifact"]["amend_result_id"] == old_id
        assert client.post(staged + "/seal", {"confirmed": True}) == (200, sealed)
        ref = {k: sealed["artifact"][k] for k in ("id", "sha256")}
        code, stale = client.post(attempt_url + "/results", {"amend_result_id": "1"*32, "editable_original_ref": ref})
        assert (code, stale["error"]) == (409, "NATIVE_RETURN_AMENDMENT_BASE_STALE")
        assert client.get(v1_url) == (200, base)
        code, newer = client.post(attempt_url + "/results", {"amend_result_id": old_id, "editable_original_ref": ref})
        assert code == 201, newer
        v2 = newer["result"]
        assert v2["content_sha256"] != base["content_sha256"]
        assert v2["binding"]["amends_result_id"] == old_id
        assert v2["raw"]["returnedAsset"] == base["raw"]["returnedAsset"] and not v2["verifications"]
        assert client.post(attempt_url + "/results", {"amend_result_id": old_id, "editable_original_ref": ref})[0] == 409
        v2_url = "/api/v1/results/" + v2["result_id"]
    finally:
        _stop(p2)
    p3, _, client = _boot_with_drained_logs(workspace)
    try:
        assert len({p1.pid,p2.pid,p3.pid}) == 3
        assert client.get(v1_url) == (200, base)
        assert client.get(v1_url + "?view=editable-original")[0] == 404
        code, metadata = client.get(v2_url + "?view=editable-original")
        assert code == 200 and metadata["asset"]["amend_result_id"] == old_id
        assert metadata["host_validation"] == "NOT_RUN"
        link = f"http://127.0.0.1:{client.port}{v2_url}/editable-original-content"
        downloaded = hashlib.sha256()
        with urlopen(Request(link,headers={"Authorization":"Bearer "+client.token}),timeout=8) as stream:
            assert int(stream.headers["Content-Length"]) == LIMIT
            for chunk in iter(lambda: stream.read(BLOCK),b""):
                downloaded.update(chunk)
        assert "sha256:" + downloaded.hexdigest() == expected
        # Corrupt only the isolated staging metadata. Verified bytes cannot be
        # reidentified as a supplement to a different base.
        with sqlite3.connect(db) as conn:
            conn.execute("UPDATE native_upload_stage SET amend_result_id=? WHERE upload_id=?",
                         ("0"*32, stage["upload_id"]))
        code, wrong_base = client.get(v2_url + "?view=editable-original")
        assert (code, wrong_base["error"]) == (409, "NATIVE_RETURN_AMENDMENT_BASE_STALE")
        assert client.get(v1_url) == (200, base)
    finally:
        _stop(p3)


def test_pending_amendment_cannot_stage_after_terminal_and_does_not_touch_old_result(server):
    ctx, path, attempt = fixture(server, "terminal-large-amendment")
    code, reply = server.client.post(path + "/results", {"result": _design_result_document(ctx,"terminal"),
                                                          "data_origin":"test"})
    assert code == 201, reply
    result_id = reply["result"]["result_id"]
    result_path = "/api/v1/results/" + result_id
    payload = {"confirmed": True, "file_format": "psd", "binding_sha256": attempt["binding_sha256"],
               "byte_size": LIMIT, "expected_sha256": "sha256:" + "a" * 64, "amend_result_id": result_id}
    stage_root = path + "/native-upload-staging"
    code, error = server.client.post(stage_root, {**payload, "amend_result_id": None})
    assert (code, error["error"]) == (422, "NATIVE_RETURN_AMENDMENT_BASE_INVALID")
    code, stage = server.client.post(stage_root,payload)
    assert code == 201, stage
    staged = stage_root + "/" + stage["upload_id"]
    assert _put(server.client, staged, 0, next(_blocks()))[0] == 200
    server.unified.set_task_lifecycle(attempt["task_id"],"ARCHIVED")
    code, refused = server.client.post(staged + "/seal", {"confirmed": True})
    assert (code, refused["error"]) == (409, "UPLOAD_STAGE_ATTEMPT_NOT_OPEN")
    assert _put(server.client, staged, BLOCK, bytes(BLOCK))[0] == 409
    assert server.client.get(result_path) == (200, reply["result"])
    assert server.client.get(result_path + "?view=editable-original")[0] == 404
