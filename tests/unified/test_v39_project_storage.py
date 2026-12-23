# SPDX-License-Identifier: MIT
"""Focused real tests for AI-WORK-LAB project storage governance.

The storage owner is always a test-owned worktree under pytest's project-local
basetemp; no test touches the real ledger, AAOS, or a system temp directory.
"""
from __future__ import annotations

import base64
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import threading
import time
import zipfile

import pytest

from scripts import build_offline_install as build
from scripts import project_storage as storage
from scripts import verify_isolated_install as verify

REPO_ROOT = Path(__file__).resolve().parents[2]
DEAD_PID = 999_999_999


def _store(tmp_path: Path) -> storage.ProjectStorage:
    worktree = tmp_path / "worktree"
    worktree.mkdir(parents=True, exist_ok=True)
    return storage.ProjectStorage.at(worktree, tmp_path / "state")


def _scratch(worktree: Path, name: str, text: str = "value\n") -> Path:
    root = worktree / ".project-local" / "task-runtime" / name
    root.mkdir(parents=True, exist_ok=False)
    (root / "payload.txt").write_text(text, encoding="utf-8")
    return root


def _make_wheel(path: Path, marker: str = "x = 1\n") -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    dist_info = "demo-1.0.dist-info"
    files = {
        "demo/__init__.py": marker.encode("utf-8"),
        f"{dist_info}/METADATA": b"Metadata-Version: 2.1\nName: demo\nVersion: 1.0\n",
        f"{dist_info}/WHEEL": (b"Wheel-Version: 1.0\nGenerator: test\n"
                               b"Root-Is-Purelib: true\nTag: py3-none-any\n"),
    }
    rows = []
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as archive:
        for name, data in files.items():
            archive.writestr(name, data)
            digest = base64.urlsafe_b64encode(hashlib.sha256(data).digest()).rstrip(b"=")
            rows.append("%s,sha256=%s,%d" % (name, digest.decode("ascii"), len(data)))
        rows.append(f"{dist_info}/RECORD,,")
        archive.writestr(f"{dist_info}/RECORD", "\n".join(rows) + "\n")
    return path


def _register(store: storage.ProjectStorage, worktree: Path, task_id: str, name: str,
              **kwargs) -> tuple[str, Path]:
    scratch = _scratch(worktree, name)
    record = store.register_task(
        kind="test-scratch", task_id=task_id, paths=[scratch], scratch_root=scratch,
        regenerable=True, pid=DEAD_PID, pid_start="", **kwargs)
    return record["id"], scratch


def _entry(plan: dict, task_id: str, scratch: Path) -> dict:
    path = str(scratch.resolve())
    matches = [row for row in plan["entries"] if row["task_id"] == task_id
               and os.path.normcase(row["path"]) == os.path.normcase(path)]
    assert matches, (task_id, path, plan["entries"])
    return matches[0]


