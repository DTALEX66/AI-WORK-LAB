"""Real HTTP/CLI resumable-staging checks; no registration, result or signing."""
from pathlib import Path
from secrets import token_hex
from types import SimpleNamespace
import hashlib
import sqlite3
import struct
import threading
import subprocess
import sys
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import json

from backend.core.native_upload_stage import BLOCK, LIMIT
from tests.unified.test_v04_psd_return import fixture, packet, psd
from tests.unified.test_v04_design_loop import _design_result_document
from tests.unified.test_v17_process_restart import _boot, _stop


def _boot_with_drained_logs(workspace):
    # The shared restart helper returns a real CLI with bounded Windows pipes.
    # A 64-request loop can fill an unconsumed pipe; discarding test logs is
    # harness hygiene, not relaxing the request timeout or business assertions.
    process, startup, client = _boot(workspace, token_hex(32))
    def drain(pipe):
        for _ in pipe:
            pass
    for pipe in (process.stdout, process.stderr):
        threading.Thread(target=drain, args=(pipe,), daemon=True).start()
    return process, startup, client


def _put(client, route, offset, data, *, auth=True):
    headers = {"Content-Type": "application/octet-stream", "X-Upload-Offset": str(offset)}
    if auth:
        headers["Authorization"] = "Bearer " + client.token
    request = Request(f"http://127.0.0.1:{client.port}{route}", data=data, headers=headers, method="PUT")
    try:
        with urlopen(request, timeout=8) as reply:
            return reply.status, json.load(reply)
    except HTTPError as reply:
        return reply.code, json.load(reply)


def _delete(client, route):
    request = Request(f"http://127.0.0.1:{client.port}{route}",
                      headers={"Authorization": "Bearer " + client.token}, method="DELETE")
    with urlopen(request, timeout=8) as reply:
        return reply.status, json.load(reply)


