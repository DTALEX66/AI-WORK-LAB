# SPDX-License-Identifier: MIT
"""Adapter over the migrated WORK-LAB repair-pack machinery.

This module owns no second state machine. The lifecycle truth lives in
``domains/work/workflow_core`` (repair_pack_projection / repair_state /
repair_verification) on the migrated WORK-LAB CanonicalStore; this adapter only
shapes calls between the unified attempt envelope and that machinery:

* issues and their fingerprints come from the migrated issue projection
  (``load_issues`` on the work store) — never recomputed here;
* the pack is built by ``build_repair_pack(manual=True)`` and recorded with
  ``record_pack`` (a draft, never a decision);
* approval resolves a grant in the trusted grants record (fail closed);
* handoff declarations are user statements only;
* the technical verdict is ``verify_repair_record`` re-reading the store now.
"""
from __future__ import annotations

import hashlib
import sys
from pathlib import Path

TARGET_ROOT = Path(__file__).resolve().parents[2]
if str(TARGET_ROOT) not in sys.path:
    sys.path.insert(0, str(TARGET_ROOT))

from domains.work.workflow_core import repair_pack_projection as pack_projection
from domains.work.workflow_core import repair_state
from domains.work.workflow_core import repair_verification
from domains.work.workflow_core.canonical_store import CanonicalStore
from domains.work.workflow_core.issue_projection import load_issues

WORK_GATE_RELATIVE_PATH = pack_projection.OWN_GATE_RELATIVE_PATH


class WorkPackError(ValueError):
    """A pack operation the WORK-LAB machinery refused (message carries its reason)."""


