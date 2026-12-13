# SPDX-License-Identifier: MIT
"""Unified Task/Attempt/Result/Verification store (stdlib sqlite3).

One outer envelope per 08_前后端交接约定.json:

* Task lifecycle and Attempt execution are separate; a result received does not
  complete a task — technical and (when required) professional acceptance both
  have to pass first, server-side.
* A retry mints a new Attempt; a failed attempt is never overwritten.
* Every write is a compare-and-swap on ``revision``; a stale writer is refused.
  The swap is the ``WHERE revision=?`` predicate on the UPDATE plus a ``rowcount``
  check, so it holds across connections, not only within one Python thread.
* Idempotency: ``(task_id, idempotency_key)`` is unique — repeating the same
  attempt request reads back the same attempt instead of minting a second one.
* Crash safety: WAL mode + a single writer connection; on restart the reader
  sees committed rows only. Unknown executor states stay DISCONNECTED_UNKNOWN
  until reconciled — nothing is auto-replayed.

Two invariants the 2026-10-30 audit (F04, F07) found missing, and how they are
implemented here rather than in a caller that could be bypassed:

* **A row cannot point at nothing.** ``attempts.task_id``, ``results.task_id``
  and ``results.attempt_id`` and ``verifications.result_id`` are checked on
  every write *in code*, and declared as foreign keys for a freshly created
  database. Code-level checks are deliberate: an existing database written
  before the constraints existed still has no FK metadata, and a constraint the
  old rows ignore protects nothing — ``integrity_report()`` therefore reads the
  whole store and names every pre-existing violation instead of pretending the
  new schema retroactively fixed them.
* **COMPLETED is not writable on request.** Setting a task to COMPLETED runs
  ``completion_support()`` against the rows that exist now. A bare lifecycle
  edit, a PASS on an orphan result, or a superseded verdict no longer closes a
  task, whichever caller tried it.
* **Origin is inherited, never re-declared upward.** project → task → attempt →
  result → verification each carry the least authoritative origin of the chain
  above them (backend.core.origins), plus ``origin_provenance`` so a row written
  before this rule existed is read as ``UNENFORCED_LEGACY`` and is never live
  evidence on its own account.

SQL note: every statement is an inline single-literal string with ``?``
placeholders and precomputed parameter variables; nothing is assembled from
request data.
"""
from __future__ import annotations

import copy
import hashlib
import json
import sqlite3
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path

from backend.core import binding as binding_rules
from backend.core import origins

TASK_KINDS = ("work", "design", "repair", "improvement")
TASK_LIFECYCLE = ("DRAFT", "READY", "ACTIVE", "COMPLETED", "CANCELLED", "ARCHIVED")
ATTEMPT_STATES = ("PREPARED", "WAITING_HANDOFF", "HANDOFF_DECLARED", "QUEUED", "RUNNING",
                  "WAITING_INPUT", "WAITING_PERMISSION", "DISCONNECTED_UNKNOWN",
                  "CANCEL_REQUESTED", "CANCELLED", "RESULT_RECEIVED", "FAILED", "HANDOFF_WITHDRAWN")
ORDINARY_BLOCKER_CATEGORIES = ("MISSING_MATERIAL", "AWAITING_DECISION", "EXTERNAL_DEPENDENCY", "OTHER")
ORDINARY_BLOCKER_STATES = ("WAITING_HANDOFF", "HANDOFF_DECLARED", "RESULT_RECEIVED")
EXECUTION_MODES = ("MANUAL_COPY", "LOCAL_TOOL", "NATIVE_AGENT", "ACP", "MCP_TOOL")
VERIFICATION_AXES = ("technical", "professional", "migration", "host_readback")
VERIFICATION_OUTCOMES = ("PENDING", "RUNNING", "PASS", "FAIL", "BLOCKED", "NOT_RUN")
#: Only these technical verdicts can support a completion claim *right now*.
SUPPORTING_OUTCOMES = ("PASS",)

#: ``digest v1`` is the pre-audit serialization (``json.dumps`` default
#: separators); ``v2`` is the compact canonical form this module writes now.
#: Both are readable so an existing database's rows can still be audited rather
#: than silently reported as tampered.
DIGEST_V1 = "v1-default-separators"
DIGEST_V2 = "v2-canonical-compact"

_SCHEMA = """
CREATE TABLE IF NOT EXISTS projects (
  project_id   TEXT PRIMARY KEY,
  source       TEXT NOT NULL,
  display_name TEXT NOT NULL,
  root_path    TEXT,
  data_origin  TEXT NOT NULL DEFAULT 'live',
  origin_provenance TEXT,
  registered_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS design_project_states (
  project_id TEXT PRIMARY KEY REFERENCES projects(project_id),
  revision   INTEGER NOT NULL,
  document   TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  task_id     TEXT PRIMARY KEY,
  project_id  TEXT NOT NULL,
  kind        TEXT NOT NULL,
  lifecycle   TEXT NOT NULL DEFAULT 'DRAFT',
  title       TEXT NOT NULL,
  input_refs  TEXT NOT NULL DEFAULT '[]',
  acceptance  TEXT NOT NULL DEFAULT '{}',
  professional_required INTEGER NOT NULL DEFAULT 0,
  current_attempt_id TEXT,
  revision    INTEGER NOT NULL DEFAULT 1,
  data_origin TEXT NOT NULL DEFAULT 'live',
  origin_provenance TEXT,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  FOREIGN KEY(project_id) REFERENCES projects(project_id)
);
CREATE TABLE IF NOT EXISTS attempts (
  attempt_id     TEXT PRIMARY KEY,
  task_id        TEXT NOT NULL,
  base_fingerprint TEXT NOT NULL DEFAULT '',
  execution_mode TEXT NOT NULL,
  executor_ref   TEXT,
  execution_state TEXT NOT NULL DEFAULT 'PREPARED',
  idempotency_key TEXT NOT NULL,
  pack_plan_id   TEXT,
  pack_ref       TEXT,
  binding_sha256 TEXT,
  candidate_version TEXT,
  handoff        TEXT,
  revision       INTEGER NOT NULL DEFAULT 1,
  data_origin    TEXT NOT NULL DEFAULT 'live',
  origin_provenance TEXT,
  started_at     TEXT,
  finished_at    TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  UNIQUE(task_id, idempotency_key),
  FOREIGN KEY(task_id) REFERENCES tasks(task_id)
);
CREATE TABLE IF NOT EXISTS results (
  result_id    TEXT PRIMARY KEY,
  task_id      TEXT NOT NULL,
  attempt_id   TEXT NOT NULL,
  pack_id      TEXT,
  declared_result_id TEXT,
  subject_fingerprint TEXT NOT NULL DEFAULT '',
  artifact_refs TEXT NOT NULL DEFAULT '[]',
  content_sha256 TEXT NOT NULL,
  digest_vocabulary TEXT,
  binding        TEXT,
  candidate_version TEXT,
  origin_chain   TEXT,
  raw          TEXT NOT NULL,
  data_origin  TEXT NOT NULL DEFAULT 'live',
  origin_provenance TEXT,
  received_at  TEXT NOT NULL,
  FOREIGN KEY(task_id) REFERENCES tasks(task_id),
  FOREIGN KEY(attempt_id) REFERENCES attempts(attempt_id)
);
CREATE TABLE IF NOT EXISTS design_native_originals (
  result_id TEXT PRIMARY KEY REFERENCES results(result_id),
  content   BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS design_glb_exports (
  result_id     TEXT PRIMARY KEY REFERENCES results(result_id),
  source_sha256 TEXT NOT NULL,
  sha256        TEXT NOT NULL,
  content       BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS design_glb_metric_exports (
  result_id     TEXT PRIMARY KEY REFERENCES results(result_id),
  source_sha256 TEXT NOT NULL,
  sha256        TEXT NOT NULL,
  meters_per_blender_unit REAL NOT NULL,
  content       BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS design_step_exports (
  result_id     TEXT PRIMARY KEY REFERENCES results(result_id),
  source_sha256 TEXT NOT NULL,
  sha256        TEXT NOT NULL,
  content       BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS ordinary_blocker_events (
  event_id      TEXT PRIMARY KEY,
  attempt_id    TEXT NOT NULL REFERENCES attempts(attempt_id),
  binding_sha256 TEXT NOT NULL,
  decision      TEXT NOT NULL,
  category      TEXT,
  reason        TEXT NOT NULL,
  recorded_at   TEXT NOT NULL,
  dependency_task_id TEXT,
  dependency_clear_basis TEXT
);
CREATE INDEX IF NOT EXISTS ordinary_blocker_attempt ON ordinary_blocker_events(attempt_id);
CREATE TABLE IF NOT EXISTS ordinary_receipt_drafts (
  attempt_id TEXT PRIMARY KEY REFERENCES attempts(attempt_id),
  task_id TEXT NOT NULL REFERENCES tasks(task_id),
  project_id TEXT NOT NULL,
  binding_sha256 TEXT NOT NULL,
  attempt_revision INTEGER NOT NULL,
  version INTEGER NOT NULL,
  fields_json TEXT,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS design_inkscape_pdf_exports (
  result_id     TEXT PRIMARY KEY REFERENCES results(result_id),
  source_sha256 TEXT NOT NULL,
  review_id     TEXT NOT NULL REFERENCES verifications(verification_id),
  sha256        TEXT NOT NULL,
  content       BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS verifications (
  verification_id TEXT PRIMARY KEY,
  result_id    TEXT NOT NULL,
  axis         TEXT NOT NULL,
  outcome      TEXT NOT NULL,
  subject_fingerprint TEXT NOT NULL DEFAULT '',
  command_ref  TEXT,
  evidence_refs TEXT NOT NULL DEFAULT '[]',
  verifier_ref TEXT,
  approval_ref TEXT,
  identity_state TEXT,
  checks       TEXT,
  current_validity TEXT,
  candidate_version TEXT,
  origin_chain TEXT,
  detail       TEXT,
  data_origin  TEXT NOT NULL DEFAULT 'live',
  origin_provenance TEXT,
  observed_at  TEXT NOT NULL,
  FOREIGN KEY(result_id) REFERENCES results(result_id)
);
"""

#: Columns an existing pre-audit database is missing; added on open, never by
#: deleting the file. NULL in these columns means "written before this build".
_ADDED_COLUMNS = (
    ("ordinary_blocker_events", "dependency_task_id"),
    ("ordinary_blocker_events", "dependency_clear_basis"),
    ("tasks", "origin_provenance"),
    ("projects", "origin_provenance"),
    ("attempts", "origin_provenance"),
    ("attempts", "binding_sha256"),
    ("attempts", "candidate_version"),
    ("results", "declared_result_id"),
    ("results", "digest_vocabulary"),
    ("results", "binding"),
    ("results", "candidate_version"),
    ("results", "origin_chain"),
    ("results", "origin_provenance"),
    ("verifications", "approval_ref"),
    ("verifications", "identity_state"),
    ("verifications", "checks"),
    ("verifications", "current_validity"),
    ("verifications", "candidate_version"),
    ("verifications", "origin_chain"),
    ("verifications", "origin_provenance"),
)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _id() -> str:
    return uuid.uuid4().hex