def _blocks():
    # Exactly 64MiB: mode grayscale, 8388*8000 bytes plus bounded resources.
    head = struct.pack(">4sH6sHIIHH", b"8BPS", 1, bytes(6), 1, 8388, 8000, 8, 1)
    resources = LIMIT - 8388*8000 - 40
    envelope = head + bytes(4) + struct.pack(">I", resources) + bytes(resources) + bytes(6)
    yield envelope + bytes(BLOCK - len(envelope))
    for i in range(1, LIMIT // BLOCK):
        yield bytes([i]) * BLOCK


def test_64_mib_seal_is_fixed_after_cold_restart_and_cancel_isolated(tmp_path):
    repo = Path(__file__).resolve().parents[2]
    workspace = tmp_path / "workspace"
    subprocess.run([sys.executable, "-B", "-m", "backend", "--workspace", str(workspace), "--init"],
                   cwd=repo, check=True, capture_output=True)
    digest = hashlib.sha256()
    for block in _blocks():
        digest.update(block)
    p1, _, client = _boot_with_drained_logs(workspace)
    try:
        ctx, path, attempt = fixture(SimpleNamespace(client=client), "64mib-stage")
        _, other_path, _ = fixture(SimpleNamespace(client=client), "other-stage")
        route = path + "/native-upload-staging"
        body = {"confirmed": True, "file_format": "psd", "byte_size": LIMIT,
                "binding_sha256": attempt["binding_sha256"], "expected_sha256": "sha256:" + digest.hexdigest()}
        assert client.post(route, body, token=None)[0] == 401
        assert client.post(route, {**body, "path": "not-authorized.psd"})[0] == 400
        assert client.post(route, {**body, "byte_size": LIMIT + 1})[0] == 422
        assert client.post(route, {**body, "confirmed": False})[0] == 422
        code, stage = client.post(route, body)
        assert code == 201, stage
        assert client.post(route, body) == (200, stage)
        assert client.post(route, {**body, "expected_sha256": "sha256:" + "a"*64})[0] == 409
        staged = route + "/" + stage["upload_id"]
        assert client.get(other_path + "/native-upload-staging/" + stage["upload_id"])[0] == 404
        blocks = _blocks()
        first = next(blocks)
        assert _put(client, staged, 0, first, auth=False)[0] == 401
        assert _put(client, staged, 0, first + b"x")[0] == 413
        assert _put(client, staged, BLOCK, first)[0] == 409
        code, receipt = _put(client, staged, 0, first)
        assert code == 200 and receipt["next_offset"] == BLOCK
        assert _put(client, staged, 0, first) == (200, receipt)
        assert _put(client, staged, 0, bytes(BLOCK))[0] == 409
    finally:
        _stop(p1)

    p2, _, client = _boot_with_drained_logs(workspace)
    try:
        assert p2.pid != p1.pid
        assert client.get(staged) == (200, receipt)
        for i, block in enumerate(blocks, start=1):
            code, receipt = _put(client, staged, i * BLOCK, block)
            assert code == 200 and receipt["next_offset"] == (i + 1) * BLOCK
        assert receipt["state"] == "STAGED_ONLY" and receipt["next_offset"] == LIMIT
        assert client.get(path) == (200, attempt)
        code, task = client.get("/api/v1/tasks/" + attempt["task_id"])
        assert code == 200 and not task["results"]
        db = workspace / ".project-local/ai-work-lab/unified.sqlite3"
        with sqlite3.connect(db) as conn:
            assert conn.execute("SELECT sum(size),max(size),count(*) FROM native_upload_chunk").fetchone() == (LIMIT, BLOCK, 64)
        assert client.post(staged + "/seal", {"confirmed": False})[0] == 422
        code, registered = client.post(staged + "/seal", {"confirmed": True})
        assert code == 201, registered
        assert client.post(staged + "/seal", {"confirmed": True}) == (200, registered)
        assert client.post(path + "/attachments/editable-original", packet(attempt, psd()))[0] == 409
        record = registered["artifact"]
        assert record["byte_size"] == LIMIT and record["sha256"] == body["expected_sha256"]
        assert record["transport"] == "FIXED_BINARY_STREAM"
        ref = {key: record[key] for key in ("id", "sha256")}
        code, result = client.post(path + "/results", {
            "result": _design_result_document(ctx, "fixed-64mib"), "data_origin": "test",
            "editable_original_ref": ref})
        assert code == 201, result
        fixed = "/api/v1/results/" + result["result"]["result_id"]
        # A real manual return permits another attempt. V2 must not inherit
        # the sealed V1 original, and V1 retains its historical fixed reference.
        code, review = client.post(fixed + "/verifications", {"axis": "professional",
            "professional_verdict": "REQUEST_CHANGES", "statement": "Synthetic requested revision"})
        assert code == 201, review
        code, next_attempt = client.post("/api/v1/tasks/" + attempt["task_id"] + "/attempts",
            {"idempotency_key": "fixed-large-v2", "base_fingerprint": review["verification_id"]})
        assert code == 201, next_attempt
        next_path = "/api/v1/attempts/" + next_attempt["attempt_id"]
        code, pack = client.post(next_path + "/pack", {})
        assert code == 201, pack
        version = "plan-r" + str(pack["pack_ref"]["plan_revision"])
        code, declared = client.post(next_path + "/handoff-declarations", {
            "claim": "userDeclaredHandoff", "actor": "user",
            "target_version": version, "channel": "manual-file"})
        assert code == 200, declared
        next_ctx = {**ctx, "attempt_id": next_attempt["attempt_id"], "handoff": declared,
                    "revision": pack["pack_ref"]["plan_revision"], "target_version": version}
        code, next_result = client.post(next_path + "/results", {
            "result": _design_result_document(next_ctx, "fixed-large-v2"), "data_origin": "test"})
        assert code == 201, next_result
        v2 = "/api/v1/results/" + next_result["result"]["result_id"]
        assert client.get(v2 + "?view=editable-original")[0] == 404
        assert client.get(fixed + "?view=editable-original")[1]["asset"] == record
        # Cancel a *different* staged upload; never remove sealed bytes.
        _, cancel_path, cancel_attempt = fixture(SimpleNamespace(client=client), "stage-to-cancel")
        cancel_root = cancel_path + "/native-upload-staging"
        code, doomed = client.post(cancel_root, {**body, "binding_sha256": cancel_attempt["binding_sha256"]})
        assert code == 201, doomed
        doomed_path = cancel_root + "/" + doomed["upload_id"]
        assert _put(client, doomed_path, 0, first)[0] == 200
        assert _delete(client, doomed_path) == (200, {"state": "STAGING_CANCELLED"})
        with sqlite3.connect(db) as conn:
            assert conn.execute("SELECT count(*) FROM native_upload_chunk").fetchone()[0] == 64
        assert client.get(doomed_path)[0] == 404
    finally:
        _stop(p2)

    p3, _, client = _boot_with_drained_logs(workspace)
    try:
        code, metadata = client.get(fixed + "?view=editable-original")
        assert code == 200 and metadata["asset"] == record and metadata["host_validation"] == "NOT_RUN"
        assert "content_base64" not in metadata
        stream = f"http://127.0.0.1:{client.port}{fixed}/editable-original-content"
        try:
            urlopen(stream, timeout=8)
        except HTTPError as error:
            assert error.code == 401
        else:
            raise AssertionError("stream accepted unauthenticated request")
        auth = {"Authorization": "Bearer " + client.token}
        with urlopen(Request(stream, headers=auth), timeout=8) as response:
            assert int(response.headers["Content-Length"]) == LIMIT
            assert response.headers["X-Content-SHA256"] == body["expected_sha256"]
            checked = hashlib.sha256()
            size = 0
            for block in iter(lambda: response.read(BLOCK), b""):
                checked.update(block)
                size += len(block)
            assert size == LIMIT and checked.hexdigest() == digest.hexdigest()
        with sqlite3.connect(db) as conn:
            conn.execute("UPDATE native_upload_chunk SET body=zeroblob(size) WHERE upload_id=? AND start=?",
                         (stage["upload_id"], BLOCK))
        status, unavailable = client.get(fixed + "?view=attachments")
        assert status == 200 and unavailable["roles"]["editable_original"]["state"] == "UNREADABLE"
        try:
            urlopen(Request(stream, headers=auth), timeout=8)
        except HTTPError as error:
            assert error.code == 409
        else:
            raise AssertionError("changed bytes did not block the stream")
    finally:
        _stop(p3)
