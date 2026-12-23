# SPDX-License-Identifier: MIT
"""Migrate the two source repos' P1 capability surfaces into AI-WORK-LAB.

Copies (read-only sources, target-only writes) with a per-file manifest:

DESIGN-LAB (HEAD c4359bb, anchor 9882a89 preserved on the side):
  src/design_lab                          -> domains/design/design_lab
  packages/capabilities/reconstruction    -> packages/capabilities/reconstruction
  design-lab/schemas                      -> packages/contracts/schemas
  apps/workbench                          -> apps/workbench            (compat UI, STITCH redesigns later)
  integrations/hosts/adobe/...            -> integrations/hosts/adobe/...

WORK-LAB (HEAD a8cc2fb == anchor):
  packages/client-neutral-core/scripts/{canonical_store, repair_pack_projection,
    repair_state, repair_verification, issue_projection, project_temp}.py
                                          -> domains/work/workflow_core/
  services/control/control_service.py     -> domains/work/control/control_service.py

Documented REPAIRs applied on the copies:
  * repository-root anchors: files moved one level deeper, parents[N] -> parents[N+1]
  * work workflow_core: bare sibling imports -> package-relative imports
Every copy records source/target SHA-256 and never touches the source repos.

Re-execution safety (2026-10-30 audit, section 六). The previous version deleted
each destination tree with ``shutil.rmtree`` before copying. Two consequences made
it unusable on a live candidate: the tree was gone at the moment a copy failed
(no transactional switch), and re-running it did not prove idempotence — it proved
only that the sources had not changed, while silently discarding every fix anyone
had applied to the target (including the F01 import and root repairs this
repository depends on). The measured cost was real: a bulk re-copy during this
rework reverted ``domains/work/control/sidecar.py`` to its pre-fix bytes.

The engine now plans first and writes the bytes it expects:

* the default mode is ``--plan`` — it reads both trees, reports every would-be
  difference and writes nothing to the target at all;
* ``--apply`` writes file by file and never deletes: an extra file in a
  destination directory is reported as ``UNMANAGED``, not removed;
* deletion is opt-in (``--prune``) and only ever removes paths this tool's own
  previous manifest recorded;
* ``--modified=fail`` (default) refuses to run over a target whose managed files
  were edited, so an accidental rebuild of a fixed candidate is a loud refusal
  instead of a silent undo.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

sys.path.insert(0, str(Path(__file__).resolve().parent)); import source_roots  # noqa: E402,E702
TARGET_ROOT = Path(__file__).resolve().parents[1]
WORK_SOURCE_ROOT, DESIGN_SOURCE_ROOT = source_roots.work_root(), source_roots.design_root()

OUT_MANIFEST = Path("migration/copies.json")

TREE_COPIES = [
    (DESIGN_SOURCE_ROOT, "src/design_lab", "domains/design/design_lab"),
    (DESIGN_SOURCE_ROOT, "packages/capabilities/reconstruction", "packages/capabilities/reconstruction"),
    (WORK_SOURCE_ROOT, "packages/contracts", "packages/contracts"),
    (DESIGN_SOURCE_ROOT, "design-lab/schemas", "packages/contracts/schemas-design"),
    (DESIGN_SOURCE_ROOT, "apps/workbench", "apps/workbench"),
    # packaged repo_resource layout (what the wheel force-include carries):
    # design_lab/resources/repo/design-lab/<...> wins before any checkout fallback.
    (DESIGN_SOURCE_ROOT, "design-lab/config", "domains/design/design_lab/resources/repo/design-lab/config"),
    (DESIGN_SOURCE_ROOT, "design-lab/domain-packs", "domains/design/design_lab/resources/repo/design-lab/domain-packs"),
    (DESIGN_SOURCE_ROOT, "design-lab/production", "domains/design/design_lab/resources/repo/design-lab/production"),
    (DESIGN_SOURCE_ROOT, "design-lab/readiness", "domains/design/design_lab/resources/repo/design-lab/readiness"),
]

PACKAGED_STATE_COPIES = [
    # state_resources packaged state schemas: design_lab/resources/state/<name>
    (DESIGN_SOURCE_ROOT, "design-lab/schemas/state", "domains/design/design_lab/resources/state"),
]
RETIRED_SCHEMA_COPY_PREFIXES = (
    "design-lab/schemas/",
    "packages/contracts/schemas-design/state/",
    "domains/design/design_lab/resources/repo/design-lab/schemas/",
)

AUTOMATION_PACKED_FILES = [
    # automation_connectors resolves these straight under resources/repo/ (source_root=())
    (DESIGN_SOURCE_ROOT, "integrations/adapter-registry.json",
     "domains/design/design_lab/resources/repo/integrations/adapter-registry.json"),
]

FILE_COPIES = [
    # adapters read their host bridge script from the packaged layout FIRST
    # (design_lab/resources/adobe/<name>); the checkout copy under integrations/ is only a
    # fallback, so the packaged path must be produced by the migration itself — the
    # Photoshop copy existed as an undeclared file and the Illustrator one was missing
    # entirely, which is how ILLUSTRATOR_BRIDGE_MISSING was reachable at all.
    (DESIGN_SOURCE_ROOT, "integrations/hosts/adobe/photoshop-reconstruction/legacy-assemble.jsx",
     "domains/design/design_lab/resources/adobe/photoshop-native-assemble.jsx"),
    (DESIGN_SOURCE_ROOT, "integrations/hosts/adobe/illustrator/reconstruction-assemble.jsx",
     "domains/design/design_lab/resources/adobe/reconstruction-assemble.jsx"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/canonical_store.py",
     "domains/work/workflow_core/canonical_store.py"),
    # The adapter protocol harness. The mapping recorded this module as RETAIN, so
    # `config/capability-conformance.json` was asserting a protocol conformance with no
    # executable producer anywhere in this candidate: the projection's `protocolConformance`
    # values had nothing that could disagree with them. Migrating it byte-for-byte gives the
    # verb vocabulary (detect/capabilities/plan/apply/invoke/observe/rollback) one owner and
    # lets scripts/check_adapter_conformance.py actually run the contract.
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/adapter_conformance.py",
     "domains/work/workflow_core/adapter_conformance.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/repair_pack_projection.py",
     "domains/work/workflow_core/repair_pack_projection.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/repair_state.py",
     "domains/work/workflow_core/repair_state.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/repair_verification.py",
     "domains/work/workflow_core/repair_verification.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/issue_projection.py",
     "domains/work/workflow_core/issue_projection.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/project_temp.py",
     "domains/work/workflow_core/project_temp.py"),
    (WORK_SOURCE_ROOT, "services/control/control_service.py",
     "domains/work/control/control_service.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/evidence_range_reader.py",
     "domains/work/control/evidence_range_reader.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/path_text.py",
     "domains/work/control/path_text.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/plan_candidate.py",
     "domains/work/control/plan_candidate.py"),
    (WORK_SOURCE_ROOT, "services/task-governance/permission_gate.py",
     "domains/work/control/permission_gate.py"),
    (WORK_SOURCE_ROOT, "services/orchestration/sidecar.py",
     "domains/work/control/sidecar.py"),
    (WORK_SOURCE_ROOT, "services/orchestration/sidecar_lock.py",
     "domains/work/control/sidecar_lock.py"),
    (WORK_SOURCE_ROOT, "services/orchestration/sse_hub.py",
     "domains/work/control/sse_hub.py"),
    (WORK_SOURCE_ROOT, "services/orchestration/sidecar_endpoint.py",
     "domains/work/control/sidecar_endpoint.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/snapshot_api.py",
     "domains/work/control/snapshot_api.py"),
    (WORK_SOURCE_ROOT, "services/orchestration/composition_root.py",
     "domains/work/control/composition_root.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/open_task_register_projection.py",
     "domains/work/control/open_task_register_projection.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/product_project.py",
     "domains/work/control/product_project.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/project_identity_resolver.py",
     "domains/work/control/project_identity_resolver.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/solution_library.py",
     "domains/work/control/solution_library.py"),
    (WORK_SOURCE_ROOT, "services/orchestration/live_gate.py",
     "domains/work/control/live_gate.py"),
    (WORK_SOURCE_ROOT, "services/orchestration/sse_revision.py",
     "domains/work/control/sse_revision.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/snapshot_validator.py",
     "domains/work/control/snapshot_validator.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/workspace_evidence.py",
     "domains/work/control/workspace_evidence.py"),
    # legacy regression tests, migrated to run on the new paths (V08)
    (WORK_SOURCE_ROOT, "tests/workflow-assistance/test_repair_state.py",
     "tests/legacy/work/test_repair_state.py"),
    (WORK_SOURCE_ROOT, "tests/workflow-assistance/test_repair_pack_projection.py",
     "tests/legacy/work/test_repair_pack_projection.py"),
    (WORK_SOURCE_ROOT, "tests/workflow-assistance/test_repair_verification.py",
     "tests/legacy/work/test_repair_verification.py"),
    (DESIGN_SOURCE_ROOT, "design-lab/tests/test_knowledge_library.py",
     "tests/legacy/design/test_knowledge_library.py"),
    (DESIGN_SOURCE_ROOT, "design-lab/tests/test_assistance_plan.py",
     "tests/legacy/design/test_assistance_plan.py"),
    (DESIGN_SOURCE_ROOT, "design-lab/tests/test_target_profile.py",
     "tests/legacy/design/test_target_profile.py"),
    (WORK_SOURCE_ROOT, "packages/client-neutral-core/scripts/artifact_flow_policy.py",
     "domains/work/workflow_core/artifact_flow_policy.py"),
    (WORK_SOURCE_ROOT, "services/task-governance/completion_authority.py",
     "domains/work/control/completion_authority.py"),
    # capability-library inputs read from the repository root
    (DESIGN_SOURCE_ROOT, "vendor/sources.lock.json", "vendor/sources.lock.json"),
    (DESIGN_SOURCE_ROOT, "vendor/sources.revisions.json", "vendor/sources.revisions.json"),
    (DESIGN_SOURCE_ROOT, "research/candidates/CANDIDATE-TAXONOMY.json",
     "research/candidates/CANDIDATE-TAXONOMY.json"),
    # The reconstruction read path validates a raster node's declared path, but this
    # tree has no document that reaches that branch, so 'the raster node goes through
    # the same function' was a sentence nobody could test. The source repo carries 20
    # tracked RIR samples that this repo's own validate_rir accepts; exactly one of
    # them declares a raster node, and its PNG is the licensed 64x64 fixture the
    # source repo's own tests use. Copied verbatim, with provenance named in the test.
    (DESIGN_SOURCE_ROOT, "docs/audits/DESIGN-LAB-UIKIT-CONFORMANCE-2026-09-28/session/hermes-legacy/runtime/reconstruction/c5-9568-c6-bb9db20f8ff74358938e4a8be9fc404d/input.rir.json",
     "tests/fixtures/reconstruction/uikit-conformance-2026-09-28/input.rir.json"),
    (DESIGN_SOURCE_ROOT, "design-lab/tests/fixtures/reconstruction/flat-64.png",
     "tests/fixtures/reconstruction/flat-64.png"),
    (DESIGN_SOURCE_ROOT, "design-lab/tests/fixtures/reconstruction/flat-64.png.license",
     "tests/fixtures/reconstruction/flat-64.png.license"),

    # The domain-pack read path declares its checker and then reports every pack as
    # NOT_CHECKED, because the checker it names is not in this tree. That is the shape
    # of a claim with no producer behind it: `checker.state=UNAVAILABLE` makes
    # NOT_CHECKED permanent, so no pack can ever disagree with the projection. The
    # source repo has the script (110 lines, MIT, imports only stdlib + jsonschema,
    # which pyproject already declares a hard dependency); copying it byte-for-byte
    # onto the path `_load_checker` probes makes the verdict real without this repo
    # writing its own second copy of the rules.
    (DESIGN_SOURCE_ROOT, "design-lab/scripts/verify_domain_pack_v2.py",
     "domains/design/design_lab/resources/repo/design-lab/scripts/verify_domain_pack_v2.py"),
]

# (target file, old fragment, new fragment, reason) -- exact-substring patches.
PATCHES = [
    ("domains/design/design_lab/runtime/paths.py",
     "PROJECT_ROOT = Path(__file__).resolve().parents[3]",
     "PROJECT_ROOT = Path(__file__).resolve().parents[4]",
     "repo-root anchor: design_lab moved src/ -> domains/design/, depth +1"),
    ("domains/design/design_lab/reconstruction/__init__.py",
     "Path(__file__).resolve().parents[3]",
     "Path(__file__).resolve().parents[4]",
     "reconstruction bridge now points at migrated packages/capabilities/reconstruction"),
    ("domains/design/design_lab/analysis/capability_library.py",
     "Path(__file__).resolve().parents[3]",
     "Path(__file__).resolve().parents[4]",
     "repo-root anchor depth +1"),
    ("domains/design/design_lab/assurance/research_store.py",
     "parents[3]",
     "parents[4]",
     "PROJECT_ROOT anchor depth +1 (packaged-first resolution unchanged)"),
    # Two modules sit one level deeper than the src/design_lab sweep assumed, so the flat
    # "+1" rule missed them: governance/ and adapters/ needed +2. They are fixed with a
    # marker walk instead, because a fixed depth is also wrong in an installed wheel
    # (state_resources.repo_resource documents exactly that failure).
    ("domains/design/design_lab/governance/evidence_readback.py",
     "# REPO_ROOT stays: this projection describes the checkout the service runs from, "
     "and in a wheel\n# there is no such checkout -- that is a fact about the install, "
     "not a path to paper over.\nREPO_ROOT = Path(__file__).resolve().parents[3]",
     "# REPO_ROOT stays: this projection describes the checkout the service runs from, "
     "and in a wheel\n# there is no such checkout -- that is a fact about the install, "
     "not a path to paper over.\n"
     "# The root is found by a marker walk, not a fixed parents[N]: this module sits one "
     "level\n# deeper in the fused checkout (domains/design/design_lab/governance) than in "
     "the source\n# repository (src/design_lab/governance), and a hard-coded depth silently "
     "resolves onto an\n# intermediate directory, so the route refuses a ledger that is simply "
     "looked for in the\n# wrong place.\n_CHECKOUT_MARKERS = ('pyproject.toml', 'design-lab')\n"
     "\n\ndef _find_checkout_root(module: Path):\n"
     "    for candidate in module.parents:\n"
     "        if all((candidate / marker).exists() for marker in _CHECKOUT_MARKERS):\n"
     "            return candidate\n    return None\n"
     "\n\nREPO_ROOT = _find_checkout_root(Path(__file__).resolve())",
     "repo-root anchor: parents[3] landed on <root>/domains, so the projection looked for "
     "design-lab/config/task-ledger-r3.json outside the checkout"),
    ("domains/design/design_lab/governance/evidence_readback.py",
     "    root = Path(root) if root is not None else REPO_ROOT\n"
     "    ledger_path = root / reporting.LEDGER",
     "    root = Path(root) if root is not None else REPO_ROOT\n"
     "    if root is None:\n"
     "        raise EvidenceReadbackError(\n"
     "            'EVIDENCE_LEDGER_ABSENT', ['no checkout root for this install; '\n"
     "                                       f'{reporting.LEDGER} cannot be read'])\n"
     "    ledger_path = root / reporting.LEDGER",
     "an installed wheel has no checkout root: the named refusal must be raised, not a "
     "TypeError on None"),
    ("domains/design/design_lab/http_service.py",
     "            return self.send_json(200, {'status': 'OK', 'version': __version__,\n"
     "                                        'scope': 'project-metadata',\n"
     "                                        'bundleSha256': workbench.served_bundle_sha256(),\n"
     "                                        'bundleOrigin': workbench.bundle_origin()})",
     "            #\n"
     "            # The bundle is a build product, and health must not be gated on it: on a\n"
     "            # checkout that never built the workbench the read raised FileNotFoundError,\n"
     "            # the dispatch folded that into 503 PROJECT_STORE_UNAVAILABLE, and an operator\n"
     "            # was sent to look at the database when the real fact was \"no bundle here\".\n"
     "            # The route now answers, and the fields carry the absence.\n"
     "            try:\n"
     "                bundle_sha = workbench.served_bundle_sha256()\n"
     "                bundle_origin = workbench.bundle_origin()\n"
     "            except OSError:\n"
     "                bundle_sha, bundle_origin = None, 'not-built'\n"
     "            return self.send_json(200, {'status': 'OK', 'version': __version__,\n"
     "                                        'scope': 'project-metadata',\n"
     "                                        'bundleSha256': bundle_sha,\n"
     "                                        'bundleOrigin': bundle_origin})",
     "GET /api/health answered 503 PROJECT_STORE_UNAVAILABLE on any checkout that had not "
     "built the workbench bundle; health now states the absence in its own fields"),
    ("domains/design/design_lab/adapters/illustrator_com.py",
     "    root=Path(__file__).resolve().parents[3]\n"
     "    source=root/'integrations/hosts/adobe/illustrator/reconstruction-assemble.jsx'",
     "    root=None\n"
     "    # Marker walk, not parents[N]: this module is one level deeper in the fused checkout\n"
     "    # than in the source repository, and a fixed depth lands on an intermediate directory,\n"
     "    # so a missing packaged copy would look for the bridge in the wrong tree.\n"
     "    for cand in Path(__file__).resolve().parents:\n"
     "        if (cand/'pyproject.toml').is_file() and (cand/'design-lab').is_dir(): "
     "root=cand; break\n"
     "    if root is None: raise IllustratorDispatchError('ILLUSTRATOR_BRIDGE_MISSING')\n"
     "    source=root/'integrations/hosts/adobe/illustrator/reconstruction-assemble.jsx'",
     "illustrator bridge anchor: parents[3] landed on <root>/domains; the asset is absent "
     "from the source repo too, so the named refusal is the honest outcome either way"),
    ("domains/design/design_lab/domain_packs.py",
     "Path(__file__).resolve().parents[2]",
     "Path(__file__).resolve().parents[3]",
     "REPO_ROOT anchor depth +1"),
    ("domains/design/design_lab/workbench.py",
     "Path(__file__).resolve().parents[2]",
     "Path(__file__).resolve().parents[3]",
     "apps/workbench anchor depth +1 (compat UI migrated to target apps/workbench)"),
    ("domains/work/workflow_core/repair_state.py",
     "\nimport issue_projection\n",
     "\nfrom . import issue_projection\n",
     "sibling scripts became one package: bare import -> relative import"),
    ("domains/work/workflow_core/repair_state.py",
     "\nimport repair_pack_projection as projection\n",
     "\nfrom . import repair_pack_projection as projection\n",
     "sibling scripts became one package: bare import -> relative import"),
    ("domains/work/workflow_core/repair_state.py",
     "\nimport repair_verification as verification\n",
     "\nfrom . import repair_verification as verification\n",
     "sibling scripts became one package: bare import -> relative import"),
    ("domains/work/workflow_core/repair_state.py",
     "from canonical_store import CanonicalStore",
     "from .canonical_store import CanonicalStore",
     "sibling scripts became one package: bare import -> relative import"),
    ("domains/work/workflow_core/repair_verification.py",
     "\nimport issue_projection\n",
     "\nfrom . import issue_projection\n",
     "sibling scripts became one package: bare import -> relative import"),
    ("domains/work/control/control_service.py",
     '''_ROOT = Path(__file__).resolve().parents[2]
for _entry in (
    _ROOT / "services" / "task-governance",
    _ROOT / "services" / "orchestration",
    _ROOT / "packages" / "client-neutral-core" / "scripts",
):
    sys.path.insert(0, str(_entry))
''',
     '''# MIGRATION (AI-WORK-LAB 2026-10-30): the WORK-LAB sys.path bootstrap is removed;
# sibling modules now live in this package (domains/work/control) and
# domains/work/workflow_core, imported relatively below. _ROOT is the target
# repository root (parents[3] of domains/work/control/control_service.py).
_ROOT = Path(__file__).resolve().parents[3]
''',
     "WORK-LAB layout bootstrap replaced by package-relative imports"),
    ("domains/work/control/control_service.py",
     "from canonical_store import CanonicalStore  # noqa: E402",
     "from ..workflow_core.canonical_store import CanonicalStore  # noqa: E402",
     "canonical_store moved to domains/work/workflow_core"),
    ("domains/work/control/control_service.py",
     "from evidence_range_reader import name_is_sensitive  # noqa: E402",
     "from .evidence_range_reader import name_is_sensitive  # noqa: E402",
     "bare import -> relative import"),
    ("domains/work/control/control_service.py",
     "from permission_gate import ActionKind, PermissionGate, Policy, RiskTier  # noqa: E402",
     "from .permission_gate import ActionKind, PermissionGate, Policy, RiskTier  # noqa: E402",
     "bare import -> relative import"),
    ("domains/work/control/control_service.py",
     "from plan_candidate import (R_AUTHORIZED, SELF_CONFER_FIELDS, build_candidate,  # noqa: E402",
     "from .plan_candidate import (R_AUTHORIZED, SELF_CONFER_FIELDS, build_candidate,  # noqa: E402",
     "bare import -> relative import"),
    ("domains/work/control/control_service.py",
     "from project_temp import fixture_dir  # noqa: E402",
     "from ..workflow_core.project_temp import fixture_dir  # noqa: E402",
     "project_temp moved to domains/work/workflow_core"),
    ("domains/work/control/control_service.py",
     '''from path_text import (  # noqa: E402  single home for the text rule: see path_text's docstring''',
     '''from .path_text import (  # noqa: E402  single home for the text rule: see path_text's docstring''',
     "bare import -> relative import"),
    ("domains/work/control/evidence_range_reader.py",
     "from path_text import inside_root, path_is_anchored  # noqa: E402",
     "from .path_text import inside_root, path_is_anchored  # noqa: E402",
     "bare import -> relative import"),
    ("domains/work/workflow_core/project_temp.py",
     "from evidence_range_reader import name_is_sensitive  # noqa: E402",
     "from ..control.evidence_range_reader import name_is_sensitive  # noqa: E402",
     "evidence_range_reader moved to domains/work/control"),    ("domains/work/control/control_service.py",
     "from sidecar import _allowed_origin, _is_loopback_host  # noqa: E402",
     "from .sidecar import _allowed_origin, _is_loopback_host  # noqa: E402",
     "bare import -> relative import"),
    ("domains/work/control/control_service.py",
     "from sidecar_endpoint import read_descriptor, validate_descriptor  # noqa: E402",
     "from .sidecar_endpoint import read_descriptor, validate_descriptor  # noqa: E402",
     "bare import -> relative import"),
    ("domains/work/control/control_service.py",
     "from snapshot_api import project_task_record  # noqa: E402",
     "from .snapshot_api import project_task_record  # noqa: E402",
     "bare import -> relative import"),
    ("domains/work/control/sidecar.py",
     "from sidecar_lock import SingleInstanceLock",
     "from .sidecar_lock import SingleInstanceLock",
     "bare import -> relative import"),
    ("domains/work/control/sidecar.py",
     "from canonical_store import CanonicalStore",
     "from ..workflow_core.canonical_store import CanonicalStore",
     "canonical_store moved to domains/work/workflow_core"),
    ("domains/work/control/sidecar.py",
     "import evidence_range_reader",
     "from . import evidence_range_reader",
     "bare import -> relative import"),
    ("domains/work/control/sidecar.py",
     "from sse_hub import HEARTBEAT_SECONDS, LIVE, LiveProjection, SNAPSHOT, STALE, render_sse_frames",
     "from .sse_hub import HEARTBEAT_SECONDS, LIVE, LiveProjection, SNAPSHOT, STALE, render_sse_frames",
     "bare import -> relative import"),
    ("domains/work/control/sse_hub.py",
     "from canonical_store import CanonicalStore",
     "from ..workflow_core.canonical_store import CanonicalStore",
     "canonical_store moved to domains/work/workflow_core"),
    ("domains/work/control/composition_root.py",
     "from canonical_store import CanonicalStore",
     "from ..workflow_core.canonical_store import CanonicalStore",
     "canonical_store moved to domains/work/workflow_core"),
    ("domains/work/control/composition_root.py",
     "from open_task_register_projection import (",
     "from .open_task_register_projection import (",
     "bare import -> relative import"),
    ("domains/work/control/composition_root.py",
     "from product_project import ProductProject, ProjectRootBinding",
     "from .product_project import ProductProject, ProjectRootBinding",
     "bare import -> relative import"),
    ("domains/work/control/composition_root.py",
     "from project_identity_resolver import ApprovedProjectIndex",
     "from .project_identity_resolver import ApprovedProjectIndex",
     "bare import -> relative import"),
    ("domains/work/control/composition_root.py",
     "from snapshot_api import build_snapshot",
     "from .snapshot_api import build_snapshot",
     "bare import -> relative import"),
    ("domains/work/control/project_identity_resolver.py",
     "from product_project import (",
     "from .product_project import (",
     "bare import -> relative import"),
    ("domains/work/control/sidecar.py",
     "from composition_root import build_v3_snapshot, load_approved_index",
     "from .composition_root import build_v3_snapshot, load_approved_index",
     "bare import -> relative import"),
    ("domains/work/control/sidecar.py",
     "import repair_pack_projection",
     "from ..workflow_core import repair_pack_projection",
     "repair_pack_projection moved to domains/work/workflow_core"),
    ("domains/work/control/sidecar.py",
     "import solution_library",
     "from . import solution_library",
     "bare import -> relative import"),
    ("domains/work/control/sidecar.py",
     "from live_gate import evaluate_live",
     "from .live_gate import evaluate_live",
     "bare import -> relative import"),
    ("domains/work/control/sidecar.py",
     "from sse_revision import SseRevisionHub",
     "from .sse_revision import SseRevisionHub",
     "bare import -> relative import"),
    ("domains/work/control/sidecar.py",
     "from snapshot_validator import validate_snapshot",
     "from .snapshot_validator import validate_snapshot",
     "bare import -> relative import"),
    ("domains/work/control/sidecar.py",
     "from workspace_evidence import load_workspace_evidence",
     "from .workspace_evidence import load_workspace_evidence",
     "bare import -> relative import"),
    # --- unified-backend kernel extension: keep the design route table intact,
    # --- let the composition root append /api/v1 routes handled by delegates.
    ("domains/design/design_lab/http_service.py",
     "def make_server(service, token, port=0, *, local_session=False):",
     "def make_server(service, token, port=0, *, local_session=False, extra_routes=(), delegates=()):",
     "AI-WORK-LAB fusion: appendable route table + delegate handlers"),
    ("domains/design/design_lab/http_service.py",
     """    workers = NativeWorkers(service)

    class Handler(BaseHTTPRequestHandler):""",
     """    workers = NativeWorkers(service)

    def _route_table():
        return tuple(ROUTES) + tuple(extra_routes)

    def _resolve(action, match, handler):
        for delegate in delegates:
            fn = getattr(delegate, action, None)
            if fn is not None:
                return fn(handler, match)
        return getattr(handler, action)(match)

    class Handler(BaseHTTPRequestHandler):""",
     "AI-WORK-LAB fusion: route/delegate resolver"),
    ("domains/design/design_lab/http_service.py",
     """                for route in ROUTES:
                    if route.method != self.command:
                        continue
                    target = route_path if route.path_only else self.path
                    if route.exact:
                        if target == route.pattern:
                            return getattr(self, route.action)(None)
                        continue
                    match = re.fullmatch(route.pattern, target)
                    if match is not None and route.accepts(match):
                        return getattr(self, route.action)(match)""",
     """                for route in _route_table():
                    if route.method != self.command:
                        continue
                    target = route_path if route.path_only else self.path
                    if route.exact:
                        if target == route.pattern:
                            return _resolve(route.action, None, self)
                        continue
                    match = re.fullmatch(route.pattern, target)
                    if match is not None and route.accepts(match):
                        return _resolve(route.action, match, self)""",
     "AI-WORK-LAB fusion: dispatch over appended routes/delegates"),
    # --- legacy tests re-pointed at the migrated layout ---
    ("tests/legacy/work/test_repair_state.py",
     '''ROOT = Path(__file__).resolve().parents[2]
for entry in (ROOT / "services" / "control", ROOT / "packages" / "client-neutral-core" / "scripts"):
    sys.path.insert(0, str(entry))''',
     '''ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))''',
     "WORK-LAB layout bootstrap -> target root on sys.path"),
    ("tests/legacy/work/test_repair_state.py",
     "import control_service  # noqa: E402",
     "from domains.work.control import control_service  # noqa: E402",
     "package import on migrated layout"),
    ("tests/legacy/work/test_repair_state.py",
     "import project_temp  # noqa: E402",
     "from domains.work.workflow_core import project_temp  # noqa: E402",
     "package import on migrated layout"),
    ("tests/legacy/work/test_repair_state.py",
     "import repair_pack_projection as projection  # noqa: E402",
     "from domains.work.workflow_core import repair_pack_projection as projection  # noqa: E402",
     "package import on migrated layout"),
    ("tests/legacy/work/test_repair_state.py",
     "import repair_state  # noqa: E402",
     "from domains.work.workflow_core import repair_state  # noqa: E402",
     "package import on migrated layout"),
    ("tests/legacy/work/test_repair_state.py",
     "from canonical_store import RETENTION_EXEMPT_TABLES, CanonicalStore  # noqa: E402",
     "from domains.work.workflow_core.canonical_store import RETENTION_EXEMPT_TABLES, CanonicalStore  # noqa: E402",
     "package import on migrated layout"),
    ("tests/legacy/work/test_repair_pack_projection.py",
     "ROOT = Path(__file__).resolve().parents[2]",
     "ROOT = Path(__file__).resolve().parents[3]",
     "target-root anchor depth"),
    ("tests/legacy/work/test_repair_pack_projection.py",
     '_load("repair_pack_projection", "packages/client-neutral-core/scripts/repair_pack_projection.py")',
     '_load("repair_pack_projection", "domains/work/workflow_core/repair_pack_projection.py")',
     "module moved to migrated workflow_core"),
    ("tests/legacy/work/test_repair_verification.py",
     '''ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "packages" / "client-neutral-core" / "scripts"))''',
     '''ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))''',
     "WORK-LAB layout bootstrap -> target root on sys.path"),
    ("tests/legacy/work/test_repair_verification.py",
     "import issue_projection  # noqa: E402",
     "from domains.work.workflow_core import issue_projection  # noqa: E402",
     "package import on migrated layout"),
    ("tests/legacy/work/test_repair_verification.py",
     "import project_temp  # noqa: E402",
     "from domains.work.workflow_core import project_temp  # noqa: E402",
     "package import on migrated layout"),
    ("tests/legacy/work/test_repair_verification.py",
     "import repair_pack_projection as projection  # noqa: E402",
     "from domains.work.workflow_core import repair_pack_projection as projection  # noqa: E402",
     "package import on migrated layout"),
    ("tests/legacy/work/test_repair_verification.py",
     "import repair_state  # noqa: E402",
     "from domains.work.workflow_core import repair_state  # noqa: E402",
     "package import on migrated layout"),
    ("tests/legacy/work/test_repair_verification.py",
     "import repair_verification as rv  # noqa: E402",
     "from domains.work.workflow_core import repair_verification as rv  # noqa: E402",
     "package import on migrated layout"),
    ("tests/legacy/work/test_repair_verification.py",
     "from canonical_store import CanonicalStore  # noqa: E402",
     "from domains.work.workflow_core.canonical_store import CanonicalStore  # noqa: E402",
     "package import on migrated layout"),
    ("tests/legacy/design/test_knowledge_library.py",
     "REPO = Path(__file__).resolve().parents[2]",
     "REPO = Path(__file__).resolve().parents[3]",
     "target-root anchor depth"),
    ("tests/legacy/design/test_assistance_plan.py",
     "REPO = Path(__file__).resolve().parents[2]",
     "REPO = Path(__file__).resolve().parents[3]",
     "target-root anchor depth"),
    ("tests/legacy/design/test_target_profile.py",
     "REPO = Path(__file__).resolve().parents[2]",
     "REPO = Path(__file__).resolve().parents[3]",
     "target-root anchor depth"),
    ("domains/work/workflow_core/canonical_store.py",
     "    from artifact_flow_policy import secret_value_paths  # noqa: PLC0415 - shared predicate, no cycle",
     "    from .artifact_flow_policy import secret_value_paths  # noqa: PLC0415 - shared predicate, no cycle",
     "lazy sibling import -> relative (module-level site)"),
    ("domains/work/workflow_core/canonical_store.py",
     "        from artifact_flow_policy import secret_value_paths  # noqa: PLC0415 - shared predicate, no cycle",
     "        from .artifact_flow_policy import secret_value_paths  # noqa: PLC0415 - shared predicate, no cycle",
     "lazy sibling import -> relative (occurrence 1)"),
    ("domains/work/workflow_core/canonical_store.py",
     "        from artifact_flow_policy import secret_value_paths  # noqa: PLC0415 - shared predicate, no cycle",
     "        from .artifact_flow_policy import secret_value_paths  # noqa: PLC0415 - shared predicate, no cycle",
     "lazy sibling import -> relative (occurrence 2)"),
    ("domains/work/workflow_core/canonical_store.py",
     "    import project_temp",
     "    from . import project_temp",
     "lazy sibling import -> relative"),
    ("domains/work/workflow_core/canonical_store.py",
     """                "SUM(total_tokens) AS tokens, MAX(observed_at) AS observed_at "
                "FROM usage_samples GROUP BY provider, model"
            ).fetchall()
            # `SUM` ignores NULLs, so a group of three samples where two are unknown used to arrive as
            # one bare number with nothing to say it covered a third of the rows -- the same
            # unknown-as-exact defect one level above the row, just aggregated. The coverage words are
            # the collector's existing FULL/PARTIAL/NONE; the number of contributing rows travels with
            # the sum so a reader never has to infer it.
            usage_summary = []
            for row in usage:
                item = dict(row)
                samples, with_tokens = item["samples"], item["samples_with_tokens"]
                item["token_coverage"] = (
                    "NONE" if not with_tokens else "FULL" if with_tokens == samples else "PARTIAL"
                )
                usage_summary.append(item)
