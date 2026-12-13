# SPDX-License-Identifier: MIT
"""A bounded, local read-only projection, not an attestation or a support verdict."""
from __future__ import annotations

import copy
import json
import re
import sqlite3
from datetime import datetime, timezone

from backend.core import binding, origins
from backend.core.unified_store import (ATTEMPT_STATES, TASK_LIFECYCLE, ORDINARY_BLOCKER_CATEGORIES,
                                        ORDINARY_BLOCKER_STATES, StoreError)

ROLES = ("historical_missing", "historical_unverified", "historical_declared", "current_rerun")
DECISIONS = ("SUPPORTS_CLAIM", "INSUFFICIENT", "CONTRADICTS_CLAIM")
DISPOSITIONS = ("STOP_WITHOUT_ACCEPTANCE", "RESUME_FOLLOW_UP")


def _fixed(value, pattern):
    if isinstance(value, str) and re.fullmatch(pattern, value):
        return value
    return None


def _id(value):
    return _fixed(value, r"[a-f0-9]{32}")


def _digest(value):
    return _fixed(value, r"[a-f0-9]{64}")


def _time(value):
    moment = binding.parse_instant(value)
    return moment.isoformat(timespec="seconds") if moment else None


def _enum(value, permitted):
    return value if value in permitted else None


def _fingerprint(value):
    return binding.canonical_digest(value) if isinstance(value, (str, dict)) else None


def _handoff(attempt):
    row = attempt.get("handoff") or {}
    if not row:
        return None
    if row.get("binding_sha256") != attempt["binding_sha256"]:
        raise StoreError("ORDINARY_AUDIT_UNREADABLE")
    ack = row.get("recipient_acknowledgment")
    fixes = row.get("recipient_reference_corrections") or []
    if fixes and not ack:
        raise StoreError("ORDINARY_AUDIT_UNREADABLE")
    reply = None
    if ack is not None:
        if (ack.get("binding_sha256") != attempt["binding_sha256"]
                or ack.get("declaration_at") != row.get("declared_at")
                or ack.get("recipient") != row.get("claimed_recipient")
                or ack.get("evidence_status") != "USER_REPORTED"
                or ack.get("recipient_identity_verified") is not False
                or ack.get("recipient_signature_verified") is not False):
            raise StoreError("ORDINARY_AUDIT_UNREADABLE")
        source = ack.get("response_reference")
        changes = []
        for item in fixes:
            if item.get("previous_reference") != source:
                raise StoreError("ORDINARY_AUDIT_UNREADABLE")
            changes.append({"recorded_at": _time(item.get("recorded_at")), "record_sha256": _fingerprint(item),
                            "previous_reference_sha256": _fingerprint(source),
                            "reference_sha256": _fingerprint(item.get("response_reference"))})
            source = item.get("response_reference")
        reply = {"recorded_at": _time(ack.get("recorded_at")), "kind": "LOCAL_REPORT_ONLY",
                 "record_sha256": _fingerprint(ack), "corrections": changes,
                 "current_reference_sha256": _fingerprint(source)}
    # Fingerprint the original declaration only, separately from the later response and corrections.
    declaration = {k: v for k, v in row.items() if k not in
                   ("recipient_acknowledgment", "recipient_reference_corrections", "local_withdrawal", "local_follow_ups")}
    original_sha256 = _fingerprint(declaration)
    entry = row.get("local_withdrawal")
    if entry is not None or attempt["execution_state"] == "HANDOFF_WITHDRAWN":
        if (not isinstance(entry, dict) or attempt["execution_state"] != "HANDOFF_WITHDRAWN" or reply
                or entry.get("declaration_sha256") != original_sha256 or not _id(entry.get("replacement_attempt_id"))
                or entry.get("external_cancellation") is not False or not _time(entry.get("recorded_at"))):
            raise StoreError("ORDINARY_AUDIT_UNREADABLE")
        withdrawal = {"kind":"LOCAL_WITHDRAWAL_ONLY", "recorded_at": _time(entry["recorded_at"]),
                      "reason_sha256": _fingerprint(entry["reason"]),
                      "replacement_attempt_id": entry["replacement_attempt_id"], "external_cancellation": False}
    else:
        withdrawal = None
    history = []
    for item in row.get("local_follow_ups", []):
        recorded = _time(item.get("recorded_at"))
        local, utc = item.get("due_local"),item.get("due_utc")
        decision = item.get("decision")
        if decision == "SET":
            if not _fixed(local, r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}[+-][0-9]{2}:(00|15|30|45)"):
                raise StoreError("ORDINARY_AUDIT_UNREADABLE")
            try:
                normalized = datetime.fromisoformat(local).astimezone(timezone.utc).isoformat(timespec="minutes").replace("+00:00","Z")
            except (ValueError, OverflowError) as exc:
                raise StoreError("ORDINARY_AUDIT_UNREADABLE") from exc
            if normalized != utc:
                raise StoreError("ORDINARY_AUDIT_UNREADABLE")
        elif decision != "CLEAR" or local is not None or utc is not None:
            raise StoreError("ORDINARY_AUDIT_UNREADABLE")
        if not recorded:
            raise StoreError("ORDINARY_AUDIT_UNREADABLE")
        history.append({"decision":decision, "recorded_at":recorded, "due_local":local, "due_utc":utc})
    return {"kind": "LOCAL_DECLARATION_ONLY", "declared_at": _time(row.get("declared_at")),
            "declaration_sha256": original_sha256, "recipient_response": reply,
            **({"withdrawal": withdrawal} if withdrawal else {}),
            **({"local_follow_up_history": history} if history else {})}