def test_default_verify_scratch_is_project_local_and_path_with_spaces_works(tmp_path):
    project = tmp_path / "project with spaces"
    project.mkdir()
    workdir = verify.default_verify_workdir(project)
    runtime = (project / ".project-local" / "task-runtime").resolve()
    try:
        assert workdir.is_dir()
        assert runtime in workdir.parents
        assert workdir.name.startswith(verify.VERIFY_SCRATCH_PREFIX)
        assert "spaces" in str(workdir)
        staged = project / ".project-local" / "build" / "run1" / "src"
        isolated = project / ".project-local" / "build" / "run1" / "isolated"
        assert verify.scratch_refusal(workdir, source_root=project, staged_src=staged,
                                      isolated=isolated) is None
        (workdir / "tmp").mkdir()
        env = verify.child_env([str(isolated)], workdir)
        script = ("import os,tempfile;print(tempfile.gettempdir());"
                  "print(os.environ['TEMP']);print(os.environ['PYTHONPATH']);"
                  "print(os.environ['PYTHONNOUSERSITE'])")
        proc = subprocess.run([sys.executable, "-B", "-c", script], cwd=str(workdir),
                              env=env, capture_output=True, text=True, encoding="utf-8",
                              timeout=60)
        assert proc.returncode == 0, proc.stderr
        lines = proc.stdout.splitlines()
        temp_root = (workdir / "tmp").resolve()
        assert Path(lines[0]).resolve() == temp_root
        assert Path(lines[1]).resolve() == temp_root
        assert lines[2] == str(isolated)
        assert lines[3] == "1"
    finally:
        storage.remove_scratch_path(workdir, workdir)

    # The real default (no --workdir) is also inside this project; this checkout
    # lives under "D:\\All projects", so the path includes a space already.
    real_default = verify.default_verify_workdir()
    try:
        assert (REPO_ROOT / ".project-local" / "task-runtime").resolve() in real_default.parents
        assert real_default.name.startswith(verify.VERIFY_SCRATCH_PREFIX)
        assert real_default.parent == (REPO_ROOT / ".project-local" / "task-runtime").resolve()
    finally:
        storage.remove_scratch_path(real_default, real_default)


def test_scratch_policy_rejects_source_import_roots_staged_isolated_and_shadowing(tmp_path):
    staged = REPO_ROOT / ".project-local" / "build" / "fake" / "src"
    isolated = REPO_ROOT / ".project-local" / "build" / "fake" / "isolated"
    kwargs = {"source_root": REPO_ROOT, "staged_src": staged, "isolated": isolated}
    assert "source checkout" in verify.scratch_refusal(REPO_ROOT, **kwargs)
    assert "real source import root backend" in verify.scratch_refusal(
        REPO_ROOT / "backend", **kwargs)
    assert "real source import root domains" in verify.scratch_refusal(
        REPO_ROOT / "domains" / "design", **kwargs)
    assert "staged build source" in verify.scratch_refusal(staged, **kwargs)
    assert "isolated install" in verify.scratch_refusal(isolated, **kwargs)

    worktree = tmp_path / "wt"
    runtime = worktree / ".project-local" / "task-runtime"
    shadow = runtime / "shadow"
    (shadow / "backend").mkdir(parents=True)
    project_kwargs = {
        "source_root": worktree,
        "staged_src": worktree / ".project-local" / "build" / "run" / "src",
        "isolated": worktree / ".project-local" / "build" / "run" / "isolated",
    }
    assert "shadow" in verify.scratch_refusal(shadow, **project_kwargs)
    good = runtime / "clean"
    good.mkdir()
    assert verify.scratch_refusal(good, **project_kwargs) is None
    report_inside = good / "verify-report.json"
    assert "report path" in verify.scratch_refusal(
        good, report_path=report_inside, **project_kwargs)
    assert "dedicated directory" in verify.scratch_refusal(runtime, **project_kwargs)

    # Real main() refuses a source import root as --workdir before running checks.
    run_dir = tmp_path / "fake-run"
    (run_dir / "isolated").mkdir(parents=True)
    (run_dir / "src").mkdir()
    assert verify.main(["--run-dir", str(run_dir), "--workdir",
                        str(REPO_ROOT / "backend"), "--skip-regression"]) == 2


def test_validate_run_layout_uses_resolved_paths(tmp_path):
    run_dir = tmp_path / "run"
    (run_dir / "src").mkdir(parents=True)
    (run_dir / "isolated").mkdir()
    assert verify.validate_run_layout(run_dir, run_dir / "isolated",
                                      run_dir / "src", tmp_path / "source") == []
    problems = verify.validate_run_layout(run_dir, run_dir / "src",
                                          run_dir / "src", tmp_path / "source")
    assert any("not the run's own isolated directory" in row for row in problems)
    assert any("overlap" in row for row in problems)


