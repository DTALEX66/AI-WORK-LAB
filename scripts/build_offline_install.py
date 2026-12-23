# SPDX-License-Identifier: MIT
"""Build a wheel for AI-WORK-LAB and install it into an isolated directory, offline.

Audit defect F06: the repository had no PEP 621 metadata, so

    python -m pip install --no-index --no-deps --no-build-isolation --target <dir> <ROOT>

answered "Directory ... is not installable" (exit 1). This script is the build half
of the fix; ``scripts/verify_isolated_install.py`` is the proof half.

Offline rules this script obeys, and records evidence for:

* every pip invocation carries ``--no-index`` (and ``--isolated``, so the machine's
  configured index URLs -- ``global.index-url`` / ``global.extra-index-url`` -- are
  not consulted at all). Nothing here edits pip config, and nothing writes to
  ``~/.pip``;
* no ``pip download``, no dependency resolution (``--no-deps``), no upgrade, and no
  write to any environment outside ``.project-local/build/<run>/``;
* the project ``.venv`` has no ``setuptools``, so the build step borrows a
  setuptools tree that already exists on this machine by putting it on
  ``PYTHONPATH`` for the BUILD ONLY. That is deliberate and bounded: pip is run with
  ``--no-build-isolation`` (otherwise it would try to fetch setuptools from the
  index) and with ``-B`` (so no ``__pycache__`` is written into the borrowed tree).
  The INSTALL step pops ``PYTHONPATH`` entirely.

Failure is reported as failure: a non-zero exit code from any step stops the run,
the step's stderr is kept verbatim in the JSON record, and the script exits 1. A
missing build backend is a real gap and is written up as ``BLOCKED`` with the
minimal path to close it -- never as "skipped" and never as exit 0.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import platform
import secrets
import shutil
import struct
import subprocess
import sys
import sysconfig
import tempfile
import time
import tomllib
import zipfile
from pathlib import Path

try:  # imported as scripts.build_offline_install
    from scripts import project_storage
except ImportError:  # executed directly: scripts/ is sys.path[0]
    import project_storage

SOURCE_ROOT = Path(__file__).resolve().parents[1]
BUILD_ROOT = SOURCE_ROOT / ".project-local" / "build"

# Directories a wheel build actually needs, copied out of the checkout so the
# build never writes into the source tree (setuptools drops *.egg-info/ and build/
# next to the project it builds).
#
# `config`, `vendor` and `research` joined that list in this run, each for a
# package-dir mapping the first build could not satisfy from the staged copy:
#   config      -> the WORK registries that domains/work/** resolves against the
#                  repository root (composition_root.py:65, orchestration/
#                  resources.py:31-32, snapshot_validator.py:74)
#   vendor      -> design_lab.resources.capability-library.vendor
#   research    -> ...capability-library.research.candidates
#                  (analysis/capability_library.py:27-30 plus its packaged branch at
#                  line 222; measured in this run as /api/capabilities answering 503
#                  from the install against 200 from the checkout)
STAGE_INCLUDES = ("backend", "domains", "packages", "migration", "apps",
                  "config", "vendor", "research")
STAGE_FILES = ("pyproject.toml",)
STAGE_PRUNE_DIRS = {"__pycache__", ".mimosa", "node_modules", ".pytest_cache", ".venv"}

# Setuptools trees that already exist on this machine. Searched in order; the
# first one that really contains setuptools/__init__.py wins. Nothing is
# downloaded and nothing is copied into these roots.
SETUPTOOLS_CANDIDATES = (
    Path(os.environ.get("AI_WORK_LAB_SETUPTOOLS_ROOT", ""))
    if os.environ.get("AI_WORK_LAB_SETUPTOOLS_ROOT") else None,
)

# Global pip switches. ``--isolated`` makes pip ignore this machine's configured
# index URLs, and every network-capable subcommand additionally gets an explicit
# ``--no-index`` -- the requirement is per-command, not per-environment.
PIP_GLOBAL = ["--disable-pip-version-check", "--isolated"]
PIP_OFFLINE = ["--no-index"]
# ``pip config list`` is recorded WITHOUT --isolated: --isolated suppresses exactly
# the configuration the record is supposed to show, so the first version of this
# script printed an empty string before and after and called that proof. Reading the
# config is offline and side-effect free; the switch only matters for commands that
# could resolve or download.
PIP_CONFIG_READ = ["--disable-pip-version-check"]


def offline_pip_command(python: Path, action: str, *args: str) -> list[str]:
    """Construct a wheel or install command that never resolves an index or dependencies."""
    if action not in {"wheel", "install"}:
        raise ValueError(f"unsupported offline pip action: {action}")
    return [str(python), "-B", "-m", "pip", *PIP_GLOBAL, action,
            *PIP_OFFLINE, "--no-deps", "--no-build-isolation", *args]


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%S%z")


def isolated_child_env(scratch: Path) -> dict[str, str]:
    """Every temp/cache root for a child points into this run's own scratch."""
    env = dict(os.environ)
    env.pop("PYTHONPATH", None)
    for key in ("TEMP", "TMP", "TMPDIR"):
        env[key] = str(scratch)
    env["PIP_CACHE_DIR"] = str(scratch / "pip-cache")
    env["XDG_CACHE_HOME"] = str(scratch / "xdg-cache")
    env["UV_CACHE_DIR"] = str(scratch / "uv-cache")
    env["PYTHONPYCACHEPREFIX"] = str(scratch / "pycache")
    env["PYTHONNOUSERSITE"] = "1"
    env["PYTHONUTF8"] = "1"
    return env


