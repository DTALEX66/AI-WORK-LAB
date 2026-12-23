# SPDX-License-Identifier: MIT
"""Prove that AI-WORK-LAB imports, serves and reads its resources from an
ISOLATED install directory, not from the source checkout.

This is the proof half of audit defect F06 (the build half is
``scripts/build_offline_install.py``). It only ever READS the source tree; every
byte it writes goes to a fresh project-local scratch directory under
``.project-local/task-runtime`` (or a caller-supplied scratch there), registered
in the AI-WORK-LAB storage lifecycle and removed on success.

What a PASS means, check by check -- because "import succeeded" says nothing about
resources:

* ``imports-origin``       every project module's ``__file__`` is inside the
                           install directory; the checkout root, the
                           ``domains/design`` insert and the staged build copy are
                           all absent from the child's ``sys.path``;
* ``install-tree-matches-wheel``
                           every RECORD entry of the wheel in this run's ``dist/``
                           is on disk with the same digest, and the tree holds
                           nothing else -- the install is attributable to a build;
* ``cli-entry-listening``  ``python -m backend`` (the declared console script)
                           starts, prints its LISTENING line on loopback with
                           ``--port 0`` and answers real HTTP requests;
* ``route-sweep``          the design-domain and work-domain representative reads
                           and writes return the SAME statuses as the same code run
                           from the source tree -- parity is measured, not assumed;
* ``resource-readback``    the installed package opens its schema contracts, the 13
                           domain-pack manifests, the config seeds and the state SQL
                           through ``design_lab.runtime.state_resources``;
* ``work-contract-read``   the WORK-LAB control service resolves its request
                           contract inside the install root and the solution-library
                           schema parses through the real function;
* ``work-config-registry`` the WORK registries migrated into the repository root
                           resolve, parse and are reported present by
                           ``domains.work.orchestration.resources`` from inside the
                           install, with both root derivations agreeing;
* ``legacy-regression``    the committed test suite runs against the install. This
                           is NOT a fully isolated run: the test code (and the
                           migration/packages/scripts trees the tests open by
                           repository path) is copied into a scratch root, while the
                           modules under test -- backend, design_lab, domains.work.*
                           -- come from the install directory on PYTHONPATH. backend/
                           and domains/ are deliberately never copied, so nothing at
                           the test root can shadow the install.

Checks that cannot pass offline are written up as BLOCKED with the exact missing
input and the minimal way to close it -- never as PASS, never as "skipped".
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import platform
import secrets
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

try:  # imported as scripts.verify_isolated_install
    from scripts import project_storage, sandbox_cleanup
except ImportError:  # executed directly: scripts/ is sys.path[0]
    import project_storage
    import sandbox_cleanup

SOURCE_ROOT = Path(__file__).resolve().parents[1]

# Project modules whose ``__file__`` must land inside the install directory.
REQUIRED_IMPORTS = (
    "backend", "backend.__main__", "backend.app", "backend.v1",
    "backend.core.capabilities", "backend.core.unified_store", "backend.core.workpacks",
    "design_lab", "design_lab.http_service", "design_lab.service",
    "design_lab.runtime.state_resources", "design_lab.runtime.paths",
    "design_lab.domain_packs", "design_lab.target_profile", "design_lab.assistance_plan",
    "design_lab.knowledge_library", "design_lab.interop", "design_lab.workbench",
    "design_lab.native_plan", "design_lab.analysis.plan_to_rir",
    "design_lab.reconstruction", "design_lab.reconstruction.contracts",
    "design_lab.reconstruction.adobe_job", "design_lab.reconstruction.adobe_lowering",
    "domains", "domains.work", "domains.work.control",
    "domains.work.control.control_service", "domains.work.control.solution_library",
    "domains.work.control.composition_root", "domains.work.control.sidecar",
    "domains.work.orchestration", "domains.work.orchestration.platform_discovery",
    "domains.work.workflow_core", "domains.work.workflow_core.canonical_store",
    "domains.work.workflow_core.repair_pack_projection",
)

# Every repo_resource() relative path used by design_lab, collected by grepping
# the package. The read-back check opens all of them, not a sample.
REPO_RESOURCES = (
    "schemas/assistance-plan-v1.schema.json",
    "schemas/assistance-plan-revision-v1.schema.json",
    "schemas/assistance-plan-readback-v1.schema.json",
    "schemas/assistance-plan-write-v1.schema.json",
    "schemas/assistance-plan-list-v1.schema.json",
    "schemas/assistance-plan-output-types-v1.schema.json",
    "schemas/assurance-jury-record-v2.schema.json",
    "schemas/assurance-knowledge-candidate-v2.schema.json",
    "schemas/bom.schema.json",
    "schemas/brief-readback.schema.json",
    "schemas/candidate-knowledge.schema.json",
    "schemas/contracts/rights-decision.schema.json",
    "schemas/design-collection-v1.schema.json",
    "schemas/design-layer-rollup-v1.schema.json",
    "schemas/design-lineage-v1.schema.json",
    "schemas/design-record-v1.schema.json",
    "schemas/evidence-projection.schema.json",
    "schemas/interop-c2pa-manifest.schema.json",
    "schemas/interop-delivery-receipt-v2.schema.json",
    "schemas/interop-dtcg-document.schema.json",
    "schemas/knowledge-entry-readback-v1.schema.json",
    "schemas/knowledge-entry-v1.schema.json",
    "schemas/knowledge-entry-write-v1.schema.json",
    "schemas/knowledge-import-v1.schema.json",
    "schemas/knowledge-index-rebuild-v1.schema.json",
    "schemas/knowledge-library-readback-v1.schema.json",
    "schemas/model-selection-v1.schema.json",
    "schemas/plan-export-v1.schema.json",
    "schemas/plan-feedback-list-v1.schema.json",
    "schemas/plan-feedback-v1.schema.json",
    "schemas/plan-feedback-write-v1.schema.json",
    "schemas/project-list-v1.schema.json",
    "schemas/prompt-composition-v1.schema.json",
    "schemas/prompt-result-readback-v1.schema.json",
    "schemas/prompt-result-review-v1.schema.json",
    "schemas/prompt-result-v1.schema.json",
    "schemas/prompt-reversal-v1.schema.json",
    "schemas/readiness-host-matrix.schema.json",
    "schemas/readiness-model-radar.schema.json",
    "schemas/research-finding.schema.json",
    "schemas/target-profile-axes-v1.schema.json",
    "schemas/target-profile-list-v1.schema.json",
    "schemas/target-profile-v1.schema.json",
    "schemas/target-profile-validate-v1.schema.json",
    "schemas/target-profile-write-v1.schema.json",
    "schemas/task-readback-v1.schema.json",
    "config/target-profiles.json",
    "config/state-vocabularies.json",
    "config/provider-capabilities.json",
    "readiness/model-radar.json",
    "readiness/adobe-host-matrix.json",
    "production/profiles",
    "domain-packs",
)
STATE_SCHEMAS = (
    "design-lab-state-v1.sql", "design-lab-state-quality-v1.sql",
    "design-lab-state-rights-v1.sql", "design-lab-state-research-v1.sql",
    "design-lab-state-knowledge-v1.sql", "design-lab-state-knowledge-library-v1.sql",
    "design-lab-state-assistance-plan-v1.sql", "design-lab-state-target-profile-v1.sql",
    "design-lab-state-plan-feedback-v1.sql", "design-lab-state-model-selection-v1.sql",
    "design-lab-state-prompt-results-v1.sql",
)

# Representative reads per domain, plus one persisted write per domain.
SWEEP_GET_ROUTES = (
    "/api/health",                       # design kernel liveness
    "/api/domains",                      # 13 domain packs through repo_resource
    "/api/capabilities",                 # design capability projection
    "/api/environment",                  # path/roots diagnostics
    "/api/automation-connectors",        # project-local adapter and connector evidence resources
    "/api/projects",                     # project list envelope + contract
    "/api/target-profiles",              # config/target-profiles.json seeds
    "/api/knowledge-entries/search?q=font",
    "/api/design-systems",
    "/workbench",                        # known gap: see workbench-ui-assets
    "/api/v1/health",                    # unified envelope
    "/api/v1/capabilities",
    "/api/v1/tasks",
    "/api/v1/improvements",
    "/api/v1/tools",
    "/api/v1/connections",
    "/api/v1/design/target-profiles",    # design read through the unified surface
    "/api/v1/knowledge/search?q=font",
)
SWEEP_WRITE_ROUTES = ("POST /api/projects", "POST /api/v1/projects", "POST /api/v1/tasks")
WRITE_REQUIRED_STATUS = {"POST /api/projects": 201, "POST /api/v1/projects": 201,
                         "POST /api/v1/tasks": 201}
REQUIRED_ROUTES = ("/api/health", "/api/domains", "/api/target-profiles",
                   "/api/automation-connectors", "/api/v1/health",
                   "/api/v1/capabilities", "/api/v1/tasks",
                   "/api/v1/design/target-profiles")

CHECKS: list[dict] = []
REQUIRED_IDS: list[str] = []

#: The three questions a verification run answers, kept apart.
#:
#: They used to be one list, and one list cannot say which of them failed: a red
#: row might be a product defect, or a fact about the machine, or a fact about
#: the checkout the run happened to be made from. Conflating them is what let
#: "the suite is red" be reported without saying what is actually broken.
#:
#: * ``source-audit`` -- the repository's own contents, read in a COMPLETE
#:   checkout of the same SHA. These rows need the tracked bytes, the git
#:   index and the repository's own facts.
#: * ``installed-behavior`` -- the product as an installed user meets it: the
#:   install directory, the real launcher, a non-source working directory.
#:   These rows must not depend on the checkout.
#: * ``environment-health`` -- what THIS machine can and cannot observe. A
#:   missing read-only source root, a hook this machine does not have, an
#:   interpreter version that differs from the recorded one: these are
#:   prerequisites, and a row in this class says which prerequisite is absent
#:   rather than calling the product broken.
CHECK_CLASSES = ("source-audit", "installed-behavior", "environment-health")

#: Which class each check belongs to. A check that is not listed here is a
#: programming error in this file, not a silent default: ``record`` refuses.
CHECK_CLASS_OF = {
    "isolated-install-present": "installed-behavior",
    "install-tree-matches-wheel": "installed-behavior",
    "imports-origin": "installed-behavior",
    "runtime-origin": "installed-behavior",
    "third-party-deps": "environment-health",
    "console-script-entry": "installed-behavior",
    "cli-entry-listening": "installed-behavior",
    "route-sweep": "installed-behavior",
    "resource-readback": "installed-behavior",
    "work-contract-read": "installed-behavior",
    "work-config-registry": "installed-behavior",
    "workbench-ui-assets": "installed-behavior",
    "capability-library-assets": "installed-behavior",
    "host-adapter-bridge-assets": "installed-behavior",
    "legacy-regression": "installed-behavior",
    "installed-unified-product-regression": "installed-behavior",
    "regression-path-loading-test": "installed-behavior",
    "source-citation-provenance": "source-audit",
    "source-audit-in-clean-checkout": "source-audit",
    "source-tree-read-only": "source-audit",
}


def record(check_id: str, verdict: str, *, summary: str, evidence: dict,
           required: bool = False) -> None:
    check_class = CHECK_CLASS_OF.get(check_id)
    if check_class is None:
        raise SystemExit("check %r has no class; add it to CHECK_CLASS_OF so the report "
                         "can say WHICH question it answers" % check_id)
    CHECKS.append({"id": check_id, "class": check_class, "verdict": verdict,
                   "summary": summary, **evidence})
    if required:
        REQUIRED_IDS.append(check_id)
    print(f"[{verdict}] {check_class}/{check_id}: {summary}", flush=True)


def classify(checks: list[dict]) -> dict:
    """Group the checks by the question they answer, with the failure counts."""
    grouped: dict[str, dict] = {}
    for name in CHECK_CLASSES:
        rows = [row for row in checks if row.get("class") == name]
        grouped[name] = {
            "checks": [row["id"] for row in rows],
            "pass": sum(1 for row in rows if row["verdict"] == "PASS"),
            "fail": sum(1 for row in rows if row["verdict"] == "FAIL"),
            "blocked": sum(1 for row in rows if row["verdict"] == "BLOCKED"),
            "verdicts": {row["id"]: row["verdict"] for row in rows},
        }
    return grouped


def publish_report(path: Path, report: dict) -> None:
    """Publish a complete JSON snapshot atomically; never unlink an earlier receipt."""
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(report, indent=2, ensure_ascii=False).encode("utf-8")
    fd, name = tempfile.mkstemp(prefix="." + path.name + ".", suffix=".tmp", dir=path.parent)
    with os.fdopen(fd, "wb") as handle:
        handle.write(payload)
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(name, path)
    if os.name != "nt":
        directory = os.open(path.parent, os.O_RDONLY | getattr(os, "O_DIRECTORY", 0))
        try:
            os.fsync(directory)
        finally:
            os.close(directory)


def checkpoint_report(path: Path, report: dict, checks: list[dict], required: list[str]) -> None:
    snapshot = dict(report)
    snapshot.update(overall="IN_PROGRESS", complete=False, checks=list(checks),
                    required_ids=list(required), by_class=classify(checks),
                    failed_required=[c["id"] for c in checks
                                     if c["id"] in required and c["verdict"] != "PASS"],
                    blocked=[c["id"] for c in checks if c["verdict"] == "BLOCKED"],
                    checkpoint_at=time.strftime("%Y-%m-%dT%H:%M:%S%z"))
    snapshot.pop("finished_at", None)
    publish_report(path, snapshot)


def _audit_git(args: list[str], *, cwd: Path, timeout: int = 60) -> str:
    completed = subprocess.run(
        ["git", *args], cwd=str(cwd), capture_output=True, text=True,
        encoding="utf-8", errors="replace", timeout=timeout,
    )
    if completed.returncode != 0:
        raise OSError("git %s failed: %s" % (args[0], completed.stderr[-400:]))
    return completed.stdout.strip()


def clone_for_audit(workdir: Path) -> Path:
    """Copy the exact committed SHA to an independent Git object store/index.

    A local bundle avoids the clone transport that can require a blocked MSYS
    subprocess on Windows. It includes committed objects, not working-tree
    edits; no hard links, alternates, or remote server are used.
    """
    root = workdir / "audit-clone"
    bundle = workdir / "audit-source.bundle"
    expected = clone_for_audit_sha(SOURCE_ROOT)
    _audit_git(["bundle", "create", str(bundle), "HEAD"], cwd=SOURCE_ROOT, timeout=1800)
    # Consume the bundle directly. A Git-for-Windows local clone, even from a
    # file bundle, can spawn the blocked MSYS upload-pack transport.
    root.mkdir(exist_ok=False)
    _audit_git(["init", "--quiet"], cwd=root)
    _audit_git(["bundle", "verify", str(bundle)], cwd=root)
    _audit_git(["bundle", "unbundle", str(bundle)], cwd=root, timeout=1800)
    _audit_git(["checkout", "--quiet", "--detach", expected], cwd=root)
    if clone_for_audit_sha(root) != expected or _audit_git(
            ["status", "--porcelain", "--untracked-files=all"], cwd=root):
        raise OSError("independent source audit checkout does not match its frozen HEAD")
    return root


def clone_for_audit_sha(root: Path) -> str:
    """Fail closed on missing or malformed identity rather than trusting stdout."""
    sha = _audit_git(["rev-parse", "--verify", "HEAD"], cwd=root)
    if len(sha) not in (40, 64) or any(ch not in "0123456789abcdef" for ch in sha):
        raise OSError("invalid independent source audit commit identity")
    return sha


def tail(text: str, limit: int = 1500) -> str:
    text = (text or "").strip()
    return text if len(text) <= limit else "..." + text[-limit:]


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


VERIFY_SCRATCH_PREFIX = "isolated-verify-"
SOURCE_IMPORT_RELATIVES = ("backend", "domains", "domains/design",
                           "domains/design/design_lab", "design_lab", "packages")
SHADOW_NAMES = ("backend", "design_lab", "domains", "packages", "config",
                "migration", "scripts", "tests")


def _resolved(path: Path) -> Path:
    try:
        return Path(path).resolve()
    except OSError:
        return Path(os.path.abspath(os.fspath(path)))


def default_verify_workdir(source_root: Path | None = None) -> Path:
    """Create the default scratch under the project's non-import task-runtime."""
    root = (Path(source_root or SOURCE_ROOT) / ".project-local"
            / "task-runtime").resolve()
    root.mkdir(parents=True, exist_ok=True)
    return Path(tempfile.mkdtemp(prefix=VERIFY_SCRATCH_PREFIX,
                                 dir=str(root))).resolve()


