# SPDX-License-Identifier: MIT
"""Evaluate an explicit design scoring policy for an offline quality review."""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

from jsonschema import Draft202012Validator

from ..runtime.state_resources import repo_resource
from . import AssuranceError


def evaluate(scores: dict, policy: dict, blockers: list) -> dict:
    schema = json.loads(repo_resource("schemas/quality-gate.schema.json").read_text(encoding="utf-8"))
    error = next(Draft202012Validator(schema).iter_errors(policy), None)
    if error is not None:
        raise AssuranceError(f"Invalid quality scoring policy: {error.message}")

    weights = {dimension["id"]: dimension["weight"] for dimension in policy["dimensions"]}
    floors = policy["minimum_dimensions"]
    if len(weights) != len(policy["dimensions"]) or not floors.keys() <= weights.keys():
        raise AssuranceError("Quality scoring policy has duplicate or unknown dimensions")
    if not isinstance(scores, dict) or not scores.keys() <= weights.keys():
        raise AssuranceError("Scores must be keyed by declared dimensions")
    numbers = [*weights.values(), *floors.values(), policy["minimum_total"], *scores.values()]
    if any(type(value) not in (int, float) or not 0 <= value <= 100
           or not math.isfinite(value) for value in numbers):
        raise AssuranceError("Quality weights, thresholds and scores must be finite numbers from 0 to 100")
    if not isinstance(blockers, list) or any(not isinstance(item, str) or not item.strip() for item in blockers):
        raise AssuranceError("Hard blockers must be a list of non-empty reasons")

    issues = list(blockers)
    weight_total = sum(weights.values())
    if weight_total <= 0:
        issues.append("NO_POSITIVE_DIMENSION_WEIGHT")
    score = sum(scores.get(key, 0) * weight for key, weight in weights.items()) / weight_total if weight_total else 0.0
    issues.extend(f"{key}_below_minimum" for key, floor in floors.items() if scores.get(key, 0) < floor)
    return {
        "gate_id": policy["gate_id"],
        "score": round(score, 2),
        "decision": "fail" if issues or score < policy["minimum_total"] else "pass",
        "blocking_issues": issues,
        "dimensions": dict(scores),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="JSON document with policy, scores and blockers")
    args = parser.parse_args()
    try:
        document = json.loads(args.input.read_text(encoding="utf-8-sig"))
        result = evaluate(document["scores"], document["policy"], document["blockers"])
    except (ValueError, OSError, KeyError, TypeError) as exc:
        parser.exit(2, f"QUALITY_SCORING_INPUT_INVALID: {exc}\n")
    print(json.dumps(result, ensure_ascii=True))
    return 0 if result["decision"] == "pass" else 1


if __name__ == "__main__":
    raise SystemExit(main())
