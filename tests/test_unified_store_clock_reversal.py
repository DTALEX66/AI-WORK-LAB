from backend.core import unified_store

from pathlib import Path
from tempfile import TemporaryDirectory

def test_clock_reversal_does_not_restore_earlier_technical_pass():
    store_module = unified_store
    temp = TemporaryDirectory()
    path = Path(temp.name) / 'clock.sqlite3'
    db = store_module.UnifiedStore(path)
    p = db.register_project(source="design", display_name="Clock fixture", data_origin="test")
    t = db.create_task(project_id=p["project_id"], kind="design", title="Clock fixture", input_refs=[], acceptance={}, data_origin="test")["task_id"]
    a = db.create_attempt(t, idempotency_key="clock-fixture", execution_mode="MANUAL_COPY")[0]["attempt_id"]
    s = "a" * 64
    r = db.record_result(task_id=t, attempt_id=a, pack_id=None, subject_fingerprint="clock-fixture", artifact_refs=[], content_sha256=s, raw={}, data_origin="test")["result_id"]
    db.set_task_lifecycle(t, "ACTIVE", current_attempt_id=a)
    now = store_module._now
    try:
        store_module._now = lambda: "2026-12-22T10:01:00Z"
        db.record_verification(result_id=r, axis="technical", outcome="PASS", subject_fingerprint=s, evidence_refs=[{"id": "fixture"}], data_origin="test")
        store_module._now = lambda: "2026-12-22T10:00:00Z"
        db.record_verification(result_id=r, axis="technical", outcome="FAIL", subject_fingerprint=s, data_origin="test")
    finally:
        store_module._now = now
    db.close()
    db = store_module.UnifiedStore(path)
    rows = db.list_verifications(r)
    latest = db.latest_verdict(r, "technical")["outcome"]
    support = db.completion_support(t)
    assert [row["outcome"] for row in rows] == ["PASS", "FAIL"], rows
    assert latest == "FAIL", rows
    assert support["supported"] is False, support
    assert support["historical_fact"]
    print("sqlite round-trip:", [row["outcome"] for row in rows], "latest:", latest, "supported:", support["supported"])
    db.close()
    temp.cleanup()

def test_clock_reversal_does_not_make_older_artifact_current():
    store_module = unified_store
    temp = TemporaryDirectory()
    path = Path(temp.name) / 'results.sqlite3'
    db = store_module.UnifiedStore(path)
    p = db.register_project(source="design", display_name="Result fixture", data_origin="test")
    t = db.create_task(project_id=p["project_id"], kind="design", title="Result fixture", input_refs=[], acceptance={}, data_origin="test")["task_id"]
    a = db.create_attempt(t, idempotency_key="result-fixture", execution_mode="MANUAL_COPY")[0]["attempt_id"]
    db.set_task_lifecycle(t, "ACTIVE", current_attempt_id=a)
    now = store_module._now
    try:
        store_module._now = lambda: "2026-12-22T10:01:00Z"
        r1 = db.record_result(task_id=t, attempt_id=a, pack_id=None, subject_fingerprint="fixture", artifact_refs=[], content_sha256="a"*64, raw={}, data_origin="test")["result_id"]
        db.record_verification(result_id=r1, axis="technical", outcome="PASS", subject_fingerprint="a"*64, evidence_refs=[{"id": "fixture"}], data_origin="test")
        store_module._now = lambda: "2026-12-22T10:00:00Z"
        r2 = db.record_result(task_id=t, attempt_id=a, pack_id=None, subject_fingerprint="fixture", artifact_refs=[], content_sha256="b"*64, raw={}, data_origin="test")["result_id"]
    finally:
        store_module._now = now
    db.close()
    db = store_module.UnifiedStore(path)
    expected = [r1, r2]
    for filters in ({}, {"task_id":t}, {"attempt_id":a}, {"task_id":t,"attempt_id":a}):
        assert [row["result_id"] for row in db.list_results(**filters)] == expected
    support = db.completion_support(t)
    assert support["chain"]["result_id"] == expected[-1]
    assert support["supported"] is False
    assert support["historical_fact"]
    print("4 result list branches: latest V2, supported:", support["supported"])
    db.close()
    temp.cleanup()