def directory_inventory(root: Path) -> dict:
    """Digest of every staged build-input file, keyed by relative path."""
    entries: list[list[str]] = []
    root = Path(root)
    for path in sorted(root.rglob("*")):
        if path.is_file() and not path.is_symlink():
            entries.append([path.relative_to(root).as_posix(), sha256_file(path)])
    blob = json.dumps(entries, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return {"sha256": hashlib.sha256(blob).hexdigest(), "file_count": len(entries)}


LOCKFILE_NAMES = ("uv.lock", "poetry.lock", "pdm.lock", "Pipfile.lock",
                  "requirements.lock", "requirements.txt", "constraints.txt")


def lockfile_digests(source_root: Path) -> dict[str, str]:
    return {name: sha256_file(Path(source_root) / name)
            for name in LOCKFILE_NAMES
            if (Path(source_root) / name).is_file()}


_ABI_SNIPPET = (
    "import json,platform,struct,sys,sysconfig;"
    "print(json.dumps({"
    "'version':sys.version,'version_info':list(sys.version_info[:3]),"
    "'implementation':platform.python_implementation(),"
    "'cache_tag':sys.implementation.cache_tag,"
    "'soabi':sysconfig.get_config_var('SOABI'),"
    "'platform':sys.platform,'machine':platform.machine(),"
    "'pointer_bits':struct.calcsize('P')*8,"
    "'sysconfig_platform':sysconfig.get_platform()}))"
)


def interpreter_abi(python: Path) -> dict:
    """Python ABI identity of the *target* interpreter, not of this script."""
    try:
        proc = subprocess.run([str(python), "-B", "-c", _ABI_SNIPPET],
                              capture_output=True, text=True, encoding="utf-8",
                              errors="replace", timeout=60)
    except (OSError, subprocess.SubprocessError) as error:
        return {"probe_error": "%s: %s" % (type(error).__name__, error)}
    if proc.returncode != 0 or not proc.stdout.strip():
        return {"probe_error": (proc.stderr or proc.stdout or "no output")[-500:]}
    try:
        return json.loads(proc.stdout.strip().splitlines()[-1])
    except json.JSONDecodeError as error:
        return {"probe_error": "invalid ABI probe output: %s" % error}


def platform_descriptor() -> dict:
    return {"system": platform.system(), "release": platform.release(),
            "version": platform.version(), "machine": platform.machine(),
            "platform": sys.platform,
            "pointer_bits": struct.calcsize("P") * 8,
            "sysconfig_platform": sysconfig.get_platform()}


def build_command_descriptor() -> dict:
    """The wheel command's parameters, with run-specific paths made placeholders."""
    return {"python_flags": ["-B"], "pip_global": list(PIP_GLOBAL),
            "action": "wheel", "pip_offline": list(PIP_OFFLINE),
            "flags": ["--no-deps", "--no-build-isolation",
                      "--wheel-dir", "<run>/dist", "<run>/src"]}


def setuptools_version(python: Path, borrowed: Path | None, scratch: Path) -> str:
    env = isolated_child_env(scratch)
    if borrowed is not None:
        env["PYTHONPATH"] = str(borrowed)
    try:
        proc = subprocess.run(
            [str(python), "-B", "-c", "import setuptools;print(setuptools.__version__)"],
            cwd=str(scratch), env=env, capture_output=True, text=True, encoding="utf-8",
            errors="replace", timeout=120)
    except (OSError, subprocess.SubprocessError):
        return "UNKNOWN"
    return proc.stdout.strip() or "UNKNOWN"


def compose_build_identity(*, source_dir: Path, source_root: Path, python_abi: dict,
                           setuptools_version_value: str,
                           platform_info: dict | None = None,
                           command_parameters: dict | None = None) -> dict:
    """The complete build identity and the inputs it was derived from."""
    source_dir = Path(source_dir)
    pyproject = source_dir / "pyproject.toml"
    pyproject_sha = sha256_file(pyproject) if pyproject.is_file() else None
    build_requires: list[str] = []
    try:
        with pyproject.open("rb") as handle:
            document = tomllib.load(handle)
        build_requires = list(document.get("build-system", {}).get("requires", []))
    except (OSError, tomllib.TOMLDecodeError):
        pass
    inventory = directory_inventory(source_dir)
    inputs = {
        "schema": "aiwork-offline-build-identity/v1",
        "source_stage": inventory,
        "pyproject_sha256": pyproject_sha,
        "lockfiles": lockfile_digests(source_root),
        "python_abi": python_abi,
        "platform": platform_info or platform_descriptor(),
        "build_command": command_parameters or build_command_descriptor(),
        "build_backend": {"requires": build_requires,
                          "setuptools_version": setuptools_version_value},
        "stage_includes": list(STAGE_INCLUDES),
    }
    encoded = json.dumps(inputs, sort_keys=True, separators=(",", ":"),
                         ensure_ascii=False).encode("utf-8")
    return {"identity": hashlib.sha256(encoded).hexdigest(), "inputs": inputs}


def wheel_record_integrity(wheel: Path) -> dict:
    """Check the archive's CRC and re-hash every RECORD entry inside the wheel."""
    import base64
    import csv
    import io

    wheel = Path(wheel)
    out: dict = {"ok": False, "wheel": wheel.name, "sha256": sha256_file(wheel),
                 "record_entries": 0, "checked": 0, "problems": []}
    try:
        with zipfile.ZipFile(wheel) as archive:
            bad = archive.testzip()
            if bad is not None:
                out["problems"].append("zip CRC mismatch: %s" % bad)
                return out
            names = {name.replace("\\", "/") for name in archive.namelist()
                     if not name.endswith("/")}
            record_name = next((name for name in archive.namelist()
                                if name.endswith(".dist-info/RECORD")), None)
            if record_name is None:
                out["problems"].append("no .dist-info/RECORD in wheel")
                return out
            rows = list(csv.reader(io.StringIO(archive.read(record_name).decode("utf-8"))))
            for row in rows:
                if len(row) < 2 or not row[1].startswith("sha256="):
                    continue
                relative = row[0].replace("\\", "/")
                wanted = row[1].split("=", 1)[1]
                if relative not in names:
                    out["problems"].append("RECORD entry absent from archive: %s" % relative)
                    continue
                out["record_entries"] += 1
                got = base64.urlsafe_b64encode(
                    hashlib.sha256(archive.read(relative)).digest()).rstrip(b"=").decode("ascii")
                if got != wanted:
                    out["problems"].append("RECORD digest mismatch: %s" % relative)
                else:
                    out["checked"] += 1
        out["ok"] = not out["problems"] and out["record_entries"] > 0
    except (OSError, zipfile.BadZipFile, KeyError, UnicodeDecodeError, ValueError) as error:
        out["problems"].append("%s: %s" % (type(error).__name__, error))
    return out


def cached_wheel_for_identity(store, identity: str, dist: Path) -> tuple[dict | None, dict]:
    """Return a verified cached wheel for this identity, or (None, miss info).

    A hit is never trusted on the index alone: the CAS blob is re-hashed on
    read and the wheel's own RECORD is re-verified before it is placed in the
    new run's dist directory. Any failure invalidates the cache entry and is
    recorded, so the caller performs a real build.
    """
    info: dict = {"status": "MISS", "identity": identity}
    entry = store.cache_lookup(identity)
    if entry is None:
        return None, info
    filename = entry.get("filename")
    if (entry.get("schema") != project_storage.BUILD_CACHE_SCHEMA
            or entry.get("identity") != identity
            or not isinstance(filename, str) or not filename.endswith(".whl")
            or Path(filename).name != filename or "/" in filename or "\\" in filename):
        store.cache_invalidate(identity, reason="cache entry metadata invalid")
        info.update(status="INVALIDATED", reason="cache entry metadata invalid")
        return None, info
    try:
        blob = store.cas.get_bytes(entry["sha256"])
    except (project_storage.MissingObject, project_storage.CorruptObject,
            project_storage.StorageError, ValueError) as error:
        store.cache_invalidate(identity, reason="%s: %s" % (type(error).__name__, error))
        info.update(status="INVALIDATED",
                    reason="cached object unusable: %s" % type(error).__name__)
        if isinstance(error, project_storage.CorruptObject):
            info["quarantine_path"] = error.quarantine_path
        return None, info
    if hashlib.sha256(blob).hexdigest() != entry["sha256"]:
        store.cache_invalidate(identity, reason="cache blob hash mismatch")
        info.update(status="INVALIDATED", reason="cache blob hash mismatch")
        return None, info
    dist = Path(dist)
    dist.mkdir(parents=True, exist_ok=True)
    wheel_path = dist / filename
    temporary = dist / (filename + ".tmp-" + secrets.token_hex(4))
    temporary.write_bytes(blob)
    os.replace(temporary, wheel_path)
    integrity = wheel_record_integrity(wheel_path)
    if not integrity["ok"]:
        try:
            wheel_path.unlink()
        except OSError:
            pass
        store.cache_invalidate(identity,
                               reason="cached wheel RECORD integrity failed: %s"
                                      % "; ".join(integrity["problems"][:3]))
        info.update(status="INVALIDATED",
                    reason="cached wheel failed RECORD verification",
                    integrity=integrity)
        return None, info
    info.update(status="HIT", sha256=entry["sha256"], filename=filename,
                bytes=len(blob), wheel_record=integrity)
    return entry, info


def run(cmd: list[str], cwd: Path, env: dict[str, str], *, label: str,
        record: dict, echo_stdout: bool = True) -> subprocess.CompletedProcess:
    proc = subprocess.run(cmd, cwd=str(cwd), env=env, text=True,
                          encoding="utf-8", errors="replace",
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    record["steps"].append({
        "label": label,
        "command": cmd,
        "cwd": str(cwd),
        "exit_code": proc.returncode,
        "env_pythonpath": env.get("PYTHONPATH"),
        "stdout": proc.stdout,
        "stderr": proc.stderr,
        "start": now(),
    })
    stream = sys.stdout if proc.returncode == 0 else sys.stderr
    print(f"[{label}] exit={proc.returncode}", file=stream, flush=True)
    # echo_stdout=False is for steps whose output can contain a configured
    # credential (pip config list); the record is redacted separately.
    if proc.stdout and echo_stdout:
        print(proc.stdout.rstrip(), file=stream, flush=True)
    if proc.stderr:
        print(proc.stderr.rstrip(), file=stream, flush=True)
    return proc


def stage_source(run_dir: Path) -> tuple[Path, list[str]]:
    """Copy only what the wheel needs, so a build cannot write into the checkout."""
    src = run_dir / "src"
    src.mkdir(parents=True)
    for name in STAGE_FILES:
        origin = SOURCE_ROOT / name
        if not origin.is_file():
            raise SystemExit(f"FATAL: {name} is missing from {SOURCE_ROOT}")
        shutil.copy2(origin, src / name)
    with (src / "pyproject.toml").open("rb") as handle:
        exclusions = tomllib.load(handle)["tool"]["setuptools"].get("exclude-package-data", {})

    def ignore(directory, names):
        relative = Path(directory).relative_to(SOURCE_ROOT).as_posix()
        patterns = (*STAGE_PRUNE_DIRS, *exclusions.get(relative, ()))
        return shutil.ignore_patterns(*patterns)(directory, names)

    absent: list[str] = []
    for name in STAGE_INCLUDES:
        origin = SOURCE_ROOT / name
        if not origin.is_dir():
            # A directory a package-dir mapping points at is build input: skipping it
            # silently would produce a wheel that installs and then answers MISSING,
            # so the absence is returned and written into the record.
            absent.append(name)
            continue
        shutil.copytree(origin, src / name, ignore=ignore)
    return src, absent


def interpreter_version(python: Path) -> str:
    proc = subprocess.run([str(python), "-B", "-c", "import sys;print(sys.version)"],
                          capture_output=True, text=True, encoding="utf-8", errors="replace")
    return proc.stdout.strip() or "UNKNOWN"


def find_setuptools_root(python: Path) -> tuple[Path | None, str]:
    probe = subprocess.run(
        [str(python), "-B", "-c", "import setuptools,sys;print(setuptools.__version__)"],
        capture_output=True, text=True, encoding="utf-8", errors="replace")
    if probe.returncode == 0:
        return None, f"importable without PYTHONPATH (setuptools {probe.stdout.strip()})"
    for candidate in SETUPTOOLS_CANDIDATES:
        if candidate and (candidate / "setuptools" / "__init__.py").is_file():
            return candidate, "not importable from the interpreter alone; borrowed tree used"
    return None, ("not importable and no local setuptools tree found in "
                  + ", ".join(str(c) for c in SETUPTOOLS_CANDIDATES if c))


def wheel_inventory(wheel: Path) -> dict:
    """What the wheel really carries, read out of the archive itself."""
    out: dict = {"name": wheel.name, "bytes": wheel.stat().st_size,
                 "sha256": sha256_file(wheel)}
    with zipfile.ZipFile(wheel) as archive:
        names = [n.replace("\\", "/") for n in archive.namelist()]
    packs: set[str] = set()
    resources = 0
    for name in names:
        if name.startswith("design_lab/resources/") and not name.endswith("/"):
            resources += 1
            # design_lab/resources/repo/design-lab/domain-packs/<pack>/...
            # len(parts) >= 7 keeps DOMAIN_PACK_SPEC_V2.md (a file, not a pack) out.
            parts = name.split("/")
            if len(parts) >= 7 and parts[3] == "design-lab" and parts[4] == "domain-packs":
                packs.add(parts[5])
    out["entries"] = len(names)
    out["design_lab_resource_files"] = resources
    out["domain_pack_directories"] = sorted(packs)
    out["domain_pack_directory_count"] = len(packs)
    out["has_domain_pack_manifests"] = sum(
        1 for name in names
        if name.startswith("design_lab/resources/repo/design-lab/domain-packs/")
        and name.endswith("/manifest.json"))
    out["has_assistance_plan_revision_schema"] = (
        "packages/contracts/schemas-design/assistance-plan-revision-v1.schema.json"
        in names)
    out["has_reconstruction_ir_schema"] = (
        "packages/contracts/schemas-design/reconstruction/reconstruction-ir.schema.json" in names)
    out["has_reconstruction_run_schema"] = (
        "packages/contracts/schemas-design/reconstruction/reconstruction-run.schema.json" in names)
    out["has_orchestration_package"] = any(
        n.startswith("domains/work/orchestration/") for n in names)
    out["workbench_files"] = sorted(n for n in names
                                    if n.startswith("design_lab/resources/workbench/"))
    out["adobe_bridge_files"] = sorted(n for n in names
                                       if n.startswith("design_lab/resources/adobe/"))
    out["has_control_operation_contract"] = (
        "packages/contracts/schemas/workflow/control-operation.schema.json" in names)
    # Added in this run: the two asset groups the first build silently dropped. The
    # WORK registries are read at <install>/config/... by four call sites in
    # domains/work/**, and the capability-library files are the packaged branch of
    # analysis/capability_library.py:222. Counting them here is what makes a
    # regression visible in the build record instead of only in an HTTP 503.
    out["config_registry_files"] = sorted(n for n in names
                                          if n.startswith("config/") and n.endswith(".json"))
    out["config_registry_count"] = len(out["config_registry_files"])
    out["capability_library_files"] = sorted(
        n for n in names if n.startswith("design_lab/resources/capability-library/"))
    out["has_migration_mapping_csv"] = "migration/mapping.csv" in names
    out["has_state_sql"] = sum(1 for name in names
                               if name.startswith("design_lab/resources/state/")
                               and name.endswith(".sql"))
    out["top_level_dirs"] = sorted({n.split("/")[0] for n in names if n.split("/")[0]
                                    not in ("backend", "domains", "design_lab")})
    return out


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--run-id", default=time.strftime("offline-%Y%m%dT%H%M%SZ"))
    parser.add_argument("--python", default=sys.executable,
                        help="interpreter that carries pip (the project .venv by default)")
    parser.add_argument("--setuptools-root", default=None,
                        help="directory containing a setuptools tree to borrow for the build")
    parser.add_argument("--no-cache", action="store_true",
                        help="diagnostic bypass: neither read nor write the wheel build cache")
    parser.add_argument("--force-rebuild", action="store_true",
                        help="diagnostic bypass: skip a cache hit, rebuild the wheel, then store it")
    args = parser.parse_args(argv)

    # Preserve the virtual-environment launcher name: resolving a POSIX symlink
    # loses pyvenv.cfg discovery and silently switches the child to base Python.
    python = project_storage.python_launcher(args.python)
    if (not args.run_id or args.run_id in (".", "..")
            or any(char not in "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-"
                   for char in args.run_id)):
        print("REFUSED: run-id must be a single local name", file=sys.stderr)
        return 2
    BUILD_ROOT.mkdir(parents=True, exist_ok=True)
    run_dir = BUILD_ROOT / args.run_id
    try:
        run_dir.mkdir()
    except FileExistsError:
        print("REFUSED: build run already exists: %s" % args.run_id, file=sys.stderr)
        return 2
    dist = run_dir / "dist"
    isolated = run_dir / "isolated"
    for path in (dist, isolated):
        path.mkdir(parents=True, exist_ok=True)
    # Pip's scratch belongs to this run. TEMP/TMP/TMPDIR and the pip/uv/XDG
    # caches all point here, so no anonymous sibling of BUILD_ROOT (and no
    # system temp directory) is used by the build.
    scratch = run_dir / "tmp" / "pip-scratch"
    for sub in (scratch, scratch / "pip-cache", scratch / "xdg-cache",
                scratch / "uv-cache", scratch / "pycache"):
        sub.mkdir(parents=True, exist_ok=True)

    record: dict = {
        "purpose": "offline wheel build + isolated install (audit F06)",
        "run_dir": str(run_dir),
        "source_root": str(SOURCE_ROOT),
        "status": "IN_PROGRESS",
        "started": now(),
        "os": {"system": platform.system(), "release": platform.release(),
               "machine": platform.machine(), "python_version": interpreter_version(python)},
        "interpreter": {"path": str(python),
                        "exists": python.is_file(),
                        "version": interpreter_version(python)},
        "steps": [],
        "artifacts": {},
        "gaps": [],
    }
    report_path = run_dir / "build-report.json"
    manifest_path = run_dir / "run-manifest.json"
    record["report_path"] = str(report_path)
    record["run_manifest_path"] = str(manifest_path)
    record["pip_scratch_dir"] = str(scratch)
    record["pip_scratch_inside_run_dir"] = bool(
        scratch.resolve().is_relative_to(run_dir.resolve()))

    base_env = isolated_child_env(scratch)
    record["temp_env"] = {key: base_env.get(key) for key in (
        "TEMP", "TMP", "TMPDIR", "PIP_CACHE_DIR", "XDG_CACHE_HOME",
        "UV_CACHE_DIR", "PYTHONPYCACHEPREFIX", "PYTHONNOUSERSITE")}

    identity: str | None = None
    identity_inputs: dict | None = None
    python_abi: dict | None = None
    run_task_id: str | None = None
    scratch_task_id: str | None = None
    store = None
    lifecycle: dict = {"registered": False, "run_task_id": None,
                       "scratch_task_id": None, "storage_root": None}
    try:
        store = project_storage.ProjectStorage.open(SOURCE_ROOT)
        run_task = store.register_task(
            kind="offline-build-run", paths=[run_dir], protect_paths=[run_dir],
            regenerable=False, unique_evidence=True,
            metadata={"run_id": args.run_id, "report_path": str(report_path),
                      "manifest_path": str(manifest_path)})
        run_task_id = run_task["id"]
        scratch_task = store.register_task(
            kind="offline-build-scratch", paths=[scratch],
            scratch_root=run_dir / "tmp", regenerable=True,
            references=[run_task_id],
            metadata={"run_id": args.run_id, "purpose": "pip TEMP/cache scratch"})
        scratch_task_id = scratch_task["id"]
        lifecycle.update(registered=True, run_task_id=run_task_id,
                         scratch_task_id=scratch_task_id,
                         storage_root=str(store.storage_root))
    except Exception as error:  # protective lifecycle, not a reason to hide a build outcome
        record["gaps"].append("project storage lifecycle unavailable: %s: %s"
                              % (type(error).__name__, error))
        lifecycle["error"] = "%s: %s" % (type(error).__name__, error)
    record["lifecycle"] = lifecycle

    def write_report() -> None:
        report_path.write_text(json.dumps(record, indent=2, ensure_ascii=False),
                               encoding="utf-8")

    def write_manifest() -> None:
        if identity is None or identity_inputs is None:
            return
        manifest = {
            "schema": "aiwork-offline-build-manifest/v1",
            "purpose": record.get("purpose"),
            "identity": identity,
            "identity_inputs": identity_inputs,
            "run_id": args.run_id,
            "run_dir": str(run_dir),
            "started": record.get("started"),
            "finished": record.get("finished"),
            "status": record.get("status"),
            "source_root": str(SOURCE_ROOT),
            "staged_source": record.get("staged_source"),
            "build_backend": record.get("build_backend"),
            "cache": record.get("cache"),
            "wheel": record.get("artifacts", {}).get("wheel"),
            "isolated_install": record.get("artifacts", {}).get("isolated_install"),
            "platform": platform_descriptor(),
            "python_abi": python_abi,
            "command": build_command_descriptor(),
        }
        project_storage.atomic_write_json(manifest_path, manifest)

    def finish_failed(status: str, message: str) -> int:
        record["status"] = status
        record["finished"] = now()
        record["pip_scratch_kept"] = scratch.exists()
        lifecycle["outcome"] = status
        if store is not None:
            try:
                if scratch_task_id is not None:
                    settled = store.settle_task(scratch_task_id, succeeded=False,
                                                detail=message)
                    lifecycle["scratch_task_state"] = settled.get("state")
                if run_task_id is not None:
                    store.finish_task(run_task_id, state="failed", detail=message,
                                      needs_review=True)
                    lifecycle["run_task_state"] = "failed"
            except Exception as error:
                record["gaps"].append("lifecycle finalize failed: %s: %s"
                                      % (type(error).__name__, error))
        write_manifest()
        write_report()
        print(message, file=sys.stderr)
        return 1

    if not python.is_file():
        record["gaps"].append(f"interpreter not found: {python}")
        return finish_failed("FAIL", f"FATAL: interpreter not found: {python}")

    # 1. Environment before anything runs. `global.index-url` / `extra-index-url` are
    #    read WITHOUT --isolated (see PIP_CONFIG_READ) so the record can show what the
    #    machine really is configured with, and only the setting NAMES are kept: a
    #    value can be an authenticated index URL, and this script must not copy a
    #    credential into a build artifact. Nothing here edits pip config, and nothing
    #    writes to ~/.pip.
    def redact(step_label: str) -> dict:
        step = next(s for s in record["steps"] if s["label"] == step_label)
        lines = [l for l in (step["stdout"] or "").splitlines() if l.strip()]
        names = sorted({line.split("=", 1)[0].strip() for line in lines if "=" in line})
        # The raw stdout never survives into the report: run() captured it verbatim,
        # and a configured index URL can carry a token.
        step["stdout"] = "<redacted: %d line(s), setting names only>" % len(lines)
        return {"setting_names": names, "lines": len(lines),
                "values_redacted": True, "exit_code": step["exit_code"]}

    run([str(python), "-B", "-m", "pip", *PIP_CONFIG_READ, "config", "list"],
        cwd=run_dir, env=base_env, label="pip-config-before", record=record,
        echo_stdout=False)
    record["pip_config_before"] = redact("pip-config-before")
    run([str(python), "-B", "-m", "pip", *PIP_GLOBAL, "--version"],
        cwd=run_dir, env=base_env, label="pip-version", record=record)

    # 2. Where does setuptools for the build backend come from?
    borrowed, note = find_setuptools_root(python)
    if args.setuptools_root:
        candidate = Path(args.setuptools_root).resolve()
        if (candidate / "setuptools" / "__init__.py").is_file():
            borrowed, note = candidate, "explicit --setuptools-root"
    record["build_backend"] = {"note": note,
                               "borrowed_setuptools_root": str(borrowed) if borrowed else None}
    print(f"[build-backend] {note}: {borrowed}", flush=True)

    build_env = dict(base_env)
    if borrowed is not None:
        build_env["PYTHONPATH"] = str(borrowed)

    if borrowed is None and not note.startswith("importable without PYTHONPATH ("):
        record["gaps"].append(
            "no setuptools available offline: the project .venv has none and no local "
            "setuptools tree was found. Minimal fix: point --setuptools-root at a "
            "directory containing setuptools>=68 (pure-python, copyable), or add "
            "setuptools to a venv from a local wheel. Not fixed by reaching online here.")
        return finish_failed("BLOCKED", "BLOCKED: no offline setuptools for the build backend")

    # 3. Stage, then build the wheel from the staged copy.
    src, absent_stage_includes = stage_source(run_dir)
    record["staged_source"] = {"path": str(src), "includes": list(STAGE_INCLUDES),
                               "absent_in_checkout": absent_stage_includes,
                               "pyproject_sha256": sha256_file(src / "pyproject.toml")}
    if absent_stage_includes:
        record["gaps"].append(
            "staged build input directory(ies) missing from the checkout: "
            + ", ".join(absent_stage_includes)
            + " -- any package-dir mapping onto them will ship nothing")

    # 3b. Full build identity + manifest. A cache hit is only a shortcut for the
    #     pure wheel build step: the cached bytes are re-hashed, the wheel's own
    #     RECORD is re-verified, and the install into a fresh isolated directory
    #     still runs for real below. Verification never re-signs old evidence.
    python_abi = interpreter_abi(python)
    identity_doc = compose_build_identity(
        source_dir=src, source_root=SOURCE_ROOT, python_abi=python_abi,
        setuptools_version_value=setuptools_version(python, borrowed, scratch))
    identity = identity_doc["identity"]
    identity_inputs = identity_doc["inputs"]
    record["identity"] = identity
    record["identity_inputs"] = identity_inputs
    record["run_manifest_path"] = str(manifest_path)

    cache_info: dict = {"identity": identity, "lookup": "MISS", "status": "MISS",
                        "no_cache": bool(args.no_cache),
                        "force_rebuild": bool(args.force_rebuild)}
    record["cache"] = cache_info
    cached_entry = None
    if store is not None and args.no_cache:
        cache_info.update(lookup="DISABLED", status="BYPASS",
                          reason="--no-cache diagnostic bypass")
    elif store is not None and args.force_rebuild:
        cache_info.update(lookup="BYPASSED", status="FORCED_REBUILD",
                          reason="--force-rebuild diagnostic bypass")
    elif store is not None:
        try:
            cached_entry, cache_info = cached_wheel_for_identity(store, identity, dist)
            cache_info["identity"] = identity
        except Exception as error:
            cache_info = {"identity": identity, "lookup": "MISS",
                          "reason": "cache lookup error: %s: %s"
                                    % (type(error).__name__, error)}
        record["cache"] = cache_info

    if cached_entry is None:
        wheel_step = run(
            offline_pip_command(python, "wheel", "--wheel-dir", str(dist), str(src)),
            cwd=src, env=build_env, label="pip-wheel", record=record)
        wheels = sorted(dist.glob("*.whl"))
        if wheel_step is None or wheel_step.returncode != 0 or not wheels:
            record["gaps"].append("pip wheel failed; stderr kept in steps[pip-wheel].stderr")
            return finish_failed("FAIL", "FAIL: wheel build did not produce a wheel")
        wheel = wheels[0]
        if store is not None and not args.no_cache:
            try:
                stored_entry = store.cache_store(
                    identity, wheel, filename=wheel.name,
                    manifest={"identity": identity, "inputs": identity_inputs})
                object_check = store.cas.verify_digest(stored_entry["sha256"])
                cache_info["stored"] = {
                    "sha256": stored_entry["sha256"],
                    "filename": stored_entry["filename"],
                    "verified": bool(object_check["valid"]),
                }
            except Exception as error:
                record["gaps"].append(
                    "build cache store failed (the real build itself is unaffected): "
                    "%s: %s" % (type(error).__name__, error))
        record["cache"] = cache_info
    else:
        wheel = dist / cached_entry["filename"]
        record["cache"] = cache_info
    record["artifacts"]["wheel"] = wheel_inventory(wheel)
    write_manifest()

    # 4. Install into the isolated directory. PYTHONPATH is dropped on purpose:
    #    the installed tree must not depend on the borrowed setuptools or on the
    #    source checkout being importable.
    install_env = dict(base_env)
    install_env.pop("PYTHONPATH", None)
    record["install_env_pythonpath"] = install_env.get("PYTHONPATH", "<absent>")
    # ``--upgrade`` is not a nicety here. Without it a second build into an existing
    # run directory installs NOTHING: pip answers "Target directory ... already
    # exists. Specify --upgrade to force replacement" for every top-level directory
    # and exits 0, leaving an install tree that is a mix of the old wheel and
    # whatever new files the rebuilt wheel added. Measured in this run: a rebuild
    # that added design_lab/resources/capability-library/** reported OK with
    # installed_files 1163 -> 1168 while the whole design_lab directory stayed at its
    # previous contents -- the proof would then have been made about a tree that no
    # wheel describes. --no-deps keeps it offline; the dist-info already present is
    # the same distribution, so nothing else is touched.
    install_step = run(offline_pip_command(python, "install", "--upgrade",
                                            "--find-links", str(dist),
                                            "--target", str(isolated), str(wheel)),
                       cwd=run_dir, env=install_env, label="pip-install-target",
                       record=record)
    if install_step.returncode != 0:
        record["gaps"].append("pip install --target failed; stderr kept in steps")
        return finish_failed("FAIL", "FAIL: isolated install failed")
    if "already exists" in (install_step.stdout or "") + (install_step.stderr or ""):
        record["gaps"].append(
            "pip reported an 'already exists' target directory during the --upgrade "
            "install; the install tree may be a mix of two wheels. Treat this run's "
            "isolated directory as unproven (verify_isolated_install.py re-hashes every "
            "RECORD entry against the wheel and fails on a mismatch).")

    installed_files = [p for p in isolated.rglob("*") if p.is_file()]
    record["artifacts"]["isolated_install"] = {
        "path": str(isolated),
        "file_count": len(installed_files),
        "from_wheel": wheel.name,
        "from_wheel_sha256": record["artifacts"]["wheel"]["sha256"],
        "top_level": sorted({p.name for p in isolated.iterdir()}),
        "dist_info": sorted(p.name for p in isolated.glob("*.dist-info")),
    }
    # 5. Environment untouched afterwards.
    run([str(python), "-B", "-m", "pip", *PIP_CONFIG_READ, "config", "list"],
        cwd=run_dir, env=base_env, label="pip-config-after", record=record,
        echo_stdout=False)
    record["pip_config_after"] = redact("pip-config-after")
    record["pip_config_unchanged"] = (record["pip_config_before"]["setting_names"]
                                      == record["pip_config_after"]["setting_names"])

    # 6. Close the lifecycle: the successful pip scratch is removed through
    #    sandbox_cleanup; the run directory (report, manifest, wheel, isolated
    #    install) is unique evidence and is never a GC candidate. A refused
    #    removal is reported and leaves the scratch for `project_storage.py plan`.
    cleanup: dict = {"requested": True, "removed": False, "kept": True}
    lifecycle["outcome"] = "OK"
    if store is not None and scratch_task_id is not None:
        try:
            settled = store.settle_task(
                scratch_task_id, succeeded=True,
                detail="offline build succeeded; pip scratch is regenerable")
            task_cleanup = settled.get("cleanup") or {}
            cleanup.update({
                "removed": bool(task_cleanup.get("removed")),
                "kept": not bool(task_cleanup.get("removed")),
                "state": settled.get("state"),
                "failed": task_cleanup.get("failed", []),
            })
            lifecycle["scratch_task_state"] = settled.get("state")
        except Exception as error:
            cleanup["error"] = "%s: %s" % (type(error).__name__, error)
            record["gaps"].append("scratch lifecycle cleanup failed: " + cleanup["error"])
    else:
        ok, reason = project_storage.remove_scratch_path(scratch, run_dir / "tmp")
        cleanup.update({"removed": bool(ok), "kept": not bool(ok)})
        if reason:
            cleanup["reason"] = reason
    if store is not None and run_task_id is not None:
        try:
            store.finish_task(run_task_id, state="finished",
                              detail="offline build + isolated install succeeded")
            lifecycle["run_task_state"] = "finished"
        except Exception as error:
            record["gaps"].append("run lifecycle finish failed: %s: %s"
                                  % (type(error).__name__, error))
    record["scratch_cleanup"] = cleanup
    record["pip_scratch_removed"] = cleanup["removed"]
    record["status"] = "OK"
    record["finished"] = now()
    write_manifest()
    write_report()
    print(json.dumps({"status": "OK", "wheel": wheel.name,
                      "sha256": record["artifacts"]["wheel"]["sha256"],
                      "isolated": str(isolated),
                      "installed_files": record["artifacts"]["isolated_install"]["file_count"],
                      "config_registry_count": record["artifacts"]["wheel"]["config_registry_count"],
                      "capability_library_files": len(
                          record["artifacts"]["wheel"]["capability_library_files"]),
                      "cache": record.get("cache", {}).get("status", "MISS"),
                      "identity": identity,
                      "pip_scratch_removed": cleanup["removed"],
                      "run_id": args.run_id}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