""",
     """                "SUM(total_tokens) AS tokens, MAX(observed_at) AS observed_at, "
                "SUM(quality = 'EXACT_SOURCE') AS exact_source_samples, "
                "SUM(quality = 'UNKNOWN') AS unknown_quality_samples, "
                "SUM(CASE WHEN quality = 'EXACT_SOURCE' THEN total_tokens END) AS measured_tokens, "
                "SUM(CASE WHEN quality = 'UNKNOWN' THEN total_tokens END) AS unattributed_tokens, "
                "SUM(CASE WHEN quality IS NULL OR quality NOT IN ('EXACT_SOURCE','UNKNOWN') "
                "THEN total_tokens END) AS other_quality_tokens, "
                "SUM(cost_reconciled IS NOT NULL) AS samples_with_reconciled_cost, "
                "SUM(cost_estimate IS NOT NULL) AS samples_with_estimated_cost, "
                "SUM(cost_reconciled) AS cost_reconciled_total, "
                "SUM(cost_estimate) AS cost_estimate_total "
                "FROM usage_samples GROUP BY provider, model"
            ).fetchall()
            # `SUM` ignores NULLs, so a group of three samples where two are unknown used to arrive as
            # one bare number with nothing to say it covered a third of the rows -- the same
            # unknown-as-exact defect one level above the row, just aggregated. The coverage words are
            # the collector's existing FULL/PARTIAL/NONE; the number of contributing rows travels with
            # the sum so a reader never has to infer it.
            usage_summary = []
            for row in usage:
                item = dict(row)
                samples, with_tokens = item["samples"], item["samples_with_tokens"]
                item["token_coverage"] = (
                    "NONE" if not with_tokens else "FULL" if with_tokens == samples else "PARTIAL"
                )
                # Measured and estimated never share a number. The row's own `quality` word says
                # which it is -- the in-repo collector writes EXACT_SOURCE for a value read from
                # a source with a head and UNKNOWN otherwise (`orchestration/collectors.py:243`,
                # `:393`), and the money side separates `cost_estimate` (an estimate) from
                # `cost_reconciled` (a reconciled figure). An aggregate that dropped all three
                # could not answer 「实测与估计分开」 at all: a group of estimated cost and a
                # group of reconciled cost projected identically. Unknown stays null rather than
                # 0, and any quality word the projection does not know is counted in `OTHER`
                # rather than vanishing from the split.
                item["quality_samples"] = {
                    "EXACT_SOURCE": item["exact_source_samples"],
                    "UNKNOWN": item["unknown_quality_samples"],
                    "OTHER": (samples - item["exact_source_samples"]
                              - item["unknown_quality_samples"]),
                }
                item["tokens_by_quality"] = {
                    "EXACT_SOURCE": item["measured_tokens"],
                    "UNKNOWN": item["unattributed_tokens"],
                    "OTHER": item["other_quality_tokens"],
                }
                reconciled = item["samples_with_reconciled_cost"]
                estimated_cost = item["samples_with_estimated_cost"]
                item["cost_coverage"] = {
                    "reconciled": ("NONE" if not reconciled
                                   else "FULL" if reconciled == samples else "PARTIAL"),
                    "estimated": ("NONE" if not estimated_cost
                                  else "FULL" if estimated_cost == samples else "PARTIAL"),
                }
                usage_summary.append(item)
