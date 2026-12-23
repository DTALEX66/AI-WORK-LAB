"""Abandoned upload cleanup is shared by all bounded artifact transports."""
import hashlib
import sqlite3
import subprocess
import sys
from pathlib import Path
from types import SimpleNamespace

from tests.unified.test_fixed_dieline import start_packaged, register
from tests.unified.test_native_upload_stage import _boot_with_drained_logs, _put, _stop, BLOCK
from tests.unified.test_print_export import _start, write_pdf
from tests.unified.test_v04_psd_return import fixture


def test_expired_cross_role_uploads_purged_without_touching_sealed_or_live(tmp_path):
    repo = Path(__file__).resolve().parents[2]
    workspace = tmp_path / "workspace"
    subprocess.run([sys.executable, "-B", "-m", "backend", "--workspace", str(workspace), "--init"],
                   cwd=repo, check=True, capture_output=True)
    pdf = tmp_path / "fixture.pdf"
    write_pdf(pdf)
    data = pdf.read_bytes()
    digest = "sha256:" + hashlib.sha256(data).hexdigest()
    p1, _, c = _boot_with_drained_logs(workspace)
    try:
        _, (_, route, attempt) = start_packaged(c)
        sealed, sealed_stage = register(c, route + "/print-upload-staging", attempt, data)
        # A sealed registration stays immutable even after its original staging TTL.
        _, (_, abandoned_route, abandoned_attempt) = start_packaged(c, "abandoned")
        code, abandoned = _start(c, abandoned_route + "/dieline-upload-staging", abandoned_attempt, len(data), digest)
        assert code == 201, abandoned
        abandoned_url = abandoned_route + "/dieline-upload-staging/" + abandoned["upload_id"]
        assert _put(c, abandoned_url, 0, data)[0] == 200
        _, (_, live_route, live_attempt) = start_packaged(c, "live")
        code, live = _start(c, live_route + "/print-upload-staging", live_attempt, len(data), digest)
        assert code == 201, live
        assert _put(c, live_route + "/print-upload-staging/" + live["upload_id"], 0, data)[0] == 200
        db = workspace / ".project-local/ai-work-lab/unified.sqlite3"
        with sqlite3.connect(db) as conn:
            conn.execute("UPDATE dieline_upload_stage SET expires=0 WHERE upload_id=?", (abandoned["upload_id"],))
            conn.execute("UPDATE print_upload_stage SET expires=0 WHERE upload_id=?", (sealed_stage["upload_id"],))
        assert c.get(abandoned_url) == (410, {"error": "UPLOAD_STAGE_EXPIRED"})
    finally:
        _stop(p1)
    p2, _, c = _boot_with_drained_logs(workspace)
    try:
        # Starting an unrelated native upload releases abandoned staging across roles.
        _, native_route, native_attempt = fixture(SimpleNamespace(client=c), "new-native")
        code, stage = c.post(native_route + "/native-upload-staging", {
            "confirmed": True, "file_format": "psd", "byte_size": 9 * BLOCK,
            "expected_sha256": "sha256:" + "a"*64, "binding_sha256": native_attempt["binding_sha256"]})
        assert code == 201, stage
        with sqlite3.connect(db) as conn:
            assert conn.execute("SELECT count(*) FROM dieline_upload_stage WHERE upload_id=?", (abandoned["upload_id"],)).fetchone() == (0,)
            assert conn.execute("SELECT count(*) FROM dieline_upload_chunk WHERE upload_id=?", (abandoned["upload_id"],)).fetchone() == (0,)
            assert conn.execute("SELECT count(*) FROM print_upload_seal WHERE upload_id=?", (sealed_stage["upload_id"],)).fetchone() == (1,)
            for row in (sealed_stage, live):
                assert conn.execute("SELECT count(*) FROM print_upload_chunk WHERE upload_id=?", (row["upload_id"],)).fetchone() == (1,)
        assert c.get(abandoned_url) == (404, {"error": "UPLOAD_STAGE_NOT_FOUND"})
        assert c.post(route+"/print-upload-staging/"+sealed_stage["upload_id"]+"/seal", {"confirmed":True})[1]["artifact"]["id"] == sealed["id"]
        assert c.get(live_route+"/print-upload-staging/"+live["upload_id"])[0] == 200
    finally:
        _stop(p2)