def test_child_env_and_build_env_keep_every_temp_and_cache_inside_scratch(tmp_path, monkeypatch):
    scratch = _scratch(tmp_path, "env-scratch")
    monkeypatch.setenv("PYTHONPATH", "C:/source/should/not/leak")
    env = verify.child_env(["isolated-root"], scratch)
    assert env["PYTHONPATH"] == "isolated-root"
    assert env["PYTHONNOUSERSITE"] == "1"
    temp_root = (scratch / "tmp").resolve()
    for key in ("TEMP", "TMP", "TMPDIR"):
        assert Path(env[key]).resolve() == temp_root
    for key in ("PIP_CACHE_DIR", "XDG_CACHE_HOME", "UV_CACHE_DIR",
                "PYTHONPYCACHEPREFIX"):
        assert temp_root in Path(env[key]).resolve().parents

    build_env = build.isolated_child_env(scratch)
    assert "PYTHONPATH" not in build_env
    assert build_env["PYTHONNOUSERSITE"] == "1"
    for key in ("TEMP", "TMP", "TMPDIR", "PIP_CACHE_DIR", "XDG_CACHE_HOME",
                "UV_CACHE_DIR", "PYTHONPYCACHEPREFIX"):
        assert Path(build_env[key]).resolve().is_relative_to(scratch.resolve())


def test_success_settle_removes_scratch_but_keeps_report_and_protects_evidence(tmp_path):
    store = _store(tmp_path)
    worktree = store.roots.worktree_root
    task_id, scratch = _register(store, worktree, "verify-ok", "verify-ok")
    report = worktree / ".project-local" / "build" / "run" / "verify-report.json"
    report.parent.mkdir(parents=True)
    report.write_text('{"overall": "PASS"}', encoding="utf-8")
    store.update_task(task_id, protect_paths=[report])
    settled = store.settle_task(task_id, succeeded=True, detail="passed")
    assert settled["state"] == "archived"
    assert settled["cleanup"]["removed"] is True
    assert not scratch.exists()
    assert report.read_text(encoding="utf-8") == '{"overall": "PASS"}'
    assert store.task(task_id)["state"] == "archived"

    # --keep-scratch equivalent: pinned, bytes retained, record kept.
    keep_id, keep_scratch = _register(store, worktree, "verify-keep", "verify-keep")
    kept = store.settle_task(keep_id, succeeded=True, keep_scratch=True)
    assert kept["state"] == "pinned" and kept["pinned"] is True
    assert keep_scratch.exists()

    # Failure retains its scratch and is not eligible for automatic GC.
    fail_id, fail_scratch = _register(store, worktree, "verify-fail", "verify-fail")
    failed = store.settle_task(fail_id, succeeded=False, detail="required check failed")
    assert failed["state"] == "failed"
    assert fail_scratch.exists()

    # Defensive backstop: a protected evidence path inside the scratch refuses deletion.
    overlap_id, overlap_scratch = _register(store, worktree, "verify-overlap", "verify-overlap")
    protected_inside = overlap_scratch / "payload.txt"
    store.update_task(overlap_id, protect_paths=[protected_inside])
    refused = store.settle_task(overlap_id, succeeded=True)
    assert refused["state"] == "finished"
    assert refused["needs_review"] is True
    assert refused["cleanup"]["reason"] == "protected_evidence_path_overlaps_scratch"
    assert protected_inside.exists()

    plan = store.plan(grace_seconds=0, now=time.time() + 10)
    assert _entry(plan, fail_id, fail_scratch)["eligible"] is False
    assert "state:failed" in _entry(plan, fail_id, fail_scratch)["reasons"]
    assert _entry(plan, keep_id, keep_scratch)["eligible"] is False
    assert "pinned" in _entry(plan, keep_id, keep_scratch)["reasons"]


