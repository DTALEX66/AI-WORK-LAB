# SPDX-License-Identifier: MIT
"""Historical capability claims and effective evidence from the current checkout."""
from __future__ import annotations

import json
from pathlib import Path

from ..governance import evidence_readback
from ..runtime.state_resources import repo_resource

LEVELS = {f"E{number}": number for number in range(6)}
RECEIPT_LEVELS = {"structural": "E1", "local_test": "E2", "host_live": "E3"}
INDEX = "config/capability-evidence-index.json"
BINDINGS = "design-lab/config/capability-evidence-bindings.json"


def assess(claim: dict, binding: dict, receipts: dict, subject_sha: str | None) -> dict:
    """Use historical claims as context and current ledger receipts as proof."""
    historical = claim.get("actualEvidence")
    floor = claim.get("minimumRequiredEvidence")
    effective = "E0"
    supporting = None
    requalification = binding.get("requiresRequalification", claim.get("requiresRequalification", False))
    task_id = binding.get("taskId")
    for receipt_id in binding.get("receiptIds", []):
        receipt = receipts.get(receipt_id)
        if (not receipt or not task_id or task_id not in receipt["taskIds"]
                or receipt["outcome"] != "PASS" or not receipt["verified"] or not receipt["current"]):
            continue
        level = RECEIPT_LEVELS.get(receipt["kind"])
        if level is None:
            continue
        if level != "E1" and (requalification is not False or not subject_sha
                               or receipt["subjectSha"] != subject_sha):
            continue
        if LEVELS[level] > LEVELS[effective]:
            effective, supporting = level, receipt_id
    return {"id": claim["id"], "title": claim.get("title") or claim["id"],
            "recordedLevel": historical, "requiredLevel": floor,
            "effectiveLevel": effective, "requiresRequalification": requalification is not False,
            "meetsFloor": floor in LEVELS and LEVELS[effective] >= LEVELS[floor],
            "supportingReceipt": supporting}


def projection(root: Path | None = None) -> dict:
    claims = json.loads(repo_resource(INDEX).read_text(encoding="utf-8"))["capabilities"]
    root = root if root is not None else evidence_readback.REPO_ROOT
    bindings, receipts, subject_sha = {}, {}, None
    state = "NO_FUSION_BINDINGS"
    if root is not None and (root / BINDINGS).is_file():
        try:
            path = root / BINDINGS
            if not path.resolve().is_relative_to(root.resolve()):
                raise ValueError("capability bindings must stay inside the checkout")
            bindings = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(bindings, dict) or any(
                not isinstance(row, dict) or not isinstance(row.get("taskId"), str)
                or not isinstance(row.get("receiptIds"), list)
                or not all(isinstance(value, str) for value in row["receiptIds"])
                or type(row.get("requiresRequalification", False)) is not bool
                for row in bindings.values()
            ):
                raise ValueError("invalid capability bindings")
            proven = evidence_readback.projection(root=root)
            receipts = {row["id"]: row for row in proven["receipts"]}
            subject_sha = proven["subjectSha"]
            state = "READ_BACK"
        except evidence_readback.EvidenceReadbackError as exc:
            state = exc.code
        except (OSError, ValueError):
            bindings = {}
            state = "CAPABILITY_BINDINGS_INVALID"
    return {"schemaVersion": "design-lab/capability-evidence-readiness/v1",
            "state": state, "subjectSha": subject_sha,
            "capabilities": [assess(claim, bindings.get(claim["id"], {}), receipts, subject_sha)
                             for claim in claims]}
