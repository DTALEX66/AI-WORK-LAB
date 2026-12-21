# SPDX-License-Identifier: MIT
"""Fail-closed publication check for the AIWORK integration fast-forward lane."""
import argparse
import datetime as dt
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
REPOSITORY = "DTALEX66/AI-WORK-LAB"
REF = "refs/heads/integration/aiwork-current"
HTTPS = f"https://github.com/{REPOSITORY}"
ORIGINS = {HTTPS, HTTPS + ".git", f"git@github.com:{REPOSITORY}.git",
           f"ssh://git@github.com/{REPOSITORY}.git"}
BLOB_LIMIT = 100_000_000
REQUIRED = {"governance_tests", "wheel_parity"}


class Reject(ValueError):
    """No ref update is permitted by this check."""


def require(predicate, message):
    if not predicate:
        raise Reject(message)


def git(*args, data=None):
    return subprocess.run(["git", "--no-replace-objects", *args], cwd=ROOT,
                          input=data, capture_output=True, check=True, timeout=120).stdout


def load_json(path):
    require(path.is_file() and path.stat().st_size <= 64 * 1024, "invalid document size or path")
    value = json.loads(path.read_text(encoding="utf-8"))
    require(isinstance(value, dict), "expected a JSON object")
    return value


def hex_id(value, width):
    return isinstance(value, str) and re.fullmatch("[0-9a-f]{" + str(width) + "}", value) is not None


def check_ref_and_checkout(candidate, base, ref):
    require(ref == REF, "target ref not authorized")
    require(hex_id(candidate, 40) and hex_id(base, 40) and candidate != base, "malformed or unchanged commit")
    require(git("remote", "get-url", "--push", "--all", "origin").decode().splitlines() in
            [[url] for url in ORIGINS], "origin push destination is not the configured repository")
    require(git("rev-parse", "HEAD").decode().strip() == candidate, "checkout does not match candidate")
    raw = git("cat-file", "commit", candidate).split(b"\n\n", 1)[0]
    parents = [line[7:].decode("ascii") for line in raw.splitlines() if line.startswith(b"parent ")]
    require(parents == [base], "candidate is not a single direct fast-forward of expected base")
    require(git("cat-file", "-t", base).strip() == b"commit", "missing base commit object")
    indexed = git("ls-files", "-v", "-z").split(b"\0")[:-1]
    require(bool(indexed) and all(entry.startswith(b"H ") for entry in indexed),
            "abnormal index flags or empty index")
    require(not git("status", "--porcelain=v1", "--untracked-files=normal", "-z"),
            "dirty worktree or index")
    return git("rev-parse", candidate + "^{tree}").decode().strip()


def check_authorization(path, candidate, base, ref):
    obj = load_json(path)
    require(obj.get("schema") == "aiwork.push-authorization/v1" and
            obj.get("repository") == REPOSITORY and obj.get("ref") == ref and
            obj.get("candidate") == candidate and obj.get("base") == base and
            obj.get("authorized") is True, "authorization does not match repository, ref and commits")
    now = dt.datetime.now(dt.timezone.utc)
    expiry = dt.datetime.fromisoformat(obj["expires_at"])
    require(expiry.tzinfo is not None and now < expiry <= now + dt.timedelta(hours=24),
            "authorization expired or outside the 24-hour window")