def test_leases_are_exclusive_concurrent_and_expired_lease_only_needs_review(tmp_path):
    worktree = tmp_path / "worktree"
    worktree.mkdir(parents=True)
    state_root = tmp_path / "state"

    barrier = threading.Barrier(2)
    results: dict[str, tuple] = {}

    def try_shared(name: str) -> None:
        local = storage.ProjectStorage.at(worktree, state_root)
        barrier.wait(timeout=20)
        try:
            lease = local.acquire_lease("build:shared", holder=name, ttl_seconds=60)
            results[name] = ("ok", lease)
        except storage.LeaseHeld as error:
            results[name] = ("held", str(error))

    threads = [threading.Thread(target=try_shared, args=(name,)) for name in ("a", "b")]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=30)
    outcomes = sorted(result[0] for result in results.values())
    assert outcomes == ["held", "ok"], results
    winner = next(lease for kind, lease in results.values() if kind == "ok")
    holder = winner["holder"]

    # Different names can be leased concurrently.
    barrier2 = threading.Barrier(2)
    different: dict[str, str] = {}

    def try_distinct(name: str) -> None:
        local = storage.ProjectStorage.at(worktree, state_root)
        barrier2.wait(timeout=20)
        lease = local.acquire_lease(name, holder=name, ttl_seconds=60)
        different[name] = lease["lease_id"]

    threads = [threading.Thread(target=try_distinct, args=(name,))
               for name in ("lease-one", "lease-two")]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=30)
    assert set(different) == {"lease-one", "lease-two"}
    assert len(set(different.values())) == 2

    store = storage.ProjectStorage.at(worktree, state_root)
    released = store.release_lease(lease_id=winner["lease_id"])
    assert released["state"] == "finished"
    again = store.acquire_lease("build:shared", holder=holder, ttl_seconds=60)
    assert again["state"] == "active" and again["lease_id"] != winner["lease_id"]
    store.release_lease(lease_id=again["lease_id"])

    expired = store.acquire_lease("short", holder="me", ttl_seconds=0.01)
    time.sleep(0.05)
    reaped = store.reap_expired_leases()
    assert any(row["lease_id"] == expired["lease_id"] for row in reaped)
    current = [row for row in store.status()["leases"]
               if row["lease_id"] == expired["lease_id"]][0]
    assert current["state"] == "expired" and current["needs_review"] is True
    # Expiry marks for review; the recorded process is still alive -- nothing kills it.
    assert storage.pid_alive(expired["pid"], expired["pid_start"]) is True

    # A finished scratch linked to an expired lease stays protected with a review reason.
    task_id, scratch = _register(store, worktree, "lease-task", "lease-task")
    store.finish_task(task_id, state="finished", detail="done")
    lease = store.acquire_lease("task-expired", holder="worker", ttl_seconds=0.01,
                                task_id=task_id)
    result = store.acquire_lease("other-check", holder="worker", ttl_seconds=60)
    store.release_lease(lease_id=result["lease_id"])
    time.sleep(0.05)
    reaped = store.reap_expired_leases()
    assert any(row["lease_id"] == lease["lease_id"] for row in reaped)
    plan = store.plan(grace_seconds=0, now=time.time() + 10)
    entry = _entry(plan, task_id, scratch)
    assert entry["eligible"] is False
    assert any(reason.startswith("lease_needs_review") for reason in entry["reasons"])
    assert scratch.exists()