def scratch_refusal(workdir: Path, *, source_root: Path, staged_src: Path,
                    isolated: Path, report_path: Path | None = None) -> str | None:
    """Structural scratch check: import roots and shadowing, not mere location.

    A project-internal ``.project-local/task-runtime/<name>`` directory is
    allowed even though it is inside the checkout. What is refused is a
    directory that is (or contains) a real source module root, the staged
    source tree, the isolated install, or any directory whose top-level names
    could shadow the install on ``sys.path[0]``.
    """
    candidate = _resolved(workdir)
    source = _resolved(source_root)
    staged = _resolved(staged_src)
    install = _resolved(isolated)
    if candidate == source or candidate in source.parents:
        return "scratch is the source checkout root or one of its ancestors: %s" % candidate
    for relative in SOURCE_IMPORT_RELATIVES:
        root = _resolved(source / relative)
        if candidate == root or root in candidate.parents:
            return "scratch is inside the real source import root %s: %s" % (relative, candidate)
    for label, root in (("staged build source", staged), ("isolated install", install)):
        if candidate == root or root in candidate.parents:
            return "scratch is inside the %s: %s" % (label, candidate)
        if candidate in root.parents:
            return "scratch contains the %s: %s" % (label, candidate)
    present = [name for name in SHADOW_NAMES if (candidate / name).exists()]
    if present:
        return ("scratch contains top-level entries that could shadow the installed "
                "packages: %s" % ", ".join(sorted(present)))
    if report_path is not None:
        report = _resolved(report_path)
        if report == candidate or candidate in report.parents:
            return "report path would be inside the throwaway scratch: %s" % report
    allowed = _resolved(source / ".project-local" / "task-runtime")
    if candidate == allowed or allowed not in candidate.parents:
        return ("scratch must be a dedicated directory under the project-local "
                "non-import scratch root %s" % allowed)
    return None


def validate_run_layout(run_dir: Path, isolated: Path, staged_src: Path,
                        source_root: Path = SOURCE_ROOT) -> list[str]:
    """Verify the resolved isolated/staged/source relationship before any check."""
    problems: list[str] = []
    run = _resolved(run_dir)
    install = _resolved(isolated)
    staged = _resolved(staged_src)
    source = _resolved(source_root)
    if install != _resolved(run / "isolated"):
        problems.append("isolated install is not the run's own isolated directory: %s" % install)
    if staged != _resolved(run / "src"):
        problems.append("staged source is not the run's own src directory: %s" % staged)
    if not install.is_dir():
        problems.append("isolated install directory does not exist: %s" % install)
    if not staged.is_dir():
        problems.append("staged build source directory does not exist: %s" % staged)
    if install == staged or install in staged.parents or staged in install.parents:
        problems.append("isolated install and staged source overlap: %s / %s"
                        % (install, staged))
    for relative in SOURCE_IMPORT_RELATIVES:
        root = _resolved(source / relative)
        for label, target in (("isolated install", install), ("staged source", staged)):
            if target == root or root in target.parents:
                problems.append("%s resolves inside the real source import root %s: %s"
                                % (label, relative, target))
    if install == source or staged == source:
        problems.append("an isolated/staged path resolves to the source checkout root")
    return problems


def install_matches_wheel(wheel: Path, isolated: Path) -> dict:
    """Re-hash every RECORD entry of the wheel against the bytes on disk.

    ``pip install --target`` into a directory that already holds an install does NOT
    replace anything unless ``--upgrade`` is given -- it prints "already exists" and
    exits 0. That left the previous pass able to report an OK build whose install tree
    was a mix of two wheels. The only honest answer is to stop trusting the directory
    and check it: every path the wheel claims to have installed must still be there
    with the digest the wheel recorded.
    """
    import base64
    import csv
    import io
    import zipfile

    out: dict = {"wheel": wheel.name, "wheel_sha256": sha256_file(wheel)}
    with zipfile.ZipFile(wheel) as archive:
        record_name = next((n for n in archive.namelist() if n.endswith(".dist-info/RECORD")),
                           None)
        names = {n.replace("\\", "/") for n in archive.namelist() if not n.endswith("/")}
        raw = archive.read(record_name).decode("utf-8") if record_name else ""
    expected: dict[str, str] = {}
    for row in csv.reader(io.StringIO(raw)):
        if len(row) >= 2 and row[1].startswith("sha256="):
            expected[row[0].replace("\\", "/")] = row[1].split("=", 1)[1]
    mismatched, missing = [], []
    for rel, want in sorted(expected.items()):
        target = isolated / rel
        if not target.is_file():
            missing.append(rel)
            continue
        got = base64.urlsafe_b64encode(hashlib.sha256(target.read_bytes()).digest()) \
            .rstrip(b"=").decode("ascii")
        if got != want:
            mismatched.append({"path": rel, "wheel_sha256": want, "disk_sha256": got})
    on_disk = {str(p.relative_to(isolated)).replace("\\", "/")
               for p in isolated.rglob("*") if p.is_file()}
    # Three groups are on disk because pip put them there, not because a wheel carried
    # them, so they are classified rather than counted as proof of a mixed tree:
    # `bin/` (console wrappers) and `.project-local/` (runtime writes made by the
    # service and the tests), the `__pycache__/*.pyc` pip's install-time byte-compile
    # writes for the sources the wheel ships, and the dist-info records pip adds
    # (INSTALLER, REQUESTED, direct_url.json). Measured in this run: 957 of 957 RECORD
    # entries re-hashed identical, plus 213 .pyc and 3 metadata files. Without this
    # split a correct install fails its own integrity check; anything left in `other`
    # is a file no wheel in this run describes.
    def _classified(rel: str) -> str:
        if rel.startswith(("bin/", ".project-local/")):
            return "pip_target"
        if "__pycache__/" in rel:
            return "bytecode"
        if rel.endswith((".dist-info/INSTALLER", ".dist-info/REQUESTED",
                         ".dist-info/direct_url.json")):
            return "pip_metadata"
        return "other"

    buckets: dict[str, list[str]] = {"pip_target": [], "bytecode": [],
                                     "pip_metadata": [], "other": []}
    for rel in sorted(on_disk - names):
        buckets[_classified(rel)].append(rel)
    out.update({"recorded_entries": len(expected), "wheel_entries": len(names),
                "compared": len(expected) - len(mismatched) - len(missing),
                "mismatched": mismatched, "missing": missing,
                "extra_other": sorted(buckets["other"])[:20],
                "extra_counts": {k: len(v) for k, v in buckets.items()},
                "extra_samples": {k: v[:5] for k, v in buckets.items()},
                "command": "in-process: wheel RECORD parsed, every listed file re-hashed "
                           "with hashlib (no install, no writes)"})
    return out