def _result(record, attempt, current_result):
    raw = record["raw"]
    proof = _digest(record["content_sha256"])
    if (raw.get("schema") != "awl/ordinary-receipt/v1" or raw.get("attempt_id") != attempt["attempt_id"]
            or not proof or binding.canonical_digest(raw) != proof
            or raw.get("binding_sha256") != attempt["binding_sha256"] or not attempt["handoff"]):
        raise StoreError("ORDINARY_AUDIT_UNREADABLE")
    evidence = []
    for index, item in enumerate(raw["evidence"]):
        role = _enum(item.get("role"), ROLES)
        if role is None:
            raise StoreError("ORDINARY_AUDIT_UNREADABLE")
        evidence.append({"evidence_index": index, "role": role, "claim_sha256": _fingerprint(item),
                         "declared_sha256": _digest(item.get("sha256")),
                         "latest_source_review_id": None})
    timeline = []
    reviews = {}
    for item in record["verifications"]:
        checks = item["checks"]
        ev = checks.get("evidence_index")
        row = {"record_id": _id(item["verification_id"]), "at": _time(item["observed_at"]),
               "subject_sha256": _digest(item["subject_fingerprint"])}
        if type(checks.get("ordinary_byte_match")) is bool:
            row.update(kind="BYTE_COMPARISON_ONLY", evidence_index=ev,
                       match=checks["ordinary_byte_match"], observed_sha256=_digest(checks.get("observed_sha256")))
        elif checks.get("ordinary_source_review") in DECISIONS:
            cited_ids = [_fixed(ref, r"unified-verification:[a-f0-9]{32}") for ref in item["evidence_refs"]]
            if any(ref is None for ref in cited_ids):
                raise StoreError("ORDINARY_AUDIT_UNREADABLE")
            row.update(kind="LOCAL_SOURCE_REVIEW_ONLY", evidence_index=ev,
                       decision=checks["ordinary_source_review"], statement_sha256=_fingerprint(item["detail"]),
                       referenced_byte_records=[ref.split(":")[1] for ref in cited_ids])
            if "previous_source_review_id" in checks:
                prior_id = checks["previous_source_review_id"]
                if prior_id != reviews.get(ev, {}).get("record_id"):
                    raise StoreError("ORDINARY_AUDIT_UNREADABLE")
                row["previous_source_review_id"] = _id(prior_id) if prior_id is not None else None
            reviews[ev] = row
        elif checks.get("ordinary_disposition") in DISPOSITIONS:
            row.update(kind="LOCAL_FOLLOW_UP_ONLY", decision=checks["ordinary_disposition"],
                       reason_sha256=_fingerprint(item["detail"]))
            if "reviewed_through_verification_id" in checks:
                snapshot = checks["reviewed_through_verification_id"]
                if snapshot != (timeline[-1]["record_id"] if timeline else None):
                    raise StoreError("ORDINARY_AUDIT_UNREADABLE")
                row["recorded_against_verification_id"] = snapshot
        elif checks.get("ordinary_rework_requested") is True:
            row.update(kind="LOCAL_REWORK_REQUEST_ONLY", reason_sha256=_fingerprint(item["detail"]))
            if "ordinary_rework_snapshot" in checks:
                source = checks["ordinary_rework_snapshot"]
                if (not isinstance(source, dict) or set(source) !=
                        {"task_revision", "attempt_revision", "last_verification_id"}
                        or source["last_verification_id"] != (timeline[-1]["record_id"] if timeline else None)
                        or any(type(source[name]) is not int or source[name] < 1
                               for name in ("task_revision", "attempt_revision"))):
                    raise StoreError("ORDINARY_AUDIT_UNREADABLE")
                row["recorded_against"] = source
        else:
            # Do not silently export an unfamiliar record as complete.
            raise StoreError("ORDINARY_AUDIT_UNREADABLE")
        if (not row["record_id"] or row["subject_sha256"] != proof or not row["at"]
                or ("evidence_index" in row and (type(ev) is not int or not 0 <= ev < len(evidence)))):
            raise StoreError("ORDINARY_AUDIT_UNREADABLE")
        timeline.append(row)
    for ev, row in reviews.items():
        evidence[ev]["latest_source_review_id"] = row["record_id"]
    return {"result_id": _id(record["result_id"]), "receipt_sha256": proof, "received_at": _time(record["received_at"]),
            "data_origin": _enum(record["data_origin"], origins.ORIGINS), "is_current_result": current_result,
            "evidence": evidence, "timeline": timeline}


