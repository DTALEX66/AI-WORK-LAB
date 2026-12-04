# SPDX-License-Identifier: MIT
"""Exercise receipt-anchor derivation in a temporary checkout fixture."""
from __future__ import annotations

import contextlib
import importlib.util
import io
import json
from pathlib import Path

TARGET_ROOT = Path(__file__).resolve().parents[2]
CHECKER = TARGET_ROOT / "scripts" / "check_project_current.py"
ENTRY = TARGET_ROOT / "PROJECT_CURRENT.md"


def test_the_receipt_anchor_line_is_derived_and_a_second_one_is_refused(tmp_path, monkeypatch):
    spec = importlib.util.spec_from_file_location("receipt_anchor_under_test", CHECKER)
    checker = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(checker)
    fixture = tmp_path / "receipt-fixture"
    register = fixture / "migration/audit-item-closure.csv"
    register.parent.mkdir(parents=True)
    digest = "d" * 64
    name = f"receipt-archive/CLOSURE-STATE-{digest[:16]}.json"
    register.write_text("运行收据\n" + name + "\n", encoding="utf-8")
    archive = fixture / ".project-local/audit/20261031-fullclosure" / name
    archive.parent.mkdir(parents=True)
    state = json.loads((TARGET_ROOT / "docs/AUDIT-STATE.json").read_text(encoding="utf-8"))
    observed = {"head_commit": state["audited_head_sha"], "candidate_digest": digest,
                "candidate_files": 15, "suite": {"line": "7 passed"}, "data_origin": "test"}
    read = checker.named_receipt
    monkeypatch.setattr(checker, "named_receipt", lambda _root: read(fixture))
    assert checker.receipt_line(TARGET_ROOT) is None
    archive.write_text(json.dumps(observed), encoding="utf-8")

    def run(mode):
        stdout = io.StringIO()
        with contextlib.redirect_stdout(stdout):
            rc = checker.main([mode, "--entry", str(copy)])
        return rc, json.loads(stdout.getvalue())

    copy = tmp_path / "PROJECT_CURRENT.md"
    original = ENTRY.read_text(encoding="utf-8")
    stale = original.replace("全量收据所测的那棵树是 `", "全量收据所测的那棵树是 `000000000000` （手写占位 `")
    copy.write_text(stale, encoding="utf-8")
    rc, first = run("--write-block")
    assert rc == 0 and first["verdict"] == "WRITTEN", first
    line = [row for row in copy.read_text(encoding="utf-8").splitlines()
            if row.startswith("- 依托提交：")]
    assert len(line) == 1, line
    assert "000000000000" not in line[0] and "7 passed" in line[0] and digest[:16] in line[0]
    assert "两个来源仓在测量期间逐字节未变" not in line[0]
    rc, check = run("--check")
    assert rc == 0 and check["finding_count"] == 0, check["findings"]

    for override, expected in (({"candidate_digest": "a" * 64}, "RECEIPT_DIGEST_MISMATCH"),
                               ({"head_commit": "a" * 40}, "RECEIPT_COMMIT_MISMATCH")):
        archive.write_text(json.dumps({**observed, **override}), encoding="utf-8")
        rc, refusal = run("--write-block")
        assert rc == 3 and expected in refusal["error"], refusal
    archive.write_text(json.dumps(observed), encoding="utf-8")

    duplicated = copy.read_text(encoding="utf-8").replace(
        line[0], line[0] + chr(10) + line[0], 1)
    copy.write_text(duplicated, encoding="utf-8")
    rc, refused = run("--write-block")
    assert rc == 3 and refused["verdict"] == "REFUSED" and "恰好一行" in refused["error"], refused