def test_build_cache_same_key_hits_different_key_misses_and_corrupt_object_is_quarantined(tmp_path):
    store = _store(tmp_path)
    wheel = _make_wheel(tmp_path / "dist-src" / "demo-1.0-py3-none-any.whl")

    # Same-key concurrency: two writers publish the same content-addressed wheel.
    same_barrier = threading.Barrier(2)
    same_results: list[dict] = []

    def put_same() -> None:
        local = storage.ProjectStorage.at(store.roots.worktree_root, store.storage_root)
        same_barrier.wait(timeout=20)
        same_results.append(local.cache_store("identity-same", wheel,
                                              filename=wheel.name, manifest={"k": "v"}))

    threads = [threading.Thread(target=put_same) for _ in range(2)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=30)
    assert len(same_results) == 2
    assert same_results[0]["sha256"] == same_results[1]["sha256"]
    digest = same_results[0]["sha256"]

    # Different keys are distinct cache entries pointing at real CAS bytes.
    wheel2 = _make_wheel(tmp_path / "dist-other" / "demo-1.0-py3-none-any.whl",
                         marker="y = 2\n")
    entry2 = store.cache_store("identity-other", wheel2, manifest={"k": "v2"})
    assert entry2["identity"] == "identity-other"
    assert entry2["sha256"] != digest
    assert store.cas.get_bytes(entry2["sha256"]) == wheel2.read_bytes()

    dist_a = tmp_path / "fresh-a" / "dist"
    entry, info = build.cached_wheel_for_identity(store, "identity-same", dist_a)
    assert info["status"] == "HIT" and entry is not None
    assert info["sha256"] == digest
    assert (dist_a / wheel.name).read_bytes() == wheel.read_bytes()
    assert info["wheel_record"]["ok"] is True

    dist_b = tmp_path / "fresh-b" / "dist"
    entry, info = build.cached_wheel_for_identity(store, "identity-never-built", dist_b)
    assert entry is None and info["status"] == "MISS"
    assert not any(dist_b.glob("*.whl"))
    assert store.verify()["ok"] is True

    # Corrupt the CAS object: get refuses to return it, moves it to quarantine,
    # invalidates the cache entry, and the build would fall back to a real build.
    object_path = store.cas.object_path(digest)
    object_path.write_bytes(b"corrupt bytes")
    dist_c = tmp_path / "fresh-c" / "dist"
    entry, info = build.cached_wheel_for_identity(store, "identity-same", dist_c)
    assert entry is None and info["status"] == "INVALIDATED"
    assert "quarantine_path" in info and Path(info["quarantine_path"]).is_file()
    assert not object_path.exists()
    assert store.cache_lookup("identity-same") is None
    assert store.verify()["ok"] is True

    # Restore a missing object from a byte-identical trusted copy, then hit again.
    store.cas.restore_object(digest, wheel)
    assert store.cas.get_bytes(digest) == wheel.read_bytes()
    store.cache_store("identity-same", wheel, filename=wheel.name, manifest={"k": "v"})
    entry, info = build.cached_wheel_for_identity(store, "identity-same",
                                                  tmp_path / "fresh-d" / "dist")
    assert entry is not None and info["status"] == "HIT"

    store.cas.object_path(digest).unlink()
    with pytest.raises(storage.MissingObject):
        store.cas.get_bytes(digest)
    restored = store.cas.restore_object(digest, wheel)
    assert restored["verified"] is True
    with pytest.raises(storage.HashMismatch):
        store.cas.restore_object(digest, wheel2)

    # Only validated 64-hex digests become path components.
    with pytest.raises(ValueError):
        store.cas.object_path("../escape")
    with pytest.raises(ValueError):
        store.cas.get_bytes("..\\..\\outside")


