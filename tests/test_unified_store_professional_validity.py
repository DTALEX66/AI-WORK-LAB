from pathlib import Path
from tempfile import TemporaryDirectory

from backend.core import unified_store as store


def _readiness(validity, evidence, *, matching_subject=True):
    temp = TemporaryDirectory()
    path = Path(temp.name) / "work.sqlite3"
    db = store.UnifiedStore(path)
    try:
        p = db.register_project(source="design", display_name="Test only", data_origin="test")["project_id"]
        t = db.create_task(project_id=p, kind="design", title="Check required sign-off", input_refs=[],
                           acceptance={}, professional_required=True, data_origin="test")["task_id"]
        a = db.create_attempt(t, idempotency_key="fixture", execution_mode="MANUAL_COPY")[0]["attempt_id"]
        db.set_task_lifecycle(t, "ACTIVE", current_attempt_id=a)
        digest = "a" * 64
        r = db.record_result(task_id=t, attempt_id=a, pack_id=None, subject_fingerprint="fixture",
                             artifact_refs=[], content_sha256=digest, raw={}, data_origin="test")["result_id"]
        db.record_verification(result_id=r, axis="technical", outcome="PASS", subject_fingerprint=digest,
                               evidence_refs=[{"id":"fixture-technical"}], data_origin="test")
        db.record_verification(result_id=r, axis="professional", outcome="PASS", subject_fingerprint=digest if matching_subject else "b"*64,
                               approval_ref="fixture-local-receipt", identity_state="ATTESTED_AT_LOCAL_GATE",
                               current_validity=validity, evidence_refs=evidence, data_origin="test")
        db.close()
        db = store.UnifiedStore(path)
        return db.completion_support(t)
    finally:
        db.close()
        temp.cleanup()


def test_only_current_professional_verdict_supports_readiness():
    for validity in ("STALE", "SUPERSEDED", "UNVERIFIABLE", "NOT_APPLICABLE"):
        result = _readiness(validity, [{"id":"fixture-professional"}])
        assert not result["supported"], validity
        assert any(msg.startswith("PROFESSIONAL_ACCEPTANCE_NOT_CURRENT") for msg in result["problems"])
    assert _readiness("CURRENT", [{"id":"fixture-professional"}])["supported"]


def test_required_professional_verdict_must_retain_evidence():
    result = _readiness("CURRENT", [])
    assert not result["supported"]
    assert any(msg.startswith("PROFESSIONAL_ACCEPTANCE_WITHOUT_EVIDENCE") for msg in result["problems"])


def test_professional_verdict_must_match_result_content():
    result = _readiness("CURRENT", [{"id":"fixture-professional"}], matching_subject=False)
    assert not result["supported"]
    assert any(msg.startswith("PROFESSIONAL_ACCEPTANCE_SUBJECT_MISMATCH") for msg in result["problems"])
