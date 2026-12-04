# SPDX-License-Identifier: MIT
"""V22: current inventories and acceptance evidence are project-local."""
from __future__ import annotations

import csv
import json
from pathlib import Path

TARGET_ROOT = Path(__file__).resolve().parents[2]


def _read(relative: str) -> list[dict]:
    with open(TARGET_ROOT / relative, encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def test_every_mapping_row_reconciles_to_a_covered_source_file():
    """The shipped inventory resolves current targets without the retired source map."""
    assert not (TARGET_ROOT / "migration/mapping.csv").exists()
    inventory = json.loads((TARGET_ROOT / "migration/copies.json").read_text(encoding="utf-8"))
    entries = [entry for group in inventory["copies"] for entry in group["records"]]
    identities = {(entry["source"], entry["target"]) for entry in entries}
    assert entries and len(identities) == len(entries)
    for entry in entries:
        target = Path(entry["target"])
        assert not target.is_absolute() and ".." not in target.parts, entry
        assert (TARGET_ROOT / target).is_file(), entry
        assert len(entry["sha256_target"]) == 64, entry


def test_mapped_target_state_is_a_closed_vocabulary():
    """Current acceptance outcomes use the project's declared statuses."""
    states = {row["结论"] for row in _read("migration/task-acceptance.csv")}
    assert {"CONFIRMED", "BLOCKED_BY_BOUNDARY"} <= states
    assert states <= {"CONFIRMED", "PARTIAL", "BLOCKED_BY_BOUNDARY", "GAP",
                      "DEFERRED_P2", "DEFERRED_P3"}


def test_design_task_definition_pointers_match_their_bytes():
    """The retired definition index is absent; current capabilities cite real project files."""
    from backend.core.capabilities import CATALOG_SPEC

    assert not (TARGET_ROOT / "migration/design-tasks.csv").exists()
    references = [ref for row in CATALOG_SPEC for ref in row["source_refs"]]
    assert references
    for reference in references:
        path = Path(reference.split("#", 1)[0].split(" (", 1)[0])
        assert not path.is_absolute() and ".." not in path.parts, reference
        assert not reference.startswith(("work:", "design:")), reference
        assert (TARGET_ROOT / path).exists(), reference