def test_gc_plan_is_exact_and_only_deletes_finished_regenerable_old_scratch(tmp_path):
    store = _store(tmp_path)
    worktree = store.roots.worktree_root
    future = time.time() + 10

    eligible_id, eligible_scratch = _register(store, worktree, "gc-eligible", "gc-eligible")
    store.finish_task(eligible_id, state="finished", detail="done")

    pinned_id, pinned_scratch = _register(store, worktree, "gc-pinned", "gc-pinned")
    store.finish_task(pinned_id, state="finished")
    store.update_task(pinned_id, pinned=True)

    unique_id, unique_scratch = _register(store, worktree, "gc-unique", "gc-unique",
                                           unique_evidence=True)
    store.finish_task(unique_id, state="finished")

    failed_id, failed_scratch = _register(store, worktree, "gc-failed", "gc-failed")
    store.settle_task(failed_id, succeeded=False, detail="failed")

    active_id, active_scratch = _register(store, worktree, "gc-active", "gc-active")

    referenced_id, referenced_scratch = _register(store, worktree, "gc-referenced",
                                                   "gc-referenced")
    store.finish_task(referenced_id, state="finished")
    store.register_task(kind="test-holder", task_id="gc-holder", paths=[],
                        references=[referenced_id], pid=DEAD_PID, pid_start="")

    protected_id, protected_scratch = _register(store, worktree, "gc-protected",
                                                "gc-protected")
    store.finish_task(protected_id, state="finished")
    protected_file = protected_scratch / "payload.txt"
    store.register_task(kind="test-holder", task_id="gc-evidence-holder", paths=[],
                        protect_paths=[protected_file], pid=DEAD_PID, pid_start="")

    leased_id, leased_scratch = _register(store, worktree, "gc-leased", "gc-leased")
    store.finish_task(leased_id, state="finished")
    lease = store.acquire_lease("gc-lease", holder="worker", ttl_seconds=3600,
                                task_id=leased_id)

    open_handle = None
    in_use_id = None
    in_use_scratch = None
    if os.name == "nt":
        in_use_id, in_use_scratch = _register(store, worktree, "gc-in-use", "gc-in-use")
        store.finish_task(in_use_id, state="finished")
        open_handle = open(in_use_scratch / "payload.txt", "rb")

    try:
        plan = store.plan(grace_seconds=0, now=future)
        assert plan["dry_run"] is True
        eligible = _entry(plan, eligible_id, eligible_scratch)
        assert eligible["eligible"] is True
        assert eligible["path"] == str(eligible_scratch.resolve())
        assert "grace" in eligible["reason"]
        for task_id, scratch, reason in (
            (pinned_id, pinned_scratch, "pinned"),
            (unique_id, unique_scratch, "unique_evidence"),
            (failed_id, failed_scratch, "state:failed"),
            (active_id, active_scratch, "state:active"),
            (referenced_id, referenced_scratch, "referenced_by:gc-holder"),
            (protected_id, protected_scratch, "protected_path:gc-evidence-holder"),
            (leased_id, leased_scratch, "active_lease:"),
        ):
            row = _entry(plan, task_id, scratch)
            assert row["eligible"] is False, row
            assert any(reason in value for value in row["reasons"]), (task_id, row)
        assert plan["eligible_count"] == 1
        for _task_id, scratch in ((pinned_id, pinned_scratch), (unique_id, unique_scratch),
                                  (failed_id, failed_scratch), (active_id, active_scratch),
                                  (referenced_id, referenced_scratch),
                                  (protected_id, protected_scratch),
                                  (leased_id, leased_scratch)):
            assert scratch.exists()
        if os.name == "nt":
            row = _entry(plan, in_use_id, in_use_scratch)
            assert row["eligible"] is False
            assert "file_in_use" in row["reasons"]

        applied = store.gc(apply=True, grace_seconds=0, now=future)
        assert applied["dry_run"] is False
        assert [row["task_id"] for row in applied["deleted"]] == [eligible_id]
        assert applied["deleted_count"] == 1
        assert not eligible_scratch.exists()
        assert store.task(eligible_id)["state"] == "archived"
        for scratch in (pinned_scratch, unique_scratch, failed_scratch, active_scratch,
                        referenced_scratch, protected_scratch, leased_scratch):
            assert scratch.exists()
        if os.name == "nt":
            assert in_use_scratch.exists()
    finally:
        if open_handle is not None:
            open_handle.close()

    # Within grace: still protected on a normal grace clock.
    grace_id, grace_scratch = _register(store, worktree, "gc-grace", "gc-grace")
    store.finish_task(grace_id, state="finished")
    grace_plan = store.plan(grace_seconds=3600, now=time.time() + 10)
    row = _entry(grace_plan, grace_id, grace_scratch)
    assert row["eligible"] is False
    assert any(reason.startswith("within_grace") for reason in row["reasons"])
    assert grace_scratch.exists()
    store.release_lease(lease_id=lease["lease_id"])


