"""A packaged verdict requires evidence owned by AIWORK, not unrelated metadata."""
from __future__ import annotations
import base64
import csv
import hashlib
from pathlib import Path

from backend.core import runtime_origin


def _package(root: Path):
    for rel in ("backend/__init__.py", "backend/core/runtime_origin.py"):
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(("fixture " + rel).encode())


def _metadata(root: Path, *, name="ai-work-lab", mode="valid"):
    d = root / (name.replace("-", "_") + "-0.1.0.dist-info")
    d.mkdir()
    (d / "METADATA").write_text("Metadata-Version: 2.1\nName: " + name + "\nVersion: 0.1.0\n", encoding="utf-8")
    if mode == "no-record":
        return d
    with (d / "RECORD").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        for rel in ("backend/__init__.py", "backend/core/runtime_origin.py"):
            b = (root / rel).read_bytes()
            digest = base64.urlsafe_b64encode(hashlib.sha256(b).digest()).decode().rstrip("=")
            w.writerow((rel, "sha256=" + ("0" * 43 if mode == "wrong-hash" else digest), len(b)))
    return d


def test_unrelated_distribution_cannot_qualify_source_copy(tmp_path):
    _package(tmp_path)
    _metadata(tmp_path, name="unrelated")
    assert runtime_origin._install_metadata(tmp_path) is None


def test_parent_distribution_does_not_qualify_nested_copy(tmp_path):
    _package(tmp_path)
    _metadata(tmp_path)
    nested = tmp_path / "nested"
    _package(nested)
    assert runtime_origin._install_metadata(nested) is None


def test_named_distribution_without_owned_record_is_unknown(tmp_path):
    _package(tmp_path)
    _metadata(tmp_path, mode="no-record")
    assert runtime_origin._install_metadata(tmp_path) is None


def test_wrong_record_digest_is_unknown(tmp_path):
    _package(tmp_path)
    _metadata(tmp_path, mode="wrong-hash")
    assert runtime_origin._install_metadata(tmp_path) is None


def test_matching_distribution_record_qualifies_imported_files(tmp_path):
    _package(tmp_path)
    d = _metadata(tmp_path)
    assert runtime_origin._install_metadata(tmp_path) == d.name
    (tmp_path / "backend/core/runtime_origin.py").write_bytes(b"changed at runtime")
    assert runtime_origin._install_metadata(tmp_path) is None