def _blockers(attempt):
    history = []
    for row in attempt.get("ordinary_blockers", []):
        recorded, event_id = _time(row["recorded_at"]), _id(row["event_id"])
        category, decision = row["category"], row["decision"]
        if (row["binding_sha256"] != attempt["binding_sha256"] or not recorded or not event_id
                or row["attempt_id"] != attempt["attempt_id"]
                or decision not in ("SET","CLEAR")
                or (category not in ORDINARY_BLOCKER_CATEGORIES if decision=="SET" else category is not None)):
            raise StoreError("ORDINARY_AUDIT_UNREADABLE")
        dependency = row.get("dependency_task_id")
        if dependency is not None and (not _id(dependency) or decision != "SET" or category != "EXTERNAL_DEPENDENCY"):
            raise StoreError("ORDINARY_AUDIT_UNREADABLE")
        raw_basis = row.get("dependency_clear_basis")
        basis = json.loads(raw_basis) if raw_basis is not None else None
        if raw_basis is not None:
            document = basis.get("document") if isinstance(basis, dict) else None
            if (decision != "CLEAR" or not history or not isinstance(document, dict)
                    or set(basis) != {"document", "fingerprint"}
                    or set(document) != {"task_id", "task_revision", "lifecycle", "attempt_id", "attempt_revision",
                                         "result_id", "result_sha256", "last_verification_id"}
                    or not _id(document["task_id"]) or history[-1].get("dependency_task_id") != document["task_id"]
                    or type(document["task_revision"]) is not int or document["task_revision"] < 1
                    or not _enum(document["lifecycle"], TASK_LIFECYCLE)
                    or any(document[key] is not None and not _id(document[key])
                           for key in ("attempt_id", "result_id", "last_verification_id"))
                    or (document["attempt_revision"] is not None and
                        (type(document["attempt_revision"]) is not int or document["attempt_revision"] < 1))
                    or (document["result_sha256"] is not None and not _digest(document["result_sha256"]))
                    or basis.get("fingerprint") != binding.canonical_digest(document)):
                raise StoreError("ORDINARY_AUDIT_UNREADABLE")
        history.append({"event_id":event_id, "recorded_at":recorded, "decision":decision,
                        "category":category, "reason_sha256":_fingerprint(row["reason"]),
                        **({"dependency_task_id":dependency} if dependency else {}),
                        **({"dependency_basis_at_clear":basis} if basis else {})})
    return history


