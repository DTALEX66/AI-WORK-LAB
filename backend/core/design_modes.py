# SPDX-License-Identifier: MIT
"""Five design modes with stable review requirements and UI preferences."""
from __future__ import annotations

from backend.core.binding import canonical_digest

MODE_SEMANTICS = {
    "guided": {"disclosure": "high", "control": "low", "auto_quality_gate": False,
               "human_approval_points": ("direction", "critique", "preflight")},
    "copilot": {"disclosure": "high", "control": "medium", "auto_quality_gate": False,
                "human_approval_points": ("critique", "preflight")},
    "director": {"disclosure": "medium", "control": "high", "auto_quality_gate": True,
                 "human_approval_points": ("preflight",)},
    "method": {"disclosure": "medium", "control": "high", "auto_quality_gate": True,
               "human_approval_points": ("preflight",)},
    "production": {"disclosure": "low", "control": "high", "auto_quality_gate": True,
                   "human_approval_points": ()},
}


def stage_approval_subject(project_id: str, state: dict, target: str) -> tuple[str, str]:
    return (f"design-stage:{project_id}:{target}",
            canonical_digest({"project_id": project_id, "state": state, "target_stage": target}))
