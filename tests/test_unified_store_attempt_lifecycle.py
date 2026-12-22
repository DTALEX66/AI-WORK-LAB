from pathlib import Path
from tempfile import TemporaryDirectory

from backend.core import unified_store as store


def _opening_task(db, project):
    task = db.create_task(
        project_id=project, kind="design", title="Local test only",
        input_refs=[], acceptance={}, data_origin="test",
    )["task_id"]
    attempt = db.create_attempt(task, idempotency_key="initial", execution_mode="MANUAL_COPY")[0]["attempt_id"]
    return task, attempt


def _expect_no_change(db, task, expected, **kwargs):
    snapshot = db.get_task(task)
    try:
        db.set_task_lifecycle(task, **kwargs)
    except store.StoreError as exc:
        assert str(exc).startswith(expected), str(exc)
    else:
        raise AssertionError(f"Lifecycle mutation should have been refused: {expected}")
    assert db.get_task(task) == snapshot


def test_completion_preserves_exact_verified_attempt():
    temp = TemporaryDirectory()
    db_path = Path(temp.name) / "work.sqlite3"
    db = store.UnifiedStore(db_path)
    try:
        p = db.register_project(source="design", display_name="Fixture", data_origin="test")["project_id"]
        t, first = _opening_task(db, p)
        second = db.create_attempt(t, idempotency_key="later", execution_mode="MANUAL_COPY")[0]["attempt_id"]
        db.set_task_lifecycle(t, "ACTIVE", current_attempt_id=first)
        digest = "a" * 64
        result = db.record_result(
            task_id=t, attempt_id=first, pack_id=None, subject_fingerprint="fixture",
            artifact_refs=[], content_sha256=digest, raw={}, data_origin="test",
        )["result_id"]
        db.record_verification(
            result_id=result, axis="technical", outcome="PASS", subject_fingerprint=digest,
            evidence_refs=[{"id": "local-fixture"}], data_origin="test",
        )
        _expect_no_change(db, t, "COMPLETION_ATTEMPT_CHANGE", lifecycle="COMPLETED", current_attempt_id=second)
        assert db.completion_support(t)["supported"]
        completed = db.set_task_lifecycle(t, "COMPLETED", current_attempt_id=first)
        assert completed["current_attempt_id"] == first
        db.close()
        db = store.UnifiedStore(db_path)
        assert db.get_task(t) == completed
        assert db.completion_support(t)["supported"]
    finally:
        db.close()
        temp.cleanup()


def test_current_attempt_must_belong_to_the_task():
    temp = TemporaryDirectory()
    db_path = Path(temp.name) / "work.sqlite3"
    db = store.UnifiedStore(db_path)
    try:
        p = db.register_project(source="design", display_name="Fixture", data_origin="test")["project_id"]
        task, attempt = _opening_task(db, p)
        _, foreign = _opening_task(db, p)
        for invalid in (foreign, "missing"):
            _expect_no_change(db, task, "TASK_CURRENT_ATTEMPT_MISMATCH", lifecycle="ACTIVE", current_attempt_id=invalid)
        assert db.set_task_lifecycle(task, "ACTIVE", current_attempt_id=attempt)["current_attempt_id"] == attempt
        _expect_no_change(db, task, "TASK_REVISION_CONFLICT", lifecycle="ACTIVE", expected_revision=-1)
        snapshot = db.get_task(task)
        db.close()
        db = store.UnifiedStore(db_path)
        assert db.get_task(task) == snapshot
    finally:
        db.close()
        temp.cleanup()