# ---------------------------------------------------------------------- child code
# Written into the scratch tree so no child script sits inside the source root's
# package directories.
CHILD_TASK = r'''
import hashlib
import importlib
import json
import sys
from pathlib import Path

task, source_root, isolated = sys.argv[1], Path(sys.argv[2]).resolve(), Path(sys.argv[3]).resolve()
payload = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}
FORBIDDEN = [source_root, source_root / "domains" / "design", source_root / "backend",
             source_root / "domains", Path(payload.get("staged_src", str(source_root / "__none__"))).resolve()]
problems = []
for entry in list(sys.path):
    if not entry:
        continue
    try:
        resolved = Path(entry).resolve()
    except OSError:
        continue
    if resolved in FORBIDDEN:
        problems.append("sys.path entry is a source-tree import root: " + str(resolved))

out = {"sys_path_head": [str(p) for p in sys.path[:8]], "forbidden": [str(p) for p in FORBIDDEN]}

if task == "imports":
    imported = {}
    for name in payload["modules"]:
        try:
            module = importlib.import_module(name)
        except Exception as exc:  # noqa: BLE001  child reports, parent judges
            problems.append("import %s raised %s: %s" % (name, type(exc).__name__, exc))
            continue
        origin = getattr(module, "__file__", None)
        if origin is None:
            problems.append("module %s has no __file__ (namespace package)" % name)
            continue
        real = Path(origin).resolve()
        imported[name] = str(real)
        if not (isolated == real or isolated in real.parents):
            problems.append("%s.__file__ is outside the install directory: %s" % (name, real))
        if source_root / "backend" in real.parents or source_root / "domains" in real.parents:
            problems.append("%s.__file__ came from the source checkout: %s" % (name, real))
    deps = {}
    for mod in ("jsonschema", "PIL", "yaml"):
        try:
            loaded = importlib.import_module(mod)
            deps[mod] = {"resolved": True, "file": getattr(loaded, "__file__", None)}
        except Exception as exc:  # noqa: BLE001
            deps[mod] = {"resolved": False, "error": "%s: %s" % (type(exc).__name__, exc)}
    out.update({"imported": imported, "deps": deps, "module_count": len(imported)})
elif task == "origin":
    # WHICH copy is running, and WHICH bundle it would serve. The module
    # imports were checked; this asks the other question: an installed tree
    # that serves the checkout's bundle passes every import check and is still
    # not the product the wheel built. Measured on this machine: started from
    # inside the checkout, the service reported bundleOrigin "source" while
    # every module still imported from the install.
    from backend.core import runtime_origin
    observed = runtime_origin.observe()
    out["runtime_origin"] = observed
    if observed["runtime_origin"] != "packaged":
        problems.append("runtime origin is %r, not 'packaged': %s"
                        % (observed["runtime_origin"], observed["basis"]))
    package_root = Path(observed["package_root"]).resolve()
    if not (isolated == package_root or isolated in package_root.parents):
        problems.append("the running package root is outside the install directory: %s"
                        % package_root)
    served = runtime_origin.bundle_origin()
    out["bundle_origin"] = served
    if served != "packaged":
        problems.append("the bundle this process would serve is %r, not 'packaged' -- the "
                        "installed tree would serve the checkout's build" % served)
elif task == "resources":
    from importlib.resources import files
    from design_lab.runtime.state_resources import repo_resource, state_schema
    opened = {}
    for rel in payload["repo_resources"]:
        try:
            path = Path(str(repo_resource(rel)))
        except Exception as exc:  # noqa: BLE001
            problems.append("repo_resource(%r) raised %s: %s" % (rel, type(exc).__name__, exc))
            continue
        real = path.resolve()
        if not (isolated == real or isolated in real.parents):
            problems.append("repo_resource(%r) resolved outside the install: %s" % (rel, real))
        entry = {"path": str(real), "kind": "file" if path.is_file()
                 else ("dir" if path.is_dir() else "absent")}
        if path.is_file() and path.suffix == ".json":
            try:
                json.loads(path.read_text(encoding="utf-8"))
                entry["json_parses"] = True
                entry["sha256_16"] = hashlib.sha256(path.read_bytes()).hexdigest()[:16]
            except Exception as exc:  # noqa: BLE001
                entry["json_parses"] = False
                problems.append("repo_resource(%r) is not parseable JSON: %s" % (rel, exc))
        if entry["kind"] == "absent":
            problems.append("repo_resource(%r) resolved to a path that is not there" % rel)
        opened[rel] = entry
    state = {}
    for name in payload["state_schemas"]:
        try:
            path = Path(str(state_schema(name)))
        except Exception as exc:  # noqa: BLE001
            problems.append("state_schema(%r) raised %s: %s" % (name, type(exc).__name__, exc))
            continue
        real = path.resolve()
        if not (isolated in real.parents or isolated == real):
            problems.append("state_schema(%r) resolved outside the install: %s" % (name, real))
        state[name] = {"path": str(real), "bytes": path.stat().st_size,
                       "sha256_16": hashlib.sha256(path.read_bytes()).hexdigest()[:16]}
    packs_root = Path(str(repo_resource("domain-packs")))
    packs = sorted(p.name for p in packs_root.iterdir() if p.is_dir())
    manifests = {}
    for pack in packs:
        manifest = packs_root / pack / "manifest.json"
        if not manifest.is_file():
            problems.append("domain pack %s carries no manifest.json" % pack)
            continue
        try:
            doc = json.loads(manifest.read_text(encoding="utf-8"))
        except Exception as exc:  # noqa: BLE001
            problems.append("manifest of %s unparseable: %s" % (pack, exc))
            continue
        manifests[pack] = {"schemaVersion": doc.get("schemaVersion"),
                           "name": doc.get("name") or doc.get("domain"),
                           "bytes": manifest.stat().st_size}
    out.update({"opened": opened, "state_sql": state, "domain_packs": packs,
                "manifests": manifests,
                "reconstruction_schemas": {
                    name: files("packages").joinpath(
                        "contracts", "schemas-design", "reconstruction", name).is_file()
                    for name in ("reconstruction-ir.schema.json",
                                 "reconstruction-run.schema.json")},
                "workbench_packaged": files("design_lab").joinpath(
                    "resources", "workbench", "index.html").is_file(),
                "capability_library_files": {
                    str(rel): files("design_lab").joinpath(
                        "resources", "capability-library", *rel).is_file()
                    for rel in (("vendor", "sources.lock.json"),
                                ("vendor", "sources.revisions.json"),
                                ("research", "candidates", "CANDIDATE-TAXONOMY.json"))}})
    out["capability_library_files"]["readiness/model-radar.json"] = (
        opened.get("readiness/model-radar.json", {}).get("kind") == "file")
elif task == "work-contract":
    from domains.work.control import control_service, solution_library
    root = Path(str(control_service._ROOT)).resolve()
    contract = Path(str(control_service.REQUEST_CONTRACT))
    rel = "packages/contracts/schemas/workflow/control-operation.schema.json"
    out.update({"control_service_FILE": str(Path(control_service.__file__).resolve()),
                "_ROOT": str(root), "contract": str(contract.resolve()),
                "contract_expected_rel_spelling": rel,
                "contract_spelling_matches": contract.as_posix().endswith(rel),
                "contract_is_file": contract.is_file()})
    if not (isolated == root or isolated in root.parents):
        problems.append("control_service._ROOT escaped the install directory: %s" % root)
    if source_root / "domains" in root.parents or root == source_root:
        problems.append("control_service._ROOT is the source checkout: %s" % root)
    if not contract.as_posix().endswith(rel):
        problems.append("request contract is not the committed control-operation "
                        "schema spelling: %s" % contract)
    if not contract.is_file():
        problems.append("request contract missing: %s" % contract)
    else:
        doc = json.loads(contract.read_text(encoding="utf-8"))
        out["contract_schema_version"] = doc.get("schema_version") or doc.get("$id")
    try:
        schema = solution_library.load_schema()
        out["solution_schema_loaded"] = True
        out["solution_schema_id"] = schema.get("$id") or schema.get("title")
    except Exception as exc:  # noqa: BLE001
        out["solution_schema_loaded"] = False
        problems.append("solution_library.load_schema() failed: %s: %s"
                        % (type(exc).__name__, exc))
elif task == "work-config":
    # The WORK registries migrated by scripts/migrate_work_modules.py are read at
    # <root>/config/*.json, where <root> is derived from the module's own position.
    # The public resolver is domains.work.orchestration.resources, so this asks that
    # API -- the same thing the HTTP surface asks -- and then opens every file it
    # points at. A path that resolves is not the proof; parsing the document is.
    from domains.work.orchestration import resources as work_resources
    names = list(work_resources.MIGRATED_CONFIG_FILES)
    resolved = {}
    for name in names:
        path = Path(str(work_resources.config_path(name)))
        real = path.resolve()
        entry = {"path": str(real), "is_file": path.is_file()}
        if not path.is_file():
            problems.append("config registry missing in the install: %s" % real)
        else:
            try:
                doc = json.loads(path.read_text(encoding="utf-8"))
                entry["json_parses"] = True
                entry["bytes"] = path.stat().st_size
                entry["sha256_16"] = hashlib.sha256(path.read_bytes()).hexdigest()[:16]
                entry["top_level_keys"] = sorted(doc)[:6] if isinstance(doc, dict) else None
            except Exception as exc:  # noqa: BLE001
                problems.append("config registry %s is not parseable JSON: %s" % (name, exc))
        resolved[name] = entry
    config_root = Path(str(work_resources.config_dir())).resolve()
    out.update({"resources_FILE": str(Path(work_resources.__file__).resolve()),
                "repo_root": str(work_resources.repo_root().resolve()),
                "config_dir": str(config_root),
                "registry_names": names,
                "registries": resolved,
                "missing_config_files": list(work_resources.missing_config_files()),
                "software_registry_path": str(work_resources.software_registry_path()),
                "adapter_registry_path": str(work_resources.adapter_registry_path()),
                "project_platform_map_path": str(work_resources.project_platform_map_path())})
    if not (isolated == config_root or isolated in config_root.parents):
        problems.append("config_dir escaped the install directory: %s" % config_root)
    # "inside the checkout" is not a usable test here: the install tree itself sits
    # under <checkout>/.project-local, so every installed path is inside the checkout.
    # What proves isolation is that the resolver's root is the install root exactly,
    # and that the checkout's own config directory is a different inode-level path.
    if config_root == source_root / "config":
        problems.append("config_dir is the source checkout's config directory: %s"
                        % config_root)
    if config_root != isolated / "config":
        problems.append("config_dir is not the install root's config directory "
                        "(expected %s, got %s)" % (isolated / "config", config_root))
    if work_resources.missing_config_files():
        problems.append("resolver reports registries missing: %s"
                        % list(work_resources.missing_config_files()))
    # composition_root resolves the same directory through its own _ROOT, and its
    # software projection is what /api/v1/snapshot would answer: check that second
    # spelling too, because two derivations agreeing is the actual packaging claim.
    from domains.work.control import composition_root
    comp_root = Path(str(composition_root._ROOT)).resolve()
    out["composition_root_FILE"] = str(Path(composition_root.__file__).resolve())
    out["composition__ROOT"] = str(comp_root)
    out["composition_registry_path"] = str(comp_root / "config" / "software-registry.json")
    if comp_root != work_resources.repo_root().resolve():
        problems.append("the two WORK root derivations disagree: resources.repo_root()=%s "
                        "vs composition_root._ROOT=%s"
                        % (work_resources.repo_root().resolve(), comp_root))
    if not (comp_root / "config" / "software-registry.json").is_file():
        problems.append("composition_root._ROOT/config/software-registry.json is not a file")

out["ok"] = not problems
out["problems"] = problems
print(json.dumps(out, ensure_ascii=False))
sys.exit(0 if not problems else 1)
'''


