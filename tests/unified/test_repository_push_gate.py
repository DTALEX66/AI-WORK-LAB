# SPDX-License-Identifier: MIT
"""Offline CLI coverage for the AIWORK integration-only pre-push gate.

All Git operations target throwaway repositories. The fixture's remote is only
a locally configured string: these tests never fetch, push or authenticate.
The fixture supplies an isolated scanner receipt producer; actual production
scan and release evidence must still be obtained from the candidate checkout.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

import pytest


SOURCE_ROOT = Path(__file__).resolve().parents[2]
TARGET = "refs/heads/integration/aiwork-current"
REPOSITORY = "DTALEX66/AI-WORK-LAB"
ORIGIN = f"https://github.com/{REPOSITORY}.git"
ADMISSION_CHECKS = ("governance_tests", "wheel_parity")


def iso(expiry):
    return expiry.isoformat(timespec="seconds").replace("+00:00", "Z")


@dataclass
class RepositoryCase:
    checkout: Path
    evidence: Path
    env: dict
    older: str
    base: str
    candidate: str
    tree: str

    def git(self, *args):
        return subprocess.run(["git", *args], cwd=self.checkout, env=self.env,
                              capture_output=True, text=True, check=True).stdout.strip()

    def authorization(self):
        return {
            "schema": "aiwork.push-authorization/v1",
            "repository": REPOSITORY, "ref": TARGET,
            "candidate": self.candidate, "base": self.base, "authorized": True,
            "expires_at": iso(datetime.now(timezone.utc) + timedelta(hours=2)),
        }

    def receipt(self):
        checks = {}
        for check in ADMISSION_CHECKS:
            report = self.evidence / f"{check}.txt"
            report.write_text(json.dumps({"schema": "aiwork.push-check/v1", "check": check,
                                          "candidate": self.candidate, "base": self.base,
                                          "tree": self.tree, "exit_code": 0, "assertions_passed": 1}),
                              encoding="utf-8")
            checks[check] = {"exit_code": 0, "report": report.name,
                             "sha256": hashlib.sha256(report.read_bytes()).hexdigest()}
        return {"schema": "aiwork.push-receipt/v1", "candidate": self.candidate,
                "base": self.base, "tree": self.tree, "failed": 0, "checks": checks}

    def save(self, name, value):
        path = self.evidence / name
        path.write_text(json.dumps(value), encoding="utf-8")
        return path

    def run(self, **override):
        authorization = self.save("authorization.json", self.authorization())
        receipt = self.save("receipt.json", self.receipt())
        auth_values = override.pop("authorization_values", None)
        if auth_values is not None:
            authorization = self.save("authorization.json", auth_values)
        receipt_values = override.pop("receipt_values", None)
        if receipt_values is not None:
            receipt = self.save("receipt.json", receipt_values)
        if override.pop("mismatch_report_candidate", False):
            path = self.evidence / "wheel_parity.txt"
            bad = json.loads(path.read_text(encoding="utf-8"))
            bad["candidate"] = self.older
            path.write_text(json.dumps(bad), encoding="utf-8")
            receipt_doc = json.loads(receipt.read_text(encoding="utf-8"))
            receipt_doc["checks"]["wheel_parity"]["sha256"] = hashlib.sha256(path.read_bytes()).hexdigest()
            receipt = self.save("receipt.json", receipt_doc)
        if override.pop("change_report_after_receipt", False):
            (self.evidence / "wheel_parity.txt").write_text("report changed\n", encoding="utf-8")
        args = {
            "candidate": self.candidate, "expected-base": self.base,
            "authorization": authorization, "receipt": receipt,
        }
        args.update(override)
        return subprocess.run(
            [sys.executable, "-B", str(self.checkout / "scripts/check_push_gate.py"),
             *(item for key, value in args.items() for item in ("--" + key, str(value)))],
            cwd=self.checkout, env=self.env, capture_output=True, text=True, timeout=25,
        )


@pytest.fixture
def make_case(tmp_path):
    gate = SOURCE_ROOT / "scripts/check_push_gate.py"
    assert gate.is_file(), gate

    def make(scan_mode="complete"):
        checkout = tmp_path / "fixture-repo"
        evidence = tmp_path / "fixture-evidence"
        checkout.mkdir()
        evidence.mkdir()
        (checkout / "scripts").mkdir()
        shutil.copyfile(gate, checkout / "scripts/check_push_gate.py")
        # Deterministic producer for the gate's scan-receipt contract, not a
        # substitute for the real public-surface scanner or its own suite.
        scanner = checkout / "scripts/check_public_hazards.py"
        scanner.write_text(
            "import json, subprocess\n"
            "files=subprocess.check_output(['git','ls-files','-z']).count(bytes([0]))\n"
            f"mode={scan_mode!r}\n"
            "read=files-1 if mode=='partial' else (0 if mode=='empty' else files)\n"
            "print(json.dumps({'scanned_files':0 if mode=='empty' else files, "
            "'files_read':read, 'files_unreadable':0, 'blocking':int(mode=='blocked'), "
            "'findings':int(mode=='blocked')}))\n",
            encoding="utf-8",
        )
        git_env = dict(os.environ, GIT_CONFIG_NOSYSTEM="1",
                       GIT_CONFIG_GLOBAL=os.devnull, GIT_TERMINAL_PROMPT="0",
                       PYTHONDONTWRITEBYTECODE="1")
        # Do not import a caller's Git index, checkout, config redirection or
        # asset locator into this synthetic repository.
        for name in tuple(git_env):
            if name in {"GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_COMMON_DIR",
                        "GIT_CONFIG", "GIT_CONFIG_PARAMETERS", "GIT_CONFIG_COUNT",
                        "GIT_OBJECT_DIRECTORY", "GIT_ALTERNATE_OBJECT_DIRECTORIES"} or name.startswith(
                            ("GIT_CONFIG_KEY_", "GIT_CONFIG_VALUE_")):
                git_env.pop(name)
        case = RepositoryCase(checkout, evidence, git_env, "", "", "", "")
        case.git("init", "--quiet", "--template=", "-b", "integration/aiwork-current")
        case.git("config", "user.name", "Offline fixture")
        case.git("config", "user.email", "fixture@example.invalid")
        case.git("config", "commit.gpgsign", "false")
        case.git("remote", "add", "origin", ORIGIN)
        note = checkout / "README.md"
        commits = []
        for position in ("older", "base", "candidate"):
            note.write_text(f"Fixture {position}\n", encoding="utf-8")
            case.git("add", "-A")
            case.git("commit", "--quiet", "-m", position)
            commits.append(case.git("rev-parse", "HEAD"))
        case.older, case.base, case.candidate = commits
        case.tree = case.git("rev-parse", "HEAD^{tree}")
        return case
    return make


def assert_result(result, success):
    assert result.returncode == (0 if success else 1), (result.returncode, result.stdout, result.stderr)
    result_report = json.loads(result.stdout)
    assert result_report["verdict"] == ("PASS" if success else "DENY"), result_report
    if not success:
        assert result_report.get("reason"), result_report


def test_exact_authorized_candidate_with_complete_reports_passes_offline(make_case):
    case = make_case()
    assert_result(case.run(), True)
    assert case.git("status", "--porcelain") == ""


@pytest.mark.parametrize(("key", "value"), [
    ("candidate", "HEAD"), ("candidate", "f" * 39), ("candidate", "F" * 40),
    ("expected-base", "HEAD"), ("expected-base", "f" * 41),
])
def test_requires_full_canonical_commit_ids(make_case, key, value):
    case = make_case()
    assert_result(case.run(**{key: value}), False)


def test_candidate_must_be_the_current_head(make_case):
    case = make_case()
    auth, receipt = case.authorization(), case.receipt()
    auth.update(candidate=case.base, base=case.older)
    receipt.update(candidate=case.base, base=case.older,
                   tree=case.git("rev-parse", case.base + "^{tree}"))
    assert_result(case.run(candidate=case.base, authorization_values=auth,
                           receipt_values=receipt, **{"expected-base": case.older}), False)


def test_claimed_base_must_be_the_direct_parent(make_case):
    case = make_case()
    auth, receipt = case.authorization(), case.receipt()
    auth["base"] = receipt["base"] = case.older
    assert_result(case.run(authorization_values=auth, receipt_values=receipt,
                           **{"expected-base": case.older}), False)


@pytest.mark.parametrize("mode", ["unstaged", "staged", "untracked"])
def test_refuses_checkout_drift(make_case, mode):
    case = make_case()
    if mode == "untracked":
        (case.checkout / "extra.txt").write_text("untracked fixture output\n", encoding="utf-8")
    else:
        (case.checkout / "README.md").write_text("edited after qualification\n", encoding="utf-8")
        if mode == "staged":
            case.git("add", "README.md")
    assert_result(case.run(), False)


@pytest.mark.parametrize("ref", ["refs/heads/main", "refs/tags/candidate"])
def test_approval_cannot_authorize_a_different_ref(make_case, ref):
    case = make_case()
    auth = case.authorization()
    auth["ref"] = ref
    assert_result(case.run(ref=ref, authorization_values=auth), False)


def test_refuses_a_different_origin(make_case):
    case = make_case()
    case.git("remote", "set-url", "origin", "https://example.invalid/not-the-project.git")
    assert_result(case.run(), False)


@pytest.mark.parametrize("mutation", ["candidate", "base", "repository", "authorized", "expires_at", "schema"])
def test_authorization_must_match_and_be_fresh(make_case, mutation):
    case = make_case()
    auth = case.authorization()
    auth[mutation] = {
        "candidate": case.base, "base": case.older, "repository": "DTALEX66/Other",
        "authorized": False, "expires_at": iso(datetime.now(timezone.utc) - timedelta(minutes=1)),
        "schema": "other/v1",
    }[mutation]
    assert_result(case.run(authorization_values=auth), False)


@pytest.mark.parametrize("mutation", ["candidate", "base", "tree", "failed", "missing_check", "check_failed", "digest"])
def test_receipt_and_mandatory_evidence_are_bound(make_case, mutation):
    case = make_case()
    receipt = case.receipt()
    if mutation == "missing_check":
        del receipt["checks"]["wheel_parity"]
    elif mutation == "check_failed":
        receipt["checks"]["wheel_parity"]["exit_code"] = 1
    elif mutation == "digest":
        receipt["checks"]["wheel_parity"]["sha256"] = "0" * 64
    else:
        receipt[mutation] = {"candidate": case.base, "base": case.older,
                            "tree": case.git("rev-parse", case.base + "^{tree}"),
                            "failed": 1}[mutation]
    assert_result(case.run(receipt_values=receipt), False)


@pytest.mark.parametrize("missing", ["authorization", "receipt"])
def test_missing_evidence_is_not_a_pass(make_case, missing):
    case = make_case()
    assert_result(case.run(**{missing: case.evidence / "absent.json"}), False)


def test_changed_report_bytes_cannot_keep_an_old_receipt_valid(make_case):
    case = make_case()
    assert_result(case.run(change_report_after_receipt=True), False)


@pytest.mark.parametrize("mode", ["empty", "partial", "blocked"])
def test_scan_exit_zero_alone_cannot_admit_candidate(make_case, mode):
    case = make_case(scan_mode=mode)
    assert_result(case.run(), False)


def test_rehashed_report_from_another_commit_is_denied(make_case):
    result = make_case().run(mismatch_report_candidate=True)
    assert result.returncode == 1
    assert "report contents do not attest" in result.stdout
