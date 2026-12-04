# SPDX-License-Identifier: MIT
"""Validate capability-based commands attached to a design handoff."""
from __future__ import annotations

import json

from jsonschema import Draft202012Validator, FormatChecker

from .runtime.state_resources import repo_resource

KNOWN_CAPABILITIES = frozenset({
    "image.layer.create", "image.layer.mask", "image.selection.subject",
    "image.adjustment.curves", "image.text.create", "image.export.raster",
    "image.composite", "typography.layout", "image.mask", "export.raster",
    "vector.path", "vector.shape", "vector.text", "vector.export",
    "document.create", "document.page", "layout.frame", "layout.style",
    "motion.composition", "motion.keyframe", "motion.render",
    "video.sequence", "video.clip", "video.export",
    "pdf.preflight", "pdf.export", "photo.process", "photo.export",
    "gen.media", "gen.edit", "gen.variation", "gen.reference",
    "analysis.design_critique", "reasoning.long_context", "vision.design_critique",
    "embedding.multimodal", "image.generate", "image.edit",
})


def validate_handoff_commands(commands, design_project_id: str) -> None:
    if not isinstance(commands, list) or not commands:
        raise ValueError("DESIGN_COMMANDS_NOT_NONEMPTY_ARRAY")
    schema = json.loads(repo_resource("schemas/design-command.schema.json").read_text(encoding="utf-8"))
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    command_ids = set()
    for command in commands:
        if not validator.is_valid(command) or not all(
                command[field].strip() for field in ("command_id", "document", "capability", "project_id")):
            raise ValueError("DESIGN_COMMAND_CONTRACT_INVALID")
        if command["project_id"] != design_project_id:
            raise ValueError("DESIGN_COMMAND_PROJECT_MISMATCH")
        if command["capability"] not in KNOWN_CAPABILITIES:
            raise ValueError("DESIGN_COMMAND_CAPABILITY_UNKNOWN")
        if command["command_id"] in command_ids:
            raise ValueError("DESIGN_COMMAND_ID_DUPLICATE")
        command_ids.add(command["command_id"])
