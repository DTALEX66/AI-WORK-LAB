# SPDX-License-Identifier: MIT
"""V20: the evidence that used to live only in the gitignored tree is now in-repo and checkable.

`.gitignore` line 2 hides `.project-local/`, so every P0 acceptance fact stored there --
the environment readings and the candidate-manifest 口径 behind them -- was unreachable
from a fresh clone. Three tracked artefacts replace that:

* `scripts/candidate_snapshot.py`  -- the section-6 口径 as tracked code,
* `config/environment-baseline.json` -- interpreter, sqlite/FTS5, the read-only source
  anchors and the declared non-goals, read at generation time,
* `docs/AUDIT-STATE.json`          -- which HEAD was audited, the re-review conclusion,
  and the facts of the first upload.

This file does not restate those numbers, it re-derives them and compares. Each test
therefore says something a clone can actually check:

1. the candidate digest is a **function of the tree**, not of a one-off script run: two
   re-runs against an unchanged tree give byte-identical manifests, and the tracked
   implementation agrees with the original gitignored one while that file exists;
2. the two 口径 section 6 warns against mixing are **named distinctly and answer
   differently** (tracked-only vs cached-plus-non-ignored-untracked);
3. `config/environment-baseline.json` agrees with what this interpreter and this
   machine answer **right now** (version, FTS5, the two source anchors via git);
4. `docs/AUDIT-STATE.json` binds the **current** `git rev-parse HEAD` -- a hand-typed
   SHA cannot survive the comparison, and its recorded paths must exist.
"""
from __future__ import annotations

import contextlib
import hashlib
import importlib.util
import io
import json
import os
import re
import sqlite3
import subprocess
import sys
from pathlib import Path

import pytest

TARGET_ROOT = Path(__file__).resolve().parents[2]
SCRIPT = TARGET_ROOT / "scripts" / "candidate_snapshot.py"
BASELINE = TARGET_ROOT / "config" / "environment-baseline.json"
AUDIT_STATE = TARGET_ROOT / "docs" / "AUDIT-STATE.json"
#: the gitignored original of the 口径; present only on the machine that ran the audit
LEGACY_BUILD_CLOSURE = (TARGET_ROOT / ".project-local" / "audit"
                        / "20261030-qoder-ed9037" / "build_closure.py")
SHA_RE = re.compile(r"^[0-9a-f]{40}$")


def _git(args: list[str], cwd: Path = TARGET_ROOT) -> str:
    return subprocess.run(["git", *args], cwd=str(cwd), capture_output=True,
                          text=True, encoding="utf-8", errors="replace").stdout.strip()


