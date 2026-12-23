# SPDX-License-Identifier: MIT
"""Optional fixed packaging handoff contract; never adjudicates print conformance."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from .domain_packs import PACK_ROOT_REL, packaged_root

SCHEMA = "aiwork/packaging-handoff-snapshot/v1"
MANIFEST_SHA = "fe07074589e44ab35937278a0ddb62ba101de599c7629f32590ffb39eaf89917"
CONTRACT_SHA = "ece00c59fb6547cb22f23568c8bd43b2459340edda3472d97312cd6a4f65c260"
REF = {"pack_id": "packaging-design", "pack_version": "0.1.0",
       "contract_id": "packaging-design-handoff-contract", "contract_version": "1.0.0",
       "sha256": "sha256:" + CONTRACT_SHA}
EXPECTED_ROLES = ("source-editable", "die-cut-template", "export-print", "handoff-package")


class ContractError(ValueError):
    pass


def _read_exact(root: Path, filename: str, expected_sha: str) -> bytes:
    pack = root / PACK_ROOT_REL / "packaging-design"
    path = pack / filename
    try:
        for part in (path, pack, pack.parent):
            if part.is_symlink() or getattr(part, "is_junction", lambda: False)():
                raise ContractError("HANDOFF_CONTRACT_SOURCE_UNAVAILABLE")
        if not path.is_file() or path.stat().st_size > 32768:
            raise ContractError("HANDOFF_CONTRACT_SOURCE_UNAVAILABLE")
        with path.open("rb") as stream:
            payload = stream.read(32769)
    except OSError as exc:
        raise ContractError("HANDOFF_CONTRACT_SOURCE_UNAVAILABLE") from exc
    if len(payload) > 32768 or hashlib.sha256(payload).hexdigest() != expected_sha:
        raise ContractError("HANDOFF_CONTRACT_BYTES_UNVERIFIED")
    return payload


def _parse(bytes_text: str) -> dict:
    try:
        if not isinstance(bytes_text, str) or len(bytes_text) > 32768:
            raise ValueError
        if hashlib.sha256(bytes_text.encode("utf-8")).hexdigest() != CONTRACT_SHA:
            raise ValueError
        doc = json.loads(bytes_text)
        if (doc["id"] != REF["contract_id"] or doc["version"] != REF["contract_version"]
                or tuple(item["name"] for item in doc["deliverables"] if item["required"] is True) != EXPECTED_ROLES):
            raise ValueError
    except (ValueError, KeyError, TypeError) as exc:
        raise ContractError("HANDOFF_CONTRACT_SNAPSHOT_UNVERIFIED") from exc
    return doc


def snapshot(requested, *, root=None) -> dict:
    if not isinstance(requested, dict) or requested != REF:
        raise ContractError("HANDOFF_CONTRACT_REF_UNKNOWN")
    root = packaged_root() if root is None else Path(root)
    try:
        manifest = json.loads(_read_exact(root, "manifest.json", MANIFEST_SHA))
        if (manifest["pack_id"] != REF["pack_id"] or manifest["version"] != REF["pack_version"]
                or manifest["files"]["handoff_contract"] != "handoff-contract.json"):
            raise ValueError
        raw = _read_exact(root, "handoff-contract.json", CONTRACT_SHA).decode("utf-8")
    except ContractError:
        raise
    except (ValueError, KeyError, TypeError) as exc:
        raise ContractError("HANDOFF_CONTRACT_SOURCE_UNAVAILABLE") from exc
    _parse(raw)
    return {"schema": SCHEMA, "ref": dict(REF), "content": raw}


def read_snapshot(value) -> dict:
    if (not isinstance(value, dict) or set(value) != {"schema", "ref", "content"}
            or value["schema"] != SCHEMA or value["ref"] != REF):
        raise ContractError("HANDOFF_CONTRACT_SNAPSHOT_UNVERIFIED")
    return _parse(value["content"])


def catalogue() -> dict:
    try:
        official = snapshot(REF)
        doc = read_snapshot(official)
    except ContractError as exc:
        return {"state": "UNAVAILABLE", "reason": str(exc)}
    return {"state": "AVAILABLE", "ref": official["ref"], "deliverables": doc["deliverables"]}
