# SPDX-License-Identifier: MIT
"""Actual SQLite contracts for presentation-only canvas writes."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sqlite3
from threading import Barrier

import pytest

from backend.core import project_canvas as layout
from backend.core.unified_store import UnifiedStore


def make_project(db, name="Project"):
    return db.register_project(source="design", display_name=name, data_origin="test")["project_id"]


def make_result(db, scope, digest, *, tag="one", summary="original"):
    task = db.create_task(project_id=scope, kind="design", title=tag, input_refs=[],
                          acceptance={}, data_origin="test")
    tid = task["task_id"]
    a, _ = db.create_attempt(tid, idempotency_key=tag, execution_mode="MANUAL_COPY")
    result = db.record_result(task_id=tid, attempt_id=a["attempt_id"], pack_id=None,
        subject_fingerprint="one", artifact_refs=[], content_sha256=digest * 64,
        raw={"summary": summary}, data_origin="test")
    return tid, a["attempt_id"], result


def placement(result, *, x=75, y=32):
    return {"result_id": result["result_id"], "content_sha256": result["content_sha256"], "x": x, "y": y}


def doc(*items):
    return {"camera": {"x": -27, "y": 34, "zoom_bp": 12500}, "placements": list(items)}


def assert_error(code, fn, *args):
    with pytest.raises(layout.CanvasLayoutError) as raised:
        fn(*args)
    assert raised.value.code == code


def work_rows(db):
    return [tuple(tuple(r) for r in db.conn.execute("SELECT * FROM " + table + " ORDER BY rowid"))
            for table in ("projects", "tasks", "attempts", "results", "result_video_returns", "verifications")]


def test_layout_old_result_stays_fixed_after_restart(tmp_path):
    path = tmp_path / "layout.sqlite3"
    db = UnifiedStore(path)
    try:
        pid = make_project(db)
        tid, aid, first = make_result(db, pid, "a")
        db.set_task_lifecycle(tid, "ACTIVE", current_attempt_id=aid)
        verdict = db.request_current_result_revision(result=first, detail="fix fixed v1")
        newer, _ = db.create_attempt(tid, idempotency_key="two", execution_mode="MANUAL_COPY")
        second = db.record_result(task_id=tid, attempt_id=newer["attempt_id"], pack_id=None,
            subject_fingerprint="two", artifact_refs=[], content_sha256="b"*64,
            raw={"summary": "v2"}, data_origin="test")
        before = work_rows(db)
        assert layout.read(db, pid)["revision"] == 0
        saved = layout.save(db, pid, 0, doc(placement(first)))
        assert saved["revision"] == 1 and saved["unavailable_placements"] == []
        assert saved == layout.save(db, pid, 1, saved["layout"])
        assert work_rows(db) == before
        assert db.list_verifications(second["result_id"]) == []
        assert db.list_verifications(first["result_id"]) == [verdict]
    finally:
        db.close()
    db = UnifiedStore.open_readonly(path)
    try:
        assert layout.read(db, pid) == saved
        assert work_rows(db) == before
        assert_error("CANVAS_READ_ONLY", layout.save, db, pid, 1, doc())
    finally:
        db.close()


def test_scope_invalid_version_and_snapshot_are_atomic(tmp_path):
    db = UnifiedStore(tmp_path / "layout.sqlite3")
    try:
        pid = make_project(db)
        other = make_project(db, name="Other")
        work = db.register_project(source="work", display_name="Maintenance", data_origin="test")["project_id"]
        _, _, first = make_result(db, pid, "a")
        _, _, outside = make_result(db, other, "b")
        value = doc(placement(first))
        before = work_rows(db)
        assert layout.save(db, pid, 0, value)["revision"] == 1
        for code, scope, revision, draft in (
            ("CANVAS_PROJECT_NOT_FOUND", "f"*32, 0, value),
            ("CANVAS_DESIGN_PROJECT_REQUIRED", work, 0, value),
            ("CANVAS_RESULT_OUT_OF_PROJECT", pid, 1, doc(placement(first), placement(outside))),
            ("CANVAS_RESULT_VERSION_MISMATCH", pid, 1, doc({**placement(first), "content_sha256": "c"*64})),
            ("CANVAS_LAYOUT_INVALID", pid, 1, doc(placement(first, y=True))),
            ("CANVAS_LAYOUT_INVALID", pid, 1, doc(placement(first, x=10001))),
            ("CANVAS_LAYOUT_INVALID", pid, 1, doc(placement(first), placement(first))),
            ("CANVAS_LAYOUT_INVALID", pid, 1, {**value, "verdict": "PASS"}),
            ("CANVAS_LAYOUT_INVALID", pid, 1, {**value, "camera": {"x": 0, "y": 0, "zoom_bp": float("nan")}}),
            ("CANVAS_REVISION_INVALID", pid, True, value),
            ("CANVAS_REVISION_CONFLICT", pid, 0, doc()),
        ):
            assert_error(code, layout.save, db, scope, revision, draft)
        assert work_rows(db) == before
        assert layout.read(db, pid)["layout"] == value
        assert layout.read(db, other)["revision"] == 0
    finally:
        db.close()


def test_removed_or_changed_fixed_row_is_not_replaced(tmp_path):
    db = UnifiedStore(tmp_path / "layout.sqlite3")
    try:
        pid = make_project(db)
        _, _, first = make_result(db, pid, "a")
        layout.save(db, pid, 0, doc(placement(first)))
        _, _, second = make_result(db, pid, "b", tag="new delivery")
        # Controlled fault injection, never a supported product deletion path.
        with db.conn:
            db.conn.execute("DELETE FROM results WHERE result_id=?", (first["result_id"],))
        saved = layout.read(db, pid)
        assert saved["layout"]["placements"] == [placement(first)]
        assert saved["unavailable_placements"] == [{"result_id": first["result_id"], "reason": "CANVAS_RESULT_OUT_OF_PROJECT"}]
        assert db.get_result(second["result_id"]) is not None
        assert layout.save(db, pid, 1, doc())["revision"] == 2
        with db.conn:
            db.conn.execute("UPDATE project_result_canvas SET document='not json' WHERE project_id=?", (pid,))
        assert_error("CANVAS_LAYOUT_UNREADABLE", layout.read, db, pid)
        assert_error("CANVAS_LAYOUT_UNREADABLE", layout.save, db, pid, 2, doc())
        assert db.conn.execute("SELECT document FROM project_result_canvas").fetchone()[0] == "not json"
    finally:
        db.close()


def test_independent_connections_conflict_and_failed_write_rolls_back(tmp_path):
    path = tmp_path / "layout.sqlite3"
    db = UnifiedStore(path)
    pid = make_project(db)
    _, _, first = make_result(db, pid, "a")
    gate = Barrier(2)
    def send(x):
        independent = UnifiedStore(path)
        try:
            gate.wait(timeout=10)
            try:
                return layout.save(independent, pid, 0, doc(placement(first, x=x)))
            except layout.CanvasLayoutError as err:
                return err.code
        finally:
            independent.close()
    try:
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(send, (16, 64)))
        assert results.count("CANVAS_REVISION_CONFLICT") == 1
        winner = next(r for r in results if isinstance(r, dict))
        db.conn.executescript("CREATE TRIGGER forbid_layout BEFORE UPDATE ON project_result_canvas "
                              "BEGIN SELECT RAISE(ABORT, 'STORAGE_REFUSED'); END;")
        with pytest.raises(sqlite3.IntegrityError, match="STORAGE_REFUSED"):
            layout.save(db, pid, 1, doc())
        assert layout.read(db, pid) == winner
    finally:
        db.close()


def test_old_db_readonly_does_not_migrate_writable_start_idempotent(tmp_path):
    path = tmp_path / "old.sqlite"
    db = UnifiedStore(path)
    pid = make_project(db)
    db.conn.execute("DROP TABLE project_result_canvas")
    db.conn.commit()
    db.close()
    before_bytes = path.read_bytes()
    db = UnifiedStore.open_readonly(path)
    try:
        assert layout.read(db, pid)["revision"] == 0
        assert db.conn.execute("SELECT 1 FROM sqlite_master WHERE name='project_result_canvas'").fetchone() is None
    finally:
        db.close()
    assert path.read_bytes() == before_bytes
    db = UnifiedStore(path)
    try:
        expected = layout.save(db, pid, 0, doc())
    finally:
        db.close()
    db = UnifiedStore(path)
    try:
        assert layout.read(db, pid) == expected
    finally:
        db.close()