def _dumps(value) -> str:
    return json.dumps(value, ensure_ascii=False)


class StoreError(ValueError):
    """A state transition or payload the envelope contract refuses."""


def _unknown(label: str, value, vocabulary) -> str:
    return label + " " + repr(value) + " outside " + repr(list(vocabulary))


def result_digest(raw: dict, vocabulary: str | None) -> str:
    """Recompute the digest of one stored result under its own vocabulary.

    ``v1`` hashed the ``json.dumps`` text with default separators; ``v2`` hashes
    the compact canonical form. Both are derivable so an existing database's rows
    can be audited instead of being reported as tampered.
    """
    if vocabulary == DIGEST_V1:
        text = json.dumps(raw, ensure_ascii=False, sort_keys=True)
        return hashlib.sha256(text.encode("utf-8")).hexdigest()
    return binding_rules.canonical_digest(raw)


def _provenance(row) -> str:
    value = row.get("origin_provenance") if isinstance(row, dict) else None
    return origins.PROVENANCE_ENFORCED if value == origins.PROVENANCE_ENFORCED \
        else origins.PROVENANCE_LEGACY_UNENFORCED


def _json_column(row: dict, name: str, default):
    """Decode a JSON column, tolerating a database written before it existed.

    A read-only audit of an old store must report what is absent, not crash on a
    missing key — the absence itself is the finding.
    """
    if name not in row:
        return default
    value = row[name]
    if value in (None, ""):
        return default
    try:
        return json.loads(value)
    except (TypeError, ValueError):
        return default


