# SPDX-License-Identifier: MIT
"""Mint one named-human professional acceptance at a local terminal gate (F08).

This is the only way a live-origin approval enters the ledger, and it is
deliberately not reachable over HTTP: a client that can already send a verdict
string could otherwise approve itself. The person types their name and a
statement here; the row binds the exact result id and the stored content digest,
so it cannot be reused for different bytes or a different result.

    .venv/Scripts/python.exe -m backend.human_approval \
        --store workspace/.project-local/ai-work-lab/unified.sqlite3 \
        --ledger workspace/.project-local/ai-work-lab/human-approvals.json \
        --result-id <32 hex>

Identity is attested, not verified — see backend/core/human_gate.py's
IDENTITY_LIMITS. ``--allow-non-interactive`` exists so the contract is testable,
and it stamps the row ``data_origin=test``: a fixture approval can never satisfy
real professional acceptance.

Writes only the ledger file. Never touches the store it reads.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from backend.core.design_modes import MODE_SEMANTICS, stage_approval_subject
from backend.core.human_gate import ApprovalError, ApprovalLedger, mint_interactively
from backend.core.unified_store import UnifiedStore

# Use the checkout package only when that exact source file is present. An
# isolated install maps the migrated package to the top level instead.
_SOURCE_STATE = Path(__file__).resolve().parents[1] / "domains/design/design_lab/project_state.py"
if _SOURCE_STATE.is_file():
    from domains.design.design_lab.project_state import TRANSITIONS
else:
    from design_lab.project_state import TRANSITIONS


def main(argv: list[str] | None = None) -> int:
    # The prompts and the receipt lines carry Chinese; a Windows console defaults
    # to cp936 and a caller reading this output as UTF-8 (a test, an audit script)
    # would fail to decode it rather than see a refusal.
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--store", required=True, type=Path,
                        help="unified store to read the result's digest from (opened read-only)")
    parser.add_argument("--ledger", required=True, type=Path,
                        help="human-approval ledger file to append")
    subject = parser.add_mutually_exclusive_group(required=True)
    subject.add_argument("--result-id", help="the imported result this approval accepts")
    subject.add_argument("--design-project-id", help="the unified design project whose current revision is reviewed")
    parser.add_argument("--target-stage", choices=tuple(TRANSITIONS),
                        help="destination stage with a human review requirement")
    parser.add_argument("--allow-non-interactive", action="store_true",
                        help="test fixture only: records data_origin=test and reads stdin once")
    parser.add_argument("--verifier", help="with --allow-non-interactive: human:<name>")
    parser.add_argument("--statement", help="with --allow-non-interactive: what was accepted")
    args = parser.parse_args(argv)
    if bool(args.design_project_id) != bool(args.target_stage):
        parser.error("--design-project-id requires --target-stage and vice versa")

    if not args.store.is_file():
        print("STORE_MISSING " + str(args.store), file=sys.stderr)
        return 2
    store = UnifiedStore.open_readonly(args.store)
    try:
        if args.design_project_id:
            project = store.get_project(args.design_project_id)
            state = store.get_design_project_state(args.design_project_id) if project and project["source"] == "design" else None
            if not state or args.target_stage not in TRANSITIONS[state["stage"]]:
                print("DESIGN_STAGE_REVIEW_SUBJECT_UNAVAILABLE", file=sys.stderr)
                return 2
            points = MODE_SEMANTICS[state.get("user_mode", "director")]["human_approval_points"]
            if args.target_stage not in points:
                print("DESIGN_STAGE_REVIEW_NOT_REQUIRED", file=sys.stderr)
                return 2
            result_id, fingerprint = stage_approval_subject(args.design_project_id, state, args.target_stage)
            scope = "design-stage"
            print(f"项目阶段审核：{project['display_name']} · r{state['revision']} · "
                  f"{state['stage']} → {args.target_stage}")
            print(f"对象引用：{state['objects']}")
        else:
            result = store.get_result(args.result_id)
            if result is None:
                print("RESULT_NOT_FOUND " + repr(args.result_id), file=sys.stderr)
                return 2
            if not result["verifications"]:
                print("RESULT_NOT_VERIFIED " + repr(args.result_id), file=sys.stderr)
                return 2
            result_id, fingerprint = result["result_id"], result["content_sha256"]
            scope = "professional"
    finally:
        store.close()
    ledger = ApprovalLedger(args.ledger)
    reader = None
    if args.allow_non_interactive and args.verifier and args.statement:
        lines = iter((args.verifier, args.statement))
        reader = lambda _prompt: next(lines)  # noqa: E731 - fixed two-field fixture input
    try:
        row = mint_interactively(ledger, result_id=result_id,
                                 subject_fingerprint=fingerprint, scope=scope,
                                 prompt_reader=reader,
                                 require_tty=not args.allow_non_interactive)
    except (ApprovalError, StopIteration) as exc:
        print(str(exc), file=sys.stderr)
        return 1
    print("APPROVAL_MINTED " + row["approval_id"])
    print("RESULT_ID       " + row["result_id"])
    print("FINGERPRINT     " + row["subject_fingerprint"])
    print("VERIFIER        " + row["verifier_ref"])
    print("DATA_ORIGIN     " + row["data_origin"])
    print("IDENTITY_STATE  " + row["identity_state"])
    if scope == "design-stage":
        print("Submit this approval_ref with expected_revision and stage to the design-state endpoint.")
        return 0
    print("Now submit the verdict with POST /api/v1/results/<id>/verifications "
          "{axis: professional, professional_verdict: PASS, approval_ref: "
          + row["approval_id"] + "}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