class WorkPacks:
    """The work-side pack lifecycle bound to one CanonicalStore + grants path."""

    def __init__(self, store_path: Path, grants_path: Path | None):
        self.store = CanonicalStore(Path(store_path))
        self.grants_path = grants_path

    def close(self) -> None:
        self.store.close()

    # -- issues --------------------------------------------------------------
    def issues_now(self):
        """(issues, summary, absent_reason) straight from the migrated projection."""
        return load_issues(self.store)

    # -- owner-selected local verification entry -------------------------------
    @staticmethod
    def _root_binding(root: Path) -> str:
        return hashlib.sha256(str(root.resolve()).encode("utf-8")).hexdigest()

    def verifier(self, *, project_id: str, project_root: str) -> dict:
        root = Path(project_root)
        definition = self.store.get_project_definition(project_id) or {}
        configured = definition.get("owner_verification")
        if configured is None:
            return {"state": "UNSET", "entry": None}
        entry = configured.get("entry") if isinstance(configured, dict) else None
        if not isinstance(entry, dict):
            return {"state": "STALE", "entry": None, "stale_reason": "VERIFIER_SETTING_INVALID"}

        def stale(reason: str) -> dict:
            return {"state": "STALE", "entry": entry, "stale_reason": reason}

        try:
            if not root.is_dir():
                return stale("PROJECT_ROOT_UNAVAILABLE")
            if configured.get("root_binding") != self._root_binding(root):
                return stale("PROJECT_ROOT_CHANGED")
        except (OSError, ValueError, RuntimeError):
            return stale("PROJECT_ROOT_UNAVAILABLE")
        try:
            current = pack_projection.inspect_project_verifier(root, entry.get("path"))
        except ValueError:
            return stale("VERIFIER_FILE_UNAVAILABLE")
        if current != entry:
            return stale("VERIFIER_CONTENT_CHANGED")
        return {"state": "REGISTERED", "entry": entry}

    def save_verifier(self, *, project_id: str, project_root: str, project_name: str,
                      path: str | None, expected_sha256: str | None) -> dict:
        root = Path(project_root)
        if path is not None:
            entry = pack_projection.inspect_project_verifier(root, path)
            if expected_sha256 is None:
                return {"state": "PREVIEW", "entry": entry}
            if expected_sha256 != entry["sha256"]:
                raise WorkPackError("WORK_VERIFIER_CHANGED")
        elif expected_sha256 is not None:
            raise WorkPackError("WORK_VERIFIER_PATH_INVALID")
        definition = self.store.get_project_definition(project_id) or {
            "project_id": project_id, "display_name": project_name}
        if path is None:
            definition.pop("owner_verification", None)
        else:
            definition["owner_verification"] = {"entry": entry, "root_binding": self._root_binding(root)}
        self.store.upsert_project_definition(project_id, definition)
        return self.verifier(project_id=project_id, project_root=project_root)

    # -- build & record --------------------------------------------------------
    def build_and_record_pack(self, *, project_id: str, project_root: str, rework_scope: str = "") -> dict:
        """Build the manual pack for one project's open issues and record the draft."""
        issues, _summary, absent_reason = self.issues_now()
        if issues is None:
            raise WorkPackError("WORK_ISSUE_SOURCE_ABSENT " + repr(absent_reason))
        root = Path(project_root).resolve()
        project_ids = {project_id}
        project_ids.update(row["project_id"] for row in self.store.list_projects()
                           if row.get("root_path") and Path(row["root_path"]).resolve() == root)
        # Unattributed rows describe shared collectors; project-owned rows must bind this root.
        open_rows = [row for row in issues if row.get("status") == "OPEN"
                     and (row.get("projectId") is None or row["projectId"] in project_ids)]
        if not open_rows:
            raise WorkPackError("WORK_NO_OPEN_ISSUES")
        attached = {"projectId": project_id, "root_path": project_root}
        verifier = self.verifier(project_id=project_id, project_root=project_root)
        if verifier["state"] != "UNSET":
            attached["project_verification"] = verifier["entry"] if verifier["state"] == "REGISTERED" else None
        pack, reason = pack_projection.build_repair_pack(
            adapter=None, project_id=project_id, bound_rows=open_rows,
            projects=[attached],
            registry=None, generated_at=repair_state._now_string(), manual=True, rework_scope=rework_scope)
        if pack is None:
            raise WorkPackError("WORK_PACK_NOT_BUILT " + repr(reason))
        try:
            record = repair_state.record_pack(self.store, pack)
        except ValueError as conflict:
            # the pack id is content-addressed: identical issues + executor mean the
            # SAME durable row — a retry reuses it instead of minting a duplicate
            existing = self.store.read_action_plan(str(pack.get("packId") or ""))
            if existing is None:
                raise
            record = existing
        stored_pack = (record.get("payload") or {}).get("pack")
        if not isinstance(stored_pack, dict):
            raise WorkPackError("WORK_PACK_SNAPSHOT_MISSING")
        return {"pack": stored_pack, "record": record,
                "handoff_text": pack_projection.render_handoff_text(stored_pack)}

    def read_record(self, plan_id: str) -> dict | None:
        return repair_state.read_record(self.store, plan_id)

    def manual_pack_readback(self, plan_id: str) -> dict:
        record = self.read_record(plan_id) or {}
        pack = (record.get("payload") or {}).get("pack")
        if not isinstance(pack, dict) or pack.get("packId") != plan_id:
            raise WorkPackError("WORK_PACK_SNAPSHOT_MISSING")
        return {"pack_id": plan_id, "status": record["status"], "version": record["version"],
                "readiness": pack.get("readiness"),
                "handoff_text": pack_projection.render_handoff_text(pack)}

    # -- lifecycle ---------------------------------------------------------------
    def approve(self, plan_id: str, *, authorization_ref: str, expected_version: int) -> dict:
        grants, _state = repair_state.load_grants(self.grants_path)
        if not grants:
            raise WorkPackError("WORK_GRANTS_ABSENT approval without a resolvable grant is self-grant")
        return repair_state.approve_pack(self.store, plan_id,
                                         authorization_ref=authorization_ref,
                                         grants=grants, expected_version=expected_version)

    def declare_handoff(self, plan_id: str, *, claim: str, expected_version: int,
                        target_version: str | None = None, channel: str | None = None,
                        claimed_recipient: str | None = None) -> dict:
        return repair_state.declare_handoff(
            self.store, plan_id, claim=claim, expected_version=expected_version,
            target_version=target_version, channel=channel,
            claimed_recipient=claimed_recipient)

    def record_outcome(self, plan_id: str, *, outcome: str, evidence_level: str,
                       evidence_refs: list, expected_version: int,
                       detail: str | None = None) -> dict:
        return repair_state.record_outcome(
            self.store, plan_id, outcome=outcome, evidence_level=evidence_level,
            evidence_refs=evidence_refs, expected_version=expected_version, detail=detail)

    # -- verification ---------------------------------------------------------
    def verify(self, pack: dict) -> dict:
        """Independent technical verdict: the projection is re-read right now."""
        issues, summary, absent_reason = self.issues_now()
        return repair_verification.verify_repair_record(
            pack=pack, issues_now=issues, summary_now=summary,
            absent_reason=absent_reason, verified_at=repair_state._now_string())