def check_receipt(path, candidate, base, tree):
    receipt = load_json(path)
    require(receipt.get("schema") == "aiwork.push-receipt/v1" and receipt.get("candidate") == candidate
            and receipt.get("base") == base and receipt.get("tree") == tree
            and type(receipt.get("failed")) is int and receipt["failed"] == 0,
            "missing successful receipt bound to candidate, base and tree")
    checks = receipt.get("checks")
    require(isinstance(checks, dict) and set(checks) == REQUIRED, "missing or unexpected receipt checks")
    seen = set()
    for scope, item in checks.items():
        require(isinstance(item, dict) and type(item.get("exit_code")) is int and item["exit_code"] == 0,
                "receipt has a failed check")
        name = Path(item["report"])
        require(not name.is_absolute() and len(name.parts) == 1 and name.name not in {"", ".", ".."},
                "invalid receipt report path")
        report = path.parent / name
        require(report.is_file() and not report.is_symlink() and
                0 < report.stat().st_size <= 8 * 1024 * 1024 and report not in seen, "invalid receipt report")
        seen.add(report)
        require(hex_id(item.get("sha256"), 64) and hashlib.sha256(report.read_bytes()).hexdigest() ==
                item["sha256"], "receipt report digest mismatch")
        result = json.loads(report.read_text(encoding="utf-8"))
        require(isinstance(result, dict) and result.get("schema") == "aiwork.push-check/v1"
                and result.get("check") == scope and result.get("candidate") == candidate
                and result.get("base") == base and result.get("tree") == tree
                and type(result.get("exit_code")) is int and result["exit_code"] == 0
                and type(result.get("assertions_passed")) is int and result["assertions_passed"] > 0,
                "report contents do not attest successful checks on this exact candidate")


def check_tree(candidate):
    tracked = git("ls-tree", "-r", "-z", candidate).split(b"\0")[:-1]
    require(bool(tracked), "empty candidate tree")
    ids = set()
    for row in tracked:
        meta, path = row.split(b"\t", 1)
        mode, kind, oid = meta.split()
        require(mode in {b"100644", b"100755"} and kind == b"blob", "non-regular tracked entry")
        lowered = path.lower()
        require(not any(part in {b".project-local", b"node_modules", b".venv", b".env", b".aws"}
                        for part in lowered.split(b"/")), "private or generated tracked path")
        ids.add(oid)
    result = git("cat-file", "--batch-check=%(objectname) %(objecttype) %(objectsize)",
                 data=b"\n".join(sorted(ids)) + b"\n").splitlines()
    require(len(result) == len(ids), "incomplete blob size inventory")
    maximum = 0
    for expected, line in zip(sorted(ids), result, strict=True):
        oid, kind, size = line.split()
        require(oid == expected and kind == b"blob", "incorrect blob size inventory")
        maximum = max(maximum, int(size))
    require(maximum < BLOB_LIMIT, "blob equals or exceeds 100 MB")
    return len(tracked), maximum


def check_scan(candidate, count):
    scan = subprocess.run([sys.executable, "-B", str(ROOT / "scripts/check_public_hazards.py"), "--check", "--commit", candidate],
                          cwd=ROOT, capture_output=True, check=False, timeout=180)
    require(scan.returncode == 0, "public hazard scan refused candidate")
    lines = scan.stdout.splitlines()
    require(len(lines) == 1, "unexpected public hazard scan output")
    report = json.loads(lines[0])
    require(report.get("scanned_files") == count and report.get("files_read") == count and
            report.get("files_unreadable") == 0 and report.get("blocking") == 0,
            "public hazard scan incomplete or blocking")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--candidate", required=True)
    parser.add_argument("--expected-base", required=True)
    parser.add_argument("--authorization", type=Path, required=True)
    parser.add_argument("--receipt", type=Path, required=True)
    parser.add_argument("--ref", default=REF)
    args = parser.parse_args()
    try:
        tree = check_ref_and_checkout(args.candidate, args.expected_base, args.ref)
        check_authorization(args.authorization, args.candidate, args.expected_base, args.ref)
        check_receipt(args.receipt, args.candidate, args.expected_base, tree)
        count, maximum = check_tree(args.candidate)
        check_scan(args.candidate, count)
        check_authorization(args.authorization, args.candidate, args.expected_base, args.ref)
        check_receipt(args.receipt, args.candidate, args.expected_base, tree)
        require(check_ref_and_checkout(args.candidate, args.expected_base, args.ref) == tree,
                "candidate changed during verification")
    except (KeyError, TypeError, ValueError, OSError, subprocess.SubprocessError) as exc:
        print(json.dumps({"verdict": "DENY", "reason": str(exc)}))
        return 1
    print(json.dumps({"verdict": "PASS", "repository": REPOSITORY, "ref": args.ref,
                      "candidate": args.candidate, "base": args.expected_base, "tree": tree,
                      "tracked": count, "max_blob_bytes": maximum}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