""",
     "usage projection: quality (EXACT_SOURCE / UNKNOWN, the collector's own words) and the two cost columns now travel through the aggregate, so a measured token or a reconciled cost cannot be read as an estimate; unknown stays null instead of 0, and a quality word the projection does not know is counted in OTHER instead of vanishing"),
    ("tests/legacy/work/test_repair_pack_projection.py",
     '_load("issue_projection", "packages/client-neutral-core/scripts/issue_projection.py")',
     '_load("issue_projection", "domains/work/workflow_core/issue_projection.py")',
     "module moved to migrated workflow_core"),
    ("tests/legacy/work/test_repair_verification.py",
     '(ROOT / "services/task-governance/completion_authority.py")',
     '(ROOT / "domains/work/control/completion_authority.py")',
     "authority module migrated to domains/work/control"),
    ("tests/legacy/work/test_repair_verification.py",
     '"services/task-governance/completion_authority.py or move the verdict there"',
     '"domains/work/control/completion_authority.py or move the verdict there"',
     "authority path reference updated"),
    ("tests/legacy/design/test_knowledge_library.py",
     "(REPO / 'src/design_lab/knowledge_library.py')",
     "(REPO / 'domains/design/design_lab/knowledge_library.py')",
     "source-scan target moved to migrated design package"),
    ('domains/design/design_lab/http_service.py',
     """#: A readback that cannot be produced is not a readback with nothing in it. The status carries
#: whether the operator can fix it by looking (503: this checkout has no ledger / no git subject)
#: or whether code and contract have diverged and a person must change something (500).
EVIDENCE_READBACK_STATUS = {
    'EVIDENCE_LEDGER_ABSENT': 503,
    'EVIDENCE_CONTRACT_ABSENT': 503,
    'EVIDENCE_SUBJECT_UNRESOLVABLE': 503,
    'EVIDENCE_LEDGER_REJECTED': 500,
    'EVIDENCE_CONTRACT_UNLOADABLE': 500,
    'EVIDENCE_CONTRACT_VIOLATION': 500,
    'EVIDENCE_PROJECTION_OVERFLOW': 500,
}""",
     """#: A readback that cannot be produced is not a readback with nothing in it.
#: The three status classes are different messages to the operator, and conflating them sends
#: them to the wrong place:
#:   409 -- the request is fine and the service is healthy; this checkout simply does not carry
#:           the artifact the readback describes. In the fused candidate that is the normal
#:           shape: DESIGN-LAB's task ledger ships as packaged source material
#:           (``domains/design/design_lab/resources/repo/design-lab/config/…``), and reading it
#:           as *this* checkout's ledger would pair another repository's task state with this
#:           repository's commit -- exactly the substitution the readback refuses. A 5xx here
#:           told a reviewer to go look for a broken store; the measured 503 on
#:           ``GET /api/evidence-projection`` was registered as 缺陷 for that reason.
#:   503 -- the artifact should be readable here and is not (no contract on disk, no git
#:           subject): that is an environment the operator can repair.
#:   500 -- code and contract have diverged, so a person must change something.
EVIDENCE_READBACK_STATUS = {
    'EVIDENCE_LEDGER_ABSENT': 409,
    'EVIDENCE_CONTRACT_ABSENT': 503,
    'EVIDENCE_SUBJECT_UNRESOLVABLE': 503,
    'EVIDENCE_LEDGER_REJECTED': 500,
    'EVIDENCE_CONTRACT_UNLOADABLE': 500,
    'EVIDENCE_CONTRACT_VIOLATION': 500,
    'EVIDENCE_PROJECTION_OVERFLOW': 500,
}

