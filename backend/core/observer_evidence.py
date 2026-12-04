# SPDX-License-Identifier: MIT
"""Read a source-bound workflow evidence envelope without exposing its body."""
from functools import lru_cache
import hashlib
import json
from pathlib import Path, PurePosixPath, PureWindowsPath

from jsonschema import Draft202012Validator

from domains.work.control.evidence_range_reader import name_is_sensitive
from domains.work.workflow_core.artifact_flow_policy import secret_value_paths

SCHEMA_VERSION = "ai-work-lab/observer-evidence/v1"
MAX_ENVELOPE_BYTES = 64 * 1024


@lru_cache(maxsize=1)
def _validator() -> Draft202012Validator:
    schema = Path(__file__).resolve().parents[2] / "packages/contracts/schemas/workflow/evidence-envelope.schema.json"
    return Draft202012Validator(json.loads(schema.read_text(encoding="utf-8")))


def refusal(reason: str) -> dict:
    return {"schema_version": SCHEMA_VERSION, "status": "REFUSED", "reason_code": reason,
            "evidence": None}


def project_envelope(read: dict, expected_digest: str | None) -> dict:
    if read["status"] != "OK":
        return refusal(read["reason_code"])
    if not read["cost"]["wholeFileWasRead"]:
        return refusal("EVIDENCE_ENVELOPE_TOO_LARGE")
    if expected_digest is None or read["sliceDigest"] != expected_digest.lower():
        return refusal("EVIDENCE_ENVELOPE_DIGEST_REQUIRED" if expected_digest is None else "DIGEST_MISMATCH")
    if hashlib.sha256(read["content"].encode("utf-8")).hexdigest() != read["sliceDigest"]:
        return refusal("EVIDENCE_ENVELOPE_INVALID")
    try:
        document = json.loads(read["content"].removeprefix("\ufeff"))
        if not _validator().is_valid(document) or secret_value_paths(document):
            return refusal("EVIDENCE_ENVELOPE_INVALID")
    except (OSError, ValueError, RecursionError):
        return refusal("EVIDENCE_ENVELOPE_INVALID")
    artifacts = []
    for item in document["artifacts"]:
        handle = item["path"]
        path = PurePosixPath(handle)
        if (path.is_absolute() or PureWindowsPath(handle).drive or "\\" in handle
                or ".." in path.parts or not path.parts or name_is_sensitive(path)
                or any(ord(character) < 32 for character in handle)):
            return refusal("EVIDENCE_ARTIFACT_REFERENCE_INVALID")
        artifacts.append({"path": path.as_posix(), "sha256": item["sha256"], "kind": item["kind"]})
    return {"schema_version": SCHEMA_VERSION, "status": "OK", "reason_code": "EVIDENCE_ENVELOPE_READ",
            "evidence": {"id": document["evidence_id"], "task_id": document["task_id"],
                         "reported_state": document["state"], "reported_level": document["level"],
                         "source_kind": document["source"]["kind"], "sha256": read["sliceDigest"],
                         "artifact_references": artifacts}}
