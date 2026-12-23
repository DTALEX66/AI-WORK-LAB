# SPDX-License-Identifier: MIT
"""Read-only classification of canonical Observer execution observations."""
from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone

from domains.work.control.composition_root import load_approved_index
from domains.work.control.sse_hub import HEARTBEAT_SECONDS
from domains.work.orchestration.resources import adapter_registry_path

import json

ACTIVE_STATES = {"RUNNING"}
INACTIVE_STATES = {"SUCCEEDED", "FAILED", "CANCELLED", "COMPLETED", "REJECTED"}


def _age_seconds(value, now: datetime) -> float | None:
    try:
        observed = datetime.fromisoformat(value)
    except (ValueError, TypeError):
        return None
    if observed.tzinfo is None:
        return None
    return (now - observed).total_seconds()


def project_client_activity(store, *, now: datetime | None = None) -> dict:
    now = now or datetime.now(timezone.utc)
    projects = load_approved_index(store).projects
    registry = json.loads(adapter_registry_path().read_text(encoding="utf-8"))
    observable = {row["id"].lower() for row in registry["entries"]
                  if "observe" in row.get("operations", ())
                  and (row.get("provenance") or {}).get("status") in {"active", "legacy_observe"}}
    groups = defaultdict(list)
    for row in store.list_executions():
        groups[(row["anchor_project_id"] or "", row["agent"].lower())].append(row)

    clients = []
    for (project, agent), rows in sorted(groups.items()):
        ages = [_age_seconds(row.get("last_heartbeat_at"), now) for row in rows]
        authorized = project in projects and agent in observable
        known = all(row.get("state_quality") == "EXACT_SOURCE"
                    and row.get("state") in ACTIVE_STATES | INACTIVE_STATES
                    and age is not None and age >= 0 for row, age in zip(rows, ages, strict=True))
        active = None
        if not authorized:
            state = "UNAUTHORIZED"
        elif not known:
            state = "UNKNOWN"
        else:
            horizon = 2 * HEARTBEAT_SECONDS
            # A verified historical terminal execution stays on the ledger,
            # but cannot require a heartbeat forever. Unresolved executions
            # still count toward freshness: do not estimate a total while
            # a possibly running task has stopped reporting.
            current = [(row, age) for row, age in zip(rows, ages, strict=True)
                       if row["state"] not in INACTIVE_STATES or age <= horizon]
            if not current or any(age > horizon or row.get("transport_state") != "LIVE"
                                  for row, age in current):
                state = "STALE"
            else:
                active = sum(row["state"] in ACTIVE_STATES for row, _ in current)
                state = "LIVE" if active else "ACTUAL_ZERO"
        clients.append({"project_id": project, "client_id": agent, "state": state,
                        "authorized": authorized, "active_observed_executions": active})
    return {"scope": "canonical_execution_observations", "read_only": True, "clients": clients}