def test_project_storage_cli_status_plan_verify_and_restore_in_a_temp_git_repo(tmp_path):
    repo = tmp_path / "temp repo"
    repo.mkdir()
    subprocess.run(["git", "-C", str(repo), "init", "-q"], check=True,
                   capture_output=True, text=True, timeout=60)
    script = REPO_ROOT / "scripts" / "project_storage.py"
    env = dict(os.environ)
    env["PYTHONNOUSERSITE"] = "1"

    def run(*args: str) -> dict:
        proc = subprocess.run([sys.executable, "-B", str(script), "--worktree", str(repo),
                               "--json", *args], capture_output=True, text=True,
                              encoding="utf-8", errors="replace", timeout=120, env=env)
        assert proc.returncode == 0, (args, proc.returncode, proc.stdout, proc.stderr)
        return json.loads(proc.stdout)

    status = run("status")
    assert Path(status["storage_root"]).resolve() == (
        repo / ".project-local" / "aiwork-storage").resolve()
    assert status["tasks"] == [] and status["leases"] == []
    plan = run("plan", "--grace-seconds", "0")
    assert plan["dry_run"] is True and plan["entries"] == []
    assert run("verify")["ok"] is True

    backup = tmp_path / "backup.bin"
    backup.write_bytes(b"restore me from a trusted copy")
    digest = hashlib.sha256(backup.read_bytes()).hexdigest()
    restored = run("restore", "--object", digest, "--from", str(backup))
    assert restored["object"]["verified"] is True
    store = storage.ProjectStorage.open(repo)
    assert store.cas.get_bytes(digest) == backup.read_bytes()
    assert store.verify()["ok"] is True


def test_build_identity_inputs_are_complete_and_change_with_each_axis(tmp_path):
    root = tmp_path / "identity-root"
    source = root / "src"
    source.mkdir(parents=True)
    (source / "pyproject.toml").write_text(
        '[build-system]\nrequires = ["setuptools>=68"]\n'
        '[project]\nname = "demo"\nversion = "0.1"\n', encoding="utf-8")
    (source / "module.py").write_text("VALUE = 1\n", encoding="utf-8")

    kwargs = {
        "source_dir": source,
        "source_root": root,
        "python_abi": {"cache_tag": "cpython-312", "soabi": "win-amd64"},
        "setuptools_version_value": "83.0.0",
        "platform_info": {"system": "Windows", "machine": "AMD64"},
        "command_parameters": {"action": "wheel", "flags": ["--no-deps"]},
    }
    first = build.compose_build_identity(**kwargs)
    second = build.compose_build_identity(**kwargs)
    assert first["identity"] == second["identity"]
    inputs = first["inputs"]
    assert set(("source_stage", "pyproject_sha256", "lockfiles", "python_abi",
                "platform", "build_command", "build_backend",
                "stage_includes")) <= set(inputs)
    assert inputs["pyproject_sha256"] == hashlib.sha256(
        (source / "pyproject.toml").read_bytes()).hexdigest()
    assert inputs["source_stage"]["sha256"]

    variants = []
    (source / "module.py").write_text("VALUE = 2\n", encoding="utf-8")
    variants.append(build.compose_build_identity(**kwargs)["identity"])
    (source / "module.py").write_text("VALUE = 1\n", encoding="utf-8")
    (root / "uv.lock").write_text("lock-v1", encoding="utf-8")
    variants.append(build.compose_build_identity(**kwargs)["identity"])
    (root / "uv.lock").unlink()
    variants.append(build.compose_build_identity(
        **{**kwargs, "python_abi": {"cache_tag": "cpython-313"}})["identity"])
    variants.append(build.compose_build_identity(
        **{**kwargs, "platform_info": {"system": "Linux", "machine": "aarch64"}})["identity"])
    variants.append(build.compose_build_identity(
        **{**kwargs, "command_parameters": {"action": "wheel", "flags": []}})["identity"])
    variants.append(build.compose_build_identity(
        **{**kwargs, "setuptools_version_value": "82.0.0"})["identity"])
    assert all(identity != first["identity"] for identity in variants), variants
    assert len(set(variants)) == len(variants)