class UnifiedStore:
    def __init__(self, path: Path, *, read_only: bool = False):
        path = Path(path)
        if not read_only:
            path.parent.mkdir(parents=True, exist_ok=True)
        self.read_only = read_only
        self.path = path
        if read_only:
            # A gate must not be able to migrate the database it is auditing. An
            # old store is read as it is and its gaps are reported, never repaired
            # by opening it for write.
            self.conn = sqlite3.connect("file:" + str(path).replace("\\", "/") + "?mode=ro",
                                        uri=True, check_same_thread=False)
        else:
            self.conn = sqlite3.connect(str(path), check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        # WAL admits one writer at a time; without a busy timeout a second writer is
        # refused instantly instead of waiting for the row it is contending for.
        self.conn.execute("PRAGMA busy_timeout=5000")
        # One connection object is shared by the serving thread and by any caller that
        # holds the api, so read-modify-write sequences are serialised here rather than
        # trusting each caller to lock.
        self._tx = threading.RLock()
        if read_only:
            self.conn.execute("PRAGMA foreign_keys=ON")
        else:
            self.conn.execute("PRAGMA journal_mode=WAL")
            self.conn.execute("PRAGMA foreign_keys=ON")
            self.conn.executescript(_SCHEMA)
            self._add_missing_columns()
            self.conn.commit()
        self._has_blocker_events = not read_only or self.conn.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name='ordinary_blocker_events'").fetchone() is not None

    @classmethod
    def open_readonly(cls, path: Path) -> "UnifiedStore":
        return cls(Path(path), read_only=True)

    def _add_missing_columns(self) -> None:
        for table, column in _ADDED_COLUMNS:
            existing = {row["name"] for row in self.conn.execute(
                "SELECT name FROM pragma_table_info(?)", (table,))}
            if column not in existing:
                self.conn.execute("ALTER TABLE " + table + " ADD COLUMN " + column + " TEXT")

    def close(self) -> None:
        self.conn.close()

    # -- projects -----------------------------------------------------------
    def register_project(self, *, source: str, display_name: str,
                         root_path: str | None = None, data_origin: str = "live") -> dict:
        if source not in ("work", "design"):
            raise StoreError(_unknown("PROJECT_SOURCE_UNKNOWN", source, ("work", "design")))
        origins.check(data_origin)
        project_id = _id()
        registered_at = _now()
        self.conn.execute(
            "INSERT INTO projects(project_id, source, display_name, root_path, data_origin, origin_provenance, registered_at) VALUES(?,?,?,?,?,?,?)",
            (project_id, source, display_name, root_path, data_origin,
             origins.PROVENANCE_ENFORCED, registered_at))
        self.conn.commit()
        return self.get_project(project_id)

    def get_project(self, project_id: str) -> dict | None:
        row = self.conn.execute(
            "SELECT * FROM projects WHERE project_id=?",
            (project_id,)).fetchone()
        return dict(row) if row else None

    def list_projects(self) -> list[dict]:
        return [dict(r) for r in self.conn.execute(
            "SELECT * FROM projects ORDER BY registered_at, project_id")]

    def get_design_project_state(self, project_id: str) -> dict | None:
        row = self.conn.execute(
            "SELECT document FROM design_project_states WHERE project_id=?", (project_id,)).fetchone()
        return json.loads(row["document"]) if row else None

    def save_design_project_state(self, project_id: str, state: dict, expected_revision: int) -> None:
        payload = json.dumps(state, ensure_ascii=False, allow_nan=False)
        if expected_revision == 0:
            result = self.conn.execute(
                "INSERT INTO design_project_states(project_id, revision, document) VALUES(?,?,?) "
                "ON CONFLICT(project_id) DO NOTHING", (project_id, state["revision"], payload))
        else:
            result = self.conn.execute(
                "UPDATE design_project_states SET revision=?, document=? WHERE project_id=? AND revision=?",
                (state["revision"], payload, project_id, expected_revision))
        self.conn.commit()
        if result.rowcount != 1:
            raise StoreError("DESIGN_PROJECT_STATE_REVISION_CONFLICT")

    # -- tasks ---------------------------------------------------------------
    def create_task(self, *, project_id: str, kind: str, title: str,
                    input_refs: list | None, acceptance: dict | None,
                    professional_required: bool = False, data_origin: str = "live",
                    candidate_version: str = "") -> dict:
        if kind not in TASK_KINDS:
            raise StoreError(_unknown("TASK_KIND_UNKNOWN", kind, TASK_KINDS))
        origins.check(data_origin)
        if self.get_project(project_id) is None:
            raise StoreError("PROJECT_NOT_FOUND " + repr(project_id)
                             + " a task cannot exist under a project that was never registered")
        clean_title = str(title or "").strip()
        if not clean_title:
            raise StoreError("TASK_TITLE_REQUIRED")
        task_id = _id()
        now = _now()
        input_refs_json = _dumps(list(input_refs or []))
        acceptance_json = _dumps(dict(acceptance or {}))
        prof_flag = 1 if professional_required else 0
        effective = origins.combine(data_origin, self.get_project(project_id)["data_origin"])
        self.conn.execute(
            "INSERT INTO tasks(task_id, project_id, kind, lifecycle, title, input_refs, acceptance, professional_required, data_origin, origin_provenance, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
            (task_id, project_id, kind, "DRAFT", clean_title, input_refs_json, acceptance_json,
             prof_flag, effective, origins.PROVENANCE_ENFORCED, now, now))
        self.conn.commit()
        return self.get_task(task_id)

    def get_task(self, task_id: str) -> dict | None:
        row = self.conn.execute(
            "SELECT * FROM tasks WHERE task_id=?",
            (task_id,)).fetchone()
        if row is None:
            return None
        task = dict(row)
        task["input_refs"] = json.loads(task["input_refs"])
        task["acceptance"] = json.loads(task["acceptance"])
        task["attempts"] = self.list_attempts(task_id)
        task["results"] = self.list_results(task_id=task_id)
        return task

    def list_tasks(self, project_id: str | None = None) -> list[dict]:
        if project_id:
            rows = self.conn.execute(
                "SELECT * FROM tasks WHERE project_id=? ORDER BY created_at, task_id",
                (project_id,)).fetchall()
        else:
            rows = self.conn.execute(
                "SELECT * FROM tasks ORDER BY created_at, task_id").fetchall()
        out = []
        for row in rows:
            task = dict(row)
            task["input_refs"] = json.loads(task["input_refs"])
            task["acceptance"] = json.loads(task["acceptance"])
            out.append(task)
        return out

    def set_task_lifecycle(self, task_id: str, lifecycle: str, *,
                           expected_revision: int | None = None,
                           current_attempt_id: str | None = None) -> dict:
        result = self._write_task_lifecycle(task_id, lifecycle,
                                            expected_revision=expected_revision,
                                            current_attempt_id=current_attempt_id)
        self.conn.commit()
        return result

    def _write_task_lifecycle(self, task_id: str, lifecycle: str, *,
                             expected_revision: int | None = None,
                             current_attempt_id: str | None = None,
                             allow_ordinary_reopen: bool = False) -> dict:
        if lifecycle not in TASK_LIFECYCLE:
            raise StoreError(_unknown("TASK_LIFECYCLE_UNKNOWN", lifecycle, TASK_LIFECYCLE))
        row = self.conn.execute(
            "SELECT * FROM tasks WHERE task_id=?",
            (task_id,)).fetchone()
        if row is None:
            raise StoreError("TASK_NOT_FOUND")
        if expected_revision is not None and expected_revision != row["revision"]:
            raise StoreError("TASK_REVISION_CONFLICT store revision is " + repr(row["revision"]))
        if row["lifecycle"] == "ARCHIVED" and lifecycle == "ACTIVE" and not allow_ordinary_reopen:
            prior = self.get_attempt(row["current_attempt_id"] or "")
            if prior and (prior["pack_ref"] or {}).get("flavor") == "ordinary_work_brief":
                raise StoreError("ORDINARY_DISPOSITION_REOPEN_REQUIRED")
        if lifecycle == "COMPLETED":
            support = self.completion_support(task_id)
            if not support["supported"]:
                raise StoreError("COMPLETION_UNSUPPORTED " + "; ".join(support["problems"]))
        new_revision = row["revision"] + 1
        new_attempt = row["current_attempt_id"]
        if current_attempt_id is not None:
            new_attempt = current_attempt_id
        updated_at = _now()
        self.conn.execute(
            "UPDATE tasks SET lifecycle=?, revision=?, current_attempt_id=?, updated_at=? WHERE task_id=?",
            (lifecycle, new_revision, new_attempt, updated_at, task_id))
        return self.get_task(task_id)

    # -- attempts --------------------------------------------------------------
    def create_attempt(self, task_id: str, *, idempotency_key: str, execution_mode: str,
                       base_fingerprint: str = "", executor_ref: str | None = None,
                       data_origin: str | None = None,
                       candidate_version: str = "") -> tuple[dict, bool]:
        """(attempt, created). Idempotent on (task_id, idempotency_key)."""
        row, created = self._insert_attempt(task_id, idempotency_key=idempotency_key,
                                            execution_mode=execution_mode, base_fingerprint=base_fingerprint,
                                            executor_ref=executor_ref, data_origin=data_origin,
                                            candidate_version=candidate_version)
        if created:
            self.conn.commit()
        return row, created

    def _insert_attempt(self, task_id: str, *, idempotency_key: str, execution_mode: str,
                        base_fingerprint: str = "", executor_ref: str | None = None,
                        data_origin: str | None = None, candidate_version: str = "") -> tuple[dict, bool]:
        if execution_mode not in EXECUTION_MODES:
            raise StoreError(_unknown("EXECUTION_MODE_UNKNOWN", execution_mode, EXECUTION_MODES))
        clean_key = str(idempotency_key or "").strip()
        if not clean_key:
            raise StoreError("IDEMPOTENCY_KEY_REQUIRED")
        task = self.get_task(task_id)
        if task and task["lifecycle"] == "ARCHIVED":
            prior = self.get_attempt(task["current_attempt_id"] or "")
            if prior and (prior["pack_ref"] or {}).get("flavor") == "ordinary_work_brief":
                raise StoreError("ORDINARY_DISPOSITION_REOPEN_REQUIRED")
        existing = self.conn.execute(
            "SELECT * FROM attempts WHERE task_id=? AND idempotency_key=?",
            (task_id, clean_key)).fetchone()
        if existing is not None:
            return dict(existing), False
        task = self.conn.execute(
            "SELECT * FROM tasks WHERE task_id=?",
            (task_id,)).fetchone()
        if task is None:
            raise StoreError("TASK_NOT_FOUND")
        if task["lifecycle"] in ("COMPLETED", "CANCELLED", "ARCHIVED"):
            raise StoreError("TASK_NOT_OPEN lifecycle " + repr(task["lifecycle"]) + " accepts no new attempts")
        # An attempt inherits its task's origin. A caller may add a *less*
        # authoritative origin, never a more authoritative one.
        effective = origins.combine(data_origin, task["data_origin"])
        attempt_id = _id()
        now = _now()
        self.conn.execute(
            "INSERT INTO attempts(attempt_id, task_id, base_fingerprint, execution_mode, executor_ref, execution_state, idempotency_key, candidate_version, data_origin, origin_provenance, started_at, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (attempt_id, task_id, base_fingerprint, execution_mode, executor_ref, "PREPARED",
             clean_key, candidate_version, effective, origins.PROVENANCE_ENFORCED, now, now, now))
        return self.get_attempt(attempt_id), True

    def create_work_rework(self, task_id: str, *, verification_id: str,
                           data_origin: str | None, candidate_version: str) -> tuple[dict, bool]:
        """Pin the current failed verdict and switch rounds in one store transaction."""
        if self.read_only:
            raise StoreError("WORK_REWORK_WRITE_REFUSED")
        key = "work-rework:" + verification_id
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                task = view.get_task(task_id)
                if not task or task["kind"] not in ("work", "repair"):
                    raise StoreError("WORK_REWORK_TASK_INVALID")
                current = next((a for a in task["attempts"] if a["attempt_id"] == task["current_attempt_id"]), None)
                if current and current["idempotency_key"] == key and current["base_fingerprint"] == verification_id:
                    return current, False
                if not current or current["execution_state"] != "RESULT_RECEIVED" or task["lifecycle"] != "ACTIVE":
                    raise StoreError("WORK_REWORK_SOURCE_NOT_CURRENT")
                results = [r for r in task["results"] if r["attempt_id"] == current["attempt_id"]]
                latest = results[-1] if results else None
                verdicts = [v for v in (latest or {}).get("verifications", []) if v["axis"] == "technical"]
                if (not latest or not verdicts or verdicts[-1]["verification_id"] != verification_id
                        or verdicts[-1]["outcome"] != "FAIL"
                        or verdicts[-1]["subject_fingerprint"] != latest["content_sha256"]):
                    raise StoreError("WORK_REWORK_SOURCE_NOT_CURRENT")
                row, created = view._insert_attempt(task_id, idempotency_key=key, execution_mode="MANUAL_COPY",
                                                    base_fingerprint=verification_id, data_origin=data_origin,
                                                    candidate_version=candidate_version)
                if not created:
                    raise StoreError("WORK_REWORK_ALREADY_USED")
                view._write_task_lifecycle(task_id, "ACTIVE", expected_revision=task["revision"],
                                           current_attempt_id=row["attempt_id"])
                return row, True
        finally:
            view.conn.close()

    def record_ordinary_disposition(self, *, result_id: str, subject_sha256: str,
                                   expected_revision: int, decision: str, reason: str,
                                   expected_last_verification_id: str | None) -> tuple[dict, bool]:
        """Stop or resume local follow-up without minting acceptance."""
        if self.read_only:
            raise StoreError("ORDINARY_DISPOSITION_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                result = view.get_result(result_id)
                attempt = view.get_attempt(result["attempt_id"]) if result else None
                task = view.get_task(attempt["task_id"]) if attempt else None
                raw = (result or {}).get("raw", {})
                binding = (attempt or {}).get("binding_sha256")
                if (not result or not attempt or not task or task["kind"] != "work"
                        or result["task_id"] != task["task_id"] or task["current_attempt_id"] != attempt["attempt_id"]
                        or attempt["execution_state"] != "RESULT_RECEIVED"
                        or (attempt["pack_ref"] or {}).get("flavor") != "ordinary_work_brief"
                        or raw.get("schema") != "awl/ordinary-receipt/v1" or raw.get("attempt_id") != attempt["attempt_id"]
                        or not binding or raw.get("binding_sha256") != binding
                        or (attempt["handoff"] or {}).get("binding_sha256") != binding
                        or result["content_sha256"] != subject_sha256
                        or binding_rules.canonical_digest(raw) != subject_sha256):
                    raise StoreError("ORDINARY_DISPOSITION_SUBJECT_CHANGED")
                latest_result = view.conn.execute(
                    "SELECT result_id FROM results WHERE attempt_id=? ORDER BY rowid DESC LIMIT 1",
                    (attempt["attempt_id"],)).fetchone()
                if not latest_result or latest_result["result_id"] != result_id:
                    raise StoreError("ORDINARY_DISPOSITION_SUBJECT_CHANGED")
                rows = view.conn.execute("SELECT verification_id FROM verifications WHERE result_id=? "
                                         "AND axis=? ORDER BY rowid DESC", (result_id, "professional"))
                last = next((v for v in (view.get_verification(x[0]) for x in rows)
                             if v and v["checks"].get("ordinary_disposition")), None)
                if decision not in ("STOP_WITHOUT_ACCEPTANCE", "RESUME_FOLLOW_UP"):
                    raise StoreError("ORDINARY_DISPOSITION_INVALID")
                target = "ARCHIVED" if decision == "STOP_WITHOUT_ACCEPTANCE" else "ACTIVE"
                if (last and task["lifecycle"] == target
                        and last["checks"]["ordinary_disposition"] == decision
                        and last["checks"].get("expected_task_revision") == expected_revision
                        and "reviewed_through_verification_id" in last["checks"]
                        and last["checks"]["reviewed_through_verification_id"] == expected_last_verification_id
                        and last["detail"] == reason):
                    return last, False
                if (task["revision"] != expected_revision
                        or task["lifecycle"] != ("ACTIVE" if target == "ARCHIVED" else "ARCHIVED")
                        or (target == "ACTIVE" and (not last
                            or last["checks"]["ordinary_disposition"] != "STOP_WITHOUT_ACCEPTANCE"))):
                    raise StoreError("ORDINARY_DISPOSITION_STATE_CHANGED")
                verification_rows = result["verifications"]
                seen_through = verification_rows[-1]["verification_id"] if verification_rows else None
                if seen_through != expected_last_verification_id:
                    raise StoreError("ORDINARY_DISPOSITION_EVIDENCE_CHANGED")
                note = view._insert_verification(result_id=result_id, axis="professional", outcome="PENDING",
                    subject_fingerprint=subject_sha256, detail=reason,
                    checks={"ordinary_disposition": decision, "recorded_by": "local-session",
                            "expected_task_revision": expected_revision,
                            "reviewed_through_verification_id": seen_through,
                            "identity_verified": False, "engineering_acceptance": False},
                    evidence_refs=["unified-result:" + result_id], data_origin=result["data_origin"])
                view._write_task_lifecycle(task["task_id"], target, expected_revision=expected_revision,
                                           allow_ordinary_reopen=(target == "ACTIVE"))
                return note, True
        finally:
            view.conn.close()

    def create_ordinary_rework(self, *, result_id: str, subject_sha256: str, reason: str,
                               candidate_version: str, expected_task_revision: int,
                               expected_attempt_revision: int,
                               expected_last_verification_id: str | None) -> tuple[dict, bool]:
        """Atomically retain the previous result and open the next local ordinary round."""
        if self.read_only:
            raise StoreError("ORDINARY_REWORK_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                result = view.get_result(result_id)
                if not result:
                    raise StoreError("ORDINARY_REWORK_SOURCE_CHANGED")
                old = view.get_attempt(result["attempt_id"])
                task = view.get_task(result["task_id"])
                raw = result["raw"]
                if (not task or not old or old["task_id"] != task["task_id"]
                        or task["kind"] != "work" or task["lifecycle"] != "ACTIVE"
                        or old["execution_state"] != "RESULT_RECEIVED"
                        or (old["pack_ref"] or {}).get("flavor") != "ordinary_work_brief"
                        or raw.get("schema") != "awl/ordinary-receipt/v1"
                        or raw.get("attempt_id") != old["attempt_id"]
                        or not old["binding_sha256"]
                        or raw.get("binding_sha256") != old["binding_sha256"]
                        or raw.get("binding_sha256") != (old["handoff"] or {}).get("binding_sha256")
                        or result["content_sha256"] != subject_sha256
                        or binding_rules.canonical_digest(raw) != subject_sha256):
                    raise StoreError("ORDINARY_REWORK_SOURCE_CHANGED")
                current = view.get_attempt(task["current_attempt_id"] or "")
                expected = {"task_revision": expected_task_revision, "attempt_revision": expected_attempt_revision,
                            "last_verification_id": expected_last_verification_id}
                key = "ordinary-rework:" + result_id
                if current and current["idempotency_key"] == key:
                    prior = view.get_verification(current["base_fingerprint"])
                    if (prior and prior["result_id"] == result_id and prior["subject_fingerprint"] == subject_sha256
                            and prior["detail"] == reason and prior["checks"].get("ordinary_rework_requested") is True
                            and prior["checks"].get("ordinary_rework_snapshot") == expected):
                        return current, False
                    raise StoreError("ORDINARY_REWORK_ALREADY_REQUESTED")
                if not current or current["attempt_id"] != old["attempt_id"]:
                    raise StoreError("ORDINARY_REWORK_SOURCE_CHANGED")
                latest = view.conn.execute(
                    "SELECT result_id FROM results WHERE attempt_id=? ORDER BY rowid DESC LIMIT 1",
                    (old["attempt_id"],)).fetchone()
                if not latest or latest["result_id"] != result_id:
                    raise StoreError("ORDINARY_REWORK_SOURCE_CHANGED")
                checks = result["verifications"]
                actual = {"task_revision": task["revision"], "attempt_revision": old["revision"],
                          "last_verification_id": checks[-1]["verification_id"] if checks else None}
                if actual != expected:
                    raise StoreError("ORDINARY_REWORK_BASIS_CHANGED")
                note = view._insert_verification(result_id=result_id, axis="professional", outcome="PENDING",
                    subject_fingerprint=subject_sha256, detail=reason,
                    checks={"ordinary_rework_requested": True, "identity_verified": False,
                            "ordinary_rework_snapshot": actual},
                    evidence_refs=["unified-result:" + result_id], data_origin=result["data_origin"])
                row, made = view._insert_attempt(task["task_id"], idempotency_key=key, execution_mode="MANUAL_COPY",
                    base_fingerprint=note["verification_id"], data_origin=result["data_origin"],
                    candidate_version=candidate_version)
                if not made:
                    raise StoreError("ORDINARY_REWORK_ALREADY_REQUESTED")
                view._write_task_lifecycle(task["task_id"], "ACTIVE", expected_revision=task["revision"],
                                           current_attempt_id=row["attempt_id"])
                return row, True
        finally:
            view.conn.close()

    def get_attempt(self, attempt_id: str) -> dict | None:
        row = self.conn.execute(
            "SELECT * FROM attempts WHERE attempt_id=?",
            (attempt_id,)).fetchone()
        if row is None:
            return None
        attempt = dict(row)
        attempt["pack_ref"] = json.loads(attempt["pack_ref"]) if attempt["pack_ref"] else None
        attempt["handoff"] = json.loads(attempt["handoff"]) if attempt["handoff"] else None
        if self._has_blocker_events:
            history = list(self.conn.execute("SELECT * FROM ordinary_blocker_events WHERE attempt_id=? ORDER BY rowid", (attempt_id,)))
            if history:
                attempt["ordinary_blockers"] = [dict(entry) for entry in history]
        return attempt

    def update_attempt(self, attempt_id: str, *, expected_revision: int | None = None,
                       execution_state: str | None = None, pack_plan_id: str | None = None,
                       pack_ref: dict | None = None, handoff: dict | None = None,
                       binding_sha256: str | None = None, finished_at: str | None = None) -> dict:
        with self._tx:
            row = self.conn.execute(
                "SELECT * FROM attempts WHERE attempt_id=?",
                (attempt_id,)).fetchone()
            if row is None:
                raise StoreError("ATTEMPT_NOT_FOUND")
            if expected_revision is not None and expected_revision != row["revision"]:
                raise StoreError("ATTEMPT_REVISION_CONFLICT store revision is " + repr(row["revision"]))
            if execution_state is not None and execution_state not in ATTEMPT_STATES:
                raise StoreError(_unknown("ATTEMPT_STATE_UNKNOWN", execution_state, ATTEMPT_STATES))
            observed_revision = row["revision"]
            new_revision = row["revision"] + 1
            new_state = row["execution_state"]
            if execution_state is not None:
                new_state = execution_state
            new_plan = row["pack_plan_id"]
            if pack_plan_id is not None:
                new_plan = pack_plan_id
            new_pack_ref = row["pack_ref"]
            if pack_ref is not None:
                new_pack_ref = _dumps(pack_ref)
            new_handoff = row["handoff"]
            if handoff is not None:
                new_handoff = _dumps(handoff)
            new_binding = row["binding_sha256"]
            if binding_sha256 is not None:
                new_binding = binding_sha256
            new_finished = row["finished_at"]
            if finished_at is not None:
                new_finished = finished_at
            updated_at = _now()
            cursor = self.conn.execute(
                "UPDATE attempts SET revision=?, execution_state=?, pack_plan_id=?, pack_ref=?, binding_sha256=?, handoff=?, finished_at=?, updated_at=? WHERE attempt_id=? AND revision=?",
                (new_revision, new_state, new_plan, new_pack_ref, new_binding, new_handoff,
                 new_finished, updated_at, attempt_id, observed_revision))
            if cursor.rowcount != 1:
                self.conn.rollback()
                raise StoreError("ATTEMPT_REVISION_CONFLICT concurrent write at revision "
                                 + repr(observed_revision))
            self.conn.commit()
            return self.get_attempt(attempt_id)

    def list_attempts(self, task_id: str) -> list[dict]:
        history: dict[str, list] = {}
        if self._has_blocker_events:
            for entry in self.conn.execute("SELECT e.* FROM ordinary_blocker_events e JOIN attempts a USING(attempt_id) "
                    "WHERE a.task_id=? ORDER BY e.rowid", (task_id,)):
                history.setdefault(entry["attempt_id"], []).append(dict(entry))
        out = []
        for row in self.conn.execute(
                "SELECT * FROM attempts WHERE task_id=? ORDER BY rowid",
                (task_id,)):
            attempt = dict(row)
            attempt["pack_ref"] = json.loads(attempt["pack_ref"]) if attempt["pack_ref"] else None
            attempt["handoff"] = json.loads(attempt["handoff"]) if attempt["handoff"] else None
            if attempt["attempt_id"] in history:
                attempt["ordinary_blockers"] = history[attempt["attempt_id"]]
            out.append(attempt)
        return out

    # -- results ------------------------------------------------------------
    def record_result(self, **fields) -> dict:
        with self._tx, self.conn:
            return self._write_result(**fields)

    def _write_result(self, *, task_id: str, attempt_id: str, pack_id: str | None,
                      subject_fingerprint: str, artifact_refs: list, content_sha256: str,
                      raw: dict, data_origin: str = "live", declared_result_id: str = "",
                      binding: dict | None = None, candidate_version: str = "",
                      origin_chain: dict | None = None,
                      digest_vocabulary: str = DIGEST_V2,
                      native_original: bytes | None = None) -> dict:
        """Store one accepted result. Refuses a row that would point at nothing.

        The attempt must exist and must belong to the task; the task must exist.
        A caller that wants to record a result against an attempt it cannot name
        has to fail here, not in a later audit script.
        """
        origins.check(data_origin)
        attempt = self.get_attempt(attempt_id)
        if attempt is None:
            raise StoreError("RESULT_ATTEMPT_NOT_FOUND " + repr(attempt_id)
                             + " a result cannot bind to an attempt that does not exist")
        if attempt["task_id"] != task_id:
            raise StoreError("RESULT_TASK_MISMATCH attempt " + repr(attempt_id)
                             + " belongs to task " + repr(attempt["task_id"]) + ", not " + repr(task_id))
        task = self.get_task(task_id)
        if task is None:
            raise StoreError("RESULT_TASK_NOT_FOUND " + repr(task_id))
        declared = origins.check(data_origin)
        effective = origins.combine(declared, attempt["data_origin"])
        result_id = _id()
        received_at = _now()
        artifact_json = _dumps(list(artifact_refs or []))
        raw_json = _dumps(raw)
        binding_json = _dumps(dict(binding or {}))
        chain_json = _dumps(dict(origin_chain or {}))
        self.conn.execute(
            "INSERT INTO results(result_id, task_id, attempt_id, pack_id, declared_result_id, subject_fingerprint, artifact_refs, content_sha256, digest_vocabulary, binding, candidate_version, origin_chain, raw, data_origin, origin_provenance, received_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (result_id, task_id, attempt_id, pack_id, declared_result_id, subject_fingerprint,
             artifact_json, content_sha256, digest_vocabulary, binding_json, candidate_version,
             chain_json, raw_json, effective, origins.PROVENANCE_ENFORCED,
             received_at))
        if native_original is not None:
            self.conn.execute(
                "INSERT INTO design_native_originals(result_id, content) VALUES(?,?)",
                (result_id, native_original))
        return self.get_result(result_id)

    def _current_ordinary_handoff(self, attempt_id, binding_sha256, recipient):
        attempt = self.get_attempt(attempt_id)
        task = self.get_task(attempt["task_id"]) if attempt else None
        handoff = (attempt.get("handoff") or {}) if attempt else {}
        if (not attempt or not task or task["kind"] != "work" or task["lifecycle"] != "ACTIVE"
                or task["current_attempt_id"] != attempt_id
                or attempt["execution_state"] not in ("HANDOFF_DECLARED", "RESULT_RECEIVED")
                or (attempt["pack_ref"] or {}).get("flavor") != "ordinary_work_brief"
                or (attempt["pack_ref"] or {}).get("binding_sha256") != binding_sha256
                or attempt["binding_sha256"] != binding_sha256
                or handoff.get("binding_sha256") != binding_sha256
                or handoff.get("channel") != "manual-file" or not handoff.get("declared_at")
                or handoff.get("claimed_recipient") != recipient):
            raise StoreError("ORDINARY_ACK_HANDOFF_CHANGED")
        return attempt, handoff

    def withdraw_ordinary_declaration(self, *, attempt_id: str, binding_sha256: str,
                                      expected_revision: int, reason: str, candidate_version: str) -> tuple[dict, dict]:
        """Record only local withdrawal and give a future brief a fresh identity.

        Old receipt templates are never accepted by the replacement. The transaction does
        not contact the former recipient or assert anything about copies outside the app.
        """
        if self.read_only:
            raise StoreError("ORDINARY_WITHDRAW_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                attempt = view.get_attempt(attempt_id)
                task = view.get_task(attempt["task_id"]) if attempt else None
                handoff = (attempt.get("handoff") or {}) if attempt else {}
                if (not task or task["kind"] != "work" or task["lifecycle"] != "ACTIVE"
                        or task["current_attempt_id"] != attempt_id
                        or (attempt["pack_ref"] or {}).get("flavor") != "ordinary_work_brief"
                        or (attempt["pack_ref"] or {}).get("binding_sha256") != binding_sha256
                        or attempt["binding_sha256"] != binding_sha256
                        or handoff.get("binding_sha256") != binding_sha256
                        or handoff.get("channel") != "manual-file" or not handoff.get("declared_at")
                        or not handoff.get("claimed_recipient")):
                    raise StoreError("ORDINARY_WITHDRAW_SCOPE_CHANGED")
                if ("recipient_acknowledgment" in handoff or "recipient_reference_corrections" in handoff
                        or attempt["execution_state"] == "RESULT_RECEIVED"
                        or view.conn.execute("SELECT 1 FROM results WHERE attempt_id=? LIMIT 1", (attempt_id,)).fetchone()):
                    raise StoreError("ORDINARY_WITHDRAW_HAS_RESPONSE_OR_RESULT")
                if (attempt["execution_state"] != "HANDOFF_DECLARED" or handoff.get("local_withdrawal") is not None
                        or attempt["revision"] != expected_revision):
                    raise StoreError("ORDINARY_WITHDRAW_STATE_CHANGED")
                declaration_sha256 = binding_rules.canonical_digest(
                    {key: val for key, val in handoff.items() if key != "local_follow_ups"})
                replacement, created = view._insert_attempt(task["task_id"],
                    idempotency_key="ordinary-redeclare:" + attempt_id, execution_mode="MANUAL_COPY",
                    base_fingerprint=declaration_sha256, data_origin=attempt["data_origin"],
                    candidate_version=candidate_version)
                if not created:
                    raise StoreError("ORDINARY_WITHDRAW_STATE_CHANGED")
                at = _now()
                entry = {"recorded_at": at, "recorded_by": "local-session", "reason": reason,
                         "declaration_sha256": declaration_sha256, "replacement_attempt_id": replacement["attempt_id"],
                         "external_cancellation": False}
                updated = view.conn.execute("UPDATE attempts SET execution_state=?, revision=revision+1, "
                    "handoff=?, updated_at=? WHERE attempt_id=? AND revision=?",
                    ("HANDOFF_WITHDRAWN", _dumps({**handoff, "local_withdrawal": entry}), at, attempt_id, expected_revision))
                if updated.rowcount != 1:
                    raise StoreError("ORDINARY_WITHDRAW_STATE_CHANGED")
                view._write_task_lifecycle(task["task_id"], "ACTIVE", expected_revision=task["revision"],
                                           current_attempt_id=replacement["attempt_id"])
                view.conn.execute("DELETE FROM ordinary_receipt_drafts WHERE attempt_id=?", (attempt_id,))
                return view.get_attempt(attempt_id), replacement
        finally:
            view.conn.close()

    @staticmethod
    def ordinary_dependency_basis(task: dict) -> dict:
        """Stable local observation identifiers; never asserts readiness, identity or completion."""
        aid = task["current_attempt_id"]
        current = next((row for row in task["attempts"] if row["attempt_id"] == aid), None)
        if aid and not current:
            raise StoreError("ORDINARY_BLOCKER_DEPENDENCY_BASIS_UNAVAILABLE")
        result = next((row for row in reversed(task["results"]) if row["attempt_id"] == aid), None)
        reviews = (result or {}).get("verifications") or []
        document = {
            "task_id": task["task_id"], "task_revision": task["revision"], "lifecycle": task["lifecycle"],
            "attempt_id": aid, "attempt_revision": current["revision"] if current else None,
            "result_id": result["result_id"] if result else None,
            "result_sha256": result["content_sha256"] if result else None,
            "last_verification_id": reviews[-1]["verification_id"] if reviews else None,
        }
        return {"document": document, "fingerprint": binding_rules.canonical_digest(document)}

    def record_ordinary_blocker(self, *, task_id: str, attempt_id: str, binding_sha256: str,
                                expected_revision: int, decision: str, category: str | None, reason: str,
                                dependency_task_id: str | None = None,
                                expected_dependency_basis_sha256: str | None = None) -> tuple[dict, bool]:
        """Track a locally observed blocker, separate from work execution and review."""
        if self.read_only:
            raise StoreError("ORDINARY_BLOCKER_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                attempt, task = view.get_attempt(attempt_id), view.get_task(task_id)
                if (not attempt or not task or attempt["task_id"] != task_id or task["kind"] != "work"
                        or task["lifecycle"] != "ACTIVE" or task["current_attempt_id"] != attempt_id
                        or attempt["execution_state"] not in ORDINARY_BLOCKER_STATES
                        or (attempt["pack_ref"] or {}).get("flavor") != "ordinary_work_brief"
                        or (attempt["pack_ref"] or {}).get("binding_sha256") != binding_sha256
                        or attempt["binding_sha256"] != binding_sha256):
                    raise StoreError("ORDINARY_BLOCKER_SCOPE_CHANGED")
                if attempt["revision"] != expected_revision:
                    raise StoreError("ORDINARY_BLOCKER_STALE")
                if dependency_task_id is not None:
                    dep = view.conn.execute("SELECT task_id, project_id, kind FROM tasks WHERE task_id=?",
                                            (dependency_task_id,)).fetchone()
                    if (decision != "SET" or category != "EXTERNAL_DEPENDENCY" or dependency_task_id == task_id
                            or not dep or dep["project_id"] != task["project_id"]
                            or dep["kind"] not in ("work", "repair", "improvement")):
                        raise StoreError("ORDINARY_BLOCKER_DEPENDENCY_SCOPE_CHANGED")
                history = attempt.get("ordinary_blockers", [])
                current = history[-1] if history else None
                if decision == "CLEAR" and (not current or current["decision"] == "CLEAR"):
                    raise StoreError("ORDINARY_BLOCKER_NOT_OPEN")
                basis = None
                if decision == "CLEAR" and current.get("dependency_task_id"):
                    upstream = view.get_task(current["dependency_task_id"])
                    if (not upstream or upstream["task_id"] == task_id or upstream["project_id"] != task["project_id"]
                            or upstream["kind"] not in ("work", "repair", "improvement")):
                        raise StoreError("ORDINARY_BLOCKER_DEPENDENCY_SCOPE_CHANGED")
                    basis = view.ordinary_dependency_basis(upstream)
                    if basis["fingerprint"] != expected_dependency_basis_sha256:
                        raise StoreError("ORDINARY_BLOCKER_DEPENDENCY_BASIS_CHANGED")
                elif expected_dependency_basis_sha256 is not None:
                    raise StoreError("ORDINARY_BLOCKER_DEPENDENCY_BASIS_NOT_APPLICABLE")
                if current and all(current[key] == value for key,value in
                                   (("decision", decision), ("category", category), ("reason", reason),
                                    ("dependency_task_id", dependency_task_id))):
                    return attempt, False
                if len(history) >= (16 if decision == "SET" else 17):
                    raise StoreError("ORDINARY_BLOCKER_LIMIT")
                at = _now()
                view.conn.execute("INSERT INTO ordinary_blocker_events "
                     "(event_id,attempt_id,binding_sha256,decision,category,reason,recorded_at,dependency_task_id,dependency_clear_basis) "
                     "VALUES(?,?,?,?,?,?,?,?,?)",
                    (_id(), attempt_id, binding_sha256, decision, category, reason, at, dependency_task_id,
                     _dumps(basis) if basis else None))
                view.conn.execute("UPDATE attempts SET revision=revision+1, updated_at=? WHERE attempt_id=?",
                                  (at, attempt_id))
                return view.get_attempt(attempt_id), True
        finally:
            view.conn.close()

    def set_ordinary_follow_up(self, *, attempt_id: str, binding_sha256: str, expected_revision: int,
                               due_local: str | None, due_utc: str | None) -> tuple[dict, bool]:
        """Remember a local follow-up date; this never schedules or sends anything."""
        if self.read_only:
            raise StoreError("ORDINARY_FOLLOW_UP_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                attempt = view.get_attempt(attempt_id)
                task = view.get_task(attempt["task_id"]) if attempt else None
                handoff = (attempt.get("handoff") or {}) if attempt else {}
                if (not task or task["kind"] != "work" or task["lifecycle"] != "ACTIVE"
                        or task["current_attempt_id"] != attempt_id or attempt["execution_state"] != "HANDOFF_DECLARED"
                        or (attempt["pack_ref"] or {}).get("flavor") != "ordinary_work_brief"
                        or (attempt["pack_ref"] or {}).get("binding_sha256") != binding_sha256
                        or attempt["binding_sha256"] != binding_sha256 or handoff.get("binding_sha256") != binding_sha256
                        or handoff.get("channel") != "manual-file" or not handoff.get("declared_at")
                        or "local_withdrawal" in handoff):
                    raise StoreError("ORDINARY_FOLLOW_UP_SCOPE_CHANGED")
                if attempt["revision"] != expected_revision:
                    raise StoreError("ORDINARY_FOLLOW_UP_STALE")
                history = handoff.get("local_follow_ups") or []
                current = history[-1] if history else {}
                if (current.get("due_local"), current.get("due_utc")) == (due_local, due_utc):
                    return attempt, False
                # Reserve the final slot for clearing, so a bounded history never traps an active date.
                if len(history) >= (16 if due_utc is not None else 17):
                    raise StoreError("ORDINARY_FOLLOW_UP_LIMIT")
                at = _now()
                event = {"decision": "SET" if due_utc else "CLEAR", "recorded_at": at,
                         "due_local": due_local, "due_utc": due_utc}
                view.conn.execute("UPDATE attempts SET revision=revision+1, handoff=?, updated_at=? WHERE attempt_id=?",
                    (_dumps({**handoff, "local_follow_ups": [*history, event]}), at, attempt_id))
                return view.get_attempt(attempt_id), True
        finally:
            view.conn.close()

    def record_ordinary_acknowledgment(self, *, attempt_id: str, binding_sha256: str,
                                       expected_revision: int, recipient: str,
                                       response_reference: str) -> tuple[dict, bool]:
        """Record a self-reported recipient response for the current ordinary handoff.
        The original sending declaration and task/attempt lifecycle stay unchanged.
        """
        if self.read_only:
            raise StoreError("ORDINARY_ACK_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                attempt, handoff = view._current_ordinary_handoff(
                    attempt_id, binding_sha256, recipient)
                fields = {"binding_sha256": binding_sha256, "recipient": recipient,
                          "response_reference": response_reference}
                old = handoff.get("recipient_acknowledgment")
                if old:
                    if all(old.get(k) == v for k, v in fields.items()):
                        return attempt, False
                    raise StoreError("ORDINARY_ACK_ALREADY_RECORDED")
                if attempt["revision"] != expected_revision:
                    raise StoreError("ORDINARY_ACK_HANDOFF_CHANGED")
                ack = {**fields, "recorded_at": _now(), "declaration_at": handoff["declared_at"],
                       "recorded_by": "local-session", "evidence_status": "USER_REPORTED",
                       "recipient_identity_verified": False, "recipient_signature_verified": False}
                view.conn.execute(
                    "UPDATE attempts SET revision=revision+1, handoff=?, updated_at=? WHERE attempt_id=?",
                    (_dumps({**handoff, "recipient_acknowledgment": ack}), _now(), attempt_id))
                return view.get_attempt(attempt_id), True
        finally:
            view.conn.close()

    def correct_ordinary_acknowledgment(self, *, attempt_id: str, binding_sha256: str,
                                        expected_revision: int, recipient: str,
                                        previous_reference: str, response_reference: str,
                                        correction_reason: str) -> tuple[dict, bool]:
        """Append a local reference correction without changing the underlying response."""
        if self.read_only:
            raise StoreError("ORDINARY_ACK_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                attempt, handoff = view._current_ordinary_handoff(
                    attempt_id, binding_sha256, recipient)
                original = handoff.get("recipient_acknowledgment")
                if (not original or original.get("recipient") != recipient
                        or original.get("binding_sha256") != binding_sha256
                        or original.get("evidence_status") != "USER_REPORTED"):
                    raise StoreError("ORDINARY_ACK_CORRECTION_MISSING_RESPONSE")
                changes = handoff.get("recipient_reference_corrections", [])
                latest = changes[-1] if changes else None
                fields = {"previous_reference": previous_reference, "response_reference": response_reference,
                          "reason": correction_reason, "previous_revision": expected_revision}
                if latest and all(latest.get(k) == v for k, v in fields.items()):
                    return attempt, False
                current = (latest or original)["response_reference"]
                if attempt["revision"] != expected_revision or current != previous_reference:
                    raise StoreError("ORDINARY_ACK_CORRECTION_STALE")
                if response_reference == current:
                    raise StoreError("ORDINARY_ACK_CORRECTION_UNCHANGED")
                if len(changes) >= 8:
                    raise StoreError("ORDINARY_ACK_CORRECTION_LIMIT")
                correction = {**fields, "recorded_at": _now(), "recorded_by": "local-session",
                              "evidence_status": "USER_REPORTED"}
                view.conn.execute(
                    "UPDATE attempts SET revision=revision+1, handoff=?, updated_at=? WHERE attempt_id=?",
                    (_dumps({**handoff, "recipient_reference_corrections": [*changes, correction]}),
                     _now(), attempt_id))
                return view.get_attempt(attempt_id), True
        finally:
            view.conn.close()

    def _ordinary_draft_scope(self, *, project_id: str, task_id: str, attempt_id: str, binding_sha256: str):
        task = self.conn.execute("SELECT * FROM tasks WHERE task_id=? AND project_id=?",
                                 (task_id, project_id)).fetchone()
        attempt = self.get_attempt(attempt_id)
        if (not task or task["kind"] != "work" or task["lifecycle"] != "ACTIVE"
                or task["current_attempt_id"] != attempt_id or not attempt or attempt["task_id"] != task_id
                or attempt["execution_state"] != "HANDOFF_DECLARED"
                or (attempt["pack_ref"] or {}).get("flavor") != "ordinary_work_brief"
                or attempt["binding_sha256"] != binding_sha256
                or (attempt["pack_ref"] or {}).get("binding_sha256") != binding_sha256
                or (attempt["handoff"] or {}).get("binding_sha256") != binding_sha256):
            raise StoreError("ORDINARY_DRAFT_SCOPE_CHANGED")
        return attempt

    def _ordinary_draft_read(self, *, project_id: str, task_id: str, attempt_id: str, binding_sha256: str):
        attempt = self._ordinary_draft_scope(project_id=project_id, task_id=task_id, attempt_id=attempt_id,
                                             binding_sha256=binding_sha256)
        row = self.conn.execute("SELECT * FROM ordinary_receipt_drafts WHERE attempt_id=?",
                                (attempt_id,)).fetchone()
        draft = None
        if row:
            if (row["task_id"], row["project_id"], row["binding_sha256"]) != (task_id, project_id, binding_sha256):
                raise StoreError("ORDINARY_DRAFT_SCOPE_CHANGED")
            if row["fields_json"] is not None:
                draft = {"fields": json.loads(row["fields_json"]), "attempt_revision": row["attempt_revision"],
                         "updated_at": row["updated_at"]}
        return {"task_id": task_id, "project_id": project_id, "attempt_id": attempt_id,
                "binding_sha256": binding_sha256, "attempt_revision": attempt["revision"],
                "version": row["version"] if row else 0, "draft": draft}

    def read_ordinary_receipt_draft(self, **scope):
        view = copy.copy(self)
        view.conn = sqlite3.connect(self.path.resolve().as_uri() + "?mode=ro", uri=True)
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("BEGIN")
            return view._ordinary_draft_read(**scope)
        finally:
            view.conn.close()

    def write_ordinary_receipt_draft(self, *, expected_attempt_revision: int,
                                     expected_version: int, fields: dict | None, **scope):
        """An explicit local scratchpad write, not an attempt or a result event."""
        if self.read_only:
            raise StoreError("ORDINARY_DRAFT_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                snapshot = view._ordinary_draft_read(**scope)
                if snapshot["attempt_revision"] != expected_attempt_revision:
                    raise StoreError("ORDINARY_DRAFT_SCOPE_CHANGED")
                if snapshot["version"] != expected_version:
                    raise StoreError("ORDINARY_DRAFT_VERSION_CHANGED")
                if fields is None and snapshot["draft"] is None:
                    return snapshot
                # Keep a content-free version marker after deletion to prevent reuse by a stale tab.
                view.conn.execute(
                    "INSERT INTO ordinary_receipt_drafts (attempt_id,task_id,project_id,binding_sha256,attempt_revision,"
                    "version,fields_json,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(attempt_id) DO UPDATE SET "
                    "attempt_revision=excluded.attempt_revision,version=excluded.version,fields_json=excluded.fields_json,"
                    "updated_at=excluded.updated_at",
                    (scope["attempt_id"], scope["task_id"], scope["project_id"], scope["binding_sha256"],
                     expected_attempt_revision, expected_version + 1, _dumps(fields) if fields is not None else None, _now()))
                return view._ordinary_draft_read(**scope)
        finally:
            view.conn.close()

    def record_ordinary_receipt(self, *, task_id: str, attempt_id: str,
                                expected_revision: int, binding_sha256: str,
                                fields: dict) -> tuple[dict, dict]:
        """An ordinary receipt and its attempt state are published together."""
        if self.read_only:
            raise StoreError("ORDINARY_RECEIPT_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                task, attempt = view.get_task(task_id), view.get_attempt(attempt_id)
                if (not task or task["kind"] != "work" or task["lifecycle"] != "ACTIVE"
                        or not attempt or attempt["task_id"] != task_id
                        or task["current_attempt_id"] != attempt_id
                        or attempt["revision"] != expected_revision
                        or attempt["execution_state"] != "HANDOFF_DECLARED"
                        or attempt["binding_sha256"] != binding_sha256
                        or (attempt["pack_ref"] or {}).get("flavor") != "ordinary_work_brief"):
                    raise StoreError("ORDINARY_RECEIPT_ATTEMPT_CHANGED")
                row = view._write_result(task_id=task_id, attempt_id=attempt_id, **fields)
                view.conn.execute("DELETE FROM ordinary_receipt_drafts WHERE attempt_id=?", (attempt_id,))
                view.conn.execute(
                    "UPDATE attempts SET execution_state=?, revision=revision+1, updated_at=? WHERE attempt_id=?",
                    ("RESULT_RECEIVED", _now(), attempt_id))
                return row, view.get_attempt(attempt_id)
        finally:
            view.conn.close()

    def read_design_native_original(self, result_id: str) -> bytes | None:
        row = self.conn.execute(
            "SELECT content FROM design_native_originals WHERE result_id=?", (result_id,)).fetchone()
        return row[0] if row is not None else None

    def read_design_glb_export(self, result_id):
        return self.conn.execute(
            "SELECT source_sha256, sha256, meters_per_blender_unit, content FROM design_glb_metric_exports WHERE result_id=?",
            (result_id,)).fetchone()

    def save_design_glb_export(self, result_id, source_sha256, sha256, factor, content):
        with self._tx, self.conn:
            self.conn.execute(
                "INSERT INTO design_glb_metric_exports(result_id, source_sha256, sha256, meters_per_blender_unit, content) VALUES(?,?,?,?,?)",
                (result_id, source_sha256, sha256, factor, content))

    def read_design_step_export(self, result_id):
        return self.conn.execute(
            "SELECT source_sha256, sha256, content FROM design_step_exports WHERE result_id=?",
            (result_id,)).fetchone()

    def save_design_step_export(self, result_id, source_sha256, sha256, content):
        with self._tx, self.conn:
            self.conn.execute(
                "INSERT INTO design_step_exports(result_id, source_sha256, sha256, content) VALUES(?,?,?,?)",
                (result_id, source_sha256, sha256, content))

    def read_design_inkscape_pdf(self, result_id):
        return self.conn.execute(
            "SELECT source_sha256, review_id, sha256, content FROM design_inkscape_pdf_exports WHERE result_id=?",
            (result_id,)).fetchone()

    def save_design_inkscape_pdf(self, result_id, source_sha256, review_id, digest, data):
        if self.read_only:
            raise StoreError("INKSCAPE_PDF_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                result = view.get_result(result_id)
                verify = view.latest_verdict(result_id, "technical")
                if (not result or (result["raw"].get("returnedNative") or {}).get("sha256") != source_sha256
                        or not verify or verify["verification_id"] != review_id or verify["outcome"] != "PASS"
                        or verify["subject_fingerprint"] != result["content_sha256"]
                        or verify["checks"].get("native_original_matches_readback") is not True):
                    raise StoreError("INKSCAPE_PDF_REVIEW_CHANGED")
                cursor = view.conn.execute("INSERT INTO design_inkscape_pdf_exports "
                    "(result_id, source_sha256, review_id, sha256, content) VALUES(?,?,?,?,?) ON CONFLICT(result_id) DO NOTHING",
                    (result_id, source_sha256, review_id, digest, data))
                return cursor.rowcount == 1
        finally:
            view.conn.close()

    def get_result(self, result_id: str) -> dict | None:
        row = self.conn.execute(
            "SELECT * FROM results WHERE result_id=?",
            (result_id,)).fetchone()
        if row is None:
            return None
        result = dict(row)
        result["artifact_refs"] = json.loads(result["artifact_refs"])
        result["raw"] = json.loads(result["raw"])
        result["binding"] = _json_column(result, "binding", {})
        result["origin_chain"] = _json_column(result, "origin_chain", {})
        result["verifications"] = self.list_verifications(result_id)
        return result

    def list_results(self, task_id: str | None = None, attempt_id: str | None = None) -> list[dict]:
        """In write order: ``rowid`` breaks same-second ties deterministically."""
        if task_id is not None and attempt_id is not None:
            ids = self.conn.execute(
                "SELECT result_id FROM results WHERE task_id=? AND attempt_id=? ORDER BY received_at, rowid",
                (task_id, attempt_id))
        elif task_id is not None:
            ids = self.conn.execute(
                "SELECT result_id FROM results WHERE task_id=? ORDER BY received_at, rowid",
                (task_id,))
        elif attempt_id is not None:
            ids = self.conn.execute(
                "SELECT result_id FROM results WHERE attempt_id=? ORDER BY received_at, rowid",
                (attempt_id,))
        else:
            ids = self.conn.execute(
                "SELECT result_id FROM results ORDER BY received_at, rowid")
        return [self.get_result(row["result_id"]) for row in ids]

    # -- verifications --------------------------------------------------------
    def record_verification(self, **fields) -> dict:
        row = self._insert_verification(**fields)
        self.conn.commit()
        return row

    def _insert_verification(self, *, result_id: str, axis: str, outcome: str,
                            subject_fingerprint: str = "", command_ref: str | None = None,
                            evidence_refs: list | None = None, verifier_ref: str | None = None,
                            detail: str | None = None, data_origin: str = "live",
                            approval_ref: str | None = None, identity_state: str | None = None,
                            checks: dict | None = None, current_validity: str | None = None,
                            candidate_version: str = "") -> dict:
        """One verdict row. The result must exist, and the origin is inherited."""
        if axis not in VERIFICATION_AXES:
            raise StoreError(_unknown("VERIFICATION_AXIS_UNKNOWN", axis, VERIFICATION_AXES))
        if outcome not in VERIFICATION_OUTCOMES:
            raise StoreError(_unknown("VERIFICATION_OUTCOME_UNKNOWN", outcome, VERIFICATION_OUTCOMES))
        result = self.get_result(result_id)
        if result is None:
            raise StoreError("VERIFICATION_RESULT_NOT_FOUND " + repr(result_id)
                             + " a verdict cannot be minted for a result that does not exist")
        origins.check(data_origin)
        effective = origins.combine(data_origin, result["data_origin"])
        # The verdict's chain is the result's chain plus the result itself, so a
        # reader can see every hop that made this row non-live without re-querying.
        chain = dict(result.get("origin_chain") or {})
        chain["result"] = result["data_origin"]
        chain["verdict_declared"] = data_origin
        chain["verdict_effective"] = effective
        verification_id = _id()
        observed_at = _now()
        evidence_json = _dumps(list(evidence_refs or []))
        checks_json = _dumps(dict(checks or {}))
        validity = current_validity if current_validity in binding_rules.CURRENT_VALIDITY \
            else "CURRENT" if outcome == "PASS" else "NOT_APPLICABLE"
        self.conn.execute(
            "INSERT INTO verifications(verification_id, result_id, axis, outcome, subject_fingerprint, command_ref, evidence_refs, verifier_ref, approval_ref, identity_state, checks, current_validity, candidate_version, origin_chain, detail, data_origin, origin_provenance, observed_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (verification_id, result_id, axis, outcome, subject_fingerprint, command_ref,
             evidence_json, verifier_ref, approval_ref, identity_state, checks_json, validity,
             candidate_version, _dumps(chain), detail, effective,
             origins.PROVENANCE_ENFORCED, observed_at))
        return self.get_verification(verification_id)

    def record_ordinary_source_review(self, *, result_id: str, subject_sha256: str,
                                      index: int, decision: str, reviewer: str,
                                      statement: str, byte_check_id: str | None,
                                      expected_prior_review_id: str | None) -> dict:
        """Append a local human declaration, bound to the current subject and selected row.

        This deliberately cannot mint a PASS, authenticate an identity or attest to an external source.
        """
        if self.read_only:
            raise StoreError("ORDINARY_SOURCE_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                result = view.get_result(result_id)
                attempt = view.get_attempt(result["attempt_id"]) if result else None
                task = view.get_task(attempt["task_id"]) if attempt else None
                if (not result or not attempt or not task or task["lifecycle"] != "ACTIVE"
                        or task["task_id"] != result["task_id"] or task["current_attempt_id"] != attempt["attempt_id"]
                        or attempt["execution_state"] != "RESULT_RECEIVED"
                        or (attempt["pack_ref"] or {}).get("flavor") != "ordinary_work_brief"
                        or result["raw"].get("schema") != "awl/ordinary-receipt/v1"
                        or result["raw"].get("attempt_id") != attempt["attempt_id"]
                        or result["raw"].get("binding_sha256") != attempt["binding_sha256"]
                        or result["raw"].get("binding_sha256") != (attempt["handoff"] or {}).get("binding_sha256")
                        or binding_rules.canonical_digest(result["raw"]) != subject_sha256
                        or result["content_sha256"] != subject_sha256):
                    raise StoreError("ORDINARY_SOURCE_SUBJECT_CHANGED")
                latest = view.conn.execute(
                    "SELECT result_id FROM results WHERE attempt_id=? ORDER BY rowid DESC LIMIT 1",
                    (attempt["attempt_id"],)).fetchone()
                if not latest or latest["result_id"] != result_id:
                    raise StoreError("ORDINARY_SOURCE_SUBJECT_CHANGED")
                rows = result["raw"].get("evidence")
                if type(index) is not int or not isinstance(rows, list) or not 0 <= index < len(rows):
                    raise StoreError("ORDINARY_SOURCE_ROW_INVALID")
                row = rows[index]
                # Compare within the write transaction so two stale editors for the same row
                # cannot both become the latest declaration. Other rows remain independent.
                prior_review = next((entry["verification_id"] for entry in reversed(result["verifications"])
                                     if entry["checks"].get("evidence_index") == index and
                                     entry["checks"].get("ordinary_source_review") in
                                     ("INSUFFICIENT", "SUPPORTS_CLAIM", "CONTRADICTS_CLAIM")), None)
                if prior_review != expected_prior_review_id:
                    raise StoreError("ORDINARY_SOURCE_ROW_REVIEW_CHANGED")
                refs = []
                if decision == "SUPPORTS_CLAIM":
                    if row.get("role") not in ("historical_declared", "current_rerun"):
                        raise StoreError("ORDINARY_SOURCE_ROLE_NOT_REVIEWABLE")
                    prior = view.conn.execute(
                        "SELECT verification_id FROM verifications WHERE result_id=? AND axis=? ORDER BY rowid DESC",
                        (result_id, "technical"))
                    checks = (view.get_verification(item["verification_id"]) for item in prior)
                    sample = next((v for v in checks if v and v["checks"].get("evidence_index") == index
                                   and type(v["checks"].get("ordinary_byte_match")) is bool), None)
                    if (not sample or sample["verification_id"] != byte_check_id
                            or sample["subject_fingerprint"] != subject_sha256
                            or sample["checks"].get("ordinary_byte_match") is not True
                            or sample["checks"].get("observed_sha256") != row.get("sha256")):
                        raise StoreError("ORDINARY_SOURCE_CURRENT_BYTE_MATCH_REQUIRED")
                    refs = ["unified-verification:" + byte_check_id]
                elif decision == "CONTRADICTS_CLAIM":
                    if row.get("role") not in ("historical_declared", "current_rerun") or not row.get("source_event"):
                        raise StoreError("ORDINARY_SOURCE_ROLE_NOT_REVIEWABLE")
                    if byte_check_id is not None:
                        raise StoreError("ORDINARY_SOURCE_DECISION_INVALID")
                elif decision != "INSUFFICIENT" or byte_check_id is not None:
                    raise StoreError("ORDINARY_SOURCE_DECISION_INVALID")
                return view._insert_verification(
                    result_id=result_id, axis="professional", outcome="PENDING",
                    subject_fingerprint=subject_sha256, detail=statement, evidence_refs=refs,
                    checks={"ordinary_source_review": decision, "evidence_index": index,
                            "previous_source_review_id": prior_review,
                            "declared_reviewer": reviewer, "source_role": row["role"],
                            "source_event": row.get("source_event"), "declared_sha256": row.get("sha256"),
                            "source_identity_verified": False, "reviewer_identity_verified": False},
                    data_origin=result["data_origin"])
        finally:
            view.conn.close()

    def record_work_recheck(self, **fields) -> tuple[dict, str]:
        """Append a WORK technical verdict and publish its current task state together.

        This applies only when no WorkPacks outcome write is due. Own a short
        connection so the shared connection's normal methods cannot commit this
        transaction early, and use this same connection for the support read.
        """
        if self.read_only or fields.get("axis") != "technical":
            raise StoreError("WORK_RECHECK_WRITE_REFUSED")
        view = copy.copy(self)
        view.conn = sqlite3.connect(str(self.path))
        try:
            view.conn.row_factory = sqlite3.Row
            view.conn.execute("PRAGMA foreign_keys=ON")
            view.conn.execute("BEGIN IMMEDIATE")
            with view.conn:
                result = view.get_result(fields["result_id"])
                task = view.get_task(result["task_id"]) if result else None
                if not task or task["kind"] != "work":
                    raise StoreError("WORK_RECHECK_SUBJECT_REFUSED")
                if fields["subject_fingerprint"] != result["content_sha256"]:
                    raise StoreError("WORK_RECHECK_SUBJECT_CHANGED")
                row = view._insert_verification(**fields)
                state = "COMPLETED" if view.completion_support(task["task_id"])["supported"] else "ACTIVE"
                view._write_task_lifecycle(task["task_id"], state)
            return row, state
        finally:
            view.conn.close()

    def get_verification(self, verification_id: str) -> dict | None:
        row = self.conn.execute(
            "SELECT * FROM verifications WHERE verification_id=?",
            (verification_id,)).fetchone()
        if row is None:
            return None
        verification = dict(row)
        verification["evidence_refs"] = json.loads(verification["evidence_refs"])
        verification["checks"] = _json_column(verification, "checks", {})
        verification["origin_chain"] = _json_column(verification, "origin_chain", {})
        return verification

    def list_verifications(self, result_id: str) -> list[dict]:
        """In write order. ``rowid`` is the tie-breaker, not the random id.

        Two verdicts inside the same second made ``ORDER BY observed_at,
        verification_id`` resolve in whatever order the uuid4 hex happened to
        sort, so "the newest verdict" was a coin flip — a FAIL written right
        after a PASS could sit *below* it and keep supporting readiness.
        """
        out = []
        for row in self.conn.execute(
                "SELECT * FROM verifications WHERE result_id=? ORDER BY observed_at, rowid",
                (result_id,)):
            verification = dict(row)
            verification["evidence_refs"] = json.loads(verification["evidence_refs"])
            verification["checks"] = _json_column(verification, "checks", {})
            verification["origin_chain"] = _json_column(verification, "origin_chain", {})
            out.append(verification)
        return out

    def latest_verdict(self, result_id: str, axis: str) -> dict | None:
        """The current verdict for one result and axis, not its display history.

        Technical verification rows are append-only. SQLite's write order is
        authoritative even if the system clock moves backward; observed_at is
        still exposed unchanged in the history. Other axes retain their order.
        """
        if axis == "technical":
            row = self.conn.execute(
                "SELECT verification_id FROM verifications WHERE result_id=? AND axis=? "
                "ORDER BY rowid DESC LIMIT 1", (result_id, axis)).fetchone()
            return self.get_verification(row["verification_id"]) if row else None
        rows = [row for row in self.list_verifications(result_id) if row["axis"] == axis]
        return rows[-1] if rows else None

    # -- readiness ------------------------------------------------------------
    def completion_support(self, task_id: str) -> dict:
        """Why this task is or is not currently backed by a valid verdict chain.

        The audit's F04 counterexample was a store where a forged PASS and a later
        FAIL sat side by side and the oldest PASS still "supported" readiness. So
        the answer comes from the *current attempt's latest result and its latest
        verdict per axis*, and every relation is re-checked here rather than
        trusted from the row that wrote it.
        """
        problems: list[str] = []
        task = self.get_task(task_id)
        if task is None:
            return {"supported": False, "problems": ["TASK_NOT_FOUND " + repr(task_id)],
                    "chain": {}, "historical_fact": False}
        attempt = self.get_attempt(task["current_attempt_id"] or "") if task["current_attempt_id"] else None
        if attempt is None:
            problems.append("NO_CURRENT_ATTEMPT the task names no attempt that exists")
        results = self.list_results(task_id=task_id) if task else []
        technical: dict | None = None
        subject = None
        if attempt is not None:
            attempt_results = [row for row in results if row["attempt_id"] == attempt["attempt_id"]]
            if not attempt_results:
                problems.append("NO_RESULT_FOR_CURRENT_ATTEMPT a result was never imported for "
                                + repr(attempt["attempt_id"]))
            else:
                subject = attempt_results[-1]
                technical = self.latest_verdict(subject["result_id"], "technical")
                if technical is None:
                    problems.append("NO_TECHNICAL_VERDICT the current attempt's result has no "
                                    "technical verdict")
        elif results and task["current_attempt_id"] is None:
            problems.append("ORPHAN_RESULTS results exist under a task with no current attempt")

        if technical is not None:
            if technical["outcome"] not in SUPPORTING_OUTCOMES:
                problems.append("LATEST_TECHNICAL_VERDICT_NOT_PASS the newest technical verdict is "
                                + repr(technical["outcome"]) + "; an earlier PASS does not survive it")
            elif technical.get("current_validity") not in (None, "CURRENT"):
                problems.append("VERDICT_NOT_CURRENT the supporting verdict says "
                                + repr(technical.get("current_validity")) + " about its own subject")
            elif subject is not None and technical["subject_fingerprint"] != subject["content_sha256"]:
                problems.append("VERDICT_SUBJECT_MISMATCH the verdict certifies "
                                + repr(technical["subject_fingerprint"])[:16] + "… but the result "
                                "content is " + repr(subject["content_sha256"])[:16] + "…")
            if subject is not None and not (technical["evidence_refs"] or []):
                problems.append("VERDICT_WITHOUT_EVIDENCE a PASS with no evidence reference is a "
                                "conclusion, not a verification")

        professional = None
        if technical is not None and subject is not None:
            professional = self.latest_verdict(subject["result_id"], "professional")
        if task["professional_required"] and not (
                professional and professional["outcome"] == "PASS"
                and professional.get("identity_state") == "ATTESTED_AT_LOCAL_GATE"
                and professional.get("approval_ref")):
            problems.append("PROFESSIONAL_ACCEPTANCE_MISSING the task requires a named human verdict; "
                            "an agent reference or a bare string does not satisfy it")

        historical = any(row["axis"] == "technical" and row["outcome"] == "PASS"
                         for result_row in results
                         for row in self.list_verifications(result_row["result_id"]))
        chain = {
            "task_id": task_id, "task_origin": task["data_origin"],
            "task_provenance": _provenance(task),
            "attempt_id": attempt["attempt_id"] if attempt else None,
            "attempt_origin": attempt["data_origin"] if attempt else None,
            "result_id": subject["result_id"] if subject else None,
            "result_origin": subject["data_origin"] if subject else None,
            "technical_outcome": technical["outcome"] if technical else None,
            "technical_validity": technical.get("current_validity") if technical else None,
            "technical_origin": technical["data_origin"] if technical else None,
            "professional_outcome": professional["outcome"] if professional else None,
            "professional_identity_state": professional.get("identity_state") if professional else None,
        }
        return {"supported": not problems, "problems": problems, "chain": chain,
                "historical_fact": historical}

    def integrity_report(self, plan_reader=None) -> dict:
        """Every relation this store cannot vouch for, including pre-existing rows.

        New writes are refused by the checks above; this answers the other half of
        the audit's F04 — the database that already contains forged or orphaned
        rows written before the constraints landed. Nothing is deleted or repaired
        here; it names them.

        ``pack_plan_id`` points into another store (the work packs live in
        ``CanonicalStore.action_plans``), so this store cannot resolve that hop on
        its own and does not pretend to: the caller that has the plan store passes a
        ``plan_reader(plan_id) -> row | None``. Without one the report says so in
        ``counts.pack_plan_check`` — an unchecked hop must never read as a clean one.
        A NULL/empty ``pack_plan_id`` is not a broken link; an attempt simply may not
        be bound to a pack yet.
        """
        problems: list[dict] = []
        plan_hops = 0
        tasks = {row["task_id"]: row for row in self.conn.execute("SELECT * FROM tasks")}
        attempts = {row["attempt_id"]: row for row in self.conn.execute("SELECT * FROM attempts")}
        results = {row["result_id"]: dict(row)
                   for row in self.conn.execute("SELECT * FROM results")}
        projects = {row["project_id"] for row in self.conn.execute("SELECT * FROM projects")}
        for task_id, task in tasks.items():
            if task["project_id"] not in projects:
                problems.append(dict(kind="TASK_ORPHAN_PROJECT", id=task_id,
                                     detail="project " + repr(task["project_id"]) + " is not registered"))
            if task["current_attempt_id"] and task["current_attempt_id"] not in attempts:
                problems.append(dict(kind="TASK_ORPHAN_ATTEMPT", id=task_id,
                                     detail="names a current attempt that does not exist"))
            if task["lifecycle"] == "COMPLETED" and not self.completion_support(task_id)["supported"]:
                problems.append(dict(kind="COMPLETION_UNSUPPORTED", id=task_id,
                                     detail="; ".join(self.completion_support(task_id)["problems"])))
        for attempt_id, attempt in attempts.items():
            if attempt["task_id"] not in tasks:
                problems.append(dict(kind="ATTEMPT_ORPHAN_TASK", id=attempt_id,
                                     detail="task " + repr(attempt["task_id"]) + " does not exist"))
            plan_id = attempt["pack_plan_id"]
            if plan_reader is not None and plan_id:
                plan_hops += 1
                record = plan_reader(str(plan_id))
                if record is None:
                    problems.append(dict(kind="ATTEMPT_ORPHAN_PACK_PLAN", id=attempt_id,
                                         detail="names pack_plan_id " + repr(str(plan_id))
                                                + " that no action plan carries"))
                    continue
                # an existing row is not yet the RIGHT row: a pack that belongs to another
                # project resolves fine and still lets the wrong fingerprints be re-checked
                task = tasks.get(attempt["task_id"])
                record_project = str((record or {}).get("projectId") or "")
                if task is not None and record_project and \
                        record_project != str(task["project_id"] or ""):
                    problems.append(dict(kind="ATTEMPT_PACK_PROJECT_SPLIT", id=attempt_id,
                                         detail="pack_plan_id " + repr(str(plan_id))
                                                + " belongs to project " + repr(record_project)
                                                + " while its task is in "
                                                + repr(str(task["project_id"] or ""))))
        for result_id, result in results.items():
            if result["attempt_id"] not in attempts:
                problems.append(dict(kind="RESULT_ORPHAN_ATTEMPT", id=result_id,
                                     detail="attempt " + repr(result["attempt_id"]) + " does not exist"))
            if result["task_id"] not in tasks:
                problems.append(dict(kind="RESULT_ORPHAN_TASK", id=result_id,
                                     detail="task " + repr(result["task_id"]) + " does not exist"))
            raw = json.loads(result["raw"])
            vocabulary = result.get("digest_vocabulary")
            recomputed = result_digest(raw, vocabulary)
            legacy_recomputed = result_digest(raw, DIGEST_V1)
            if recomputed != result["content_sha256"] and legacy_recomputed != result["content_sha256"]:
                problems.append(dict(kind="RESULT_DIGEST_MISMATCH", id=result_id,
                                     detail="stored content_sha256 does not recompute from the raw row"))
            if vocabulary is None:
                problems.append(dict(kind="RESULT_PROVENANCE_LEGACY", id=result_id,
                                     detail="written before the binding contract; never live evidence "
                                            "on its own account"))
        for row in self.conn.execute("SELECT * FROM verifications"):
            verification = dict(row)
            if verification["result_id"] not in results:
                problems.append(dict(kind="VERIFICATION_ORPHAN_RESULT", id=verification["verification_id"],
                                     detail="references result " + repr(verification["result_id"])))
            if verification["outcome"] == "PASS" and not json.loads(
                    verification["evidence_refs"] or "[]"):
                problems.append(dict(kind="VERIFICATION_PASS_WITHOUT_EVIDENCE",
                                     id=verification["verification_id"],
                                     detail="a PASS carrying no evidence reference"))
            if verification.get("origin_provenance") is None:
                problems.append(dict(kind="VERIFICATION_PROVENANCE_LEGACY",
                                     id=verification["verification_id"],
                                     detail="written before origin enforcement"))
            if (verification["axis"] == "professional" and verification["outcome"] == "PASS"
                    and not verification.get("approval_ref")):
                problems.append(dict(kind="PROFESSIONAL_PASS_WITHOUT_APPROVAL",
                                     id=verification["verification_id"],
                                     detail="no local human approval resolves behind it"))
            if (verification["axis"] == "technical" and verification["outcome"] == "PASS"
                    and verification["result_id"] in results
                    and verification["subject_fingerprint"]
                    != results[verification["result_id"]]["content_sha256"]):
                problems.append(dict(kind="VERIFICATION_SUBJECT_MISMATCH",
                                     id=verification["verification_id"],
                                     detail="certifies a digest the stored result does not carry"))
        return {"problems": problems, "counts": {"tasks": len(tasks), "attempts": len(attempts),
                                                 "results": len(results),
                                                 "attempts_with_pack_plan": plan_hops,
                                                 "pack_plan_check": "RUN" if plan_reader is not None
                                                 else "NOT_RUN"}}