def read_snapshot(store, project_id, task_id, revision):
    """Use a single pinned SQLite read transaction; cap counts before expanding any task graph."""
    view = copy.copy(store)
    view.conn = sqlite3.connect(store.path.resolve().as_uri() + "?mode=ro", uri=True)
    try:
        view.conn.row_factory = sqlite3.Row
        view.conn.execute("BEGIN")
        subject = view.conn.execute("SELECT * FROM tasks WHERE project_id=? AND task_id=?",
                                    (project_id, task_id)).fetchone()
        if subject is None:
            raise StoreError("ORDINARY_AUDIT_SCOPE_NOT_FOUND")
        if subject["revision"] != revision:
            raise StoreError("ORDINARY_AUDIT_TASK_CHANGED")
        attempt_rows = view.conn.execute("SELECT attempt_id FROM attempts WHERE task_id=? ORDER BY rowid LIMIT 65",
                                         (task_id,)).fetchall()
        counts = (len(attempt_rows),
                  view.conn.execute("SELECT count(*) FROM results WHERE task_id=?", (task_id,)).fetchone()[0],
                  view.conn.execute("SELECT count(*) FROM verifications v JOIN results r USING(result_id) WHERE r.task_id=?",
                                    (task_id,)).fetchone()[0])
        if any(count > limit for count, limit in zip(counts, (64, 128, 1024))):
            raise StoreError("ORDINARY_AUDIT_EXPORT_LIMIT")
        task = view.get_task(task_id)
        by_attempt = {row["attempt_id"]: row for row in task["attempts"]}
        if task["current_attempt_id"] not in by_attempt:
            raise StoreError("ORDINARY_AUDIT_NOT_AVAILABLE")
        out = []
        for index, key in enumerate(attempt_rows, 1):
            attempt = by_attempt[key[0]]
            pack = attempt.get("pack_ref") or {}
            ancestry = None
            retry = attempt.get("idempotency_key", "")
            replacement_from = None
            if retry.startswith("ordinary-redeclare:"):
                previous = _id(retry.split(":", 1)[1])
                old = next((row for row in out if row["attempt_id"] == previous), None)
                handoff = (old["handoff"] or {}) if old else {}
                withdrawal = handoff.get("withdrawal") or {}
                if (withdrawal.get("replacement_attempt_id") != key[0]
                        or handoff.get("declaration_sha256") != attempt["base_fingerprint"]):
                    raise StoreError("ORDINARY_AUDIT_UNREADABLE")
                replacement_from = {"prior_attempt_id": previous,
                                    "declaration_sha256": handoff["declaration_sha256"]}
            if retry.startswith("ordinary-rework:"):
                previous = _id(retry.split(":", 1)[1])
                review_id = _id(attempt["base_fingerprint"])
                for old in out:
                    for row in old["results"]:
                        if row["result_id"] == previous and any(
                                v["record_id"] == review_id and v["kind"] == "LOCAL_REWORK_REQUEST_ONLY"
                                for v in row["timeline"]):
                            ancestry = {"prior_result_id": previous, "rework_record_id": review_id}
                if ancestry is None:
                    raise StoreError("ORDINARY_AUDIT_UNREADABLE")
            stamp = _digest(attempt["binding_sha256"])
            if pack.get("flavor") == "ordinary_work_brief":
                if not stamp or stamp != pack.get("binding_sha256"):
                    raise StoreError("ORDINARY_AUDIT_UNREADABLE")
            elif not (ancestry or replacement_from):
                continue
            elif pack or stamp or attempt["execution_state"] != "PREPARED":
                raise StoreError("ORDINARY_AUDIT_UNREADABLE")
            results = [row for row in task["results"] if row["attempt_id"] == attempt["attempt_id"]]
            is_current = attempt["attempt_id"] == task["current_attempt_id"]
            state = _enum(attempt["execution_state"], ATTEMPT_STATES)
            if not state or (state == "RESULT_RECEIVED" and not results):
                raise StoreError("ORDINARY_AUDIT_UNREADABLE")
            blockers = _blockers(attempt)
            out.append({"sequence": index, "attempt_id": key[0], "is_current_attempt": is_current,
                        **({"local_blockers": blockers, "blocker_applies_now": is_current and task["lifecycle"]=="ACTIVE"
                            and state in ORDINARY_BLOCKER_STATES and blockers[-1]["decision"]=="SET"} if blockers else {}),
                        "execution_state": state, "revision": attempt["revision"], "binding_sha256": stamp,
                        **({"replacement_from": replacement_from} if replacement_from else {}),
                        "rework_from": ancestry, "handoff": _handoff(attempt),
                        **({"follow_up_applies_now": is_current and state == "HANDOFF_DECLARED" and
                            task["lifecycle"] == "ACTIVE" and
                            (attempt["handoff"]["local_follow_ups"][-1].get("decision") == "SET")}
                           if (attempt["handoff"] or {}).get("local_follow_ups") else {}),
                        "result_state": "RECEIPT_RECORDED" if results else "NO_RECEIPT",
                        "results": [_result(row, attempt, is_current and i == len(results)-1)
                                    for i, row in enumerate(results)]})
        if not out:
            raise StoreError("ORDINARY_AUDIT_NOT_AVAILABLE")
        document = {"schema": "awl/ordinary-audit/v1", "project_id": project_id, "task_id": task_id,
                    "task_revision": task["revision"], "task_lifecycle": _enum(task["lifecycle"], TASK_LIFECYCLE),
                    "current_attempt_id": task["current_attempt_id"], "data_origin": _enum(task["data_origin"], origins.ORIGINS),
                    "non_ordinary_attempt_count": len(attempt_rows)-len(out), "ordinary_attempts": out,
                    "identity_verification": False, "engineering_acceptance": False, "is_attestation": False}
        return {"document": document, "canonical_document_sha256": binding.canonical_digest(document)}
    except (TypeError, KeyError, json.JSONDecodeError, sqlite3.DatabaseError) as exc:
        raise StoreError("ORDINARY_AUDIT_UNREADABLE") from exc
    finally:
        view.conn.close()