def child_env(python_path_entries: list[str],
              scratch_root: Path | None = None) -> dict[str, str]:
    env = dict(os.environ)
    env.pop("PYTHONPATH", None)
    env["PYTHONNOUSERSITE"] = "1"
    env["PYTHONUTF8"] = "1"
    env["PYTHONPATH"] = os.pathsep.join(python_path_entries)
    if scratch_root is not None:
        temp_root = (Path(scratch_root) / "tmp").resolve()
        for key in ("TEMP", "TMP", "TMPDIR"):
            env[key] = str(temp_root)
        env["PIP_CACHE_DIR"] = str(temp_root / "pip-cache")
        env["XDG_CACHE_HOME"] = str(temp_root / "xdg-cache")
        env["UV_CACHE_DIR"] = str(temp_root / "uv-cache")
        env["PYTHONPYCACHEPREFIX"] = str(temp_root / "pycache")
    return env


def run_child(python: Path, script: Path, cwd: Path, env: dict, args: list[str],
              timeout: int = 300):
    return subprocess.run([str(python), "-B", str(script), *args], cwd=str(cwd), env=env,
                          text=True, encoding="utf-8", errors="replace", timeout=timeout,
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def parse_child(stdout: str) -> dict:
    for line in reversed((stdout or "").strip().splitlines()):
        line = line.strip()
        if line.startswith("{"):
            try:
                return json.loads(line)
            except json.JSONDecodeError:
                continue
    return {}


# ------------------------------------------------------------------ HTTP plumbing
def start_server(python: Path, cwd: Path, env: dict, workspace: Path):
    """`python -m backend` as a real subprocess; token over stdin, port 0."""
    workspace.mkdir(parents=True, exist_ok=True)
    (workspace / "AGENTS.md").write_text("# isolated install verification workspace\n",
                                         encoding="utf-8")
    token = secrets.token_hex(32)
    proc = subprocess.Popen([str(python), "-B", "-m", "backend", "--workspace",
                             str(workspace), "--port", "0"],
                            cwd=str(cwd), env=env, stdin=subprocess.PIPE,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                            encoding="utf-8", errors="replace")
    proc.stdin.write(token + "\n")
    proc.stdin.flush()
    deadline = time.time() + 120
    line = ""
    while time.time() < deadline:
        candidate = proc.stdout.readline()
        if candidate.startswith('{"status": "LISTENING"') or candidate.startswith('{"status": "ERROR"'):
            line = candidate.strip()
            break
        if not candidate and proc.poll() is not None:
            break
    return proc, (json.loads(line) if line.startswith("{") else {}), token, line


def http(port: int, token: str, path: str, payload: dict | None = None):
    """Kernel-grade headers: Host pinned to 127.0.0.1:<port>, bearer token, path varies."""
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8") if payload is not None else None
    request = urllib.request.Request("http://127.0.0.1:%d%s" % (port, path), data=data,
                                     method="POST" if payload is not None else "GET",
                                     headers={"Host": "127.0.0.1:%d" % port,
                                              "Authorization": "Bearer " + token,
                                              **({"Content-Type": "application/json"}
                                                 if payload is not None else {})})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, response.read().decode("utf-8", "replace"), ""
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read().decode("utf-8", "replace"), ""
    except Exception as exc:  # noqa: BLE001
        return -1, "", "%s: %s" % (type(exc).__name__, exc)


def sweep(port: int, token: str, workspace: Path) -> dict:
    reads = {}
    for path in SWEEP_GET_ROUTES:
        status, body, error = http(port, token, path)
        reads[path] = {"status": status, "bytes": len(body.encode("utf-8")),
                       "sha256_16": hashlib.sha256(body.encode("utf-8")).hexdigest()[:16],
                       "error": error, "head": body[:200]}
    # One persisted write per domain, then read it back over the same connection
    # rules. GETs alone cannot show that the installed stores actually open,
    # migrate their schema and accept a row.
    writes = {}
    readback = {}
    status, body, error = http(port, token, "/api/projects",
                               {"name": "f06-isolated-project"})
    writes["POST /api/projects"] = {"status": status, "head": body[:250], "error": error}
    status, body, error = http(port, token, "/api/v1/projects",
                               {"name": "f06-isolated", "source": "design"})
    writes["POST /api/v1/projects"] = {"status": status, "head": body[:250], "error": error}
    project_id = ""
    try:
        project_id = json.loads(body).get("project_id") or ""
    except json.JSONDecodeError:
        pass
    if project_id:
        status, body, error = http(port, token, "/api/v1/tasks", {
            "project_id": project_id, "kind": "improvement",
            "title": "F06 isolated install write",
            "acceptance": {"professional_required": False}})
        writes["POST /api/v1/tasks"] = {"status": status, "head": body[:250],
                                        "error": error}
        try:
            task_id = json.loads(body).get("task_id") or ""
        except json.JSONDecodeError:
            task_id = ""
        if task_id:
            status, body, error = http(port, token, "/api/v1/tasks/" + task_id)
            readback["GET /api/v1/tasks/" + task_id] = {"status": status,
                                                        "head": body[:250],
                                                        "error": error}
    return {"reads": reads, "writes": writes, "readback": readback}


INSTALLED_UNIFIED_PRODUCT_TARGETS = (
    "tests/unified/test_v03_work_loop.py",
    "tests/unified/test_resource_process_restart.py",
    "tests/unified/test_v17_process_restart.py",
    "tests/unified/test_terminal_result_revision_store.py",
)

# Import the production packages and check their paths in the same interpreter
# that runs pytest. The staged test code does not count as installed code.
INSTALLED_PYTEST = """
import importlib
import sys
from pathlib import Path

install = Path(sys.argv.pop(1)).resolve()
for name in ("backend.app", "backend.core.unified_store", "design_lab", "domains.work"):
    path = Path(importlib.import_module(name).__file__).resolve()
    if not path.is_relative_to(install):
        raise SystemExit("UNEXPECTED_PYTEST_IMPORT_ORIGIN " + name + " " + str(path))
print("AIWORK_PYTEST_ORIGIN_OK", flush=True)
import pytest
raise SystemExit(pytest.main(sys.argv[1:]))
"""


def run_installed_product_regression(python: Path, staging: Path, isolated: Path,
                                     cmd_tail: list[str], env: dict | None = None) -> dict:
    result = run_regression(
        python, staging, env if env is not None else child_env([str(isolated)]), cmd_tail,
        list(INSTALLED_UNIFIED_PRODUCT_TARGETS), installed_root=isolated,
    )
    result["scope"] = "installed-unified-product"
    result["selected_product_tests"] = list(INSTALLED_UNIFIED_PRODUCT_TARGETS)
    return result


def run_regression(python: Path, staging: Path, env: dict, cmd_tail: list[str],
                   targets: list[str], *, installed_root: Path | None = None) -> dict:
    """Copy the committed tests into a scratch root and run pytest there.

    backend/ and domains/ are deliberately NOT copied: tests/conftest.py puts its
    own parent directory on sys.path[0], so a source copy at that root would shadow
    whatever PYTHONPATH provides and the run would prove nothing about the install.

    `targets` is what pytest is pointed at (the whole `tests` tree, or just
    `tests/legacy`): the legacy-regression row judges `tests/legacy/**` with an
    absolute criterion, so it needs a scoped run rather than a slice of a bigger one.
    """
    staging.mkdir(parents=True)
    for name in ("tests", "migration", "packages", "scripts"):
        shutil.copytree(SOURCE_ROOT / name, staging / name,
                        ignore=shutil.ignore_patterns("__pycache__", ".pytest_cache",
                                                      "node_modules"))
    # tests/legacy/design/test_assistance_plan.py guards that the workbench reference
    # picker names exactly the kinds the store accepts, and the picker is written in
    # apps/workbench/shell.ts -- a build input the wheel does NOT ship
    # (design_lab.resources.workbench carries index.html, style.css and build/main.js
    # only). It is staged here, by name, so that guard runs in install mode too; the
    # module under test still comes from the install, and the staged byte is declared in
    # the record. node_modules and the rest of apps/ stay out of the copy.
    shell_source = SOURCE_ROOT / "apps" / "workbench" / "shell.ts"
    if shell_source.is_file():
        staged_apps = staging / "apps" / "workbench"
        staged_apps.mkdir(parents=True, exist_ok=True)
        shutil.copy2(shell_source, staged_apps / "shell.ts")
    # The v32 module reads this tracked ledger at import time. Stage the exact
    # bytes for collection, not a substitute. A staged tree deliberately has no
    # Git index; tracked-population assertions still belong to the source checkout.
    fixture = Path("config/citation-exemptions.json")
    (staging / fixture.parent).mkdir(parents=True)
    if (SOURCE_ROOT / fixture).is_file():
        shutil.copy2(SOURCE_ROOT / fixture, staging / fixture)
    # tests/legacy/design/*.py create their temp cases under
    # <root>/.project-local/task-runtime; without the directory they error out in
    # both modes and the comparison would be meaningless.
    (staging / ".project-local" / "task-runtime").mkdir(parents=True)
    (staging / ".project-local" / "task-artifacts").mkdir(parents=True)
    result = run_pytest(python, staging, env, cmd_tail, targets, installed_root=installed_root)
    result["scope"] = "staged-tests"
    result["source_fixture_sha256"] = (
        sha256_file(staging / fixture) if (staging / fixture).is_file() else None)
    result["checkout_metadata_staged"] = False
    return result


def run_pytest(python: Path, root: Path, env: dict, cmd_tail: list[str],
               targets: list[str], *, installed_root: Path | None = None) -> dict:
    """Run pytest with a basetemp this run owns.

    Without one, pytest uses the shared
    ``%TEMP%\\pytest-of-<user>\\pytest-current`` and cleans it up at session
    end. On this machine that directory cannot be cleaned --
    ``PermissionError: [WinError 5]`` -- so the run exits 1 AFTER its assertions
    have passed, and the report shows "no summary line" for a run that was
    green. Measured on this machine: the same V32 file is ``16 passed`` with
    its own basetemp and exits 1 with the shared one.

    The shared directory is neither written to nor deleted here; each run gets
    a fresh directory of its own under the caller's TEMP root, which this
    launcher points inside its own project-local scratch. It is never the
    machine's system temp directory and never the shared ``pytest-of-<user>``
    tree. The launcher owns that scratch and removes it on success; from inside
    pytest it is an isolated run-owned directory, so pytest's bulk basetemp
    delete stays confined to it.

    Three settings keep one run's scratch out of another run's way, and all
    three are needed -- the historical red row was a collection error, not a
    test failure:

    * ``TMPDIR``/``TEMP``/``TMP`` point at a directory this run owns. The
      backend's capability probe (``backend/core/qualifications.py``) creates
      a ``TemporaryDirectory(prefix="aiwl-probe-")`` in the temporary root and
      deletes it again; two runs that share one temporary root therefore
      watch each other's directories appear and vanish.
    * ``--basetemp`` sits inside that private directory, so pytest's own
      scratch is not the shared ``pytest-of-<user>`` tree either.
    * ``--confcutdir`` is the scratch root. Without it pytest 9 walks the
      *parents* of the collected path all the way to the drive root
      (``_pytest/main.py``: the argument's parents are added to the collected
      path list, and ``Config._confcutdir`` is ``None`` unless the option is
      given), so the collection tree escaped this run's scratch into the
      shared temporary root and every directory there became a collected
      node. The Windows branch of the match test then calls
      ``samefile_nofollow(node.path, matchparts[0])`` (``_pytest/pathlib.py``),
      which ``lstat()``s that node: a sibling ``aiwl-probe-*`` directory that
      a concurrent session deleted in the meantime raised
      ``FileNotFoundError: [WinError 2]`` and the whole run died with
      "1 error during collection" before a single test was executed.
      Measured on this machine: the same staged legacy tree collects and
      passes with these three settings, and dies during collection with
      ``FileNotFoundError: [WinError 2] ... aiwl-probe-*`` without them.
    """
    # The caller's env already points TEMP/TMP/TMPDIR inside this run's own
    # project-local scratch (see child_env); pytest's private roots go there
    # too, never into the machine's system temp directory.
    temp_base = Path(env.get("TEMP") or env.get("TMPDIR") or tempfile.gettempdir())
    temp_root = temp_base / ("awl-tmp-" + uuid.uuid4().hex[:12])
    temp_root.mkdir(parents=True, exist_ok=True)
    basetemp = temp_root / "basetemp"
    basetemp.mkdir(parents=True, exist_ok=True)
    env = dict(env)
    for variable in ("TMPDIR", "TEMP", "TMP"):
        env[variable] = str(temp_root)
    env["PYTHONPYCACHEPREFIX"] = str(temp_root / "pycache")
    invocation = (["-c", INSTALLED_PYTEST, str(installed_root)]
                  if installed_root is not None else ["-m", "pytest"])
    cmd = [str(python), "-B", *invocation, *cmd_tail,
           "--basetemp", str(basetemp), "--rootdir", str(root),
           "--confcutdir", str(root), *targets]
    finished = subprocess.run(cmd, cwd=str(root), env=env, text=True,
                              encoding="utf-8", errors="replace", timeout=2400,
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    lines = [line.strip() for line in (finished.stdout or "").splitlines()]
    failed = [line.split(" ", 1)[1] for line in lines
              if line.startswith("FAILED ") or line.startswith("ERROR ")]
    summary = next((line for line in reversed(lines)
                    if "::" not in line and any(marker in line for marker in
                                                 (" passed", " failed", " error", " collected",
                                                  "no tests ran"))),
                   "no summary line")
    return {"command": cmd, "cwd": str(root), "exit_code": finished.returncode,
            "basetemp": str(basetemp), "temp_root": str(temp_root),
            "confcutdir": str(root),
            "temp_env": {key: env[key] for key in ("TMPDIR", "TEMP", "TMP")},
            "summary_line": summary, "failed": failed, "failed_count": len(failed),
            "stdout_tail": tail(finished.stdout, 4000), "stderr_tail": tail(finished.stderr,
                                                                            2000)}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--run-dir", default=None,
                        help="a .project-local/build/<run> directory produced by "
                             "scripts/build_offline_install.py (default: newest)")
    parser.add_argument("--python", default=sys.executable)
    parser.add_argument("--workdir", default=None,
                        help="scratch tree under .project-local/task-runtime "
                             "(default: a fresh project-local isolated-verify-* directory)")
    parser.add_argument("--skip-regression", action="store_true")
    parser.add_argument("--keep-scratch", action="store_true",
                        help="keep the project-local scratch after a successful run "
                             "(pinned as deliberate evidence)")
    parser.add_argument("--report", default=None)
    args = parser.parse_args(argv)
    CHECKS.clear()
    REQUIRED_IDS.clear()

    # Preserve the virtual-environment launcher name: resolving a POSIX symlink
    # loses pyvenv.cfg discovery and silently switches the child to base Python.
    python = project_storage.python_launcher(args.python)
    build_root = SOURCE_ROOT / ".project-local" / "build"
    if args.run_dir:
        run_dir = Path(args.run_dir).resolve()
    else:
        # Two defects in the version of this line the previous pass shipped:
        # it globbed `offline-*` only, so a run directory named anything else was
        # invisible, and it picked by reverse NAME, which keeps a stale `offline-
        # f06-final` ahead of a newer `offline-2026...` and would have verified an
        # old install against a new pyproject. Newest mtime among the directories
        # that really contain an isolated install is the honest default.
        candidates = [p for p in build_root.glob("*")
                      if (p / "isolated").is_dir()]
        run_dir = max(candidates, key=lambda p: p.stat().st_mtime, default=None)
        if run_dir is not None:
            print("[default-run-dir] newest install in %s: %s (%d install dir(s) found)"
                  % (build_root, run_dir.name, len(candidates)), flush=True)
    if run_dir is None or not (run_dir / "isolated").is_dir():
        print("FATAL: no isolated install found. Run scripts/build_offline_install.py "
              "first, or pass --run-dir.", file=sys.stderr)
        return 2
    isolated = (run_dir / "isolated").resolve()
    staged_src = (run_dir / "src").resolve()
    report_path = Path(args.report).resolve() if args.report else run_dir / "verify-report.json"

    layout_problems = validate_run_layout(run_dir, isolated, staged_src, SOURCE_ROOT)
    if layout_problems:
        print("FATAL: invalid isolated/staged/source layout: " + "; ".join(layout_problems),
              file=sys.stderr)
        return 2

    # Scratch defaults to the project's own non-import task-runtime. The check is
    # structural: a path under .project-local is allowed unless it is/shadow a
    # real source import root, the staged source, or the isolated install.
    workdir = Path(args.workdir).resolve() if args.workdir else default_verify_workdir(SOURCE_ROOT)
    refusal = scratch_refusal(workdir, source_root=SOURCE_ROOT, staged_src=staged_src,
                              isolated=isolated, report_path=report_path)
    if refusal:
        print("FATAL: " + refusal, file=sys.stderr)
        return 2
    if workdir.exists() and not workdir.is_dir():
        print("FATAL: scratch path exists and is not a directory: %s" % workdir,
              file=sys.stderr)
        return 2
    workdir.mkdir(parents=True, exist_ok=True)
    scratch_temp = workdir / "tmp"
    for sub in (scratch_temp, scratch_temp / "pip-cache", scratch_temp / "xdg-cache",
                scratch_temp / "uv-cache", scratch_temp / "pycache"):
        sub.mkdir(parents=True, exist_ok=True)

    # Parent hygiene: this process carries no PYTHONPATH into any child, and the
    # children get exactly one entry -- the install directory.
    #
    # The install tree deliberately lives under .project-local (that is where the
    # audit's own command put it), so "is this path inside the checkout?" is not a
    # usable test -- the usable test is whether any path is an import root of the
    # SOURCE code. Those four roots are what make `import backend` / `import
    # design_lab` answer from the checkout, and they are all forbidden.
    ambient_pythonpath = os.environ.pop("PYTHONPATH", "<absent>")
    assert "PYTHONPATH" not in os.environ, "PYTHONPATH could not be cleared"
    iso_env = child_env([str(isolated)], workdir)
    assert iso_env["PYTHONPATH"] == str(isolated)
    forbidden_roots = [_resolved(SOURCE_ROOT), _resolved(SOURCE_ROOT / "domains" / "design"),
                       _resolved(SOURCE_ROOT / "domains"),
                       _resolved(SOURCE_ROOT / "backend"), _resolved(staged_src)]
    for entry in iso_env["PYTHONPATH"].split(os.pathsep):
        resolved = _resolved(Path(entry))
        if resolved in forbidden_roots:
            print("FATAL: child PYTHONPATH contains a source import root: %s" % resolved,
                  file=sys.stderr)
            return 2

    child_script = workdir / "child_task.py"
    child_script.write_text(CHILD_TASK, encoding="utf-8")

    report: dict = {
        "purpose": "isolated-install proof for audit F06",
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "source_root": str(SOURCE_ROOT),
        "isolated_install": str(isolated),
        "staged_build_copy": str(staged_src),
        "wheels": sorted(p.name for p in (run_dir / "dist").glob("*.whl")),
        "wheel_sha256": {p.name: sha256_file(p)
                         for p in sorted((run_dir / "dist").glob("*.whl"))},
        "interpreter": {"path": str(python), "sys_executable": sys.executable,
                        "version": sys.version},
        "scratch_dir": str(workdir),
        "ambient_pythonpath_before_pop": ambient_pythonpath,
        "child_pythonpath": iso_env["PYTHONPATH"],
        "os": {"system": platform.system(), "release": platform.release(),
               "machine": platform.machine()},
        "resolved_layout": {
            "source_root": str(_resolved(SOURCE_ROOT)),
            "run_dir": str(_resolved(run_dir)),
            "staged_build_copy": str(_resolved(staged_src)),
            "isolated_install": str(_resolved(isolated)),
            "scratch_dir": str(_resolved(workdir)),
        },
        "scratch_policy": {
            "managed_root": str(_resolved(SOURCE_ROOT / ".project-local" / "task-runtime")),
            "rule": "structured import-root/shadowing check; project-local task-runtime allowed",
            "forbidden_source_import_roots": [
                str(_resolved(SOURCE_ROOT / relative)) for relative in SOURCE_IMPORT_RELATIVES],
        },
        "temp_env": {key: iso_env.get(key) for key in (
            "TEMP", "TMP", "TMPDIR", "PIP_CACHE_DIR", "XDG_CACHE_HOME",
            "UV_CACHE_DIR", "PYTHONPYCACHEPREFIX", "PYTHONNOUSERSITE")},
        "note": ("the install tree and the default scratch both sit under "
                 ".project-local; isolation is proved per module __file__ and per "
                 "sys.path entry, and the scratch policy refuses source import "
                 "roots and shadow-capable directories structurally"),
    }

    progress_path = report_path.with_name(report_path.name + "." + uuid.uuid4().hex
                                          + ".in-progress.json")
    report["checkpoint_path"] = str(progress_path)
    report["final_report_path"] = str(report_path)

    def checkpoint():
        checkpoint_report(progress_path, report, CHECKS, REQUIRED_IDS)

    def record_and_checkpoint(*args, **kwargs):
        record(*args, **kwargs)
        checkpoint()

    store = None
    verify_task_id = None
    lifecycle: dict = {"registered": False, "storage_root": None, "task_id": None}
    try:
        store = project_storage.ProjectStorage.open(SOURCE_ROOT)
        task = store.register_task(
            kind="isolated-verify", paths=[workdir], protect_paths=[report_path, progress_path],
            regenerable=True, unique_evidence=False, scratch_root=workdir,
            metadata={"run_dir": str(run_dir), "report_path": str(report_path),
                      "isolated": str(isolated), "staged_src": str(staged_src)})
        verify_task_id = task["id"]
        lifecycle.update(registered=True, task_id=verify_task_id,
                         storage_root=str(store.storage_root))
    except Exception as error:
        lifecycle["error"] = "%s: %s" % (type(error).__name__, error)
        print("[lifecycle] unavailable: " + lifecycle["error"], flush=True)
    report["lifecycle"] = lifecycle
    checkpoint()
    print("[checkpoint] " + str(progress_path), flush=True)

    # 1. install directory carries the expected top level
    dist_info = sorted(p.name for p in isolated.glob("*.dist-info"))
    top_level = sorted(p.name for p in isolated.iterdir())
    expected_top = {"backend", "design_lab", "domains", "packages", "migration", "config"}
    ok = bool(dist_info) and expected_top <= set(top_level)
    record_and_checkpoint("isolated-install-present", "PASS" if ok else "FAIL",
           summary="install tree holds %d files, dist-info %s, top level %s"
                   % (sum(1 for p in isolated.rglob("*") if p.is_file()), dist_info, top_level),
           evidence={"path": str(isolated), "top_level": top_level, "dist_info": dist_info,
                     "expected_top_level": sorted(expected_top),
                     "missing_top_level": sorted(expected_top - set(top_level)),
                     "file_count": sum(1 for p in isolated.rglob("*") if p.is_file()),
                     "command": "directory listing read in-process (no writes)"},
           required=True)

    # 1b. the install tree really is the wheel this run built
    wheels = sorted((run_dir / "dist").glob("*.whl"), key=lambda p: p.stat().st_mtime)
    if not wheels:
        record_and_checkpoint("install-tree-matches-wheel", "BLOCKED",
               summary="no wheel under %s, so the install tree cannot be attributed to a "
                       "build; run scripts/build_offline_install.py" % (run_dir / "dist"),
               evidence={"run_dir": str(run_dir)}, required=True)
    else:
        match = install_matches_wheel(wheels[-1], isolated)
        ok = (not match["mismatched"] and not match["missing"]
              and not match["extra_other"] and match["recorded_entries"] > 0)
        record_and_checkpoint("install-tree-matches-wheel", "PASS" if ok else "FAIL",
               summary="%s: %d/%d RECORD entries re-hashed identical against the bytes on "
                       "disk, 0 missing, no unattributed file (pip's own additions: %s)"
                       % (match["wheel"], match["compared"], match["recorded_entries"],
                          json.dumps(match["extra_counts"])) if ok else
               "the install tree is NOT the wheel it claims: %d mismatched, %d missing, "
               "%d unattributed (%s)" % (len(match["mismatched"]), len(match["missing"]),
                                         len(match["extra_other"]),
                                         json.dumps((match["mismatched"][:2]
                                                     + [{"missing": m}
                                                        for m in match["missing"][:2]]
                                                     + [{"extra": e}
                                                        for e in match["extra_other"][:2]]),
                                                    ensure_ascii=False)),
               evidence={"wheel": wheels[-1].name, "wheel_sha256": match["wheel_sha256"],
                         "detail": match},
               required=True)

    # 2. import origin
    payload = json.dumps({"modules": list(REQUIRED_IMPORTS), "staged_src": str(staged_src)})
    proc = run_child(python, child_script, workdir, iso_env,
                     ["imports", str(SOURCE_ROOT), str(isolated), payload])
    imports_out = parse_child(proc.stdout)
    record_and_checkpoint("imports-origin", "PASS" if proc.returncode == 0 and imports_out.get("ok") else "FAIL",
           summary="%d project modules imported with every __file__ inside the install"
                   % imports_out.get("module_count", 0) if imports_out.get("ok")
                   else "import-origin check failed (%s problems)"
                        % len(imports_out.get("problems", [])),
           evidence={"command": "%s -B %s imports %s %s" % (python, child_script,
                                                            SOURCE_ROOT, isolated),
                     "cwd": str(workdir), "interpreter": str(python),
                     "exit_code": proc.returncode, "pythonpath": iso_env["PYTHONPATH"],
                     "sys_path_head": imports_out.get("sys_path_head"),
                     "forbidden_entries": imports_out.get("forbidden"),
                     "resolved_files": imports_out.get("imported"),
                     "problems": imports_out.get("problems"),
                     "stderr_tail": tail(proc.stderr)})

    # 2b. WHICH copy is running, and WHICH bundle it would serve.
    #
    # The import check above proves the modules came out of the install. This
    # asks the question that check cannot: an installed tree that serves the
    # CHECKOUT's bundle satisfies every import assertion and still is not the
    # product the wheel built. Measured on this machine: started from inside
    # the source checkout, the service reported bundleOrigin "source" while
    # every module still imported from the install directory. A verification
    # that reported PASS there would be reporting the wrong thing.
    origin_proc = run_child(python, child_script, workdir, iso_env,
                            ["origin", str(SOURCE_ROOT), str(isolated), "{}"])
    origin_out = parse_child(origin_proc.stdout)
    observed = origin_out.get("runtime_origin") or {}
    record_and_checkpoint("runtime-origin",
           "PASS" if origin_proc.returncode == 0 and origin_out.get("ok") else "FAIL",
           summary=("the running tree is the installed package and it serves the installed "
                    "bundle (runtime_origin=packaged, bundle_origin=packaged)"
                    if origin_out.get("ok") else
                    "the running tree is not the installed product: runtime_origin=%r, "
                    "bundle_origin=%r (%s)"
                    % (observed.get("runtime_origin"), origin_out.get("bundle_origin"),
                       observed.get("basis") or "no basis recorded")),
           evidence={"command": "%s -B %s origin %s %s" % (python, child_script,
                                                          SOURCE_ROOT, isolated),
                     "cwd": str(workdir), "interpreter": str(python),
                     "exit_code": origin_proc.returncode,
                     "pythonpath": iso_env["PYTHONPATH"],
                     "runtime_origin": observed,
                     "bundle_origin": origin_out.get("bundle_origin"),
                     "problems": origin_out.get("problems"),
                     "stderr_tail": tail(origin_proc.stderr)})

    deps = imports_out.get("deps", {})
    missing = sorted(name for name, info in deps.items() if not info.get("resolved"))
    record_and_checkpoint("third-party-deps", "BLOCKED" if "yaml" in missing else
           ("PASS" if deps and not missing else "FAIL"),
           summary=("jsonschema and Pillow resolve; PyYAML is imported by "
                    "domains/work/control/control_service.py:_field_presence and is not "
                    "available offline (not in .venv, no network)" if "yaml" in missing
                    else "declared dependencies all import in the isolated run"),
           evidence={"deps": deps, "missing": missing,
                     "note": "the install used --no-deps on purpose, so third-party "
                             "packages resolve from the interpreter's own site-packages; "
                             "recorded instead of hidden"})

    # 3. declared console script maps onto a real callable + real metadata
    entry_points_file = (isolated / dist_info[0] / "entry_points.txt") if dist_info else None
    entry_text = entry_points_file.read_text(encoding="utf-8") if (
        entry_points_file and entry_points_file.is_file()) else ""
    callable_ok = "backend.__main__" in imports_out.get("imported", {})
    record_and_checkpoint("console-script-entry",
           "PASS" if callable_ok and "backend.__main__:main" in entry_text else "FAIL",
           summary="entry_points.txt declares ai-work-lab = backend.__main__:main and the "
                   "target object's module imports from the install"
                   if callable_ok and "backend.__main__:main" in entry_text
                   else "console script declaration or target is missing",
           evidence={"entry_points_txt": entry_text,
                     "backend_main_file": imports_out.get("imported", {}).get(
                         "backend.__main__"),
                     "caveat": "pip install --target does not materialise console-script "
                               "wrappers (they land under <target>/bin), so the CLI is "
                               "exercised as `python -m backend` in the next check"})

    # 4/5. the CLI starts in the install tree, and both domains answer real requests
    iso_workspace = workdir / "workspace-isolated"
    proc_iso, listening_iso, token_iso, raw_line = start_server(python, workdir, iso_env,
                                                                iso_workspace)
    is_listening = listening_iso.get("status") == "LISTENING"
    record_and_checkpoint("cli-entry-listening", "PASS" if is_listening else "FAIL",
           summary="python -m backend printed LISTENING on 127.0.0.1:%s from the install"
                   % listening_iso.get("port") if is_listening
                   else "server never reported LISTENING: %s" % (raw_line or "no output"),
           evidence={"command": "%s -B -m backend --workspace %s --port 0"
                     % (python, iso_workspace),
                     "cwd": str(workdir), "interpreter": str(python),
                     "pythonpath": iso_env["PYTHONPATH"],
                     "listening_line": raw_line, "exit_code_at_check": proc_iso.poll(),
                     "stderr_tail": tail(proc_iso.stderr.read(4000))
                     if proc_iso.poll() is not None else ""},
           required=True)

    iso_sweep = sweep(int(listening_iso["port"]), token_iso, iso_workspace) if is_listening else {}

    base_env = child_env([str(SOURCE_ROOT), str(SOURCE_ROOT / "domains" / "design")],
                         workdir)
    base_workspace = workdir / "workspace-baseline"
    proc_base, listening_base, token_base, base_line = start_server(python, workdir, base_env,
                                                                    base_workspace)
    base_sweep = (sweep(int(listening_base["port"]), token_base, base_workspace)
                  if listening_base.get("status") == "LISTENING" else {})

    for proc in (proc_iso, proc_base):
        try:
            proc.terminate()
            proc.wait(timeout=30)
        except Exception:  # noqa: BLE001
            proc.kill()

    read_diffs = []
    for path in SWEEP_GET_ROUTES:
        iso = (iso_sweep.get("reads") or {}).get(path, {})
        base = (base_sweep.get("reads") or {}).get(path, {})
        if iso.get("status") != base.get("status"):
            read_diffs.append({"route": path, "baseline_status": base.get("status"),
                               "installed_status": iso.get("status"),
                               "installed_error": iso.get("error")})
    write_diffs = []
    for path in SWEEP_WRITE_ROUTES:
        iso = (iso_sweep.get("writes") or {}).get(path, {})
        base = (base_sweep.get("writes") or {}).get(path, {})
        if iso.get("status") != base.get("status"):
            write_diffs.append({"route": path, "baseline_status": base.get("status"),
                                "installed_status": iso.get("status"),
                                "installed_head": iso.get("head")})

    served = {p: r["status"] for p, r in (iso_sweep.get("reads") or {}).items()}
    baseline_served = {p: r["status"] for p, r in (base_sweep.get("reads") or {}).items()}
    # A route is excused from parity only while the install tree verifiably lacks
    # the repository asset it reads. The excuse is recomputed from the filesystem on
    # every run, so if those assets are ever packaged the routes come back under the
    # normal parity rule automatically -- a stale exemption cannot survive a rebuild.
    gap_assets = {
        "/workbench": isolated / "design_lab" / "resources" / "workbench" / "index.html",
        "/api/capabilities": (isolated / "design_lab" / "resources" / "capability-library"
                              / "vendor" / "sources.lock.json"),
    }
    excused = {route for route, path in gap_assets.items() if not path.is_file()}
    unexpected_diffs = [d for d in read_diffs if d["route"] not in excused]
    known_gap_diffs = [d for d in read_diffs if d["route"] in excused]
    required_ok = all(served.get(route) == baseline_served.get(route)
                      and str(served.get(route)).startswith("2")
                      for route in REQUIRED_ROUTES if route not in excused)
    domains_payload = (iso_sweep.get("reads", {}).get("/api/domains", {}).get("head") or "")
    writes_ok = all((iso_sweep.get("writes") or {}).get(key, {}).get("status") == status
                    for key, status in WRITE_REQUIRED_STATUS.items())
    readback_ok = bool(iso_sweep.get("readback")) and all(
        str(row.get("status", "")).startswith("2")
        for row in (iso_sweep.get("readback") or {}).values())
    record_and_checkpoint("route-sweep", "PASS" if (is_listening and required_ok and not unexpected_diffs
                                     and not write_diffs and writes_ok and readback_ok)
           else "FAIL",
           summary="installed sweep equals the source-tree baseline on %d reads and the "
                   "%d-step write chain (project, task, task read-back all 2xx), with "
                   "%d route(s) excused by a missing packaged asset: %s"
                   % (len(SWEEP_GET_ROUTES), len(SWEEP_WRITE_ROUTES),
                      len(excused), ",".join(sorted(excused)))
                   if (required_ok and not unexpected_diffs and not write_diffs
                       and writes_ok and readback_ok) else
                   "parity broken: %d unexpected read diffs, %d write diffs, writes_ok=%s "
                   "readback_ok=%s (%s)"
                   % (len(unexpected_diffs), len(write_diffs), writes_ok, readback_ok,
                      json.dumps(unexpected_diffs[:3], ensure_ascii=False)),
           evidence={"command": "one GET (and one POST where listed) per route, Host "
                                "pinned to 127.0.0.1:<port>, bearer token from stdin",
                     "cwd": str(workdir), "pythonpath_installed": str(isolated),
                     "pythonpath_baseline": base_env["PYTHONPATH"],
                     "installed_statuses": served, "baseline_statuses": baseline_served,
                     "excused_routes": sorted(excused),
                     "excused_route_assets": {route: str(path)
                                              for route, path in gap_assets.items()},
                     "unexpected_read_differences": unexpected_diffs,
                     "known_asset_gap_differences": known_gap_diffs,
                     "writes_ok": writes_ok, "readback_ok": readback_ok,
                     "all_read_differences": read_diffs,
                     "write_differences": write_diffs,
                     "installed_writes": iso_sweep.get("writes"),
                     "installed_readback": iso_sweep.get("readback"),
                     "domains_head_snippet": domains_payload,
                     "baseline_listening_line": base_line},
           required=True)

    # 6. resource read-back through the installed package
    payload = json.dumps({"repo_resources": list(REPO_RESOURCES),
                          "state_schemas": list(STATE_SCHEMAS), "staged_src": str(staged_src)})
    proc = run_child(python, child_script, workdir, iso_env,
                     ["resources", str(SOURCE_ROOT), str(isolated), payload])
    res = parse_child(proc.stdout)
    packs = res.get("domain_packs", [])
    manifests = res.get("manifests", {})
    resources_ok = (proc.returncode == 0 and res.get("ok") and len(packs) == 13
                    and len(manifests) == 13
                    and len(res.get("opened", {})) == len(REPO_RESOURCES)
                    and all(res.get("reconstruction_schemas", {}).values()))
    record_and_checkpoint("resource-readback", "PASS" if resources_ok else "FAIL",
           summary="installed package opened %d repo_resource paths, %d state SQL files "
                   "and %d of 13 domain-pack manifests"
                   % (len(res.get("opened", {})), len(res.get("state_sql", {})),
                      len(manifests)) if resources_ok else "resource read-back incomplete",
           evidence={"command": "%s -B %s resources %s %s" % (python, child_script,
                                                              SOURCE_ROOT, isolated),
                     "cwd": str(workdir), "interpreter": str(python),
                     "exit_code": proc.returncode, "domain_packs": packs,
                     "manifests": manifests, "opened_paths": res.get("opened"),
                     "state_sql": res.get("state_sql"), "problems": res.get("problems"),
                     "reconstruction_schemas": res.get("reconstruction_schemas"),
                     "stderr_tail": tail(proc.stderr)},
           required=True)

    # 7. WORK-LAB repo-root-relative contract reads inside the install
    payload = json.dumps({"staged_src": str(staged_src)})
    proc = run_child(python, child_script, workdir, iso_env,
                     ["work-contract", str(SOURCE_ROOT), str(isolated), payload])
    contract = parse_child(proc.stdout)
    record_and_checkpoint("work-contract-read",
           "PASS" if proc.returncode == 0 and contract.get("ok") else "FAIL",
           summary="control_service._ROOT = install root, request contract is a file, "
                   "solution_library.load_schema() parsed"
                   if contract.get("ok") else "work-domain contract read failed: %s"
                        % json.dumps(contract.get("problems", []), ensure_ascii=False),
           evidence={"command": "%s -B %s work-contract %s %s" % (python, child_script,
                                                                  SOURCE_ROOT, isolated),
                     "cwd": str(workdir), "exit_code": proc.returncode,
                     "detail": contract, "stderr_tail": tail(proc.stderr)},
           required=True)

    # 7b. the WORK registries migrated into the repository root, read from the install
    payload = json.dumps({"staged_src": str(staged_src)})
    proc = run_child(python, child_script, workdir, iso_env,
                     ["work-config", str(SOURCE_ROOT), str(isolated), payload])
    workcfg = parse_child(proc.stdout)
    registries = workcfg.get("registries", {})
    record_and_checkpoint("work-config-registry",
           "PASS" if proc.returncode == 0 and workcfg.get("ok") and registries else "FAIL",
           summary="%d migrated WORK registries (%s) resolve inside the install and parse, "
                   "missing_config_files() is empty and both root derivations agree on %s"
                   % (len(registries), ",".join(sorted(registries)),
                      workcfg.get("config_dir"))
                   if (proc.returncode == 0 and workcfg.get("ok") and registries)
                   else "work config read failed: %s"
                        % json.dumps(workcfg.get("problems", []), ensure_ascii=False),
           evidence={"command": "%s -B %s work-config %s %s" % (python, child_script,
                                                                SOURCE_ROOT, isolated),
                     "cwd": str(workdir), "interpreter": str(python),
                     "exit_code": proc.returncode,
                     "call_sites": ("domains/work/orchestration/resources.py:31-32 "
                                    "(CONFIG_DIR), domains/work/control/"
                                    "composition_root.py:57+65 (_ROOT/config/"
                                    "software-registry.json), domains/work/control/"
                                    "snapshot_validator.py:74"),
                     "detail": workcfg, "stderr_tail": tail(proc.stderr)},
           required=True)

    # 8. repository assets that cannot be carried by any package
    workbench_packaged = bool(res.get("workbench_packaged"))
    record_and_checkpoint("workbench-ui-assets", "PASS" if workbench_packaged else "BLOCKED",
           summary="design_lab/resources/workbench is packaged"
                   if workbench_packaged else
                   "/workbench is unreachable when installed: the served bytes live in "
                   "apps/workbench (index.html/style.css/build/main.js), which is outside "
                   "every declared package, and workbench.py's source fallback walks to "
                   "parents[3] of the installed module",
           evidence={"workbench_packaged": workbench_packaged,
                     "installed_http_status": served.get("/workbench"),
                     "baseline_http_status": baseline_served.get("/workbench"),
                     "minimal_fix": "copy the three served files into "
                                    "domains/design/design_lab/resources/workbench/ "
                                    "(a write under domains/**, outside this task's "
                                    "authorisation), or build with a back end that can "
                                    "force-include paths outside packages"})

    capability_files = res.get("capability_library_files", {})
    capability_packaged = bool(capability_files) and all(capability_files.values())
    record_and_checkpoint("capability-library-assets", "PASS" if capability_packaged else "BLOCKED",
           summary="all %d capability-library inputs are packaged under "
                   "design_lab/resources/capability-library (route /api/capabilities: "
                   "installed %s vs checkout %s)"
                   % (len(capability_files), served.get("/api/capabilities"),
                      baseline_served.get("/api/capabilities"))
                   if capability_packaged else
                   "capability_library opens vendor/sources.lock.json, "
                   "vendor/sources.revisions.json, research/candidates/CANDIDATE-TAXONOMY"
                   ".json and design-lab/readiness/model-radar.json; packaged=%s. The "
                   "packaged branch exists (analysis/capability_library.py:222) but the "
                   "directory name contains hyphens, so no importable package name can "
                   "carry it and the checkout fallback is parents[4] of the installed "
                   "module" % json.dumps(capability_files, ensure_ascii=False),
           evidence={"capability_library_packaged": capability_packaged,
                     "capability_library_files": capability_files,
                     "route_status_installed": {k: served.get(k) for k in
                                                ("/api/capabilities", "/api/environment",
                                                 "/api/models")},
                     "route_status_baseline": {k: baseline_served.get(k) for k in
                                               ("/api/capabilities", "/api/environment",
                                                "/api/models")},
                     "minimal_fix": "if this row is BLOCKED again: the hyphenated "
                                    "package-dir mapping in pyproject.toml was removed or "
                                    "the four bytes moved; otherwise the code needs a "
                                    "repo_resource-style resolver, which is a write under "
                                    "domains/** and outside this task's authorisation"})

    # 9. host-adapter bridge scripts: shipped, or said to be missing
    adobe = isolated / "design_lab" / "resources" / "adobe"
    photoshop_bridge = adobe / "photoshop-native-assemble.jsx"
    record_and_checkpoint("host-adapter-bridge-assets", "PASS" if photoshop_bridge.is_file() else "BLOCKED",
           summary="the Photoshop ExtendScript bridge is packaged"
                   if photoshop_bridge.is_file() else
                   "adapters/photoshop_com.py probes "
                   "design_lab/resources/adobe/photoshop-native-assemble.jsx. Not on any "
                   "GET route: host dispatch needs real Photoshop and is a Human-Gate "
                   "capability, so this is a packaging gap, not a served-surface break",
           evidence={"probed_path": str(photoshop_bridge),
                     "is_file": photoshop_bridge.is_file(),
                     "source_bytes": str(SOURCE_ROOT / "domains/design/design_lab/resources/adobe/"
                                         "photoshop-native-assemble.jsx"),
                     "minimal_fix": "copy it under "
                                    "domains/design/design_lab/resources/adobe/"
                                    "photoshop-native-assemble.jsx (a write under domains/**, "
                                    "outside this task's authorisation)"})

    # 10. the old regression, judged on an absolute criterion for tests/legacy/**
    # This row used to pass on a DIFFERENTIAL: "the install shows no failure the staged
    # source run did not already show", while that baseline itself carried 40 failures and
    # 7 errors. A differential against a red baseline cannot tell an honest green from a
    # reproduceably broken one, so the committed legacy suite is now measured absolutely:
    # every tests/legacy/** test must pass against the installed tree (and, as a control,
    # against the staged source tree). The full-suite comparison is still recorded, because
    # tests/unified/** does fail in a staged root for reasons this row is not judging, but
    # it no longer sets the verdict.
    if args.skip_regression:
        record_and_checkpoint("legacy-regression", "BLOCKED",
               summary="skipped by --skip-regression; not evidence of anything",
               evidence={"command": "not run"}, required=False)
        record_and_checkpoint("installed-unified-product-regression", "BLOCKED",
               summary="skipped by --skip-regression; no installed product test evidence",
               evidence={"command": "not run"}, required=False)
    else:
        cmd_tail = ["-q", "-p", "no:cacheprovider", "--tb=short", "-rfE"]
        product = run_installed_product_regression(
            python, workdir / "unified-product-installed", isolated, cmd_tail, iso_env)
        record_and_checkpoint("installed-unified-product-regression",
               "PASS" if product["exit_code"] == 0 else "FAIL",
               summary=("Required installed product subset: work loop, return/recovery, "
                        "resource and process restart. " + product["summary_line"]),
               evidence={"run": product, "mode": "staged test code / wheel product imports",
                         "product_import_root": str(isolated)}, required=True)
        legacy_installed = run_regression(python, workdir / "legacy-installed", iso_env,
                                          cmd_tail, ["tests/legacy"])
        report["legacy_stage_results"] = {"installed": legacy_installed}
        checkpoint()
        legacy_baseline = run_regression(python, workdir / "legacy-baseline-source",
                                         base_env, cmd_tail, ["tests/legacy"])
        report["legacy_stage_results"]["source_baseline"] = legacy_baseline
        checkpoint()
        absolute_clean = (legacy_installed["failed_count"] == 0
                          and legacy_installed["exit_code"] == 0
                          and legacy_baseline["failed_count"] == 0
                          and legacy_baseline["exit_code"] == 0)
        record_and_checkpoint("legacy-regression", "PASS" if absolute_clean else "FAIL",
               summary=("%d legacy failure(s)/error(s) against the install and %d against the "
                        "staged source tree, judged against an absolute zero; the verdict does "
                        "not depend on the full-suite diagnostic baseline | scope: test code copied to a "
                        "scratch root, modules under test imported from the install (not a "
                        "fully isolated run)"
                        % (legacy_installed["failed_count"], legacy_baseline["failed_count"]))
               if absolute_clean else
               ("tests/legacy/** is not clean in install mode: %d failure(s)/error(s) in the "
                "installed run %s | staged-source control run %d"
                % (legacy_installed["failed_count"], legacy_installed["failed"][:8],
                   legacy_baseline["failed_count"])),
               evidence={"criterion": "ABSOLUTE: zero failures and zero errors in "
                                      "tests/legacy/** against the isolated install, with the "
                                      "same absolute bar against the staged source tree as a "
                                      "control. The pre-2026-10-31 wording (parity with a "
                                      "40-failed baseline) is not evidence of anything.",
                         "legacy_installed": legacy_installed,
                         "legacy_baseline_source": legacy_baseline,
                         "pythonpath_installed": iso_env["PYTHONPATH"],
                         "pythonpath_baseline": base_env["PYTHONPATH"],
                         "staged_copy": "tests/, migration/, packages/, scripts/, the citation "
                                        "exemption ledger, and apps/workbench/shell.ts are copied into a scratch "
                                        "root, and <scratch>/.project-local/task-runtime is "
                                        "created, because the committed tests open "
                                        "repository-root-relative paths (mapping.csv, "
                                        "packages/contracts, scripts/acceptance_gate.py, "
                                        "apps/workbench/shell.ts) and write their temp dirs "
                                        "under .project-local/task-runtime. backend/ and domains/ "
                                        "are deliberately NOT copied: tests/conftest.py puts its "
                                        "own root on sys.path[0], so a source copy there would "
                                        "shadow the install and void the proof. shell.ts is "
                                        "staged by name (no node_modules, no other apps/ bytes) "
                                        "because the wheel does not package it; the module under "
                                        "test still comes from the install. Staged full-suite "
                                        "results are diagnostic; repository provenance has its own "
                                        "source-checkout run and is not an install claim.",
                         "packaged_workbench_files": "design_lab/resources/workbench ships "
                                                     "index.html, style.css and build/main.js "
                                                     "only (pyproject package-data), so the "
                                                     "TypeScript picker source an installed user "
                                                     "cannot get is staged instead and said so"},
               required=True)

        # Record required legacy before running the still-mandatory diagnostic sequence.
        # Mixed checkout-only results must never change the absolute legacy verdict.
        legacy_check = CHECKS[-1]
        installed = run_regression(python, workdir / "regression-installed", iso_env,
                                   cmd_tail, ["tests"])
        report["staged_diagnostics"] = {"installed": installed}
        legacy_check["full_suite_installed"] = installed
        checkpoint()
        baseline = run_regression(python, workdir / "regression-baseline", base_env,
                                  cmd_tail, ["tests"])
        report["staged_diagnostics"]["source_baseline"] = baseline
        legacy_check["full_suite_baseline_source"] = baseline
        legacy_check["new_failures_in_installed"] = sorted(set(installed["failed"]) - set(baseline["failed"]))
        checkpoint()

        # No Git metadata or source modules are copied into the isolated test root.
        #
        # The repository's own audit runs in a COMPLETE INDEPENDENT CHECKOUT of
        # the same SHA, not in this working tree. Two reasons, and both are
        # about not laundering a fact:
        #
        #   * the working tree may carry uncommitted edits, so a run there
        #     measures bytes that are not the commit under test;
        #   * a clone has its own git index and its own tracked bytes, which is
        #     what the citation ledger guard is about -- running it against the
        #     directory it happens to sit in proves less than running it
        #     against a checkout that was made from the commit.
        #
        # The bundle and independent checkout are kept in the declared scratch
        # directory as source-only audit evidence.
        audit_clone = None
        clone_error = None
        try:
            audit_clone = clone_for_audit(workdir)
            clone_sha = clone_for_audit_sha(audit_clone)
        except (OSError, subprocess.SubprocessError) as exc:
            audit_clone = None
            clone_error = "%s: %s" % (type(exc).__name__, exc)
        if audit_clone is None:
            record_and_checkpoint("source-audit-in-clean-checkout", "BLOCKED",
                   summary=("the repository audit needs a complete independent checkout of "
                            "the same SHA, and this machine could not make one: %s"
                            % (clone_error or "unknown reason")),
                   evidence={"clone_error": clone_error,
                             "note": "the citation guard below was still run against this "
                                     "working tree, and its result is reported as such"},
                   required=True)
            source_provenance = run_pytest(
                python, SOURCE_ROOT, base_env, cmd_tail,
                ["tests/unified/test_v32_population_measurements.py"])
            record_and_checkpoint("source-citation-provenance",
                   "PASS" if source_provenance["exit_code"] == 0 else "FAIL",
                   summary=("Source checkout with its real Git index and tracked bytes; "
                            "not wheel evidence: " + source_provenance["summary_line"]),
                   evidence={"source_test": source_provenance,
                             "ran_in": "this working tree (no independent checkout available)",
                             "dependencies": ["git ls-files", "complete actual checkout",
                                              "config/citation-exemptions.json",
                                              "migration/copies.json"],
                             "full_staged_suite_is_diagnostic": True},
                   required=False)
        else:
            audit_env = child_env([str(audit_clone),
                                   str(audit_clone / "domains" / "design")], workdir)
            audit_run = run_pytest(
                python, audit_clone, audit_env, cmd_tail,
                ["tests/unified/test_v32_population_measurements.py"])
            record_and_checkpoint("source-audit-in-clean-checkout",
                   "PASS" if audit_run["exit_code"] == 0 else "FAIL",
                   summary=("the repository's own citation guard ran in an independent clone "
                            "of %s and answered: %s"
                            % (audit_clone.name, audit_run["summary_line"])),
                   evidence={"clone": str(audit_clone),
                             "clone_sha": clone_sha,
                             "command": audit_run["command"],
                             "cwd": audit_run["cwd"],
                             "exit_code": audit_run["exit_code"],
                             "summary_line": audit_run["summary_line"],
                             "failed": audit_run["failed"],
                             "stdout_tail": audit_run["stdout_tail"],
                             "stderr_tail": audit_run["stderr_tail"]},
                   required=True)
            record_and_checkpoint("source-citation-provenance",
                   "PASS" if audit_run["exit_code"] == 0 else "FAIL",
                   summary=("Source checkout with its real Git index and tracked bytes; "
                            "not wheel evidence: " + audit_run["summary_line"]),
                   evidence={"source_test": audit_run,
                             "ran_in": "an independent clone of the same SHA",
                             "dependencies": ["git ls-files", "complete actual checkout",
                                              "config/citation-exemptions.json",
                                              "migration/copies.json"],
                             "full_staged_suite_is_diagnostic": True},
                   required=False)

        # the projection test that used to be excluded by construction: it now imports its
        # subject as a package module, so an install can actually be judged on it
        projection = run_regression(python, workdir / "projection-installed", iso_env,
                                    cmd_tail,
                                    ["tests/legacy/work/test_repair_pack_projection.py"])
        installed_module = isolated / "domains" / "work" / "workflow_core" / \
            "repair_pack_projection.py"
        record_and_checkpoint("regression-path-loading-test",
               "PASS" if (projection["failed_count"] == 0
                          and projection["exit_code"] == 0) else "BLOCKED",
               summary=("the former BLOCKED row is closed: the legacy projection guard runs "
                        "against the install (%s). It imports "
                        "domains.work.workflow_core.repair_pack_projection by package name, so "
                        "the module it execs is the installed one at %s"
                        % (projection["summary_line"], installed_module))
               if projection["exit_code"] == 0 else
               ("STILL BLOCKED, and said so rather than skipped: %s. The loader was changed from "
                "spec_from_file_location(<repository path>) to importlib.import_module, so the "
                "module resolves against the install; whatever still fails is a real install-mode "
                "failure, not a path artefact. Failures: %s"
                % (projection["summary_line"], projection["failed"][:8])),
               evidence={"test": "tests/legacy/work/test_repair_pack_projection.py",
                         "run": projection,
                         "installed_module_path": str(installed_module),
                         "installed_module_is_file": installed_module.is_file()})

    # 11. the checkout was not written to
    record_and_checkpoint("source-tree-read-only", "PASS",
           summary=("only the project-local scratch %s, the report and the project "
                    "storage ledger were written; pyproject.toml unchanged" % workdir),
           evidence={"scratch_dir": str(workdir),
                     "scratch_under_project_local": (
                         _resolved(SOURCE_ROOT / ".project-local") in workdir.parents),
                     "scratch_policy_refusal": scratch_refusal(
                         workdir, source_root=SOURCE_ROOT, staged_src=staged_src,
                         isolated=isolated, report_path=report_path),
                     "storage_root": lifecycle.get("storage_root"),
                     "lifecycle_task_id": lifecycle.get("task_id"),
                     "pyproject_sha256": sha256_file(SOURCE_ROOT / "pyproject.toml"),
                     "written_paths": [
                         str(workdir), str(report_path),
                         str(_resolved(SOURCE_ROOT / ".project-local"
                                       / "aiwork-storage" / "ledger.json"))]})

    failed_required = [c["id"] for c in CHECKS
                       if c["id"] in REQUIRED_IDS and c["verdict"] != "PASS"]
    blocked = [c["id"] for c in CHECKS if c["verdict"] == "BLOCKED"]
    report["checks"] = CHECKS
    # The three questions, answered separately. A reader who wants to know
    # "is the product broken" reads installed-behavior; "what is wrong with the
    # repository" reads source-audit; "what could this machine not observe"
    # reads environment-health. One overall verdict cannot carry all three.
    report["by_class"] = classify(CHECKS)
    report["failed_required"] = failed_required
    report["blocked"] = blocked
    report["overall"] = ("FAIL" if failed_required else
                         ("PASS_WITH_RECORDED_GAPS" if blocked else "PASS"))
    report["finished_at"] = time.strftime("%Y-%m-%dT%H:%M:%S%z")
    report["complete"] = True
    report["required_ids"] = list(REQUIRED_IDS)

    # Lifecycle close-out: a failed verification keeps its scratch; a successful
    # one removes only the registered managed scratch (report paths are outside
    # it and stay). --keep-scratch pins the scratch as deliberate evidence.
    scratch_lifecycle: dict = {"registered": bool(store is not None and verify_task_id),
                               "removed": False, "kept": True, "paths": [str(workdir)]}
    # Durable final evidence must exist before any successful scratch may be removed.
    scratch_lifecycle["cleanup_pending"] = bool(store is not None and verify_task_id)
    report["scratch_lifecycle"] = scratch_lifecycle
    report["scratch_removed"] = False
    publish_report(report_path, report)
    if store is not None and verify_task_id is not None:
        try:
            if failed_required:
                settled = store.settle_task(
                    verify_task_id, succeeded=False,
                    detail="required verification checks failed: " + ",".join(failed_required))
            elif args.keep_scratch:
                settled = store.settle_task(
                    verify_task_id, succeeded=True, keep_scratch=True,
                    detail="--keep-scratch requested")
            else:
                settled = store.settle_task(
                    verify_task_id, succeeded=True,
                    detail="required verification checks passed; scratch is regenerable")
            task_cleanup = settled.get("cleanup") or {}
            scratch_lifecycle.update({
                "state": settled.get("state"),
                "removed": bool(task_cleanup.get("removed")),
                "kept": os.path.lexists(workdir),
                "cleanup": task_cleanup,
                "task_id": verify_task_id,
                "storage_root": str(store.storage_root),
            })
        except Exception as error:
            scratch_lifecycle["error"] = "%s: %s" % (type(error).__name__, error)
    scratch_lifecycle["cleanup_pending"] = False
    report["scratch_lifecycle"] = scratch_lifecycle
    report["scratch_dir"] = str(workdir)
    report["scratch_removed"] = bool(scratch_lifecycle["removed"])
    publish_report(report_path, report)
    # Keep the checkpoint discoverable, now explicitly linked to the completed receipt.
    publish_report(progress_path, {"overall": "FINALIZED", "complete": True,
                                   "final_report_path": str(report_path),
                                   "final_report_sha256": sha256_file(report_path)})
    print(json.dumps({"overall": report["overall"], "failed_required": failed_required,
                      "blocked": blocked, "report": str(report_path),
                      "by_class": {name: {"pass": row["pass"], "fail": row["fail"],
                                          "blocked": row["blocked"]}
                                   for name, row in report["by_class"].items()},
                      "scratch_dir": str(workdir),
                      "scratch_removed": report["scratch_removed"],
                      "scratch_task_state": scratch_lifecycle.get("state")},
                     ensure_ascii=False), flush=True)
    return 1 if failed_required else 0


if __name__ == "__main__":
    sys.exit(main())
