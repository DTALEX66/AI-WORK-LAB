"""Regression: a terminal task cannot receive new return-for-revision verdicts."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from backend.core.unified_store import StoreError, UnifiedStore


class TerminalResultRevisionTests(unittest.TestCase):
    def check_lifecycle(self, lifecycle, allowed):
        with TemporaryDirectory(prefix="aiwork-terminal-return-") as td:
            path = Path(td) / "fixture.sqlite"
            db = UnifiedStore(path)
            try:
                p = db.register_project(source="design", display_name="fixture", data_origin="test")
                task = db.create_task(project_id=p["project_id"], kind="design",
                    title="fixture", input_refs=[], acceptance={}, data_origin="test")
                tid = task["task_id"]
                a, _ = db.create_attempt(tid, idempotency_key="one", execution_mode="MANUAL_COPY")
                result = db.record_result(task_id=tid, attempt_id=a["attempt_id"], pack_id=None,
                    subject_fingerprint="x", artifact_refs=[], content_sha256="a"*64,
                    raw={}, data_origin="test")
                db.set_task_lifecycle(tid, "ACTIVE", current_attempt_id=a["attempt_id"])
                if lifecycle != "ACTIVE":
                    db.set_task_lifecycle(tid, lifecycle, current_attempt_id=a["attempt_id"])
                before = db.get_task(tid)
                if allowed:
                    verdict = db.request_current_result_revision(result=result, detail="return test")
                    self.assertTrue(verdict["checks"]["revision_requested"])
                else:
                    with self.assertRaisesRegex(StoreError, "REVIEW_SUBJECT_NOT_CURRENT"):
                        db.request_current_result_revision(result=result, detail="return test")
                rows = db.list_verifications(result["result_id"])
                self.assertEqual(len(rows), int(allowed))
                after = db.get_task(tid)
                if allowed:
                    self.assertEqual(after["lifecycle"], before["lifecycle"])
                    self.assertEqual(after["current_attempt_id"], before["current_attempt_id"])
                else:
                    self.assertEqual(after, before)
            finally:
                db.close()
            # Real isolated SQLite reopen, not a duplicated database model.
            db = UnifiedStore(path)
            try:
                self.assertEqual(db.get_task(tid), after)
                self.assertEqual(db.list_verifications(result["result_id"]), rows)
            finally:
                db.close()

    def test_active_return_is_retained_after_reopen(self):
        self.check_lifecycle("ACTIVE", True)

    def test_cancelled_rejects_without_persisting_verdict(self):
        self.check_lifecycle("CANCELLED", False)

    def test_archived_rejects_without_persisting_verdict(self):
        self.check_lifecycle("ARCHIVED", False)


if __name__ == "__main__":
    unittest.main()