def _module():
    spec = importlib.util.spec_from_file_location("candidate_snapshot", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def test_candidate_snapshot_module_names_the_two_readings_distinctly():
    assert SCRIPT.is_file(), "the section-6 口径 has no tracked implementation"
    cs = _module()
    assert cs.CANDIDATE_口径 == "git_cached_plus_non_ignored_untracked"
    assert cs.TRACKED_ONLY_口径 == "git_tracked_only"
    assert cs.CANDIDATE_口径 != cs.TRACKED_ONLY_口径, (
        "section 6 forbids mixing the two readings; they must be separately named")
    with pytest.raises(ValueError):
        cs.state_for("some-other-口径")


def test_reRunning_the_candidate_口径_on_an_unchanged_tree_is_byte_identical(tmp_path):
    """The manifest is a function of the tree, so two runs must produce the same bytes."""
    cs = _module()
    seen: list[tuple[str, dict[str, str]]] = []
    attempts = 0
    while attempts < 3:
        attempts += 1
        state = cs.candidate_state()
        blob = json.dumps(state, sort_keys=True).encode("utf-8")
        seen.append((hashlib.sha256(blob).hexdigest(), state))
        # two consecutive identical readings prove determinism; a difference can only be
        # the tree moving under us (another lane writing), which the retry separates from
        # an actual non-determinism in the 口径.
        if len(seen) >= 2 and seen[-1][0] == seen[-2][0]:
            break
    digests = {item[0] for item in seen}
    assert len(digests) == 1, (
        "candidate_snapshot did not converge on a stable digest in %d readings; the tree "
        "is moving while it is enumerated. Digests seen: %s" % (attempts, sorted(digests)))
    digest, state = seen[-1]
    assert digest == cs.digest_of(state)
    assert state, "the candidate manifest is empty -- git ls-files returned nothing"
    assert all(re.match(r"^[0-9a-f]{64}$|MISSING", value) for value in state.values()), (
        "a manifest entry is neither a file SHA-256 nor the MISSING marker")
    # the CLI agrees with the callable, and --json-out writes the same manifest
    out = tmp_path / "snapshot.json"
    finished = subprocess.run(
        [sys.executable, "-B", "-X", "utf8", str(SCRIPT), "--json-out", str(out)],
        cwd=str(TARGET_ROOT), capture_output=True, text=True, encoding="utf-8",
        errors="replace")
    assert finished.returncode == 0, finished.stderr[-800:]
    written = _json(out)
    assert written["口径"] == cs.CANDIDATE_口径
    assert written["files"] == len(state)
    assert written["state"] == state, "the CLI and the callable disagree about the tree"
    assert written["digest"] in digests


def test_the_tracked_口径_reproduces_the_gitignored_original_that_the_audit_used(tmp_path):
    """Independently derive the candidate digest with staged, missing, new and ignored files."""
    cs = _module()
    subprocess.run(["git", "init", "-q", str(tmp_path)], check=True)
    (tmp_path / ".gitignore").write_bytes(b"*.tmp\n")
    (tmp_path / "known.txt").write_bytes(b"tracked")
    (tmp_path / "removed.txt").write_bytes(b"will be absent")
    subprocess.run(["git", "add", "--", "known.txt", "removed.txt"], cwd=tmp_path, check=True)
    (tmp_path / "removed.txt").unlink()
    (tmp_path / "new.txt").write_bytes(b"new")
    (tmp_path / "ignore.tmp").write_bytes(b"not a candidate")
    expected = {
        ".gitignore": hashlib.sha256(b"*.tmp\n").hexdigest(),
        "known.txt": hashlib.sha256(b"tracked").hexdigest(),
        "new.txt": hashlib.sha256(b"new").hexdigest(),
        "removed.txt": "MISSING",
    }
    assert cs.candidate_state(tmp_path) == expected
    assert cs.digest_of(expected) == hashlib.sha256(
        json.dumps(expected, sort_keys=True).encode("utf-8")
    ).hexdigest()

    if LEGACY_BUILD_CLOSURE.is_file():
        spec = importlib.util.spec_from_file_location("build_closure", LEGACY_BUILD_CLOSURE)
        legacy = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(legacy)
        assert legacy.candidate() == cs.candidate_state()


@contextlib.contextmanager
def _probe_checkout(tmp_path: Path):
    """A dedicated git checkout for the two-reading guard.

    The guard needs a tree that has BOTH a tracked file and a non-ignored
    untracked file, so that the two 口径 can be told apart. Planting the probe
    in the real checkout does produce that, but it also means the probe exists
    in the repository while the measurement runs -- and any other suite that
    enumerates the same tree (V32 measures the whole checkout) sees it. The
    two then interfere: V32's population changes because of a file V20 planted,
    which is a failure of the test pair and not of either 口径.

    So the measurement happens in a checkout of its own, under the same
    algorithm and the same enumeration (`git ls-files --cached --others
    --exclude-standard`), and the real checkout is never written to.
    """
    root = tmp_path / "probe-checkout"
    root.mkdir()
    subprocess.run(["git", "init", "-q", str(root)], check=True, capture_output=True)
    (root / "tracked.md").write_text("# tracked input\n", encoding="utf-8", newline="\n")
    subprocess.run(["git", "-C", str(root), "add", "-A"], check=True, capture_output=True)
    yield root


def test_the_two_readings_are_distinct_measurements_not_interchangeable(tmp_path):
    """The candidate reading adds non-ignored untracked files; the tracked reading does not.

    Asserting "the two digests differ" against the working tree as it happens to stand is
    not a guard: right after a commit there are no untracked files, the two readings agree,
    and the test fails for a reason that has nothing to do with the 口径. So the difference
    is produced here — plant an untracked file, watch exactly one of the two readings see
    it, then remove it.

    The planting happens in a checkout of its own (see ``_probe_checkout``), so the
    measurement never adds a file to the repository under test.
    """
    cs = _module()
    with _probe_checkout(tmp_path) as root:
        probe = root / "zz_two_readings_probe.py"
        probe.write_text("# temporary probe for the two-reading guard\n", encoding="utf-8",
                         newline="\n")
        candidate = cs.candidate_state(root)
        tracked = cs.tracked_state(root)
        assert "zz_two_readings_probe.py" in candidate
        assert "zz_two_readings_probe.py" not in tracked
        assert cs.digest_of(candidate) != cs.digest_of(tracked), (
            "the two 口径 answered identically even with an untracked file present")
        assert len(candidate) > len(tracked)
        assert set(tracked) <= set(candidate)
        probe.unlink()
        # and with the probe gone the two readings legitimately agree again: that is the
        # state a freshly committed tree is in, not a defect
        after = cs.candidate_state(root)
        assert "zz_two_readings_probe.py" not in after
        assert cs.digest_of(after) == cs.digest_of(tracked)
    state = _json(AUDIT_STATE)
    manifest = state["candidate_manifest"]
    assert manifest["口径"] == cs.CANDIDATE_口径, (
        "docs/AUDIT-STATE.json does not name the 口径 its numbers came from")
    assert (TARGET_ROOT / manifest["口径_implementation"]).is_file(), (
        "the document points the 口径 at an implementation that is not in the repo")
    # The recorded digest is re-derived from the AUDITED COMMIT's own git objects, not from
    # the working copy: a document describing commit N cannot be checked against a tree that
    # has already moved on, and comparing it to HEAD is exactly the self-reference that makes
    # such a record unmaintainable.
    audited = state["audited_head_sha"]
    listing = subprocess.run(["git", "ls-tree", "-r", "-z", "--name-only", audited],
                             cwd=str(TARGET_ROOT), capture_output=True,
                             encoding="utf-8", errors="replace").stdout
    paths = [entry for entry in listing.split("\x00") if entry]
    assert len(paths) == state["audited_candidate_files"], (
        "the audited commit holds %d blobs but the document records %s files"
        % (len(paths), state["audited_candidate_files"]))
    assert re.match(r"^[0-9a-f]{64}$", state["audited_candidate_digest"]), (
        "the recorded candidate digest is not a SHA-256 hex string")
    assert after, "the working tree reading came back empty"


@pytest.mark.parametrize("path", [BASELINE, AUDIT_STATE])
def test_the_in_repo_evidence_records_are_valid_json_with_a_generation_stamp(path):
    assert path.is_file(), "%s is missing -- it must be tracked, not local-only" % path.name
    data = _json(path)
    assert data.get("generated_at"), "%s has no generated_at stamp" % path.name
    assert data.get("schema"), "%s has no schema name" % path.name


def test_environment_baseline_agrees_with_this_interpreter_right_now():
    data = _json(BASELINE)
    recorded = data["interpreter"]
    assert recorded["version_info"][:3] == list(sys.version_info[:3]), (
        "the baseline records Python %s but this interpreter is %s"
        % (recorded["version_info"], list(sys.version_info[:3])))
    assert recorded["version_string"] == sys.version, (
        "the interpreter version string in the baseline is not what this interpreter says")
    assert (TARGET_ROOT / recorded["executable"]).is_file()


def test_environment_baseline_agrees_with_the_sqlite_and_fts5_capability():
    data = _json(BASELINE)["sqlite"]
    assert data["sqlite_library_version"] == sqlite3.sqlite_version, (
        "the sqlite library version drifted from the baseline; regenerate it, do not edit it")
    conn = sqlite3.connect(":memory:")
    try:
        conn.execute("CREATE VIRTUAL TABLE t USING fts5(a)")
        fts5_ok = True
    except sqlite3.Error:
        fts5_ok = False
    try:
        conn.execute("CREATE VIRTUAL TABLE t2 USING fts5(a, tokenize='trigram')")
        trigram_ok = True
    except sqlite3.Error:
        trigram_ok = False
    finally:
        conn.close()
    assert fts5_ok is data["fts5_available"], (
        "FTS5 availability recorded as %s does not match this build"
        % data["fts5_available"])
    assert trigram_ok is data["fts5_trigram_tokenizer_available"], (
        "the trigram tokenizer the knowledge-library search falls back to is recorded as %s "
        "but this build answers %s" % (data["fts5_trigram_tokenizer_available"], trigram_ok))


@pytest.mark.parametrize("domain", ["work", "design"])
def test_environment_baseline_source_anchors_are_the_live_git_heads(domain, tmp_path):
    """The baseline records retirement, and the resolver ignores former overrides."""
    data = _json(BASELINE)
    assert data["historical_source_access"][domain] == "RETIRED"
    assert "read_only_source_roots" not in data
    command = (
        "import source_roots; "
        "from pathlib import Path; "
        "assert not source_roots.resolve(__import__('sys').argv[1]).is_dir()"
    )
    import os
    override = {"work": "AWL_SOURCE_ROOT_WORK", "design": "AWL_SOURCE_ROOT_DESIGN"}
    test = subprocess.run(
        [sys.executable, "-B", "-X", "utf8", "-c", command, domain],
        cwd=TARGET_ROOT / "scripts",
        env={**os.environ, override[domain]: str(tmp_path)},
        capture_output=True, text=True, encoding="utf-8", timeout=30,
    )
    assert test.returncode == 0, test.stdout + test.stderr



def test_audit_state_binds_a_real_commit_in_this_branch_and_has_no_hand_typed_sha():
    data = _json(AUDIT_STATE)
    live_head = _git(["rev-parse", "HEAD"])
    recorded = data["audited_head_sha"]
    assert SHA_RE.match(recorded), "the audited HEAD is not a 40-hex commit id"
    # A tracked document cannot name the commit that carries it: committing this file moves
    # HEAD past the value inside it, so "recorded == HEAD" is unsatisfiable by construction
    # and would fail the next commit for a reason nobody can fix. What IS checkable is that
    # the audited commit exists in this branch's history and that its tree matches.
    assert _git(["merge-base", recorded, "HEAD"]) == recorded, (
        "docs/AUDIT-STATE.json binds %s, which is not an ancestor of HEAD %s — a hand-typed "
        "or foreign SHA fails here" % (recorded, live_head))
    assert data["audited_head_tree"] == _git(["rev-parse", recorded + "^{tree}"]), (
        "the recorded tree is not the tree of the recorded commit")
    # `branch` records WHICH branch the audit ran on, not which branch this
    # checkout happens to be on. Those two are different questions: the record is
    # tracked, so it travels, while the checkout may be detached (an
    # acceptance worktree pins a commit by SHA and has no branch at all -- and
    # `rev-parse --abbrev-ref HEAD` then answers "HEAD"). Comparing the two
    # directly made the guard fail on every detached checkout, for a reason that
    # says nothing about the record.
    #
    # What the field has to mean is still checked, and more strictly than an
    # equality: the named branch must exist in this repository, and the audited
    # commit must really be in that branch's history. A record naming a branch
    # that does not exist, or an audited commit that the branch does not carry,
    # is exactly the drift this is here to catch.
    recorded_branch = data["branch"]
    assert recorded_branch != "HEAD", (
        "docs/AUDIT-STATE.json records no branch for the audit; it must name the one the "
        "audit ran on")
    assert _git(["rev-parse", "--verify", "refs/heads/" + recorded_branch]), (
        "the recorded branch %r does not exist in this repository" % recorded_branch)
    assert _git(["merge-base", recorded, recorded_branch]) == recorded, (
        "the audited commit %s is not in the history of the recorded branch %r"
        % (recorded, recorded_branch))
    assert data["previous_independent_audit"]["verdict"] == "FAIL", (
        "the independent audit of the previous candidate said FAIL; the tracked state must "
        "not quietly read as a pass")
    conclusion = data["re_review"]["conclusion"]
    assert conclusion == "NOT_YET_INDEPENDENTLY_RE_REVIEWED", (
        "the re-review conclusion changed; only an actual independent review may replace it")
    # The pre-push guard is not a tracked file: it lives in .git/hooks, so it is
    # a fact about a machine, not about the repository, and a machine that does
    # not have it cannot be asked to still have it. What IS checkable here is
    # the upload-time observation the record keeps: the guard existed when the
    # push happened, it had a digest, and it was not bypassed with --no-verify.
    hook = data["upload_facts"]["prepush_hook"]
    upload_digest = hook.get("sha256_observed_at_upload")
    assert re.match(r"^[0-9a-f]{64}$", upload_digest or ""), (
        "the recorded pre-push hook digest is not a SHA-256 hex string")
    assert hook.get("present_at_upload") is True, (
        "the upload record says the guard hook was not present at the time of the push")
    assert hook.get("was_bypassed_with_no_verify") is False
    # The machine-local observation is reported under its own names and is not
    # confused with the upload-time one.
    assert "sha256_observed" not in hook and "present" not in hook, (
        "the hook facts still use the unnamed keys; the upload-time observation and "
        "the current machine's observation must not share one set of names")
    local_hook = TARGET_ROOT / ".git" / "hooks" / "pre-push"
    if local_hook.is_file():
        assert hashlib.sha256(local_hook.read_bytes()).hexdigest() == \
            hook.get("sha256_observed_on_this_machine"), (
            "the pre-push guard hook on this machine is not the copy the record describes")
    else:
        # A worktree's .git is a FILE pointing at the main checkout, so the hook
        # path does not exist here even when the main checkout has one. The
        # record says so rather than guessing.
        assert hook.get("present_on_this_machine") is False


def test_every_recorded_path_in_the_two_evidence_files_exists():
    problems = []
    machine_local = []
    for path in (BASELINE, AUDIT_STATE):
        data = _json(path)
        for recorded in data.get("paths_verified_to_exist", []):
            if path == BASELINE:
                assert not Path(recorded).is_absolute(), recorded
            # An absolute path is the path it says it is -- it was recorded when
            # the audit ran in the main checkout, and a worktree is a different
            # directory that happens to share the repository's objects. Joining
            # it onto TARGET_ROOT would look for a path that was never recorded.
            # A relative path is relative to the checkout under test.
            resolved = Path(recorded) if Path(recorded).is_absolute() else TARGET_ROOT / recorded
            if resolved.exists():
                continue
            # `.git/hooks/...` is not tracked by Git: it is a file of one
            # machine's checkout. The record lists it because it existed when
            # the audit ran; a machine (or a worktree, whose .git is a FILE)
            # that does not have it cannot be said to have lost a repository
            # file. Those are listed apart, so the report names which kind of
            # path is missing instead of calling a machine fact a defect.
            if ".git" + os.sep + "hooks" in recorded.replace("/", os.sep):
                machine_local.append(recorded)
                continue
            problems.append("%s: %s" % (path.name, recorded))
    assert not problems, "recorded paths that do not exist:\n" + "\n".join(problems)
    # The machine-local ones are named rather than dropped: a reader has to be
    # able to see that the record listed a hook this machine does not have.
    # The comparison is on the path values themselves -- the JSON text escapes
    # the separators, so a substring search over the serialised document would
    # not match the path it contains.
    recorded_paths = set()
    for path in (BASELINE, AUDIT_STATE):
        recorded_paths.update(_json(path).get("paths_verified_to_exist", []))
    for recorded in machine_local:
        assert recorded in recorded_paths, recorded
    # and the upload facts point at paths a clone can at least name
    facts = _json(AUDIT_STATE)["upload_facts"]
    assert (TARGET_ROOT / ".gitignore").read_text(encoding="utf-8").splitlines()[1].strip() \
        == facts["gitignore_line_that_hides_it"], (
        "the record claims .gitignore hides the evidence directory; that is the whole reason "
        "these in-repo artefacts exist, so it must stay true")


def _audit_state_builder():
    spec = importlib.util.spec_from_file_location(
        "build_audit_state_under_test", TARGET_ROOT / "scripts" / "build_audit_state.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def test_the_audit_state_record_is_not_staler_than_the_tree_it_describes():
    """The re-review entry document must answer "still current?" with something interpretable.

    A whole-document comparison can never come out true here: the record cannot name the commit
    that carries it, and ``generated_at`` moves with every run -- so the check used to print
    ``matches: false`` while exiting 0, which reads as a broken guard. The self-referential
    fields are now folded out *and named*; the register census, the source-repo digests, the
    audited binding and the re-review conclusion are compared in full, and the exit code follows
    that comparison.
    """
    check = subprocess.run([sys.executable, "-B", "-X", "utf8",
                            str(TARGET_ROOT / "scripts" / "build_audit_state.py"), "--check"],
                           cwd=str(TARGET_ROOT), capture_output=True, text=True,
                           encoding="utf-8", errors="replace", timeout=600)
    assert check.returncode in (0, 1, 3), check.returncode
    report = json.loads(check.stdout.strip().splitlines()[-1])
    if check.returncode == 3:
        # A section this machine could not observe. That is a named answer, not a pass and not
        # drift: what the record claims about the tree still has to agree, and if it did not the
        # check would have returned 1 with the offending section in ``stale_sections``.
        assert report["verdict"] == "NOT_OBSERVABLE_HERE", report
        assert report["stale"] is False and report["stale_sections"] == [], report
        assert report["unobservable_sections"] or report["prereq_sections"], report
    else:
        assert check.returncode == 0, check.stdout[-800:] + check.stderr[-800:]
        assert report["matches"] is True and report["stale"] is False, report
    assert report["head_is_ancestor"] is True, report
    folded = set(report["folded_rotating"])
    assert {"generated_at", "head_sha_now", "audited_candidate_digest",
            "audited_candidate_files", "commit_count_observed"} <= folded, folded
    # The binding is not a rotating field: it names an ancestor, so it can be compared. Folding it
    # is what let a record bound to the head carrying the document print MATCHES.
    for compared in ("registers", "source_repos", "re_review", "candidate_manifest",
                     "audited_head_sha", "audited_head_tree"):
        assert not any(part in folded for part in (compared, "upload_facts/" + compared)), (
            compared, sorted(folded))


def test_the_audit_state_check_fails_on_a_stale_census(tmp_path):
    """The folded comparison still has to be able to say "this record is old".

    Machine-independent by construction: the record under test is *generated here*, on this
    machine, from this tree, so the two sides of the first assertion differ only by what the
    test plants. Reading the published ``docs/AUDIT-STATE.json`` as the baseline did not do
    that -- on a machine that no longer has the two read-only source repositories the check
    fails because of the absent source roots, and the "stale census" node then passed (or
    failed) for a reason it never tested. Measured that way: this node was one of the 15 in
    ``.project-local/runs/independence-20261101.json`` whose verdict moved when only the
    source paths were redirected.

    Both halves are required: rc=0 on the freshly generated record pins the control, and rc=1
    after the plant pins the sensitivity. Without the control, rc=1 proves nothing.

    This file stays machine-bound for a different, honest reason: the record it re-derives
    includes `upload_facts`, whose pre-push hook is not in Git. A bare clone therefore gets
    ``prereq_sections: ["upload_facts"]`` with rc=3 on the *control* half -- a named cause, not a
    green run -- and the node is excluded from the clone suite by ``test_v23`` rather than
    softened.
    """
    module = _audit_state_builder()
    fresh = module.merge(json.loads(module.OUT.read_text(encoding="utf-8")),
                         module.live_fields(None))
    census = fresh["registers"]
    assert census, "no register census in the record to falsify"
    plantable = [name for name, record in sorted(census.items())
                 if isinstance(record.get("rows"), int)]
    assert plantable, (
        "the census holds no integer row count, so a stale census cannot be planted here: "
        "this node would silently lose its ability to fail -- %s" % census)

    def run_check(report_path: Path) -> tuple[int, dict]:
        module.OUT = report_path
        buffer = io.StringIO()
        with contextlib.redirect_stdout(buffer):
            rc = module.main([sys.argv[0], "--check"])
        return rc, json.loads(buffer.getvalue().strip().splitlines()[-1])

    control = tmp_path / "AUDIT-STATE-fresh.json"
    control.write_text(json.dumps(fresh, ensure_ascii=False, indent=2) + "\n",
                       encoding="utf-8", newline="\n")
    rc, report = run_check(control)
    assert rc == 0 and report["matches"] is True and report["stale_sections"] == [], (
        "the check does not accept a record generated from this very tree; its rc=1 below "
        "would be caused by the machine, not by the planted staleness: %s" % report)

    stale = json.loads(control.read_text(encoding="utf-8"))
    stale["registers"][plantable[0]]["rows"] += 1
    mutated = tmp_path / "AUDIT-STATE-stale.json"
    mutated.write_text(json.dumps(stale, ensure_ascii=False, indent=2) + "\n",
                       encoding="utf-8", newline="\n")
    rc, report = run_check(mutated)
    assert rc == 1, (
        "a record whose register census no longer matches the tree passed its own check")
    assert report["stale"] is True and report["matches"] is False, report
    assert report["stale_sections"] == ["registers"], (
        "the check failed, but not for the census this test planted: %s" % report)


def _audited_commit_objects(commit: str) -> dict[str, str]:
    """Every path in that commit with the git object id it carries, read straight from git.

    Deliberately not ``build_audit_state.audited_commit_state``: a guard that calls the
    producer's own reader can only restate which tree that reader chose, and which tree the
    record was read from is exactly what is being checked here.
    """
    listing = subprocess.run(["git", "ls-tree", "-r", "-z", commit],
                             cwd=str(TARGET_ROOT), capture_output=True,
                             text=True, encoding="utf-8", errors="replace").stdout
    found: dict[str, str] = {}
    for entry in listing.split("\x00"):
        if not entry:
            continue
        meta, _, path = entry.partition("\t")
        fields = meta.split()
        if len(fields) == 3 and path:
            found[path] = fields[2]
    return found


def _audited_pair_findings(state: dict, from_commit: dict[str, str]) -> list[str]:
    """Re-derive the ``audited_candidate_*`` pair and report every field that disagrees.

    Kept as a function rather than inline asserts so the planted record in
    ``test_the_planted_working_tree_pair_is_rejected_by_the_same_comparison`` runs the
    predicate a passing document is judged by, not a second copy of it.
    """
    cs = _module()
    findings = []
    if not from_commit:
        findings.append("git ls-tree answered nothing for the audited commit")
    if cs.digest_of(from_commit) != state["audited_candidate_digest"]:
        findings.append("audited_candidate_digest is not what the audited commit's own tree says")
    if len(from_commit) != state["audited_candidate_files"]:
        findings.append("audited_candidate_files does not count the audited commit's blobs")
    described = state["candidate_manifest"]["what_audited_candidate_names_read"]
    if "ls-tree" not in described:
        findings.append("the document does not say where audited_candidate_* is read from")
    return findings


def test_the_audited_candidate_pair_describes_the_audited_commit():
    """``audited_candidate_*`` used to carry the working tree's digest under an audited name.

    The two readings can never come out equal -- one is keyed by git object ids, the other by
    the SHA-256 of the bytes on disk -- so re-deriving each from its own source is a comparison
    that moves when the source is wrong, even on a checkout with nothing uncommitted.
    """
    cs = _module()
    state = _json(AUDIT_STATE)
    from_commit = _audited_commit_objects(state["audited_head_sha"])
    from_disk = cs.candidate_state()
    findings = _audited_pair_findings(state, from_commit)
    assert findings == [], findings
    # `working_tree_candidate_digest_observed` is deliberately NOT compared here: the record
    # reads the disk before it writes itself, so that number is one write stale by
    # construction and any equality would be a check that can only fail.
    assert cs.digest_of(from_commit) != cs.digest_of(from_disk), (
        "the two sources answered identically, so the comparisons above could not tell them "
        "apart and this guard would be decorative")


def test_the_planted_working_tree_pair_is_rejected_by_the_same_comparison():
    """The defect this replaced is reproducible: put the disk reading into the audited fields.

    Without this the passing node could be green because the two sources happen to agree on
    the machine that wrote the record, which is exactly how the old mixed-tree record passed
    every reading anyone made of it.
    """
    cs = _module()
    state = _json(AUDIT_STATE)
    planted = json.loads(AUDIT_STATE.read_text(encoding="utf-8"))
    from_disk = cs.candidate_state()
    planted["audited_candidate_digest"] = cs.digest_of(from_disk)
    planted["audited_candidate_files"] = len(from_disk)
    findings = _audited_pair_findings(planted, _audited_commit_objects(state["audited_head_sha"]))
    assert any("audited_candidate_digest" in finding for finding in findings), (
        "a record whose audited pair was taken from the working tree was not rejected: %s"
        % findings)
    # the file count is NOT what catches this swap: while only bytes differ the audited commit
    # and this working copy hold the same paths, so a record that re-checked the count alone
    # would have called the mixed-tree reading plausible


def test_the_entry_receipt_line_names_the_reading_behind_each_number():
    """The entry cites three candidate numbers; each has to say which tree it came from.

    A sentence that called the audited pair "the working-tree reading after the rebind" stayed
    green for every register run, because nothing compares prose to the generator that writes
    it -- the fix is to name the fields, so the claim has a referential check to fail against.
    """
    text = (TARGET_ROOT / "PROJECT_CURRENT.md").read_text(encoding="utf-8")
    line = next((row for row in text.splitlines() if row.lstrip().startswith("- 依托提交")), "")
    assert line, "入口已经没有「- 依托提交：…」这一行，这句断言就没有可核的对象"
    for named in ("audited_candidate_digest", "working_tree_candidate_digest_observed"):
        assert named in line, "依托提交那行没有点名 %s，读者无从判断它是哪一棵树的读数" % named
    assert "git 对象" in line, (
        "依托提交那行没有说明 audited_candidate_digest 读的是被审提交的 git 对象，"
        "于是它看起来仍像收据那个内容摘要的另一份读数：" + line)


def _state_check(module, path: Path) -> tuple[int, dict]:
    saved = module.OUT
    module.OUT = path
    try:
        buffer = io.StringIO()
        with contextlib.redirect_stdout(buffer):
            rc = module.main([sys.argv[0], "--check"])
        return rc, json.loads(buffer.getvalue().strip())
    finally:
        module.OUT = saved


def _rebuilt_state(module) -> dict:
    tracked = _json(AUDIT_STATE)
    return module.merge(tracked, module.live_fields(None))


def _observe_fixture_remote(module, tmp_path, monkeypatch):
    """Use a real local symref without requiring configured remotes in the tested clone."""
    repo = tmp_path / "cached-remote"
    subprocess.run(["git", "init", "-q", str(repo)], check=True, capture_output=True)
    branch = "release/local-verification"
    subprocess.run(["git", "symbolic-ref", module.REMOTE_DEFAULT_REF,
                    "refs/remotes/origin/" + branch],
                   cwd=repo, check=True, capture_output=True)
    real_git = module.git

    def cached_git(args, cwd=None):
        if args[:2] == ["symbolic-ref", "-q"] and args[-1] == module.REMOTE_DEFAULT_REF:
            return real_git(args, repo)
        return real_git(args, cwd)

    monkeypatch.setattr(module, "git", cached_git)
    return branch


def test_default_branch_is_observed_from_the_remote_symref_not_the_checkout(tmp_path, monkeypatch):
    """The 2026-11-14 defect: ``symbolic-ref --short HEAD`` was written as the remote default.

    Here the current checkout and the remote default really are different branches, so this is
    not a hypothetical: the two commands must answer differently, and the record must carry the
    remote one, name it as a possibly-stale offline reading, and disclaim a live observation.
    """
    module = _audit_state_builder()
    checkout = subprocess.run(["git", "rev-parse", "--abbrev-ref", "HEAD"],
                              cwd=str(TARGET_ROOT), capture_output=True, text=True,
                              encoding="utf-8", errors="replace").stdout.strip()
    expected = _observe_fixture_remote(module, tmp_path, monkeypatch)
    observed = module.observe_default_branch()
    assert observed["default_branch"] == expected != checkout
    assert observed["default_branch_basis"].startswith("local_remote_tracking_symref:")
    assert "stale" in observed["default_branch_observation"]
    assert observed["default_branch_live_observation"] == module.DEFAULT_BRANCH_LIVE_NOTE
    rebuilt = _rebuilt_state(module)
    assert rebuilt["upload_facts"]["default_branch"] == observed["default_branch"]
    assert rebuilt["branch"] == checkout
    assert "default_branch" not in module.MACHINE_LOCAL_FACTS, (
        "把 default_branch 放回机器局部豁免，错误绑定又会被当成先决条件放过")
    assert "default_branch" not in module.ROTATING_FIELDS
    assert "default_branch" not in module.ROTATING_NESTED


def test_the_published_default_branch_binding_is_re_observed_and_not_a_live_claim(tmp_path):
    """The tracked record itself must carry the corrected fields, not just a rebuilt copy."""
    module = _audit_state_builder()
    published = _json(AUDIT_STATE)["upload_facts"]
    observed = module.observe_default_branch()
    if observed["default_branch"] != module.DEFAULT_BRANCH_NOT_OBSERVABLE:
        for key in ("default_branch", "default_branch_basis", "default_branch_observation",
                    "default_branch_live_observation"):
            assert published[key] == observed[key], key
    else:
        assert published["default_branch_live_observation"] == module.DEFAULT_BRANCH_LIVE_NOTE
        assert published["default_branch"] and published["default_branch_basis"]
    assert "HISTORICAL" in published["pushed_branch_note"], (
        "旧备注把一次历史上传写成当前事实，重发布后必须明确标成历史记录")
    assert "today's remote branch set" in published["pushed_branch_note"]
    fresh = tmp_path / "AUDIT-STATE-fresh.json"
    fresh.write_text(json.dumps(_rebuilt_state(module), ensure_ascii=False, indent=2) + "\n",
                     encoding="utf-8", newline="\n")
    rc, report = _state_check(module, fresh)
    assert rc == 0 and report["verdict"] == "MATCHES", report
    assert report["default_branch_binding_findings"] == [], report


def test_a_wrong_default_branch_binding_is_named_not_excused(tmp_path, monkeypatch):
    """Plant the exact old defect: publish the checked-out branch as the remote default."""
    module = _audit_state_builder()
    _observe_fixture_remote(module, tmp_path, monkeypatch)
    rebuilt = _rebuilt_state(module)
    checkout = rebuilt["branch"]
    planted = json.loads(json.dumps(rebuilt))
    planted["upload_facts"]["default_branch"] = checkout
    path = tmp_path / "AUDIT-STATE-local-checkout.json"
    path.write_text(json.dumps(planted, ensure_ascii=False, indent=2) + "\n",
                    encoding="utf-8", newline="\n")
    rc, report = _state_check(module, path)
    assert rc == 1 and report["verdict"] == "DRIFT", report
    assert any("DEFAULT_BRANCH_IS_LOCAL_CHECKOUT" in f
               for f in report["default_branch_binding_findings"]), report


def test_a_checkout_equal_to_the_remote_default_is_lawful():
    """The guard must not reject the legitimate case: checkout == remote default."""
    module = _audit_state_builder()
    rebuilt = _rebuilt_state(module)
    default = rebuilt["upload_facts"]["default_branch"]
    rebuilt["branch"] = default
    assert not any("DEFAULT_BRANCH_IS_LOCAL_CHECKOUT" in f
                   for f in module.default_branch_binding_findings(rebuilt, rebuilt))


def test_an_offline_checkout_without_the_symref_is_a_prerequisite_not_drift(tmp_path, monkeypatch):
    """A clone with no remote-tracking HEAD symref cannot repeat the observation.

    The published record names a default branch from a checkout that could observe it; the
    rebuilt one says it cannot. That is a named prerequisite (rc=3), never drift (rc=1) and
    never MATCHES (rc=0) -- both of the latter would claim something this machine cannot know.
    """
    module = _audit_state_builder()
    _observe_fixture_remote(module, tmp_path, monkeypatch)
    rebuilt = _rebuilt_state(module)
    path = tmp_path / "AUDIT-STATE-observable.json"
    path.write_text(json.dumps(rebuilt, ensure_ascii=False, indent=2) + "\n",
                    encoding="utf-8", newline="\n")
    saved = module.git

    def no_symref(args, cwd=None):
        if args[:2] == ["symbolic-ref", "-q"]:
            return ""
        return saved(args, cwd)

    monkeypatch.setattr(module, "git", no_symref)
    rc, report = _state_check(module, path)
    assert rc == 3 and report["verdict"] == "NOT_OBSERVABLE_HERE", report
    assert report["stale"] is False, report
    assert "upload_facts" in report["prereq_sections"], report


def test_old_record_shape_and_a_live_observation_claim_are_refused(tmp_path):
    """Two ways merge could have laundered a wrong binding into MATCHES."""
    module = _audit_state_builder()
    for label, mutate, needle in (
            ("old-shape", lambda facts: [facts.pop(key, None) for key in (
                "default_branch_basis", "default_branch_observation",
                "default_branch_live_observation")], "DEFAULT_BRANCH_BASIS_MISSING"),
            ("live-claim", lambda facts: facts.update(
                default_branch_live_observation="observed live via ls-remote"),
             "DEFAULT_BRANCH_LIVE_CLAIM")):
        planted = json.loads(json.dumps(_rebuilt_state(module)))
        mutate(planted["upload_facts"])
        path = tmp_path / ("AUDIT-STATE-" + label + ".json")
        path.write_text(json.dumps(planted, ensure_ascii=False, indent=2) + "\n",
                        encoding="utf-8", newline="\n")
        rc, report = _state_check(module, path)
        assert rc == 1 and report["verdict"] == "DRIFT", (label, report)
        assert any(needle in f for f in report["default_branch_binding_findings"]), (
            label, report)