def test_build_scratch_is_inside_the_run_and_failure_keeps_report_and_ledger_task(
        tmp_path, monkeypatch):
    worktree = tmp_path / "build-worktree"
    build_root = worktree / ".project-local" / "build"
    build_root.mkdir(parents=True)
    store = storage.ProjectStorage.at(worktree, tmp_path / "build-state")
    monkeypatch.setattr(build, "BUILD_ROOT", build_root)
    monkeypatch.setattr(build, "interpreter_version", lambda _python: "controlled-test")
    monkeypatch.setattr(build.project_storage.ProjectStorage, "open",
                        classmethod(lambda cls, worktree_arg=None: store))
    missing_python = tmp_path / "missing-python.exe"

    rc = build.main(["--run-id", "failed-run", "--python", str(missing_python)])
    assert rc == 1
    run_dir = build_root / "failed-run"
    scratch = run_dir / "tmp" / "pip-scratch"
    report = json.loads((run_dir / "build-report.json").read_text(encoding="utf-8"))
    assert report["status"] == "FAIL"
    assert Path(report["pip_scratch_dir"]).resolve() == scratch.resolve()
    assert scratch.is_dir() and not scratch.is_relative_to(build_root.parent.parent / "tmp")
    assert Path(report["pip_scratch_dir"]).is_relative_to(run_dir)
    assert report["pip_scratch_kept"] is True
    assert report["lifecycle"]["registered"] is True
    assert report["temp_env"]["TEMP"] == str(scratch)
    for key in ("TMP", "TMPDIR", "PIP_CACHE_DIR", "XDG_CACHE_HOME", "UV_CACHE_DIR"):
        assert Path(report["temp_env"][key]).resolve().is_relative_to(scratch.resolve())

    kinds = {row["kind"]: row for row in store.status()["tasks"]}
    assert kinds["offline-build-run"]["state"] == "failed"
    assert kinds["offline-build-scratch"]["state"] == "failed"
    plan = store.plan(grace_seconds=0, now=time.time() + 10)
    assert all(row["eligible"] is False for row in plan["entries"])
    assert any("state:failed" in row["reasons"] for row in plan["entries"])


def test_python_launcher_keeps_real_venv_prefix_and_module_resolution(tmp_path):
    env_root = tmp_path / "fixture venv"
    subprocess.run([sys.executable, "-B", "-m", "venv", "--without-pip", str(env_root)],
                   check=True, capture_output=True, timeout=60)
    executable = env_root / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    launcher = storage.python_launcher(executable)
    assert launcher == executable.absolute()
    probe = subprocess.run([str(launcher), "-I", "-B", "-c",
                            "import sys,json; print(json.dumps([sys.prefix,sys.base_prefix]))"],
                           capture_output=True, text=True, check=True, timeout=30)
    prefix, base_prefix = json.loads(probe.stdout)
    assert Path(prefix).resolve() == env_root.resolve()
    assert Path(base_prefix).resolve() != env_root.resolve()
    if executable.is_symlink():
        dereferenced = subprocess.run([str(executable.resolve()), "-I", "-B", "-c",
                                       "import sys; print(sys.prefix)"],
                                      capture_output=True, text=True, check=True, timeout=30)
        assert Path(dereferenced.stdout.strip()).resolve() != env_root.resolve()