#: Named refusals carry what the refusal means, because the absence of a readback is easily
#: misread as an absence of problems. The contract for the readback itself
#: (``evidence-projection.schema.json``) states that an empty ``receipts`` list never means
#: "the evidence is fine", which is why this branch answers with a refusal and a sentence
#: instead of a 200 with an empty projection.
EVIDENCE_REFUSAL_MEANING = {
    'EVIDENCE_LEDGER_ABSENT':
        '本检出没有证据账本，所以没有任何证据状态可读；这不是「全部通过」，也不是存储故障。',
}""",
     "2026-10-31: the readback's refusal for a checkout without a ledger is a deployment fact, not a server outage; while it answered 503 the route was registered as 缺陷 in migration/route-surface.csv and sent a reviewer to look at a store that is fine"),
    ('domains/design/design_lab/http_service.py',
     """                payload = {'error': exc.code}
                if exc.details:
                    payload['detail'] = exc.details[:10]""",
     """                payload = {'error': exc.code}
                if exc.details:
                    payload['detail'] = exc.details[:10]
                meaning = EVIDENCE_REFUSAL_MEANING.get(exc.code)
                if meaning:
                    payload['meaning'] = meaning""",
     "2026-10-31: the readback's refusal for a checkout without a ledger is a deployment fact, not a server outage; while it answered 503 the route was registered as 缺陷 in migration/route-surface.csv and sent a reviewer to look at a store that is fine"),
]


INIT_FILES = [
    "domains/__init__.py",
    "domains/design/__init__.py",
    "domains/work/__init__.py",
    "domains/work/workflow_core/__init__.py",
    "domains/work/control/__init__.py",
]

#: 本仓新增、不是来源树复制件的文件。迁移器不写它；只有实际字节与声明匹配时才认领，
#: 否则仍列入 unmanaged，不能用路径白名单掩盖后续漂移。
LOCAL_ADDITIONS = {
    'domains/design/design_lab/resources/repo/integrations/automation-connector-evidence.json': ('c26c6cee1de870864b7fbd6e67946a252534abab2f259e253e3559cf6902e4c6', 2939,
        "Project-local connector evidence extracted from the historical delivery manifest."),
    "domains/design/design_lab/readiness/capability_evidence.py": (
        "8df3e2c2e428dda9aaab1bbd401d43b0020b6f7304d50a36a641a0dbc727c287", 3815,
        "按当前经复验的收据计算设计能力证据等级。"),
    "domains/design/design_lab/project_state.py": (
        "17ef740075fb2c35ddc2351e308d3cfcaba751d7060204be6e1f5767d9d2de9e", 1756,
        "交接时校验来源项目阶段和回退历史。"),
    "domains/design/design_lab/design_commands.py": (
        "545bc4519a3c768a8d6a13322ae4e3fb31dd57c906ce730aee2c97385c8be166", 2108,
        "设计交接声明的能力、命令与项目约束。"),
    "domains/design/design_lab/assurance/quality_scoring.py": (
        "5c58c1fdce159e728ff528b7ad799ec991d732dff36812c3f449a98826ddb134", 2975,
        "离线设计评分政策入口，保留单项下限及硬阻断。"),
    "apps/workbench/handoffs.ts": (
        "d5f765e93263de2a1a7746945cc79b3b327399bf013099e4b7ed4b5a471211d1", 157762,
        "2026-12-23 项目列表使用真实对象、待评审和活动记录，固定统一项目身份后才链接任务/画布；历史地址重复拒绝，真实合成两窗与注入负例分开；前版 017e43e10fa928d41dac45668e8c805d786445c88804547259e24059fe6dc993 保留，不迁移旧验收。"
        "2026-12-23 媒体任务和固定版本主语更明确，历史依据与现时分离，两个真实桌面视口实际100%原帧首屏和共享时轴同屏；Agent账本与执行状态、真实数量、清除焦点；前版 a0121e3521f7a519cb2fde385be955b3f561303f36a88747ad1a88aef9239284 保留，不替代旧验收。"
        "2026-12-23 媒体任务收起导航并保持DOM，真实浏览器命中修复，双版公共时间轴在视频前且两桌面尺寸首屏可用，治理字段压缩；前版 4f99a81fdf4441ce6ea74eeb46798c789c647660704246133f533e99934f13f8 保留，不迁移历史验收。"
        "2026-12-23 固定版本历史审片时码复用 Media Chrome MIT 分段几何，真实双版/冷启/固定视频验证；上一登记 73155d28e9cdd75a7a38cf3525c36bdf49a60b2894103cdaedd40847603bc6c2 保留，不改变历史验收。"
        "2026-12-23 正式V3视觉增量，上一候选 e611375a492c87a86e3b272984ab30b96f517f33429d0ad1abd662948c905e19 保留，独立构建及浏览器证据单列；不变更历史验收。"
        "2026-12-23 当前固定成果历史与现时证据真实双窗、0浏览器写、故障/恢复/历史版本；原登记 8b969cae3fbca4c5e64a6e25e03f705f68050a2e421fc572f5b9516fd9464428 保留，不挪旧验收。 2026-12-23 新开工真实浏览器：首启真实提示词与工具入口、需求固定项目、已有旧方案不自动选、主区布局和焦点，2窗对照及显式两写读回；当前候选独立验证，旧登记 9df641001663a8d536818fd2665722f31506adf75b5c266e39781d71e003307a 保留，不迁移旧验收。 2026-12-23 最新正式工作台人工交接与固定成果画布及治理检视，原本仓登记 c570f1f88eefaa7de23faa3bf7dddd8115b6c0aee48d480fd0d1c23b38d7af1d (47233B)，真两入口×2窗×空/有任务8组。"
        "融合工作台的人工任务包、版本原件及评阅入口。"),
    "domains/design/design_lab/runtime/sqlite_open.py": (
        "1f761daa72a0cdf1e917c76ca7c09fb60b60918ccdbb60cfbc021a4e22570c41", 4661,
        "本仓的 SQLite 路径诊断；不是来源文件，迁移器不能重建或覆盖"),
}




def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def sha256_bytes(payload: bytes) -> str:
    return hashlib.sha256(payload).hexdigest()


#: Destination-relative posix paths whose bytes are expected to differ from the
#: source, because this tool applies a documented patch to them.
PATCHED_TARGETS = frozenset(rel for rel, _old, _new, _reason in PATCHES)

#: Files whose target bytes are intentionally NOT "source + declared patch": they carry
#: rework from earlier audit rounds or from this round's test repairs, expressed as edits
#: too interleaved to restate as one anchor pair. Each entry attests the exact bytes
#: (sha256 + length) and the measured line delta against the read-only source, so
#: "modified on purpose" is a checkable statement. The migration still refuses to write
#: these files; the attestation only distinguishes *declared* rework from *unexplained*
#: rework, which is the thing the plan used to lump together.
DECLARED_REWORK = {
    'domains/design/design_lab/assurance/rights_ledger.py': (
        '3afeb3757691f0223ca26d6d59307027c25120ab0e1909802bfd16a40a32bc4f', 27208, 33,
        '2026-12-23 真实隔离SQLite双连接串行化替代守卫与写入，保持旧历史分叉可读及既有提交语义；源登记 e7c1841ec491a55cd3fb868de1f5edfa7299465bae4772f483be0442e1946e23 保留。'),
    'domains/design/design_lab/rights_review.py': (
        '46aba27f35c7fca1682f856c774750de26f26a26b470a33ca6d8551630f26882', 12218, 37,
        '2026-12-23 真实隔离HTTP按合同区分可选与必填；空值仍幂等，未知、缺必填及类型门禁保持。上一登记 9d9bb17557e87ff9ba411a62eb67ad7799c56a3c7d9dbcba409aa47fc489f6ba 保留。 2026-12-23 精确请求身份与事务幂等重放，隔离合成磁盘双连接验证；旧源 be2931d0f57ab00c15986c5d6f5364044d054e814a229d1180486bab97173375 保留。'),
    'domains/design/design_lab/knowledge_library.py': (
        'c170809ae82521a2867f7272dd44deec66fbf451f92d1d70c1578e76d39e1f84', 68212, 332,
        '2026-12-23 轻量canonical身份与digest校验，FTS重建排除损坏，可信元数据找回；重复导入事务拒绝损坏历史，真实p95与89回归。 前一登记 db41ec56556ba8ac30887959d8eb439bd57200ed60ac3eebe91fda6ba83979e2 (64004B)，2e3f9cf源 616201d653d13b9ae3721a6cdff812ddfad5eb588abd26c4455bbfec00db35cf，实际相对HEAD +137/-56，不迁移旧验收。固定修订正文实际摘要、历史元数据同版绑定、schema拒绝损坏且不回退/不写库；原复制登记2e3f9cf 616201d653d13b9ae3721a6cdff812ddfad5eb588abd26c4455bbfec00db35cf，真实相对HEAD +27/-3，旧2/11现11/11。 知识修订和 FTS 派生索引在确定事务中更新；同版本抢写仅一方落盘，区分过期修订与短时存储繁忙。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +92/-64 行，第三格为增删合计，不替代来源行差。 2026-12-23 云端与Phase9合流，原登记 deffad9cd10dd1e991e86bca58bc358d6eb26f670c98746d21d69d67aea7d801 (67235 bytes); f7b933fad5aa1eeb9d14a64adfad010a909fc8aa43be68ad79b64d6d5c996772 (63644 bytes) 保留；当前摘要和差异对应实测源码，不迁移历史验收。'),
    'apps/workbench/vite.config.ts': (
        'd2d0ae144418629bc4ba5c23f9bd94264378fba1d812e46e9304192f215dcaa1', 4870, 11,
        '2026-12-23 固定版本历史审片时码复用 Media Chrome MIT 分段几何，真实双版/冷启/固定视频验证；上一登记 562a71b490cb9a5597ffd092db78031efb06b23411a4f9ba29117ffe7ea85ec1 保留，不改变历史验收。正式构建加入已复用 OpenDesign Apache-2.0 和 FreeFrame MIT 原许可及精确版本；原复制登记/2e3f9cf 481796c141db73dbad4452ccc09e82457a5be62643312b066cad054872f18c83。实际相对HEAD +7/-1，两次构建一致，不冒领旧产物证据。 历史迁移后 f4ffcaba942cb684dc661001e3fdb5e14fc59903 为正式 Vite 包增加 Panzoom 原许可证与版权横幅（该历史提交 +9/-0），本次配置字节与 2e3f9cf 完全相同；此前未补该历史变化的登记。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +0/-0 行，第三格为增删合计，不替代来源行差。 2026-12-23 云端与Phase9合流，原登记 d2d0ae144418629bc4ba5c23f9bd94264378fba1d812e46e9304192f215dcaa1 (4870 bytes); 481796c141db73dbad4452ccc09e82457a5be62643312b066cad054872f18c83 (3880 bytes) 保留；当前摘要和差异对应实测源码，不迁移历史验收。'),
    'domains/design/design_lab/assurance/production_preflight.py': (
        'abac567ef491b90852d0fabad527d5d61aa889fa83ba2c2d3f24817dc04ff779', 25451, 68,
        '按明确指定交付包版本验证受限归档的实际字节，不回退到最新版本；预检重测不等于历史回执或真人验收。 前驱 5771ac0884c833efa71f7bf9dd23a1a470293889（树 9220a29b088739dc628e27a647be9834eb4e539d）与复制清单源、目标字节相同；git diff --ignore-cr-at-eol --numstat：+61/-7，第三格为增删合计。'),
    'domains/design/design_lab/native_assets.py': (
        'd73d2aaab2d4f2eb2138a3e4d8097a0b2a32fe4c95db92590114226139c3f3a3', 6085, 10,
        '增加显式交付包历史读回、确定性排序与截断标记；默认继续列当前版，读回仍只属元数据。 前驱 5771ac0884c833efa71f7bf9dd23a1a470293889（树 9220a29b088739dc628e27a647be9834eb4e539d）与复制清单源、目标字节相同；git diff --ignore-cr-at-eol --numstat：+5/-5，第三格为增删合计。'),
    'apps/workbench/route-address.ts': (
        'cb8b478a862feae0157e62d40c9e042418a1632ba59412f59db544dbcee525a0', 7262, 14,
        '新增素材固定深链接，校验项目、资产、版本和摘要形状；无效链接不改用别的素材。 前驱 5771ac0884c833efa71f7bf9dd23a1a470293889（树 9220a29b088739dc628e27a647be9834eb4e539d）与复制清单源、目标字节相同；git diff --ignore-cr-at-eol --numstat：+14/-0，第三格为增删合计。'),
    'domains/design/design_lab/assistance_plan.py': (
        'fdc1d132fd413feed4446390e9e5084a2567dd150e5078f97ae76c0df1b78bce', 61561, 149,
        '2026-12-23 实际固定知识内容核对，旧计划引用状态不冒CURRENT，普通新引用拒绝坏内容、既有prompt专门校验保留。 前一登记 4d91109e3f435ccd699593e07ed593fc06ca4ad22bd21ab77c94edcc4b08eaae (58746B)，2e3f9cf源 4d91109e3f435ccd699593e07ed593fc06ca4ad22bd21ab77c94edcc4b08eaae，实际相对HEAD +28/-8，不迁移旧验收。复用已确认提示词时在同一事务核对固定引用，保留既有引用请求。 已固定知识引用从数据库原正文核对摘要，并按版本解析，不将新修订替代旧证据。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +97/-43 行，第三格为增删合计，不替代来源行差。 2026-12-23 云端与Phase9合流，原登记 99f777da86a17773fbf3ef5b9702e0e2f2bfa7c1d7afef96e2e214518db5ebf4 (59578 bytes); b616e44f47c3950f9ac36954b3cf79fe2000adb581f2da0ef8cf4e52f1e8262f (61466 bytes) 保留；当前摘要和差异对应实测源码，不迁移历史验收。'),
    'domains/design/design_lab/plan_export.py': (
        '38baa0ecb7595524fac4fa37e9333bfdc3f9625abe38463f04ccb3da8b714803', 25242, 6,
        '计划导出来源固定知识版本，确认快照正文与摘要一致后再读回。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +6/-0 行，第三格为增删合计，不替代来源行差。'),
    'domains/design/design_lab/analysis/capability_library.py': (
        '8dea57d961262b66ae485574cb72d1704b48e3ae09b51687812f16d80e55536f', 14182, 1,
        '就绪度与 Adobe 桥接改读项目内唯一资源。'),
    'domains/design/design_lab/readiness/model_radar.py': (
        '3e0d18916ddc835afe11ab063d9c28dde8e68366eecfcc04420fe1059f4de3d2', 12225, 1,
        '就绪度与 Adobe 桥接改读项目内唯一资源。'),
    'packages/contracts/schemas-design/capability-library.schema.json': (
        '7ff752dd4b981b57d29c9a90806b1124c71a479e360e107edbd94a9d5f8e11a6', 9865, 1,
        '就绪度与 Adobe 桥接改读项目内唯一资源。'),
    'domains/design/design_lab/analysis/model_manifest.py': (
        '5e8235f1380f841b7483d99b23c3618ce80fef963f5946b4b319e7e81b2ea5ca', 13184, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/assurance/qa_plane.py': (
        '314508a7f5483ef377330909c29a27e2ed8664d1c4770d0ed314da5d074c36e5', 30852, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/assurance/quality_record.py': (
        'a282d5e910edae3eeebad10a00837b9b5972a545e378159dbe3322d014ac6fba', 15935, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/creative/creative_job.py': (
        'b1a865d199845577e1fb29aa161f291b43677e279af0644aa40579e109e090a8', 8044, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/creative/generative/model_assets.py': (
        'c7f0b79a16b6bdd0e618ccd3134ae7fdf6d3362cc5d7ccfbbfe28ce2f309971d', 14634, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/creative/generative/remote_provider.py': (
        'b6ca2b94a788c2a611b6fd8014de4d834bb807f68fc0762cdd0444d7fb30cb38', 10342, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/creative/media/__init__.py': (
        '7aeb0f80acb7cc53de9638c24b521a565692442492429a1e159788c72155f77b', 6788, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/creative/media/audio_provider.py': (
        '31a8a4435ec38cc7c848a4c22713cd0c48003a9e93fdcfd48d90e64d9c6aa631', 34671, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/creative/media/three_d.py': (
        'c4d0f431f08a1341269247831da05ce9c357f111260d6bd61960db78dc9edd89', 46401, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/design_layer.py': (
        '480aed7de7ecffedf9afee2fcd3ddf14153add199f8bfd2d8ce24449a2ffebfd', 71586, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/governance/evidence_readback.py': (
        'c302d0ce913a8908eefe95f08eb3c32f435dc614414c2868a6c76d6a0729a091', 8112, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/governance/r5_contract.py': (
        'a22e04167a85c0b861761ce5fe23691a0c514fd9d995a9c676ac65541395e92d', 7099, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/interop/delivery_receipt.py': (
        '6c50c4266c6813b957a248223b0b46c5fbd5393800acbddfedeee4c61d08eadb', 33968, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/interop/dtcg.py': (
        'df80f96b926f482b60e571077350545957cc9513d25f0c11178370d930854e44', 44980, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/interop/penpot.py': (
        '2aea1e35d7fb4b753500690081a2b663ea82a83d9139f39ef82be0a3a3e2be1a', 31111, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/interop/provenance.py': (
        '3672c5f88aa7726ecf9b9a4b3665fc5572c3a040aaa989082a22deea89da97fc', 25776, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/interop/timeline.py': (
        '06795108c3bca69ec07af22aea47a9b6aefb05b99db58a6c6486aaf44df65b8f', 41298, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/resources/repo/design-lab/config/product-manifest.json': (
        '4fc9a5fc473bff11e742429044939458dee92d4f17cf5658b89632ea697aa259', 12077, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/resources/repo/design-lab/config/state-vocabularies.json': (
        '752c5a50eac9d88ba5da157e97144013508b806b4d6f9373380dc42af60f48fa', 5229, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/runtime/profile_resolver.py': (
        '79c215ba43bbd387483100094319784a9f3ea4e1bc3980eb2406ddaf419504e4', 13066, 1,
        '设计合同读取或引用统一到项目公开契约目录。'),
    'domains/design/design_lab/automation_connectors.py': (
        'a3fcfc8e3c6ce3d90d2495006cfee266eb53bd607f83a57ed47d031a668b041f', 8343, 7,
        'Load project-local connector evidence instead of a historical archive manifest.'),
    'packages/capabilities/reconstruction/runtime_roots.py': (
        'fe1a3c37007d6402945f4113407be3714d135ba9b0fed20b7d50c857b19f6ad8', 2376, 9,
        '安装态重建可显式选择所属工作区，写入沿用项目路径守卫。'),
    'packages/capabilities/reconstruction/providers/registry.py': (
        '5c99751ff8cc090082ebf927d2df0069cb1851ddb536b72cf20da533cf325d83', 39531, 12,
        '重建模型登记从当前项目资源读回，读取元数据时无需初始化工作区。'),
    'apps/workbench/index.html': (
        '4b0c2e222293d0615f4c04a812683db4a9d35cb75b07f22d72580590453c7cb4', 12238, 4,
        '2026-12-23 正式兼容工作台保持原调用、统一白橙品牌及导航、组件语义对比度和真实空项目入口；28页两桌面/空有数据112实际入口复验，前版 c273f62da2488ee7fecb04733222d6957206ecd87205469150e67c6afbdc8fa8 保留，不迁移旧验收。统一工作台入口与设计专项页面使用 AIWORKLAB 产品身份。'),
    'apps/workbench/ui-primitives.ts': (
        '214c3e91cbeb6b3fe731d09b50331ae5bbbdb8e38ee0df3e271078be0e514cc4', 8594, 5,
        '2026-12-23 云端候选：原登记 71a73c00728fea50f6c47c2bb80505253186ef03360d22a0e5734c15ecc19749 (8470B)，基线 2e3f9cf 实测 71a73c00728fea50f6c47c2bb80505253186ef03360d22a0e5734c15ecc19749 (8470B)，本次相对基线 +4/-1；当前代码的固定回读、素材画布、导航及浏览器测试按独立证据核对，不迁移旧版验收。disconnectedNotice 从完整句收成状态词「未读回」，原因归外壳顶部那条离线提示；emptyWording 的说明行相应改成「连接服务后这里才有内容。」。'),
    'apps/workbench/tests/appshell.mjs': (
        'c7bd01139622e966e9ccc856936687bc812d892d4a8995b2788abc66efefdad8', 261042, 26,
        '2026-12-23 云端候选：原登记 dd6d5e8e81575cb2760a90e93e0ed8abd4caf5f4cd911efd051e213c2555ff82 (259965B)，基线 2e3f9cf 实测 dd6d5e8e81575cb2760a90e93e0ed8abd4caf5f4cd911efd051e213c2555ff82 (259965B)，本次相对基线 +20/-6；当前代码的固定回读、素材画布、导航及浏览器测试按独立证据核对，不迁移旧版验收。04#L11：四条断言钉住 executions 的表项与分发（+4 行）。2026-12-05 另改未连接态计数字面量：disconnectedNotice 收成状态词后，原判据数不到，改为数未连接态专属的三种说法之一（比原判据更严）。 本轮覆盖工具与连接目录及原归属入口。 本轮相对已核验前驱 5771ac0884c833efa71f7bf9dd23a1a470293889（树 9220a29b088739dc628e27a647be9834eb4e539d），git diff --ignore-cr-at-eol --numstat：+18/-12；第三格为增删合计，不替代原来源行差。'),
    'domains/design/design_lab/governance/reporting.py': (
        '945a4176a1295dda0d6573d4b7c743af21a61b02dfa21696c6fde3a912f3e448', 42605, 4,
        '设计运行证据只在其受测提交上有效。'),
    'domains/work/workflow_core/canonical_store.py': (
        'f000864cf05ac48fa5a7f85b02a6f8aed597065247cd06c3def8b7d8148c356b', 94999, 66,
        '严格核对用量字段类型、已入库记录和聚合证据；不把治理估计、真费用或错误计量混为一谈。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +59/-7 行，第三格为增删合计，不替代来源行差。'),
    'domains/design/design_lab/creative/generative/workflow_provider.py': (
        '626a184ce42a3298e5c8cdf2d7e845705d0dbddc8536479503da76cdfa28144d', 13723, 15,
        'Provider 声明在发布前检查逻辑端点及已注册能力。'),
    'apps/workbench/style.css': (
        'ca081d5d928a2632b9fe34fafff09c31c1286de52c5cf37b294af733a72f7216', 227685, 623,
        '2026-12-23 项目列表使用真实对象、待评审和活动记录，固定统一项目身份后才链接任务/画布；历史地址重复拒绝，真实合成两窗与注入负例分开；前版 7aa02a40a913bcfaeea26ae60ebdddb2d1bacd62980e7883ff387aa3cde72a0c 保留，不迁移旧验收。2026-12-23 正式兼容工作台保持原调用、统一白橙品牌及导航、组件语义对比度和真实空项目入口；28页两桌面/空有数据112实际入口复验，前版 9687be6d85148c55975264da65c3d5ac102749e3a96bd4745b7a8356133e3398 保留，不迁移旧验收。2026-12-23 媒体任务和固定版本主语更明确，历史依据与现时分离，两个真实桌面视口实际100%原帧首屏和共享时轴同屏；Agent账本与执行状态、真实数量、清除焦点；前版 c2e27e1a72316ed17ac034f39d8bd69cdb0d8c8d8741d107e497d7cdd3010870 保留，不替代旧验收。2026-12-23 媒体任务收起导航并保持DOM，真实浏览器命中修复，双版公共时间轴在视频前且两桌面尺寸首屏可用，治理字段压缩；前版 4d3b2d27c36ea24f1a3e962090d23b18889ca5cfda70b1719e54b65348c66feb 保留，不迁移历史验收。2026-12-23 固定版本历史审片时码复用 Media Chrome MIT 分段几何，真实双版/冷启/固定视频验证；上一登记 b922d5f1437f98b54815cab125deb04e84b61322070da3c93e16a7e9a8b5b994 保留，不改变历史验收。2026-12-23 正式V3视觉增量，上一候选 8dfd3d3ab2518defe92a806fad76050b9c3952a22034223cbd90784e1148429f 保留，独立构建及浏览器证据单列；不变更历史验收。2026-12-23 当前固定成果历史与现时证据真实双窗、0浏览器写、故障/恢复/历史版本；原登记 3df0e4d95236005626d9b6101049a532712575df7f3956ed3ac9d99b82935edc 保留，不挪旧验收。 2026-12-23 实际工具目录字段、领域筛选、固定登记路由与旧项目隐藏预读延迟；12组两窗真实Core服务、失败注入与旧页补读均核，旧候选 6e8f91e11a3c9d16832ea25a3e6c547d53f4e3fad4586e1277dc347fb3de67b7 保留，不挪旧验收。 2026-12-23 新开工真实浏览器：首启真实提示词与工具入口、需求固定项目、已有旧方案不自动选、主区布局和焦点，2窗对照及显式两写读回；当前候选独立验证，旧登记 0dabbc5ed7bbbb9424fe195df1e20c388f366d61aee3c9de69df07d3edc32f1b 保留，不迁移旧验收。 2026-12-23 Agent治理紧凑工具栏和按需检视器，真实两入口×2窗×空/合成任务8组。 前一登记 f26ba74313c0564b5784cce030d9324780dfd63460c26a1a6ee1a2f3d9f18015 (181928B)，2e3f9cf源 35f04bed63fe9856e6a36bcdaecb21f84101b53c4cb81ebcca829da52ae8d3f6，实际相对HEAD +98/-6，不迁移旧验收。2026-12-23 云端候选：原登记 605dd0a66c152efff1027d06370bf4ac0864d6a143a202723d0b2a1d5e482083 (134524B)，基线 2e3f9cf 实测 35f04bed63fe9856e6a36bcdaecb21f84101b53c4cb81ebcca829da52ae8d3f6 (174738B)，本次相对基线 +92/-6；当前代码的固定回读、素材画布、导航及浏览器测试按独立证据核对，不迁移旧版验收。V2 工作台布局、操作层级及保留入口样式。 本轮补工具与连接目录布局与视觉。 本轮相对已核验前驱 5771ac0884c833efa71f7bf9dd23a1a470293889（树 9220a29b088739dc628e27a647be9834eb4e539d），git diff --ignore-cr-at-eol --numstat：+97/-0；第三格为增删合计，不替代原来源行差。 仅包装原件和交付档的局部排版，统一折行和空隙；不隐藏信息或修改普通任务入口。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +610/-0 行，第三格为增删合计，不替代来源行差。 2026-12-23 云端与Phase9合流，原登记 f654f9bfe7beab85dbe1b524805e0e53b50626f3428fcdd99e9ae1e5ceb2caac (208204 bytes); c90e5b4d46583a54c3320dbe5ed19f744154e026731a37bb549ec148f6e92caa (214145 bytes) 保留；当前摘要和差异对应实测源码，不迁移历史验收。 2026-12-23 固定提示词内容优先与按需表单，实测双窗固定读回及冷启损坏拒签4/4，前驱 490b24b53dd1b4e7ca97d26632cb39ad7ff81c8311cf23a472d7d797976e11e7 保留；候选未提交。'),
    'domains/design/design_lab/image_assets.py': (
        'e9e5194f4d32d65b7d9d4e408cdbe7a29c544eeb87f161bdeba442a9c4cc9050', 11170, 39,
        '2026-12-23 固定PNG/JPEG有界流式SHA，真实旧V2错绑、丢失与复原，专业签收test-only。原登记 6b14141293449db8b8ca68f147931c8d807834f37894cb8eaf3a87b45a43e19c 保留。 任务交接可按项目、资产及固定版本号复用原件的字节校验，原有内容入口默认读取当前版。 本轮固定素材版本并核对请求摘要。 本轮相对已核验前驱 5771ac0884c833efa71f7bf9dd23a1a470293889（树 9220a29b088739dc628e27a647be9834eb4e539d），git diff --ignore-cr-at-eol --numstat：+4/-2；第三格为增删合计，不替代原来源行差。'),
    'domains/design/design_lab/runtime/audit_trail.py': (
        'e45a738740caa33c7e7a5af5e6ca043aea8612aa1ef34257ee13ac3d6c56a944', 4633, 7,
        '审计日志读面使用共享 SQLite 路径判据，不把不可达的已有数据库当成缺席；来源原件保留在历史区，反例见 tests/unified/test_v38_project_store_paths.py。'),
    'domains/design/design_lab/creative/store.py': (
        '742a51fa04eead8a1b7637b6b3ae15037ac6d15d9f2bc173714784e1bce8215c', 11123, 5,
        'SQLite 长路径错误在存储层按系统访问和权限证据具名；真实 HTTP 与拒写反例见 tests/unified/test_v38_project_store_paths.py；来源原件在历史区按登记摘要保留。'),
    'domains/design/design_lab/runtime/asset_store.py': (
        'e085aa6b10125c3c2efb1edd452ae62dd17594e97790eb54baef7ce62f3cc5f8', 20308, 5,
        'SQLite 长路径错误在存储层按系统访问和权限证据具名；真实 HTTP 与拒写反例见 tests/unified/test_v38_project_store_paths.py；来源原件在历史区按登记摘要保留。'),
    'domains/design/design_lab/runtime/job_store.py': (
        '1b0fc407a643061dec3aebaec80bfe29c4c0177c1422fa82543f15e3d6b9ffc6', 17800, 5,
        'SQLite 长路径错误在存储层按系统访问和权限证据具名；真实 HTTP 与拒写反例见 tests/unified/test_v38_project_store_paths.py；来源原件在历史区按登记摘要保留。'),
    'domains/design/design_lab/runtime/state_store.py': (
        '22111c076278edc6619e178e284f5c1a8a2762cbdd8703f150a4cc4e65d2b28e', 889, 3,
        'SQLite 长路径错误在存储层按系统访问和权限证据具名；真实 HTTP 与拒写反例见 tests/unified/test_v38_project_store_paths.py；来源原件在历史区按登记摘要保留。'),
    'domains/design/design_lab/service.py': (
        'af54b2d2237df22b4c033759b8930bfac25a926e4c38a3407100d3baf2e33677', 5255, 14,
        'SQLite 长路径错误在存储层按系统访问和权限证据具名；真实 HTTP 与拒写反例见 tests/unified/test_v38_project_store_paths.py；来源原件在历史区按登记摘要保留。'),
    'domains/design/design_lab/http_service.py': (
        '00024212fb012cf20fa544f0315f35172fc2c6ac5240c9385703237c0d67790a', 88797, 30,
        '2026-12-23 真实隔离HTTP按合同区分可选与必填；空值仍幂等，未知、缺必填及类型门禁保持。上一登记 c40f8c096f22b51e0783027d40c13f6a2c15107185cdfa3d45352e643c82e078 保留。 按请求中明确的修订限定方案导出，拒绝静默替换。 本轮增加回件历史、限定素材/预检版本和严格的固定方案导出。 本轮相对已核验前驱 5771ac0884c833efa71f7bf9dd23a1a470293889（树 9220a29b088739dc628e27a647be9834eb4e539d），git diff --ignore-cr-at-eol --numstat：+12/-8；第三格为增删合计，不替代原来源行差。 权威域注册表增加只读可选包装交付合同元数据，沿用已有端点和回执语义。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +22/-2 行，第三格为增删合计，不替代来源行差。 2026-12-23 云端与Phase9合流，原登记 8fe3a16ca6f3a2c3a66031646e73c2348534a19cf7f943f2a551804cf74da726 (87673 bytes); a6783f67af94cf7a898ad9808bef6913ec2d8b2112d6d33d4dab4bb0dd9bbaa3 (88665 bytes) 保留；当前摘要和差异对应实测源码，不迁移历史验收。'),
    'apps/workbench/build/main.js': (
        '2401cd4ab0cd6ce12ce0d4f2b66b572eebba06ebbb49175f38a942551f3d66cc', 997818, 3893,
        '2026-12-23 项目列表使用真实对象、待评审和活动记录，固定统一项目身份后才链接任务/画布；历史地址重复拒绝，真实合成两窗与注入负例分开；前版 cbd2a1e31c434c0977699c19c5f6f9123d87752b80fe6cdc03c67d23ff67f39c 保留，不迁移旧验收。2026-12-23 正式兼容工作台保持原调用、统一白橙品牌及导航、组件语义对比度和真实空项目入口；28页两桌面/空有数据112实际入口复验，前版 ff46e5d283b36eeba6f55237446a40c0e0c645df0d766a497d245f0aeb9f3a51 保留，不迁移旧验收。2026-12-23 媒体任务和固定版本主语更明确，历史依据与现时分离，两个真实桌面视口实际100%原帧首屏和共享时轴同屏；Agent账本与执行状态、真实数量、清除焦点；前版 b1d2447ccc0127e9ad887b07b796ceacb10b8f983fcc17bacb934d95655be683 保留，不替代旧验收。2026-12-23 媒体任务收起导航并保持DOM，真实浏览器命中修复，双版公共时间轴在视频前且两桌面尺寸首屏可用，治理字段压缩；前版 986d31dd70b803c5d2cfedb5ec1b10db49097c067485bf1796cc13cfc2f29c92 保留，不迁移历史验收。2026-12-23 固定版本历史审片时码复用 Media Chrome MIT 分段几何，真实双版/冷启/固定视频验证；上一登记 18b1da69e2aff71988005656c4b9ebbf91ac9683894d915a5cd8bb1a1667fb56 保留，不改变历史验收。2026-12-23 正式V3视觉增量，上一候选 5ee4d54e8baffee3ec862561214f7615201e593c5e6139e909ce2b431a8e4f6a 保留，独立构建及浏览器证据单列；不变更历史验收。2026-12-23 未知权利回执保留原意图，真实双窗隔离合成传输验证，未实际授权。上一登记 88b0a6b059d2ca750821d05539dbc51411f28fb068a181b3e9b784dfd525f9db 保留。 2026-12-23 权利决定项目切换代次及回执隔离；真实双窗A/B、失败和错身份，模拟POST全拦截、真实库零决定。原登记 b13becbdacc5f1c1467045d4c6cea6d2e10535888ddebb9796ce3ffb80e65f22 保留。 2026-12-23 人工评审项目切换代次控制，实际旧A/B反序会串表单，双窗实际读回纠正，零签署/写入；原登记 33b6efc4179216d95b21a6b68957203638903043b6dda46b4755d86fecdc3643 保留。 2026-12-23 当前固定成果历史与现时证据真实双窗、0浏览器写、故障/恢复/历史版本；原登记 d645f26678d32503f83ede47dc0415e90ce2f7fc92fcd24edfbe39ecb78bf90d 保留，不挪旧验收。 2026-12-23 实际工具目录字段、领域筛选、固定登记路由与旧项目隐藏预读延迟；12组两窗真实Core服务、失败注入与旧页补读均核，旧候选 fa65f64895dc108fe20ae3dab7f306d53691f19ca4297784d08c6222bd9e708f 保留，不挪旧验收。 2026-12-23 新开工真实浏览器：首启真实提示词与工具入口、需求固定项目、已有旧方案不自动选、主区布局和焦点，2窗对照及显式两写读回；当前候选独立验证，旧登记 b5e278a35f3418d2a3fa0768e7d827603e25a33195520a380ba60888267675d4 保留，不迁移旧验收。 2026-12-23 正式Vite与最新固定知识/Agent检视融合，非手编产物；真实两版本布局合成任务和损坏知识验证。 前一登记 725b889941fb1f2eb2f3b434a8868c319e219c6818f2fa0448a0f38a22c1a8f7 (917662B)，2e3f9cf源 58be04f71663d075ad8248cd7bf9bd635766516eb1eb8a7d1e3e02c2bc4fb6c4，实际相对HEAD +1095/-137，不迁移旧验收。2026-12-23 追加固定知识正文完整性拒绝及旧推荐明确恢复：前一候选 42df9f1bc59254051cf9582384575486cee6f5bc04706c15b5ff1080e1201f87 (917359B)，本次相对2e3f9cf +1084/-132；双窗口真实损坏V3拒绝、旧V1复制，保留来源未核验状态与旧验收。2026-12-23 云端候选：原登记 8bc3e0162e0c60f91266aa1c0e269a41f0079b23b3372c75782fece27e95582d (734385B)，基线 2e3f9cf 实测 58be04f71663d075ad8248cd7bf9bd635766516eb1eb8a7d1e3e02c2bc4fb6c4 (869757B)，本次相对基线 +1077/-128；当前代码的固定回读、素材画布、导航及浏览器测试按独立证据核对，不迁移旧版验收。V2 正式工作台、提示词与回件状态按本批源码重建，非手工修改产物。 本轮工作台源码两份隔离重建、wheel RECORD 与隔离 HTTP 响应均匹配当前字节。 本轮相对已核验前驱 5771ac0884c833efa71f7bf9dd23a1a470293889（树 9220a29b088739dc628e27a647be9834eb4e539d），git diff --ignore-cr-at-eol --numstat：+1049/-241；第三格为增删合计，不替代原来源行差。 Vite 6.4.6同候选构建：可选包装合同固定版本、四文件角色及原件摘要校验，下载动作分别绑定该版；不宣称专业验证。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +1317/-308 行，第三格为增删合计，不替代来源行差。 2026-12-23 云端与Phase9合流，原登记 c37ef4452a3cfab9c41012ca6fd65e3cd22dea509c79b80076a8d5596360f439 (949249 bytes); 748db4ce0afc6e490f89ced6b6b33552b1ef11add84998a88c7bef37171b9342 (913249 bytes) 保留；当前摘要和差异对应实测源码，不迁移历史验收。 两次当前合流Vite正式构建匹配；之前中间候选 3d8dd85c50cb4ce9328a115ac876c5eb950fa110c0b5f3a0380a8b13cd9540fa 保留来源。 2026-12-23 固定提示词内容优先与按需表单，实测双窗固定读回及冷启损坏拒签4/4，前驱 3d8dd85c50cb4ce9328a115ac876c5eb950fa110c0b5f3a0380a8b13cd9540fa 保留；候选未提交。'),
    'packages/capabilities/reconstruction/contracts.py': (
        '84165e9ee180ae1f61fef8f30431bdfd0098e2f991de1d055230d8e205517498', 15572, 10,
        "路径政策的两处错位：project_root 传相对写法时 root 未 resolve，绝对候选永远不比它更内，于是任何合法 raster.path 都被判「reparse resolution escapes outside the project」；PurePosixPath 又把 '.' 与空段归一化吃掉，检查放过而消息声称禁止。现在根归一化一次、按传来的字面分段判。"),
    'domains/work/workflow_core/repair_pack_projection.py': (
        'c4b614eebb8e3bbfae3f63e3f1165ab601553f671a5a201f42e124cca23b35ad', 43539, 7,
        'F01: 兄弟模块裸导入只在脚本目录恰好留在 sys.path 上时可解析，改为包内相对导入'),
    'domains/work/control/sidecar.py': (
        'db8038ebe98b40c165f6988d0c83325b8866df2bc9ca3d7ea5f7b2cbddb94f59', 43005, 85,
        'F09: 统一 CanonicalStore；独立观察流载荷与发布修订一致。'),
    'domains/work/control/sse_hub.py': (
        '511d817125c4349d581466fec01c55f422ec6504945e323969aa77edc21d890e', 6568, 5,
        'F09/SSE: 帧渲染供统一内核消费面复用，帧内声明非持续流'),
    'domains/work/control/composition_root.py': (
        '77c8145f59eac08af363844392d679eded8c0c1d22312c8976ff14801dc485d1', 46765, 63,
        '2026-12-23 真HTTP双工作区证据列表、范围读取与缓存按workspace隔离。旧登记 d01c75913ca99dd3c3674ac571428c1c46372d14b37de82f3e7215ec0df1b678 (45995B)，2e3f9cf 实测 d01c75913ca99dd3c3674ac571428c1c46372d14b37de82f3e7215ec0df1b678，本次 +37/-26，保持standalone默认；旧红1新绿2，不继承运行证据。F01/F09: 仓库根锚点纠正（parents[2] 落到 domains/）+ 真实导入与 NOT_PROBED 投影'),
    'domains/work/control/solution_library.py': (
        'fda80952451e7290ac202a78bfe972584fcc20e8220ef3a3e56b7350324d0f2e', 35782, 7,
        'F01/F05: sys.path 注入指向自身目录（那里没有 canonical_store），改为跨包相对导入；store_view 成为统一搜索的真实读面'),
    'domains/work/control/snapshot_validator.py': (
        '6386e226849c4071c12ee205165ac3cba4bde42305f4a114984208ae359d9f92', 42759, 7,
        'F01: 词表所属模块迁入 domains/work/orchestration，裸名从不解析导致两个集合为空'),
    'tests/legacy/work/test_repair_pack_projection.py': (
        '3ee5e070cf821130b56191c0864d1b3493f3f169aa02543c6e9295c6113b97ba', 31728, 27,
        '本轮 L17: 被试对象按仓库路径 exec 导致安装态不可测，改为包内导入'),
    'tests/legacy/work/test_repair_verification.py': (
        '6dd7aebe3ee9eaf56a8290aa1ba63875626aa804f849328166e1fcd7487b996b', 26564, 28,
        '本轮 L17: 去掉对仓库根的隐式依赖，改按 __file__/资源搜索解析被试对象'),
    'tests/legacy/design/test_knowledge_library.py': (
        'd2b916b7f6376fc2b89fb16014996388d3c6eb81f4d400fdad8d2ebae54bd9bb', 50789, 200,
        '补充真实 SQLite 事务、并发索引重建、短时锁拒绝与拒绝回执前不留部分写入的回归。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +161/-39 行，第三格为增删合计，不替代来源行差。'),
    'tests/legacy/design/test_assistance_plan.py': (
        '528ce4e3fc2ea97b0b9d0ebad8fd5094abd9f66d3a3d140b4594114a5e278eeb', 55008, 15,
        '新建方案以来源和固定字节作完整拒绝，旧历史锚点不被后来撤权改写。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +15/-0 行，第三格为增删合计，不替代来源行差。'),
    'domains/design/design_lab/model_catalog.py': (
        '89a514bae99a3144e8d59d3f0d117d484962e51f0e46a0f8aa98ecf4b9eae5e2', 8490, 11,
        '本轮 I-a: 目录把「没有登记权重」和「没有说明权重状态」塌成同一个计数，投影补出 weights_state / hash_source / qualified_by 三个可区分字段'),
    'packages/contracts/schemas-design/model-catalog-v1.schema.json': (
        '6ea7b6467d51eeb186bd7f63735dd824ef96ebceb6096ed04f34ae9dad659ce9', 9136, 10,
        '本轮 I-a: 与 design-lab/schemas 那份逐字节相同的公开合同副本，同步同一改动'),
    'apps/workbench/contracts.ts': (
        '4a3b80a0bc545ee853b1c8dc87a9379ec903f72b7e039f766bfc565913be341e', 24725, 1,
        '本轮 I-a: 前端契约类型跟上 weights_state 三态、两个可空来源字段与两个新计数 本轮增加回件清单的 has_more 契约。 本轮相对已核验前驱 5771ac0884c833efa71f7bf9dd23a1a470293889（树 9220a29b088739dc628e27a647be9834eb4e539d），git diff --ignore-cr-at-eol --numstat：+1/-0；第三格为增删合计，不替代原来源行差。'),
    'apps/workbench/workbench.ts': (
        '5742b0aae2e15f6723870df47e1b74dd5bd070675c6eb9bffa146d553796cfc8', 38627, 36,
        '2026-12-23 未知权利回执保留原意图，真实双窗隔离合成传输验证，未实际授权。上一登记 17eedb906e46ce468d04fc91e2cb51c6da94d398b8cb105c9025ce2d6f14b96f 保留。 2026-12-23 仅固定工具查询连接后暂缓隐藏旧项目6种读取；保留真实令牌/项目列表校验，明确返回兼容旧工作台补读。原复制摘要9d33ede0474edb87c13b97df66517d23cf1fded227ba29171e7a3a245d415a5f；实际两窗验证，未改授权。'),
    'apps/workbench/shell.ts': (
        '188bd8ebe831e453ba78db81d5ced78c1ea36ce2ad980f351d3ef3a977828624', 844808, 958,
        '2026-12-23 项目列表使用真实对象、待评审和活动记录，固定统一项目身份后才链接任务/画布；历史地址重复拒绝，真实合成两窗与注入负例分开；前版 0b39fb697a1efb67f081567dc8af407515b66d035405fc3198c0099e7e470850 保留，不迁移旧验收。2026-12-23 正式兼容工作台保持原调用、统一白橙品牌及导航、组件语义对比度和真实空项目入口；28页两桌面/空有数据112实际入口复验，前版 016a7ce5f8b150652ffc7a6e27627a5b2031f2926860d82ae686e7a58f7ef991 保留，不迁移旧验收。2026-12-23 正式V3视觉增量，上一候选 c8fe35ead7b74f6010c81945f950af609dc702700a7fa509b0c46ef05f82af21 保留，独立构建及浏览器证据单列；不变更历史验收。2026-12-23 未知权利回执保留原意图，真实双窗隔离合成传输验证，未实际授权。上一登记 66953a9c8915f377cabb320a28f4a354c6f98fb0655d4aabad4748da2df2be81 保留。 2026-12-23 权利决定项目切换代次及回执隔离；真实双窗A/B、失败和错身份，模拟POST全拦截、真实库零决定。原登记 774ccc4cda50d276e68077944086adfbfae0022577e2243c2ca454cd4937d9e2 保留。 2026-12-23 人工评审项目切换代次控制，实际旧A/B反序会串表单，双窗实际读回纠正，零签署/写入；原登记 35ba46c52412bc96744dc2c65b4919d7e8e700c5449a63be7e151a9fd3171c35 保留。 2026-12-23 实际工具目录字段、领域筛选、固定登记路由与旧项目隐藏预读延迟；12组两窗真实Core服务、失败注入与旧页补读均核，旧候选 3404d5f6ef6a11102f4f29618b8dac2d860b7f304cace5b5c836d34378a55a5e 保留，不挪旧验收。 2026-12-23 研究与提示词固定知识搜索/引用损坏不冒可用，保留旧推荐明确读取；真实双窗。 前一登记 35b2420d40a1716e6dba09c570e6deb99f78ca9bf3e0b3eb2fb358b4ffba3feb (821550B)，2e3f9cf源 49039b33ec3ca51e873ff09544271b61bbd0c1212dbafcaada2f704d0fd9a476，实际相对HEAD +183/-57，不迁移旧验收。2026-12-23 追加固定知识正文完整性拒绝及旧推荐明确恢复：前一候选 f1fe34e2e0d72e44776a0e1a75edfe93bdbb1bee40d8568a22fd1b7a389b148c (821045B)，本次相对2e3f9cf +179/-55；双窗口真实损坏V3拒绝、旧V1复制，保留来源未核验状态与旧验收。2026-12-23 云端候选：原登记 1a4dd612607b48115ab9c9ec613c41844277991711a050ff710f5ab2eda0004f (803011B)，基线 2e3f9cf 实测 49039b33ec3ca51e873ff09544271b61bbd0c1212dbafcaada2f704d0fd9a476 (815145B)，本次相对基线 +168/-51；当前代码的固定回读、素材画布、导航及浏览器测试按独立证据核对，不迁移旧版验收。V2 正式入口、提示词筛选和固定方案导出检查，保留历史导航。 本轮增加工具与连接目录和回件版本读回。 本轮相对已核验前驱 5771ac0884c833efa71f7bf9dd23a1a470293889（树 9220a29b088739dc628e27a647be9834eb4e539d），git diff --ignore-cr-at-eol --numstat：+280/-66；第三格为增删合计，不替代原来源行差。 统一桌面导航、搜索焦点、创作入口、治理资源分区及固定地址；保持专业软件外部执行。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +115/-66 行，第三格为增删合计，不替代来源行差。 2026-12-23 云端与Phase9合流，原登记 1b5f9913cc04eb1213d3fa601cc4f62d990186a5f3b0a6ae1fc235f167e4d91f (834847 bytes); 72885ecdcd772093aad92bd016911e0441c8a24c01a6549fc090caf5f216c19a (818640 bytes) 保留；当前摘要和差异对应实测源码，不迁移历史验收。 2026-12-23 固定提示词内容优先与按需表单，实测双窗固定读回及冷启损坏拒签4/4，前驱 c8e411183bd32e46cc8c1b70334cf52142f2aadeeb46644a5835e7f61a1c411d 保留；候选未提交。'),
    'domains/design/design_lab/runtime/state_resources.py': (
        'bec78f1dfb65f7b157951e3bbbf7e829f1579b9f43ef81087d2a19200a146acb', 7522, 21,
        '源码与安装从包资源读取状态 SQL，从公开契约目录读取设计合同。'),
    'domains/design/design_lab/adapters/illustrator_com.py': (
        '84012deb6a3335383fa05a388259b26baf3c5f3d1085679a0c10fc03b2486ca2', 13002, 9,
        '宿主调用前从同一公开契约读取 Illustrator 作业 Schema。'),
    'domains/design/design_lab/adapters/photoshop_com.py': (
        '223401671eb0492cff6b3ad63c606c7e11a662cf067f8626aeb426085efff93d', 14049, 9,
        '宿主调用前从同一公开契约读取 Photoshop 作业 Schema。'),
    'packages/capabilities/reconstruction/evidence.py': (
        'e9232f4f325a24960dcb18d21775ff8660996346a6d12f15c75be2c447ec7099', 122108, 16,
        '重建证据读取公开合同，执行来源摘要纳入保留的合同路径。'),
    'domains/design/design_lab/resources/repo/design-lab/config/contract-bindings.json': (
        '28e83667c56b878ced9271538c86451d666bad0238893a4c5fe91ccfbe21b796', 119141, 5,
        '重建及 Adobe 作业合同绑定现在指向保留的公开合同路径。'),
    'domains/design/design_lab/domain_packs.py': (
        '0f3f5c7f440014709a0cff4ad143b2be1d7c11ca4616c8a5afe3487e6857ee45', 12510, 2,
        '领域包投影指向实际使用的公开契约。'),
    'domains/design/design_lab/resources/repo/design-lab/scripts/verify_domain_pack_v2.py': (
        'a064d8f9ab64c7ff8ccb9ad3544313f9fe0bf5e1616ac652b4ca7fe3f02d79bd', 4292, 15,
        '领域包校验器从公开契约读取，不再读取包内镜像。'),
    'packages/contracts/schemas/workflow/software-update-postflight.schema.json': (
        'af1b0a548d97fbd90ebdb36af225c88c31ec517ceb69a5c321baa5c4c13b0a86', 3399, 2,
        '本轮 I-e: 公开合同描述里「回落到每用户默认根」的举例带出本机用户名，改为同义的 %USERPROFILE% 写法；规则语义与来源仓一致，只是不再写出这台机器的账号名'),
    'domains/work/control/plan_candidate.py': (
        'a1e561cb8345b015d385dd505f9c92d77ab9f04a662c4036f6a713d9d417d0ba', 16617, 45,
        '本轮 N17: 六个列表字段不再用 list() 猜形状（给字符串会得到逐字符列表，给 dict 会得到键集，于是 unresolved 卡在字母上、changes 把键当成了变更范围），taskRevision 不再被 int() 截断或从数字串造出来；不合形状的输入按字段名具名拒绝。来源原件字节已按 owner「其他内容归档进本仓」补采进历史区并逐字节复验，见 docs/history/sources-20261101/MANIFEST.csv 同一行'),
    'packages/contracts/schemas-design/assistance-plan-readback-v1.schema.json': (
        'fd936f2e6e19391f14fe34007e14480f2d271090980e257b3b4534dd340a7b26', 5622, 4,
        '登记合法旧导出保留历史，同时分离不可核验知识固定原件状态与可读内容。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +4/-0 行，第三格为增删合计，不替代来源行差。'),
    'domains/work/workflow_core/repair_state.py': (
        '5866a0ae5e922ea1f9bb79b79dbe1f559d69ebcf2ce1fc13ca605b272a534783', 34069, 61,
        '维修流程统一引用严校验的授权清单，拒绝无效或重复的授权绑定。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +1/-60 行，第三格为增删合计，不替代来源行差。'),
    'domains/work/control/control_service.py': (
        '1f7edf19a7f267f91ca36863c2bdebc0afb2b156e35aa4b81a69c63ad848d880', 69883, 89,
        '沿用权限门，仅确定拒绝配置计划的本项目外目标，不让安装目录命名影响审批提示；直接读取与写入能力保持不变。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +24/-65 行，第三格为增删合计，不替代来源行差。'),
    'domains/design/design_lab/knowledge_review.py': (
        '94a13876107638d0c56cdf78aad23be53907dcd2b927cc4eba16391a53ad83d1', 32568, 52,
        '知识候选恢复以真的撤回与撤权收据为准；同一对象的重复撤回读旧回执。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +37/-15 行，第三格为增删合计，不替代来源行差。'),
    'domains/design/design_lab/assurance/knowledge_feedback.py': (
        '7971bc0d67dad36c16bcbff6f3801ef17fa566c11de37a316e8e0c0ca0752ef4', 26352, 9,
        '知识候选固定正文摘要在导出前核对；不一致不下发，合法的旧证据保存。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +9/-0 行，第三格为增删合计，不替代来源行差。'),
    'domains/design/design_lab/prompt_results.py': (
        '8e9d9594b230a162c521fa7c5e794f4576aa124652a32aa24ac7c554c55fb9ee', 28879, 111,
        '固定提示词读回和签收核对正式正文摘要，损坏原文不会冒充可读或已签收版本。 账面定点基线 2e3f9cfad00d59e3986f7c4e56d866d46e9e2af5；相对该基线 +66/-35 行，第三格为增删合计，不替代来源行差。 2026-12-23 云端与Phase9合流，原登记 b3e26ee07d276b1a561c020072aac036991470bd3f499b6492b4620e1926f2e6 (28587 bytes) 保留；当前摘要和差异对应实测源码，不迁移历史验收。'),
}


class MigrationRefused(RuntimeError):
    """A preflight condition that makes writing the target unsafe."""


#: Byte-exact names the walk must not carry, even though the source repository holds them
#: on disk. They are ignored **in the source**, so copying them would ship a file that the
#: source itself declares not to be content:
#:  * ``node_modules`` -- upstream dependency trees (253 of the 1,379 copy records, and
#:    none of them can be tracked here: this repository's own ``.gitignore`` excludes
#:    ``node_modules``);
#:  * ``.verify-chain-ok`` -- DESIGN-LAB's own run marker, whose whole content is ``ok <sha>``
#:    for a commit of *that* repository. Inside this candidate it reads as an evidence file
#:    belonging to a verification chain this project never ran.
#: Both are in the source's ``.gitignore`` (DESIGN-LAB line 68 for the marker), which the
#: walk-based copy did not consult -- that divergence between the copy engine's reading and
#: the registers' ``git ls-files`` reading is recorded in docs/CODEX-AUDIT-ENTRY.md §11
#: rather than being smoothed over.
SOURCE_IGNORED_NAMES = frozenset({"node_modules", ".verify-chain-ok", "record-archive-crosswave.json"})


def _skipped(rel_parts) -> bool:
    return any(part == "__pycache__" or part.endswith((".pyc", ".pyo"))
               or part in SOURCE_IGNORED_NAMES for part in rel_parts)


def _walk_file(path: Path, rel_parts) -> bool:
    """Whether ``path`` is a file the plan must account for -- decided without a needless stat.

    The ignored names are a *pure string test*, so they must be checked before ``is_dir()``.
    Windows refuses to stat an untrusted mount point (``WinError 448``), and a declared-ignored
    directory such as ``node_modules`` can contain one: found on 2026-11-14 with
    ``DESIGN-LAB/apps/workbench/node_modules/playwright``, where ``build_plan`` died with a
    traceback instead of producing a plan, even though that path is explicitly not copied.

    A non-ignored path that still cannot be stat'ed is a named refusal, not a silent skip:
    dropping it would shrink the population and let ``unmanaged == 0`` look green for the
    wrong reason. ``copy_tree`` already applies the same order (skip test first, then the
    directory test), so the write path never had this defect.
    """
    if _skipped(rel_parts):
        return False
    try:
        return not path.is_dir()
    except OSError as exc:
        raise MigrationRefused(
            "SOURCE_PATH_UNTRAVERSABLE " + str(path) + ": " + type(exc).__name__
            + " " + str(exc)) from exc


def expected_bytes(source: Path, target_rel: str) -> bytes:
    """The exact bytes this tool intends to leave at ``target_rel``.

    For a patched file that is the source text with every declared patch applied in
    order; for anything else it is the source bytes verbatim. Comparing against
    THIS rather than against the raw source is what keeps a correctly repaired
    candidate from reading as "modified" and refusing itself.

    The line-ending detail is not cosmetic, and it is the reason the first version
    of this checker mis-reported six files. The previous script read the source with
    ``Path.read_text(encoding="utf-8")`` — universal newlines, so a CRLF source
    became ``\\n`` text, multi-line patch anchors matched, and ``write_text`` then
    translated ``\\n`` back to ``\\r\\n`` on Windows when it landed. An unpatched
    file went through ``shutil.copy2`` instead and kept the source's own endings.
    So the expected on-disk bytes of a *patched* file are "source text with newlines
    folded, patches applied, re-expanded to os.linesep" — not a raw byte splice of a
    CRLF source and an LF anchor, which never matches anything.
    """
    payload = source.read_bytes()
    patches = [(old, new) for rel, old, new, _reason in PATCHES if rel == target_rel]
    if not patches:
        return payload
    text = payload.decode("utf-8").replace("\r\n", "\n")
    for old, new in patches:
        if old not in text:
            raise MigrationRefused("PATCH_ANCHOR_ABSENT " + target_rel + ": the declared anchor "
                                   + repr(old[:60]) + " is not in the source text once its line "
                                     "endings are folded; this repair no longer matches the file "
                                     "it claims to fix")
        text = text.replace(old, new, 1)
    if os.linesep != "\n":
        text = text.replace("\n", os.linesep)
    return text.encode("utf-8")


def _same_content(left: bytes, right: bytes) -> bool:
    """Text equality regardless of line-ending convention."""
    return left.replace(b"\r\n", b"\n") == right.replace(b"\r\n", b"\n")


def copy_tree(src: Path, dst: Path) -> list:
    """Write the tree file by file. Nothing here deletes."""
    records = []
    for path in sorted(src.rglob("*")):
        rel = path.relative_to(src)
        if _skipped(rel.parts):
            continue
        target = dst / rel
        if path.is_dir():
            target.mkdir(parents=True, exist_ok=True)
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, target)
        records.append({"source": str(path), "target": str(target),
                        "sha256_source": sha256_file(path),
                        "sha256_target": sha256_file(target)})
    return records


def destinations(target_root: Path = None):
    """Every (kind, source, destination, destination-relative) pair this tool owns."""
    root = target_root or TARGET_ROOT
    rows = []
    for repo, src_rel, dst_rel in TREE_COPIES:
        rows.append(("tree", repo / src_rel, root / dst_rel, dst_rel))
    for repo, src_rel, dst_rel in PACKAGED_STATE_COPIES + AUTOMATION_PACKED_FILES + FILE_COPIES:
        rows.append(("file", repo / src_rel, root / dst_rel, dst_rel))
    return rows


def intended_set(target_root: Path = None) -> set:
    """Every destination-relative path this tool intends to own."""
    intended = set()
    for _kind, source, _destination, dst_rel in destinations(target_root):
        if not source.exists():
            continue
        if source.is_dir():
            for path in source.rglob("*"):
                if not _walk_file(path, path.relative_to(source).parts):
                    continue
                relative = (PurePosixPath(dst_rel) / path.relative_to(source).as_posix()).as_posix()
                if not relative.startswith(RETIRED_SCHEMA_COPY_PREFIXES):
                    intended.add(relative)
        else:
            intended.add(dst_rel)
    for rel in INIT_FILES:
        intended.add(rel)
    intended.add(OUT_MANIFEST.as_posix())
    return intended


def attested_local_addition(relative: str, path: Path) -> bool:
    """A local addition is recognized only by its own declared bytes."""
    record = LOCAL_ADDITIONS.get(relative)
    if record is None:
        return False
    try:
        payload = path.read_bytes()
    except OSError:
        return False
    digest, size, _reason = record
    return len(payload) == size and sha256_bytes(payload) == digest


def _entry(path: Path, target: Path, target_rel: str) -> dict:
    row = {"source": str(path), "target": target_rel, "kind": "copy"}
    try:
        intended = expected_bytes(path, target_rel)
    except MigrationRefused as exc:
        row.update(state="PATCH_ANCHOR_ABSENT", reason=str(exc))
        return row
    row["sha256_source"] = sha256_bytes(path.read_bytes())
    row["sha256_intended"] = sha256_bytes(intended)
    if not target.is_file():
        row.update(state="would_write")
        return row
    actual = target.read_bytes()
    row["sha256_target"] = sha256_bytes(actual)
    if actual == intended:
        row.update(state="identical")
    elif _same_content(actual, intended):
        # same content, different line endings: reported as its own state so a
        # reviewer never reads a CRLF difference as somebody's edit, and so the
        # apply step does not rewrite 22 files for nothing
        row.update(state="EOL_ONLY", reason="identical text; the on-disk line endings differ "
                                           "from what write_text produced historically")
    else:
        declared = _declared_rework_for(target)
        if declared is None:
            row.update(state="MODIFIED",
                       reason="the target holds bytes this tool would not write, and nothing "
                              "declares why")
        else:
            digest, size, delta, why = DECLARED_REWORK[declared]
            attested = row["sha256_target"] == digest and len(actual) == size
            row.update(state="MODIFIED", declared_rework=declared, rework_attested=attested,
                       rework_diff_lines=delta, rework_reason=why,
                       reason=("declared rework; target bytes match the attestation" if attested
                               else "declared rework but the bytes moved since it was attested "
                                    "— re-verify the edit and re-attest") + " | " + why)
    return row


def _declared_rework_for(target: Path, declarations=None) -> str | None:
    """Repo-relative key for a target path, matched by suffix so a short rehearsal root
    (Windows MAX_PATH workaround) still resolves the same declaration.

    ``declarations`` defaults to the published mapping; a caller can pass another one so
    the matching rule itself is testable against a planted near-miss key.
    """
    posix = str(target).replace("\\", "/")
    if declarations is None:
        declarations = DECLARED_REWORK
    # A short key can be a path suffix of a different, longer destination
    # ("design-lab/schemas/x.json" also ends the resources/repo copy of the same name),
    # so first-match made the label depend on dict order. The most specific key wins.
    matches = [key for key in declarations if posix.endswith("/" + key)]
    return max(matches, key=len) if matches else None


def build_plan(target_root: Path = TARGET_ROOT) -> dict:
    """Compare the bytes this tool intends against the target. Writes nothing."""
    entries = []
    for _kind, source, _destination, dst_rel in destinations(target_root):
        if not source.exists():
            entries.append(dict(kind="missing-source", source=str(source), target=dst_rel,
                                state="SOURCE_ABSENT"))
            continue
        if source.is_dir():
            for path in sorted(source.rglob("*")):
                if not _walk_file(path, path.relative_to(source).parts):
                    continue
                target_rel = (PurePosixPath(dst_rel) / path.relative_to(source).as_posix()).as_posix()
                if not target_rel.startswith(RETIRED_SCHEMA_COPY_PREFIXES):
                    entries.append(_entry(path, target_root / target_rel, target_rel))
            continue
        entries.append(_entry(source, target_root / dst_rel, dst_rel))
    summary = {}
    for row in entries:
        summary[row["state"]] = summary.get(row["state"], 0) + 1
    owned = intended_set(target_root)
    unmanaged = []
    local_additions = []
    for _kind, _source, destination, dst_rel in destinations(target_root):
        if not destination.is_dir():
            continue
        for path in sorted(destination.rglob("*")):
            if not _walk_file(path, path.relative_to(destination).parts):
                continue
            relative = (PurePosixPath(dst_rel) / path.relative_to(destination).as_posix()).as_posix()
            if relative not in owned:
                if attested_local_addition(relative, path):
                    local_additions.append(relative)
                else:
                    unmanaged.append(relative)
    return {"target_root": str(target_root), "entries": entries, "summary": summary,
            "unmanaged": sorted(set(unmanaged)), "local_additions": sorted(set(local_additions)),
            "missing_local_additions": sorted(set(LOCAL_ADDITIONS) - set(local_additions))}


def apply_plan(plan: dict, *, allow_modified: bool = False,
               fail_after: int | None = None) -> dict:
    """Write the planned bytes. Deletes nothing. Refuses a repaired candidate.

    ``fail_after=N`` is a crash injector for the L15 failure-recovery clause: the process
    hard-exits between writing the N-th file's temporary and moving it into place, which is
    the only moment that can show an interrupted migration leaves the previous bytes intact
    instead of half-copied. It exits through ``os._exit`` on purpose — no rollback, no
    report, no atexit handler, the way a killed process behaves.
    """
    refused = [row for row in plan["entries"] if row["state"] == "PATCH_ANCHOR_ABSENT"]
    if refused:
        raise MigrationRefused(refused[0]["reason"])
    modified = [row for row in plan["entries"] if row["state"] == "MODIFIED"]
    #: A declared rework whose bytes still match its attestation is a repair this
    # run must not redo: the plan already proved the on-disk digest equals the
    # recorded one, so writing "source + declared patch" over it would put an
    # older truth back into the candidate. --allow-modified keeps its old meaning
    # (the source really is newer, overwrite everything). Refusing attested files
    # made --apply unsatisfiable through the very remedy its own message names.
    unexplained = [row for row in modified if not row.get("rework_attested")]
    if unexplained and not allow_modified:
        raise MigrationRefused(
            "TARGET_MODIFIED " + repr(len(unexplained)) + " of " + repr(len(modified))
            + " modified file(s) hold bytes this tool would overwrite with nothing "
            + "attesting why, for example " + repr(unexplained[0]["target"])
            + ". Re-running the copy would undo repairs already present in the "
            + "candidate; attest each one in DECLARED_REWORK (digest, size, diff "
            + "lines, reason), or pass --allow-modified when the source really is "
            + "the newer truth.")
    root = Path(plan["target_root"])
    written = []
    skipped_attested = 0
    for row in plan["entries"]:
        if row["state"] not in ("would_write", "MODIFIED"):
            continue
        if (row["state"] == "MODIFIED" and row.get("rework_attested")
                and not allow_modified):
            # the attestation is the evidence that these bytes are intended, so
            # this run leaves them alone rather than rebuilding them from the source
            skipped_attested += 1
            continue
        payload = expected_bytes(Path(row["source"]), row["target"])
        target = root / PurePosixPath(row["target"]).as_posix()
        target.parent.mkdir(parents=True, exist_ok=True)
        temporary = target.parent / (target.name + ".migrating")
        try:
            temporary.write_bytes(payload)
        except OSError as exc:
            # a deep rehearsal root can push a packaged path past Windows' classic
            # 260-character limit; say which path and how long, not a bare traceback
            raise MigrationRefused(
                "TARGET_WRITE_FAILED " + type(exc).__name__ + " on " + str(target)
                + " (length " + repr(len(str(target))) + "): the destination root is too deep "
                "to hold this tree on Windows; retry with a shorter --target-root") from None
        try:
            # write-then-move: an interruption leaves the previous bytes in place
            # rather than deleting the tree first and half-refilling it
            if fail_after is not None and len(written) == fail_after - 1:
                sys.stderr.write("FAIL_AFTER reached before os.replace: "
                                 + str(target) + "\n")
                sys.stderr.flush()
                os._exit(9)
            os.replace(temporary, target)
        except OSError:
            # the failed attempt's temp file is this tool's own litter; leaving it
            # behind would put a stray *.migrating in the tree an auditor hashes
            try:
                os.remove(temporary)
            except OSError:
                pass
            raise
        written.append({"target": row["target"], "sha256_target": sha256_bytes(payload)})
    #: counted, not assumed: the caller's receipt asks how many managed files this run
    # actually replaced, and after an attested skip that is not len(modified).
    return {"written": len(written),
            "modified_overwritten": len(modified) - skipped_attested,
            "modified_skipped_as_attested": skipped_attested,
            "unmanaged_left_in_place": len(plan["unmanaged"])}


def prune_report(target_root: Path, manifest_path: Path) -> dict:
    """Name the paths a previous manifest recorded that this plan no longer wants."""
    if not manifest_path.is_file():
        return {"refused": "PRUNE_REFUSED no previous manifest at " + str(manifest_path)
                + "; without it there is no evidence of what this tool wrote"}
    previous = json.loads(manifest_path.read_text(encoding="utf-8"))
    recorded = set()
    for group in previous.get("copies", []):
        for record in group.get("records", []):
            try:
                recorded.add(Path(record["target"]).resolve().relative_to(
                    target_root.resolve()).as_posix())
            except (ValueError, OSError):
                continue
    owned = intended_set(target_root)
    return {"recorded": len(recorded),
            "removable": sorted(recorded - owned),
            "note": "listed only. This tool never deletes; a human removes what it names."}


def main(argv=None) -> int:
    global TARGET_ROOT
    parser = argparse.ArgumentParser(description="Plan or apply the two-repo source migration.")
    parser.add_argument("--plan", action="store_true", help="read-only comparison (default)")
    parser.add_argument("--apply", action="store_true", help="write the planned bytes")
    parser.add_argument("--confirm", help="must equal REBUILD-MIGRATION for --apply")
    parser.add_argument("--allow-modified", action="store_true",
                        help="explicitly overwrite files the candidate has since repaired")
    parser.add_argument("--prune", action="store_true",
                        help="report paths a previous manifest recorded and this plan no longer wants")
    parser.add_argument("--json-out", type=Path, help="where to write the plan report")
    parser.add_argument("--fail-after", type=int, default=None,
                        help="crash injector for the failure-recovery test: hard-exit before "
                             "the N-th file is moved into place (requires --apply)")
    parser.add_argument("--target-root", type=Path,
                        help="destination root (isolated rehearsal; the default is this repository)")
    args = parser.parse_args(argv)

    if args.apply:
        if args.confirm != "REBUILD-MIGRATION":
            print("APPLY_CONFIRMATION_REQUIRED pass --confirm REBUILD-MIGRATION", file=sys.stderr)
            return 2
        missing = [entry["name"] for entry in source_roots.absent_roots()
                   if entry["name"] in ("work", "design")]
        if missing:
            print(json.dumps({"error": "SOURCE_REPO_ABSENT", "verdict": "REFUSED",
                              "absent": missing, "writes": 0}))
            return 3

    if args.target_root is not None:
        candidate = Path(args.target_root).resolve()
        if not candidate.is_dir():
            print("TARGET_ROOT_MISSING " + str(candidate), file=sys.stderr)
            return 2
        TARGET_ROOT = candidate
    try:
        plan = build_plan(TARGET_ROOT)
    except MigrationRefused as exc:
        # a source path that is not declared ignored but cannot be inspected: name the refusal
        # with a non-zero code instead of a traceback, and never report an empty plan as green.
        print(json.dumps({"error": "SOURCE_PATH_UNTRAVERSABLE", "verdict": "REFUSED",
                          "detail": str(exc)}, ensure_ascii=False))
        return 1
    summary = plan["summary"]
    report = {"target_root": str(TARGET_ROOT), "summary": summary,
              "unmanaged": plan["unmanaged"],
              "local_additions": plan["local_additions"],
              "missing_local_additions": plan["missing_local_additions"],
              # MODIFIED used to be one undifferentiated thing. Declared rework whose bytes
              # still match its attestation is reported apart from rework nobody can explain;
              # the apply step refuses BOTH, because it only ever writes bytes it can
              # reproduce, so this only changes what a read-only plan run tells a reader.
              "rework": {"modified_total": summary.get("MODIFIED", 0),
                         "declared_attested": sum(1 for row in plan["entries"]
                                                  if row["state"] == "MODIFIED"
                                                  and row.get("rework_attested")),
                         "unattested": [str(row["target"]).replace("\\", "/")
                                        for row in plan["entries"]
                                        if row["state"] == "MODIFIED"
                                        and not row.get("rework_attested")]},
              "refusals": [row for row in plan["entries"]
                           if row["state"] in ("MODIFIED", "PATCH_ANCHOR_ABSENT")][:200],
              "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
    if args.prune:
        report["prune"] = prune_report(TARGET_ROOT, TARGET_ROOT / OUT_MANIFEST)
    if args.apply:
        report["apply"] = apply_plan(plan, allow_modified=args.allow_modified, fail_after=args.fail_after)
        manifest = {"generated_at": report["generated_at"], "work_head": WORK_SOURCE_ROOT.name,
                    "target_root": str(TARGET_ROOT),
                    "copies": [{"kind": "plan", "files": len(plan["entries"]),
                                "records": [{"source": row["source"],
                                             "target": str(TARGET_ROOT / PurePosixPath(
                                                 row["target"]).as_posix()),
                                             "sha256_source": row.get("sha256_source", ""),
                                             "sha256_target": row.get(
                                                 "sha256_target", row.get("sha256_intended", ""))}
                                            for row in plan["entries"] if "target" in row]}],
                    "patches": [{"file": rel, "reason": reason, "old": old.strip(),
                                 "new": new.strip()} for rel, old, new, reason in PATCHES],
                    "inits": list(INIT_FILES)}
        manifest_path = TARGET_ROOT / OUT_MANIFEST
        # the parent may not exist yet on an empty rehearsal root
        manifest_path.parent.mkdir(parents=True, exist_ok=True)
        manifest_path.write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    if args.json_out is not None:
        args.json_out.parent.mkdir(parents=True, exist_ok=True)
        args.json_out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    payload = {"target_root": str(TARGET_ROOT), "summary": summary,
               "unmanaged_count": len(plan["unmanaged"]),
               "local_additions_count": len(plan["local_additions"]),
               "missing_local_additions": plan["missing_local_additions"]}
    # Both of the plan's claims are enumerations of the source trees: which bytes belong where,
    # and which file inside a declared destination this tool does not intend. With a source root
    # missing, `unmanaged` counts destinations it could not enumerate -- 1,092 of them on the
    # 2026-11-02 cut run -- so neither the number nor a rc=0 is a statement about this
    # repository. Same name and same rc as the coverage builder uses, so one absent-source
    # reading does not arrive at a reviewer under two different vocabularies.
    missing = source_roots.absent_roots()
    if [entry for entry in missing if entry["name"] in ("work", "design")]:
        payload.update({"error": "SOURCE_REPO_ABSENT", "verdict": "NOT_RECOMPUTABLE_HERE",
                        "absent": [{"label": entry["name"], "root": entry["root"]}
                                   for entry in missing
                                   if entry["name"] in ("work", "design")],
                        "note": ("historical source access is retired; the "
                                 "unmanaged count above is a destination this tool could not "
                                 "enumerate, not a file nobody owns")})
    print(json.dumps(payload, ensure_ascii=False))
    if args.apply:
        return 0
    if payload.get("error") == "SOURCE_REPO_ABSENT":
        return 3
    unattested = report["rework"]["unattested"]
    return 1 if (summary.get("PATCH_ANCHOR_ABSENT") or unattested
                 or plan["missing_local_additions"]) else 0


if __name__ == "__main__":
    sys.exit(main())
