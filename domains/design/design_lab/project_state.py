# SPDX-License-Identifier: MIT
"""Validate a declared design project state before binding it to a handoff."""
from __future__ import annotations

import json

from jsonschema import Draft202012Validator, FormatChecker

from .runtime.state_resources import repo_resource

TRANSITIONS = {
    "draft": {"research"},
    "research": {"direction"},
    "direction": {"system", "critique"},
    "system": {"variant"},
    "variant": {"critique"},
    "critique": {"revision", "approved"},
    "revision": {"critique", "variant"},
    "approved": {"render", "revision"},
    "render": {"preflight", "revision"},
    "preflight": {"packaged", "revision"},
    "packaged": {"delivered"},
    "delivered": {"archived"},
    "archived": set(),
}


def validate_handoff_state(state, design_project_id: str) -> None:
    schema = json.loads(repo_resource("schemas/design-project-state.schema.json").read_text(encoding="utf-8"))
    if not Draft202012Validator(schema, format_checker=FormatChecker()).is_valid(state):
        raise ValueError("DESIGN_PROJECT_STATE_CONTRACT_INVALID")
    if state["project_id"] != design_project_id:
        raise ValueError("DESIGN_PROJECT_STATE_PROJECT_MISMATCH")

    previous = None
    for entry in state["history"]:
        source, destination = entry["from_stage"], entry["to_stage"]
        if (previous is not None and source != previous) or destination not in TRANSITIONS.get(source, ()):
            raise ValueError("DESIGN_PROJECT_STATE_TRANSITION_INVALID")
        if not entry["reason"].strip():
            raise ValueError("DESIGN_PROJECT_STATE_REASON_REQUIRED")
        previous = destination
    if previous is not None and previous != state["stage"]:
        raise ValueError("DESIGN_PROJECT_STATE_STAGE_MISMATCH")
