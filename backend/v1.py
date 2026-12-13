# SPDX-License-Identifier: MIT
"""The unified /api/v1 surface: Task/Attempt/Result/Verification envelope.

A delegate mounted into the migrated DESIGN-LAB server kernel: every request
here has already passed the kernel's Host/Origin/Sec-Fetch-Site/Bearer guard,
and refusals raise ``RequestError(status, code)`` so they travel the kernel's
error taxonomy. Design-domain reads delegate to the migrated design stores;
work-side pack lifecycle delegates to the migrated WORK-LAB machinery. This
module adds the envelope only — it owns no second state machine.

Key invariants implemented here (08_前后端交接约定.json, and the 2026-10-30
audit's F02/F03/F05/F07/F08/F10 rework):

* pack generation never declares a handoff; only POST handoff-declarations does,
  and it records the user's own statement (copiedByUser / userDeclaredHandoff);
* **both domains go through one result binding contract** before anything is
  stored. It used to be that only a work pack was validated, so a design result
  could name another project, another task, another attempt, a stale version,
  an all-zero digest and a traversing attachment and still be written with 201;
* a pinned revision is verified against **that stored revision**, not against
  ``detail()``'s newest row, and the digest compared is the same canonical
  content on both sides. "The plan exists" is no longer read as "revision 1
  matched";
* result received != task completed: technical verification runs server-side,
  and completion is computed by the store's ``completion_support`` — which reads
  the *newest* verdict per axis, so a later FAIL is not erased by an older PASS;
* professional acceptance resolves against the local human-approval ledger.
  A non-empty ``verifier_ref`` is no longer a person, and an agent, model or
  service reference is refused by name;
* client-asserted PASS is never accepted — outcomes are computed here;
* capability ``can_invoke`` comes from a probe record bound to this candidate
  version, not from a constant, a file existing or a compile option;
* data_origin is inherited down the chain and a caller cannot re-declare it
  upward — a synthetic project/task does not become live evidence mid-flight;
* improvement tasks answer their honest contract-only state.
"""
from __future__ import annotations

import base64
import binascii
import hashlib
import io
import zipfile
import re
import json
import sys
import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path, PureWindowsPath

# The migrated DESIGN-LAB package sits one directory deeper than the repository
# root, so it is reachable only through this explicit path (the same bootstrap
# backend/app.py performs). Repeating it here is not decoration: a clean
# `import backend.v1` died on `No module named 'design_lab'` because it relied on
# whoever imported it first having arranged sys.path — the same import-order
# dependency the audit reported for the WORK sidecar as F09. Anchored to this
# file, never to the current working directory, and idempotent.
_SELF_ROOT = Path(__file__).resolve().parents[1]
for _entry in (str(_SELF_ROOT), str(_SELF_ROOT / "domains" / "design")):
    if _entry not in sys.path:
        sys.path.insert(0, _entry)

from backend.core import binding as binding_rules
from backend.core import blender_adapter, design_runtime, freecad_adapter, freecad_svg, inkscape_adapter
from backend.core import ordinary_audit
from backend.core.local_review_jobs import LocalReviewJobs, ReviewJobError, build_step_mesh
from backend.core import origins as origin_rules
from backend.core import refs as ref_rules
from backend.core.capabilities import CATALOG_SPEC, derive_catalog
from backend.core.design_modes import MODE_SEMANTICS, stage_approval_subject
from backend.core.human_gate import ApprovalLedger, ApprovalError, validate_human_ref
from backend.core.qualifications import (CONNECTION_STATES, QualificationLedger,
                                         candidate_version, derive)
from backend.core.unified_store import (ATTEMPT_STATES, TASK_LIFECYCLE, TASK_KINDS, ORDINARY_BLOCKER_CATEGORIES,
                                        UnifiedStore, StoreError, DIGEST_V2)
from backend.core.workpacks import WorkPacks, WorkPackError


from design_lab.assurance import AssuranceError, quality_scoring
from design_lab.design_commands import validate_handoff_commands
from design_lab.http_service import RequestError
from design_lab.image_assets import ImageAssets
from design_lab.project_state import TRANSITIONS, validate_handoff_state

#: Where a file reference in a result is allowed to resolve. The workspace's own
#: local root and its ``exports`` directory — never an arbitrary absolute path
#: and never a parent-directory hop out of the workspace.
EVIDENCE_ROOT_NAMES = (".project-local/ai-work-lab/evidence", "exports")

DESIGN_TARGET_VERSION_PREFIX = "plan-r"
BLEND_LIMIT = 16 * 1024 * 1024
BLENDER_RUN_LOCK = threading.Lock()
FREECAD_RUN_LOCK = threading.Lock()
INKSCAPE_RUN_LOCK = threading.Lock()
BLEND_HEADER = re.compile(rb"BLENDER[_-][vV][0-9]{3}")

#: Tool/connection declarations — identity, entry point and the ONE
#: capability/operation pair whose probe record speaks for the row.  No status
#: lives here, and that is the whole point: audit F10 was closed by making
#: capability qualification come from a record bound to the running candidate,
#: and this surface had regressed to exactly the shape that finding removed — a
#: hard-coded list whose ``CONNECTED_LOCAL`` was produced by no probe and no
#: store read, so ``test_v09_honesty`` could only ever compare a constant against
#: a constant.  Each row now reuses the ledger ``_v1_capabilities`` already reads
#: (``backend.core.qualifications`` via ``backend.core.probes``); no second store,
#: no new ledger, no new vocabulary.
#:
#: Nothing in this build ever records ``connection="CONNECTED"`` — the local read
#: probes observe ``NOT_REQUIRED`` and host/model/executor surfaces stay behind the
#: Human Gate at ``NOT_PROBED`` — so the honest answer of these two routes is
#: ``NOT_PROBED`` (or the value a real accepted record actually carries).  A
#: green label has to be earned by a record, and every row says which record it
#: looked for.
TOOL_SPEC = (
    {"tool_id": "design-lab-service", "role": "design domain runtime",
     "entry": "backend.app (this process)",
     "capability_id": "design.plans", "operation": "plans.read",
     "implementation": "IMPLEMENTED", "authorization": "NOT_REQUIRED",
     "dependency": "UNKNOWN",
     "note": "迁移的 DESIGN 运行时就在本进程服务；状态只由 design.plans 的探测记录决定"},
    {"tool_id": "work-repair-machinery", "role": "task pack lifecycle",
     "entry": "domains/work/workflow_core",
     "capability_id": "work.repair_packs", "operation": "repair_pack.lifecycle",
     "implementation": "IMPLEMENTED", "authorization": "REQUIRED",
     "dependency": "UNKNOWN",
     "note": "打包/审批/结果回写走迁移的 WORK 机器；本批未对其做任何连接探测"},
    {"tool_id": "work-observer-control", "role": "WORK read surfaces + gated control plane",
     "entry": "domains/work/control (mounted through backend.core.work_surfaces)",
     "capability_id": "work.observer.read_surface", "operation": "observer.snapshot_reads",
     "implementation": "IMPLEMENTED", "authorization": "NOT_REQUIRED",
     "dependency": "UNKNOWN",
     "note": "观察者只读面由 backend.core.probes 的 observer 探测作证；控制面授权仍是独立轴"},
    {"tool_id": "quality-gate", "role": "work verification gate",
     "entry": "work:services/orchestration/run_quality_gate.py (source anchor)",
     "capability_id": "work.quality_gate", "operation": "quality_gate.run",
     "implementation": "PARTIAL", "authorization": "REQUIRED",
     "dependency": "UNKNOWN",
     "note": "源锚点存在即已迁入；本仓没有为该门写过任何探测记录，所以它不会亮"},
)

CONNECTION_SPEC = (
    {"connection_id": "design-native-hosts", "tool_ref": "photoshop/illustrator(COM)",
     "capability_id": "design.native_hosts", "operation": "native_host.invoke",
     "implementation": "IMPLEMENTED", "authorization": "NOT_GRANTED",
     "dependency": "UNKNOWN",
     "note": "P2 逐次 Human Gate 后受控探测；本机宿主连接未探测，不因内置本地探测升格"},
    {"connection_id": "design-comfy", "tool_ref": "ComfyUI(HTTP)",
     "capability_id": "design.generative", "operation": "generative.invoke",
     "implementation": "IMPLEMENTED", "authorization": "NOT_GRANTED",
     "dependency": "UNKNOWN",
     "note": "不联网；本机生成服务未探测，生成能力与连接同属未取证"},
    {"connection_id": "work-adapters", "tool_ref": "config/adapter-registry.json",
     "capability_id": "work.executors", "operation": "executor.invoke",
     "implementation": "PARTIAL", "authorization": "NOT_GRANTED",
     "dependency": "UNKNOWN",
     "note": "适配器合同已迁入；执行器连接未探测"},
)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


PROJECT_ID_PATTERN = r"([0-9a-f]{32})"
TASK_ID_PATTERN = r"([0-9a-f]{32})"
ATTEMPT_ID_PATTERN = r"([0-9a-f]{32})"
RESULT_ID_PATTERN = r"([0-9a-f]{32})"


def _routes():
    from design_lab.http_service import Route
    from backend.core.work_surfaces import WORK_SURFACE_ROUTES
    table = [
        Route("GET", "/api/v1/health", "_v1_health", exact=True),
        Route("GET", "/api/v1/design/host-runtimes", "_v1_design_host_runtimes", exact=True),
        Route("GET", "/api/v1/projects", "_v1_list_projects", exact=True),
        Route("POST", "/api/v1/projects", "_v1_create_project", exact=True),
        Route("GET", "/api/v1/projects/" + PROJECT_ID_PATTERN + "/work-verifier", "_v1_work_verifier"),
        Route("POST", "/api/v1/projects/" + PROJECT_ID_PATTERN + "/work-verifier", "_v1_save_work_verifier"),
        Route("GET", "/api/v1/projects/" + PROJECT_ID_PATTERN + "/design-state", "_v1_design_state"),
        Route("POST", "/api/v1/projects/" + PROJECT_ID_PATTERN + "/design-state", "_v1_update_design_state"),
        Route("GET", "/api/v1/capabilities", "_v1_capabilities", exact=True),
        Route("GET", "/api/v1/qualification-evidence", "_v1_qualification_evidence", exact=True),
        Route("GET", "/api/v1/connections", "_v1_connections", exact=True),
        Route("GET", "/api/v1/tools", "_v1_tools", exact=True),
        Route("GET", "/api/v1/improvements", "_v1_improvements", exact=True),
        Route("GET", "/api/v1/tasks", "_v1_list_tasks", exact=True, path_only=True),
        Route("POST", "/api/v1/tasks", "_v1_create_task", exact=True),
        Route("GET", "/api/v1/tasks/" + TASK_ID_PATTERN, "_v1_get_task", path_only=True),
        Route("GET", "/api/v1/tasks/" + TASK_ID_PATTERN + "/completion", "_v1_task_completion"),
        Route("GET", "/api/v1/projects/" + PROJECT_ID_PATTERN + "/tasks/" + TASK_ID_PATTERN + "/ordinary-audit",
              "_v1_ordinary_audit", path_only=True),
        Route("POST", "/api/v1/tasks/" + TASK_ID_PATTERN + "/attempts", "_v1_create_attempt"),
        Route("GET", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN, "_v1_get_attempt", path_only=True),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/pack", "_v1_build_pack"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/approval", "_v1_approve"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/handoff-declarations",
              "_v1_declare_handoff"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/ordinary-local-blocker",
              "_v1_ordinary_local_blocker"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/ordinary-follow-up",
              "_v1_ordinary_follow_up"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/ordinary-handoff-withdrawals",
              "_v1_ordinary_handoff_withdrawal"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/recipient-acknowledgments",
              "_v1_ordinary_acknowledgment"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/recipient-reference-corrections",
              "_v1_ordinary_ack_correction"),
        Route("GET", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/ordinary-receipt-draft",
              "_v1_ordinary_draft_read", path_only=True),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/ordinary-receipt-draft",
              "_v1_ordinary_draft_write"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/results", "_v1_import_result"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/blender-run", "_v1_run_blender"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/freecad-run", "_v1_run_freecad"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/inkscape-run", "_v1_run_inkscape"),
        Route("GET", "/api/v1/results/" + RESULT_ID_PATTERN, "_v1_get_result", path_only=True),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/export-glb", "_v1_export_glb"),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/blender-object-asset", "_v1_blender_object_asset"),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/export-step", "_v1_export_step"),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/export-cad-review-package", "_v1_export_cad_review_package"),
        Route("GET", "/api/v1/results/" + RESULT_ID_PATTERN + "/cad-annotation-job/([0-9a-f]{32})",
              "_v1_cad_background_status"),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/cad-annotation-job/([0-9a-f]{32})/claim",
              "_v1_cad_background_claim"),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/cad-annotation-job/([0-9a-f]{32})/discard",
              "_v1_cad_background_discard"),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/export-inkscape-pdf", "_v1_export_inkscape_pdf"),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/export-inkscape-title", "_v1_export_inkscape_title"),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/inkscape-render-diff", "_v1_inkscape_render_diff"),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/ordinary-rework", "_v1_open_ordinary_rework"),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/ordinary-disposition", "_v1_ordinary_disposition"),
        Route("POST", "/api/v1/results/" + RESULT_ID_PATTERN + "/verifications",
              "_v1_verify_result"),
        Route("GET", "/api/v1/knowledge/search", "_v1_knowledge_search", exact=True,
              path_only=True),
        Route("GET", "/api/v1/search", "_v1_search", exact=True, path_only=True),
        Route("GET", "/api/v1/integrity", "_v1_integrity", exact=True),
        Route("GET", "/api/v1/design/plans", "_v1_design_plans", exact=True, path_only=True),
        Route("GET", "/api/v1/design/plans/" + r"([a-z]+-[a-z0-9]+)" + r"/revisions/([0-9]+)",
              "_v1_design_plan_revision"),
        Route("GET", "/api/v1/design/target-profiles", "_v1_design_target_profiles", exact=True,
              path_only=True),
    ]
    return table + list(WORK_SURFACE_ROUTES)


V1_ROUTES = _routes()


def _reject(status, code):
    raise RequestError(status, code)


def _require(mapping, key, code):
    value = mapping.get(key)
    if not isinstance(value, str) or not value.strip():
        _reject(400, code)
    return value.strip()


def _query_pairs(handler) -> list:
    """The raw ordered query pairs of this request, before any dict() collapses them.

    Ordered and un-collapsed on purpose: ``dict(parse_qsl(...))`` silently keeps the last of
    ``?x=1&x=2``, which is the same class of swallow as the un-named filter values this helper was
    written for.
    """
    from urllib.parse import parse_qsl, urlsplit
    return parse_qsl(urlsplit(handler.path).query, keep_blank_values=True)


#: The only query name ``GET /api/v1/tasks`` defines. Anything else is refused by name instead of
#: being ignored, and a blank value is not "no filter": both would answer the full task table to a
#: caller that believes it asked for one project (cloud audit N02). An unknown project answers the
#: same 404 the POST on this path already answers, because 200 plus an empty list cannot be told
#: apart from "this project exists and has no tasks yet" -- and the front end is required to show
#: the difference rather than render a swallowed error as "no tasks".
TASK_LIST_FILTER_NAMES = ("project_id",)

#: The two domains a project may be registered into, and the only two the store accepts
#: (``unified_store.register_project`` raises ``PROJECT_SOURCE_UNKNOWN`` for anything else). The
#: handler used to branch ``if source == "work": … else: design``, so every other word -- an
#: uppercase ``WORK``, a typo, a ``bogus`` that also forgot the work root -- landed a real project
#: in the design domain and answered 201. Refusing by name before either store is touched is the
#: whole fix. Case is not normalised -- ``WORK`` and ``Design`` are refused, not folded -- while the
#: outer whitespace ``_require`` already trims stays trimmed (``"  work  "`` registers as work,
#: measured): the store column, the design runtime's routing and the task packages all spell these
#: two words exactly, and inventing a third spelling here is what a caller has to guess next time.
PROJECT_SOURCES = ("work", "design")


def _professional_required(value: dict, acceptance: dict) -> bool:
    """Read the professional-acceptance requirement without inferring it.

    Two spellings are in use and both stay valid: the request's own ``professional_required`` -- the
    name of the store column and of the response key -- and the nested
    ``acceptance.professional_required`` that every existing caller already sends. The cloud audit
    (N03) measured the old behaviour: only the nested one was read, so a top-level ``true`` answered
    201 and was stored as ``0``. The same line also ran whatever it found through ``bool()``, and on
    this machine the string ``"false"`` measured ``1`` -- a requirement imposed on a caller who asked
    for none. A declared value therefore has to be a JSON boolean and the two spellings have to
    agree; only a task where neither appears falls back to the store's documented default.
    """
    declared = [("professional_required" in value, value.get("professional_required")),
                ("professional_required" in acceptance,
                 acceptance.get("professional_required"))]
    for present, item in declared:
        if present and not isinstance(item, bool):
            _reject(400, "PROFESSIONAL_REQUIRED_NOT_BOOLEAN")
    given = [item for present, item in declared if present]
    if len(set(given)) > 1:
        _reject(400, "PROFESSIONAL_REQUIRED_CONFLICT")
    return given[0] if given else False


def _input_refs(value: dict) -> list:
    """The task's declared structured references, or a named refusal.

    Measured before this guard: the caller's ``input_refs`` was passed through only when it was
    already a list, and every other shape -- a string, a dict, ``null`` -- answered 201 with ``[]``
    stored, so the references a pack was supposed to be built from vanished without a word. An
    absent key is a real empty list; a declared non-list is a shape nobody asked to be guessed.
    """
    if "input_refs" not in value:
        return []
    refs = value["input_refs"]
    if not isinstance(refs, list):
        _reject(400, "TASK_INPUT_REFS_NOT_ARRAY")
    for ref in refs:
        if not isinstance(ref, dict):
            _reject(400, "TASK_INPUT_REF_NOT_OBJECT")
        kind = ref.get("kind")
        if not isinstance(kind, str) or not kind.strip():
            _reject(400, "TASK_INPUT_REF_KIND_MISSING")
    return refs


class V1API:
    """Delegate handlers; each receives (kernel_handler, route_match)."""

    def __init__(self, *, design_service, unified: UnifiedStore, work: WorkPacks,
                 knowledge_factory, plans_factory, profiles_factory, version: str,
                 approvals: ApprovalLedger, qualifications: QualificationLedger,
                 repo_root: Path, local_root: Path, workspace_root: Path,
                 data_mode: str = "live"):
        self.design_service = design_service
        self.unified = unified
        self.work = work
        self.approvals = approvals
        self.qualifications = qualifications
        self.repo_root = Path(repo_root)
        self.local_root = Path(local_root)
        self.workspace_root = Path(workspace_root)
        self._knowledge_factory = knowledge_factory
        self._plans_factory = plans_factory
        self._profiles_factory = profiles_factory
        self.version = version
        self.data_mode = data_mode
        self.started_at = _now()
        self._candidate: dict | None = None
        self._probes_run = False
        self.cad_annotation_jobs = LocalReviewJobs(FREECAD_RUN_LOCK, INKSCAPE_RUN_LOCK, BLENDER_RUN_LOCK)

    def close_review_jobs(self):
        self.cad_annotation_jobs.close()


    # -- helpers ---------------------------------------------------------------
    def candidate(self) -> dict:
        """The version identity of the code actually serving this request."""
        if self._candidate is None:
            self._candidate = candidate_version(self.repo_root)
        return self._candidate

    def evidence_roots(self) -> list[Path]:
        roots = [self.local_root]
        roots.extend(self.workspace_root / name for name in EVIDENCE_ROOT_NAMES)
        return [root for root in roots]

    def _task_or_404(self, task_id):
        task = self.unified.get_task(task_id)
        if task is None:
            _reject(404, "TASK_NOT_FOUND")
        return task

    def _attempt_or_404(self, attempt_id):
        attempt = self.unified.get_attempt(attempt_id)
        if attempt is None:
            _reject(404, "ATTEMPT_NOT_FOUND")
        return attempt

    def _attempt_of_task(self, attempt, task):
        if attempt["task_id"] != task["task_id"]:
            _reject(409, "ATTEMPT_WRONG_TASK")

    def _work_project(self, task):
        """The work project binding a task's pack must point at a registered root."""
        for ref in task["input_refs"]:
            if isinstance(ref, dict) and ref.get("kind") == "work_project":
                project = self.unified.get_project(str(ref.get("project_id") or ""))
                if project is None:
                    _reject(409, "PROJECT_NOT_REGISTERED")
                return project
        _reject(409, "WORK_PROJECT_REF_MISSING")

    def _design_ref(self, task):
        design_project_id = None
        plan_id = None
        for ref in task["input_refs"]:
            if isinstance(ref, dict) and ref.get("kind") == "design_plan_ref":
                design_project_id = str(ref.get("design_project_id") or "")
                plan_id = str(ref.get("plan_id") or "")
        return design_project_id, plan_id

    def _declared_result_ids(self, scope: str) -> list[str]:
        """The ids already imported against THIS pack, across attempts.

        Scoped by the pack identity rather than by the attempt so a retry that
        answers the same pinned pack cannot import the same result twice — and not
        scoped wider than that, because a different pack is a different question.
        """
        if not scope:
            return []
        return [row["declared_result_id"] for row in self.unified.list_results()
                if row["declared_result_id"] and (row["pack_id"] or "") == scope]

    def _binding_facts(self, task, attempt):
        """Server-side facts a result document is compared against.

        Nothing in here comes from the request. That is the point: the audit's
        design counterexample carried self-reported ids and a self-reported
        version, and the old code stored them.
        """
        pack_ref = attempt["pack_ref"] or {}
        handoff = attempt["handoff"] or {}
        plan_revision = pack_ref.get("plan_revision")
        # A work pack has a durable record id; a design pack does not, but it is
        # still *named* by the plan revision it pins. Storing that as the pack
        # identity is what lets a duplicate result id be caught across attempts —
        # keying on the attempt's own binding digest would not, because a retry
        # mints a new binding by construction.
        pack_identity = (attempt["pack_plan_id"]
                         or ("design-pack:" + str(pack_ref.get("plan_id") or "")
                             + ":r" + str(plan_revision)))
        return {
            "task_id": task["task_id"],
            "project_id": task["project_id"],
            "attempt_id": attempt["attempt_id"],
            "pack_id": pack_identity,
            "design_project_id": pack_ref.get("design_project_id")
                                 or self._design_ref(task)[0] or "",
            "plan_id": pack_ref.get("plan_id") or self._design_ref(task)[1] or "",
            "plan_revision": pack_ref.get("plan_revision"),
            "plan_content_sha256": pack_ref.get("plan_content_sha256") or "",
            "binding_sha256": attempt["binding_sha256"] or pack_ref.get("binding_sha256") or "",
            "revision_policy": pack_ref.get("revision_policy") or "LATEST_AT_PACK",
            "handoff_target_version": handoff.get("target_version"),
            "handoff_declared_at": handoff.get("declared_at"),
            "existing_result_ids": self._declared_result_ids(pack_identity),
            "project_origin": (self.unified.get_project(task["project_id"]) or {}).get("data_origin"),
            "task_origin": task["data_origin"],
            "attempt_origin": attempt["data_origin"],
            "handoff_origin": attempt["data_origin"],
            "pack_origin": attempt["data_origin"],
            "candidate_version": attempt["candidate_version"] or self.candidate()["digest"],
        }

    # -- health & catalogs ------------------------------------------------------
    def _v1_design_host_runtimes(self, handler, match):
        handler.guard()
        return handler.send_json(200, design_runtime.check(self.unified.path.parent))

    def _v1_health(self, handler, match):
        handler.guard()
        issues, _summary, absent_reason = self.work.issues_now()
        version = self.candidate()
        return handler.send_json(200, {
            "service": "ai-work-lab",
            "version": self.version,
            "data_mode": self.data_mode,
            "started_at": self.started_at,
            "design_api": "migrated design_lab http_service",
            "unified_store": str(self.unified.path),
            "work_store": str(self.work.store.path if hasattr(self.work.store, "path") else "canonical"),
            "work_issue_source": ("readable" if issues is not None
                                  else "absent:" + repr(absent_reason)),
            "candidate_version": {"digest": version["digest"], "files": version["files"],
                                  "computed_at": version["computed_at"]},
            "envelope": "08_前后端交接约定.json v1-draft",
            "envelope_rework": "2026-10-30 audit F02/F03/F04/F05/F07/F08/F10",
        })

    def _v1_list_projects(self, handler, match):
        projects = []
        for project in self.unified.list_projects():
            projects.append(project)
        design_projects = self.design_service.list_projects()
        return handler.send_json(200, {
            "unified": projects,
            "design_runtime": design_projects,
        })

    def _v1_work_verifier(self, handler, match):
        handler.guard()
        project = self.unified.get_project(match[1])
        if project is None or project["source"] != "work":
            _reject(404, "WORK_PROJECT_NOT_FOUND")
        return handler.send_json(200, self.work.verifier(
            project_id=project["project_id"], project_root=project["root_path"]))

    def _v1_save_work_verifier(self, handler, match):
        handler.guard()
        project = self.unified.get_project(match[1])
        if project is None or project["source"] != "work":
            _reject(404, "WORK_PROJECT_NOT_FOUND")
        value = handler.body(fields={"path", "expected_sha256"}, limit=4096)
        path, expected = value["path"], value["expected_sha256"]
        if path is not None and not isinstance(path, str):
            _reject(400, "WORK_VERIFIER_PATH_INVALID")
        if expected is not None and (not isinstance(expected, str) or not re.fullmatch(r"[0-9a-f]{64}", expected)):
            _reject(400, "WORK_VERIFIER_DIGEST_INVALID")
        try:
            state = self.work.save_verifier(
                project_id=project["project_id"], project_root=project["root_path"],
                project_name=project["display_name"], path=path, expected_sha256=expected)
        except ValueError as exc:
            if str(exc) == "WORK_VERIFIER_CHANGED":
                _reject(409, str(exc))
            _reject(400, str(exc) if str(exc).startswith("WORK_VERIFIER_") else "WORK_VERIFIER_INVALID")
        return handler.send_json(200, state)

    def _v1_design_state(self, handler, match):
        handler.guard()
        project = self.unified.get_project(match[1])
        if project is None or project["source"] != "design":
            _reject(404, "DESIGN_PROJECT_NOT_FOUND")
        state = self.unified.get_design_project_state(project["project_id"])
        return handler.send_json(200, {
            "state": state, "allowed_transitions": sorted(TRANSITIONS[state["stage"] if state else "draft"]),
            "modes": MODE_SEMANTICS,
        })

    def _v1_update_design_state(self, handler, match):
        handler.guard()
        project = self.unified.get_project(match[1])
        if project is None or project["source"] != "design":
            _reject(404, "DESIGN_PROJECT_NOT_FOUND")
        value = handler.body(fields={"expected_revision", "reason"},
                             optional={"stage", "object_refs", "user_mode", "approval_ref"}, limit=32768)
        expected = value["expected_revision"]
        if type(expected) is not int or not 0 <= expected < 2**53 - 1:
            _reject(400, "DESIGN_PROJECT_STATE_REVISION_INVALID")
        reason = _require(value, "reason", "DESIGN_PROJECT_STATE_REASON_REQUIRED").strip()
        if not reason:
            _reject(400, "DESIGN_PROJECT_STATE_REASON_REQUIRED")
        state = self.unified.get_design_project_state(project["project_id"])
        if (state["revision"] if state else 0) != expected:
            _reject(409, "DESIGN_PROJECT_STATE_REVISION_CONFLICT")
        state = state or {
            "project_id": project["root_path"], "schemaVersion": "design-lab/design-project-state/v2",
            "stage": "draft", "quality_status": "pending", "objects": {}, "history": [],
        }
        current_mode = state.get("user_mode", "director")
        mode = value.get("user_mode", current_mode)
        if not isinstance(mode, str) or mode not in MODE_SEMANTICS:
            _reject(400, "DESIGN_PROJECT_MODE_UNKNOWN")
        stage = value.get("stage", state["stage"])
        refs = value.get("object_refs", {})
        if not isinstance(refs, dict) or any(
                not key.strip() or not isinstance(ref, str) or not ref.strip() for key, ref in refs.items()):
            _reject(400, "DESIGN_PROJECT_STATE_OBJECT_REFS_INVALID")
        if "stage" in value:
            if not isinstance(stage, str) or stage not in TRANSITIONS[state["stage"]]:
                _reject(400, "DESIGN_PROJECT_STATE_TRANSITION_INVALID")
            approval_id = None
            gated = set(MODE_SEMANTICS[current_mode]["human_approval_points"])
            gated.update(MODE_SEMANTICS[mode]["human_approval_points"])
            if stage in gated:
                if not expected or refs or mode != current_mode:
                    _reject(409, "DESIGN_STAGE_REVIEW_REQUIRES_SAVED_STATE")
                approval_id = _require(value, "approval_ref", "DESIGN_STAGE_APPROVAL_REQUIRED")
                result_id, fingerprint = stage_approval_subject(project["project_id"], state, stage)
                try:
                    approval = self.approvals.resolve(approval_id, result_id=result_id,
                                                      subject_fingerprint=fingerprint)
                except ApprovalError as exc:
                    _reject(409, str(exc).split(" ")[0])
                if approval.get("scope") != "design-stage" or approval.get("data_origin") != project["data_origin"]:
                    _reject(409, "DESIGN_STAGE_APPROVAL_SCOPE_OR_ORIGIN_MISMATCH")
            state["history"].append({"at": _now(), "from_stage": state["stage"],
                                     "to_stage": stage, "reason": reason, "by": "local-user",
                                     **({"approval_ref": approval_id} if approval_id else {})})
            state["stage"] = stage
        elif expected and mode == current_mode and all(state["objects"].get(key) == ref for key, ref in refs.items()):
            _reject(400, "DESIGN_PROJECT_STATE_CHANGE_REQUIRED")
        state["objects"].update(refs)
        state["user_mode"] = mode
        state["revision"] = expected + 1
        try:
            validate_handoff_state(state, project["root_path"])
        except ValueError as exc:
            _reject(400, str(exc))
        try:
            self.unified.save_design_project_state(project["project_id"], state, expected)
        except StoreError as exc:
            _reject(409, str(exc))
        return handler.send_json(201, {"state": state, "allowed_transitions": sorted(TRANSITIONS[stage]), "modes": MODE_SEMANTICS})

    def _v1_create_project(self, handler, match):
        handler.guard()
        value = handler.body(fields={"name", "source"}, optional={"root_path", "data_origin"},
                             limit=16384)
        source = _require(value, "source", "PROJECT_SOURCE_REQUIRED")
        if source not in PROJECT_SOURCES:
            _reject(400, "PROJECT_SOURCE_UNKNOWN")
        name = _require(value, "name", "PROJECT_NAME_REQUIRED")
        declared = value.get("data_origin")
        if declared is None or declared == "":
            declared = "live"
        elif not isinstance(declared, str):
            # Measured before this line existed: a list reached origin_rules.check() and left the
            # process answering 500 INTERNAL, while an integer answered 400 by accident of the
            # exception text. A value that is not a word is a refusal, never a crash.
            _reject(400, "DATA_ORIGIN_UNKNOWN")
        try:
            origin_rules.check(declared)
        except origin_rules.OriginError as exc:
            _reject(400, str(exc).split(" ")[0])
            return
        root_path = value.get("root_path")
        if source == "work":
            if not isinstance(root_path, str) or not root_path.strip():
                _reject(400, "WORK_PROJECT_ROOT_REQUIRED")
            root = Path(root_path.strip())
            if not root.is_dir():
                _reject(400, "WORK_PROJECT_ROOT_MISSING")
            # The root only has to exist; whether the *origin* is real is settled by
            # the chain, not by this call. A project labelled test stays test all the
            # way down and can never be promoted later, so pointing a synthetic
            # project at a real checkout (what a read-only probe does) cannot turn a
            # fixture into live evidence.
            project = self.unified.register_project(source="work", display_name=name,
                                                    root_path=str(root), data_origin=declared)
        else:
            design_project = self.design_service.create_project(name)
            project = self.unified.register_project(source="design", display_name=name,
                                                    root_path=design_project["id"],
                                                    data_origin=declared)
        return handler.send_json(201, project)

    def _catalog_probe_summary(self, probe: dict | None) -> dict | None:
        # Catalog/tool/connection cards describe evidence identity, not an
        # instruction to open a filesystem path. The explicit guarded ledger
        # view retains the original record for local diagnosis; never mutate it.
        if probe is None:
            return None
        subject = probe.get("subject")
        if (not isinstance(subject, str) or subject.startswith("/api/")
                or not (subject.startswith("/") or PureWindowsPath(subject).is_absolute())):
            return probe
        labels = {
            str(self.workspace_root): "local:workspace",
            str(self.unified.path): "local:unified-store",
            str(getattr(self.work.store, "path", "")): "local:work-store",
            str(getattr(self.design_service, "db_path", "")): "local:design-store",
        }
        return {**probe, "subject": labels.get(subject, "local:other-probe-subject")}

    def _v1_capabilities(self, handler, match):
        handler.guard()
        version = self.candidate()
        ledger = self.qualifications
        # probe_runner is deliberately absent: a GET must not be the thing that
        # records a qualification. backend/app.build_workspace runs the read probes
        # once when the process starts, and this handler reports what those records
        # already say — which is why a long-lived process can honestly report
        # EXPIRED once a probe's freshness window has passed.
        catalog = derive_catalog(spec=CATALOG_SPEC, version=version, ledger=ledger,
                                 design_routes=89,
                                 work_store_ok=bool(getattr(self.work.store, "path", None))
                                                 and Path(self.work.store.path).exists(),
                                 unified_store_ok=self.unified.path.exists())
        return handler.send_json(200, {
            "capabilities": [{**row, "probe": self._catalog_probe_summary(row["probe"])}
                             for row in catalog],
            "count": len(catalog),
            "candidate_version": version["digest"],
            "qualification_rule": "can_invoke is derived from a probe record bound to this "
                                  "candidate version; no constant, file existence or compile "
                                  "option grants it",
        })

    def _v1_qualification_evidence(self, handler, match):
        handler.guard()
        rows = self.qualifications.records()
        version = self.candidate()["digest"]
        return handler.send_json(200, {
            "schemaVersion": "ai-work-lab/qualification-ledger/v1",
            "candidate_version": version,
            "records": [{**row, "matches_running_candidate": row.get("candidate_digest") == version}
                        for row in rows],
            "count": len(rows),
            "does_not_say": ["a record with a different candidate_digest or a passed freshness "
                             "window grants nothing",
                             "a record whose data_origin is test or demo can never be a live "
                             "qualification"],
        })

    def _probe_backed_surface(self, specs) -> list[dict]:
        """Project declared tool/connection rows from the qualification ledger.

        Same rule ``derive()`` already applies to capabilities, applied to the
        connection axis: the value comes from the newest probe record naming this
        capability + operation, and that record only answers for the candidate
        version it was written against, inside its freshness window, with a live
        origin.  An accepted record contributes the connection axis it actually
        observed; anything else — no record, foreign candidate, expired window,
        synthetic origin, FAILED outcome — leaves ``NOT_PROBED`` together with the
        reason ``derive`` produced.  There is no literal on this path to go stale.
        """
        version = self.candidate()
        rows = []
        for spec in specs:
            capability = {"capability_id": spec["capability_id"],
                          "operation": spec["operation"],
                          "implementation": spec["implementation"],
                          "authorization": spec["authorization"],
                          # The connection axis is projected below from the record
                          # itself; declaring NOT_REQUIRED here keeps ``derive`` from
                          # echoing a declared need back as a reason while the real
                          # reason is the qualification it could not accept.
                          "connection_state": "NOT_REQUIRED",
                          "dependency": spec["dependency"]}
            record = self.qualifications.latest_for(spec["capability_id"], spec["operation"])
            derived = derive(capability, record, version=version)
            observed = str((record or {}).get("connection") or "")
            accepted = derived["qualification"] == "VERIFIED"
            state = observed if (accepted and observed in CONNECTION_STATES) else "NOT_PROBED"
            reasons = list(derived["unavailable_reasons"])
            if accepted and observed not in CONNECTION_STATES:
                reasons.append("connection axis absent from the accepted probe record "
                               + repr(record.get("observed_at")))
            rows.append({
                **{key: value for key, value in spec.items()
                   if key in ("tool_id", "connection_id", "role", "tool_ref", "entry", "note")},
                "state": state,
                "qualification": derived["qualification"],
                "qualification_detail": derived["qualification_detail"],
                "authorization": derived["authorization"],
                "dependency": derived["dependency"],
                "dependency_source": derived["dependency_source"],
                "connection_observed_by_probe": observed or None,
                "unavailable_reasons": reasons,
                "candidate_version": version["digest"],
                "bound_capability": spec["capability_id"],
                "operation": spec["operation"],
                "evidence": None if record is None else {
                    **self._catalog_probe_summary(derived["probe"]),
                    "expires_at": record.get("expires_at"),
                    "outcome": record.get("outcome"),
                    "connection": record.get("connection"),
                    "matches_running_candidate": record.get("candidate_digest") == version["digest"],
                },
                "declared_by": "backend.v1.TOOL_SPEC/CONNECTION_SPEC (declaration only, no status)",
            })
        return rows

    def _surface_payload(self, key: str, specs, what: str) -> dict:
        rows = self._probe_backed_surface(specs)
        return {key: rows, "count": len(rows),
                "state_rule": what + " state is read from the qualification-ledger record "
                                    "bound to this candidate version; no constant, file "
                                    "existence or compile option grants CONNECTED, and the "
                                    "default is NOT_PROBED with reasons",
                "candidate_version": self.candidate()["digest"]}

    def _v1_connections(self, handler, match):
        handler.guard()
        # Derived, not declared: what the ledger says about each connection's bound
        # capability, or NOT_PROBED with the reason.  Nothing on this path is a
        # literal, so a simulated connection success cannot read as a real one.
        return handler.send_json(200, self._surface_payload(
            "connections", CONNECTION_SPEC, "connection"))

    def _v1_tools(self, handler, match):
        handler.guard()
        return handler.send_json(200, self._surface_payload("tools", TOOL_SPEC, "tool"))

    def _v1_improvements(self, handler, match):
        handler.guard()
        # Honest answer: the improvement envelope exists as a data contract; no
        # executor, no activation, no self-modification this batch.
        return handler.send_json(200, {
            "status": "CONTRACT_ONLY",
            "implementation": "DECLARED",
            "activation_state": "UNAVAILABLE",
            "reason": "自身改写执行链按 P3 延期；候选/差异/验证/激活/回滚数据合同保留，本轮不接受执行请求",
            "contract_ref": "08_前后端交接约定.json#ImprovementCandidate",
        })

    def _v1_integrity(self, handler, match):
        handler.guard()
        # the attempt -> pack_plan_id hop lives across two stores; this process is the only
        # place that holds both readers, so it hands the plan reader to the report rather than
        # letting an unchecked link be reported as a clean one.
        report = self.unified.integrity_report(plan_reader=self.work.read_record)
        return handler.send_json(200, report)

    # -- tasks -----------------------------------------------------------------
    def _v1_list_tasks(self, handler, match):
        handler.guard()
        pairs = _query_pairs(handler)
        unknown = sorted({name for name, _ in pairs if name not in TASK_LIST_FILTER_NAMES})
        if unknown:
            _reject(400, "TASK_FILTER_PARAM_UNKNOWN")
        if sum(1 for name, _ in pairs if name == "project_id") > 1:
            _reject(400, "TASK_FILTER_PROJECT_ID_DUPLICATE")
        raw = dict(pairs).get("project_id")
        if raw is not None and not raw.strip():
            _reject(400, "TASK_FILTER_PROJECT_ID_EMPTY")
        project_id = raw.strip() if raw is not None else None
        if project_id is not None and self.unified.get_project(project_id) is None:
            _reject(404, "PROJECT_NOT_FOUND")
        return handler.send_json(200, {"tasks": self.unified.list_tasks(project_id=project_id)})

    def _v1_create_task(self, handler, match):
        handler.guard()
        value = handler.body(fields={"project_id", "kind", "title"},
                             optional={"input_refs", "acceptance", "professional_required"},
                             limit=262144)
        project_id = _require(value, "project_id", "TASK_PROJECT_REQUIRED")
        project = self.unified.get_project(project_id)
        if project is None:
            _reject(404, "PROJECT_NOT_FOUND")
        kind = _require(value, "kind", "TASK_KIND_REQUIRED")
        title = _require(value, "title", "TASK_TITLE_REQUIRED")
        acceptance = value.get("acceptance")
        if "acceptance" in value and not isinstance(acceptance, dict):
            # `null` is a declared non-document, not an absent key: measured, the old line answered
            # 201 for a string, a list, an integer and a boolean alike, storing `{}` each time.
            _reject(400, "TASK_ACCEPTANCE_NOT_OBJECT")
        acceptance = acceptance if isinstance(acceptance, dict) else {}
        professional_required = _professional_required(value, acceptance)
        if kind == "design" and project["source"] == "design" and "design_project_state" not in acceptance:
            state = self.unified.get_design_project_state(project_id)
            if state is not None:
                acceptance["design_project_state"] = state
        if "design_project_state" in acceptance:
            if kind != "design" or project["source"] != "design":
                _reject(400, "DESIGN_PROJECT_STATE_REQUIRES_DESIGN_PROJECT")
            try:
                validate_handoff_state(acceptance["design_project_state"], project["root_path"])
            except ValueError as exc:
                _reject(400, str(exc))
        if "design_commands" in acceptance:
            if kind != "design" or project["source"] != "design":
                _reject(400, "DESIGN_COMMANDS_REQUIRE_DESIGN_PROJECT")
            try:
                validate_handoff_commands(acceptance["design_commands"], project["root_path"])
            except ValueError as exc:
                _reject(400, str(exc))
        if "quality_scoring_policy" in acceptance:
            if kind != "design" or not professional_required:
                _reject(400, "QUALITY_SCORING_REQUIRES_PROFESSIONAL_DESIGN_REVIEW")
            try:
                assessment = quality_scoring.evaluate({}, acceptance["quality_scoring_policy"], [])
            except AssuranceError:
                _reject(400, "QUALITY_SCORING_POLICY_INVALID")
            if "NO_POSITIVE_DIMENSION_WEIGHT" in assessment["blocking_issues"]:
                _reject(400, "QUALITY_SCORING_POLICY_INVALID")
        declared = acceptance.get("data_origin", "live")
        try:
            origin_rules.check(declared)
        except origin_rules.OriginError:
            _reject(400, "DATA_ORIGIN_UNKNOWN")
            return
        policy = acceptance.get("revision_policy") or "LATEST_AT_PACK"
        if policy not in binding_rules.REVISION_POLICIES:
            _reject(400, "REVISION_POLICY_UNKNOWN")
            return
        revision = acceptance.get("plan_revision")
        if "plan_revision" in acceptance and (
                kind != "design" or policy != "IMMUTABLE_PIN" or type(revision) is not int
                or not 1 <= revision <= 2**53 - 1):
            _reject(400, "DESIGN_PLAN_REVISION_INVALID")
            return
        refs = _input_refs(value)
        if revision is not None:
            design_project_id, plan_id = self._design_ref({"input_refs": refs})
            if not design_project_id or not plan_id:
                _reject(400, "DESIGN_PLAN_REF_MISSING")
            if project["source"] != "design" or design_project_id != project["root_path"]:
                _reject(400, "DESIGN_PLAN_PROJECT_MISMATCH")
            try:
                self._plans_factory(self.design_service).revision(design_project_id, plan_id, revision)
            except ValueError as exc:
                code = getattr(exc, "code", "DESIGN_PLAN_REVISION_UNAVAILABLE")
                _reject(404 if code.endswith("NOT_FOUND") else 409, code)
        try:
            task = self.unified.create_task(
                project_id=project_id, kind=kind, title=title,
                input_refs=refs,
                acceptance=acceptance, professional_required=professional_required,
                data_origin=declared, candidate_version=self.candidate()["digest"])
        except StoreError as exc:
            _reject(400, str(exc).split(" ")[0])
            return
        return handler.send_json(201, task)

    def _v1_get_task(self, handler, match):
        handler.guard()
        task = self._task_or_404(match[1])
        query = _query_pairs(handler)
        if query and query != [("view", "ordinary-dependency-basis")]:
            _reject(400, "TASK_VIEW_UNKNOWN")
        if query:
            if task["kind"] not in ("work", "repair", "improvement"):
                _reject(409, "ORDINARY_BLOCKER_DEPENDENCY_SCOPE_CHANGED")
            try:
                task = {**task, "dependency_basis_sha256": self.unified.ordinary_dependency_basis(task)["fingerprint"]}
            except StoreError as exc:
                _reject(409, str(exc))
        return handler.send_json(200, task)

    def _v1_ordinary_audit(self, handler, match):
        handler.guard()
        query = _query_pairs(handler)
        if (len(query) != 1 or query[0][0] != "revision"
                or not re.fullmatch(r"[1-9][0-9]{0,9}", query[0][1])):
            _reject(400, "ORDINARY_AUDIT_REVISION_REQUIRED")
        try:
            report = ordinary_audit.read_snapshot(self.unified, match[1], match[2], int(query[0][1]))
        except StoreError as exc:
            code = str(exc)
            _reject(404 if code == "ORDINARY_AUDIT_SCOPE_NOT_FOUND" else 409, code)
        return handler.send_json(200, report)

    def _v1_task_completion(self, handler, match):
        """Why this task is or is not backed right now, in the store's own words."""
        handler.guard()
        task = self._task_or_404(match[1])
        support = self.unified.completion_support(task["task_id"])
        return handler.send_json(200, {**support, "lifecycle": task["lifecycle"],
                                       "historical_fact_note": "supported=False never erases that a "
                                                                "PASS was once recorded; the two "
                                                                "questions are separate"})

    def _v1_create_attempt(self, handler, match):
        handler.guard()
        task = self._task_or_404(match[1])
        value = handler.body(fields={"idempotency_key"},
                             optional={"execution_mode", "base_fingerprint", "data_origin"},
                             limit=16384)
        idempotency_key = _require(value, "idempotency_key", "IDEMPOTENCY_KEY_REQUIRED")
        execution_mode = value.get("execution_mode") or "MANUAL_COPY"
        base_fingerprint = str(value.get("base_fingerprint") or "")
        declared = value.get("data_origin")
        try:
            if declared is not None:
                declared = origin_rules.refuse_promotion(declared, task["data_origin"],
                                                        where="ATTEMPT")
        except origin_rules.OriginError as exc:
            _reject(409, str(exc).split(" ")[0])
            return
        if idempotency_key.startswith("ordinary-redeclare:"):
            _reject(400, "ORDINARY_WITHDRAW_RESERVED_KEY")
        if idempotency_key.startswith("ordinary-rework:"):
            _reject(400, "ORDINARY_REWORK_RESERVED_KEY")
        if idempotency_key.startswith("work-rework:"):
            if (idempotency_key != "work-rework:" + base_fingerprint or execution_mode != "MANUAL_COPY"
                    or not re.fullmatch(r"[0-9a-f]{32}", base_fingerprint)):
                _reject(422, "WORK_REWORK_REQUEST_INVALID")
            try:
                attempt, created = self.unified.create_work_rework(
                    task["task_id"], verification_id=base_fingerprint, data_origin=declared,
                    candidate_version=self.candidate()["digest"])
            except StoreError as exc:
                _reject(409, str(exc).split(" ")[0])
            return handler.send_json(201 if created else 200, attempt)
        try:
            attempt, created = self.unified.create_attempt(
                task["task_id"], idempotency_key=idempotency_key,
                execution_mode=execution_mode, base_fingerprint=base_fingerprint,
                data_origin=declared, candidate_version=self.candidate()["digest"])
        except StoreError as exc:
            code = str(exc).split(" ")[0]
            _reject(409 if code == "ORDINARY_DISPOSITION_REOPEN_REQUIRED" else 400, code)
            return
        if created:
            try:
                self.unified.set_task_lifecycle(task["task_id"], "ACTIVE",
                                                current_attempt_id=attempt["attempt_id"])
            except StoreError as exc:
                _reject(409, str(exc).split(" ")[0])
        status = 201 if created else 200
        return handler.send_json(status, self.unified.get_attempt(attempt["attempt_id"]))

    def _v1_get_attempt(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        query = _query_pairs(handler)
        if query == [("view", "reference-archive")]:
            return handler.send_json(200, self._reference_archive(attempt))
        if query == [("view", "ordinary-brief")]:
            return handler.send_json(200, self._read_ordinary_brief(attempt))
        if query and query != [("view", "manual-pack")]:
            _reject(400, "ATTEMPT_VIEW_UNKNOWN")
        if query:
            reference = attempt.get("pack_ref") or {}
            if not attempt["pack_plan_id"] or reference.get("flavor") != "work_repair_pack":
                _reject(409, "ATTEMPT_HAS_NO_MANUAL_WORK_PACK")
            try:
                pack = self.work.manual_pack_readback(attempt["pack_plan_id"])
            except (WorkPackError, ValueError) as exc:
                _reject(409, str(exc).split(" ")[0])
            if _sha256_text(pack["handoff_text"]) != reference.get("body_sha256"):
                _reject(409, "WORK_PACK_HANDOFF_DIGEST_MISMATCH")
            return handler.send_json(200, pack)
        attempt["results"] = self.unified.list_results(attempt_id=attempt["attempt_id"])
        return handler.send_json(200, attempt)

    def _reference_archive(self, attempt):
        """Explicit download of pinned design references. Never mutates the handoff."""
        pack = attempt.get("pack_ref") or {}
        task = self._task_or_404(attempt["task_id"])
        project_id, plan_id = self._design_ref(task)
        if (task["kind"] != "design" or pack.get("flavor") != "design_task_pack"
                or not project_id or not plan_id or project_id != pack.get("design_project_id")
                or plan_id != pack.get("plan_id")
                or not attempt.get("binding_sha256")
                or attempt["binding_sha256"] != pack.get("binding_sha256")
                or binding_rules.canonical_digest(pack.get("binding")) != attempt["binding_sha256"]):
            _reject(409, "REFERENCE_ARCHIVE_PACK_REQUIRED")
        try:
            pinned = self._plans_factory(self.design_service).revision(project_id, plan_id, pack["plan_revision"])
        except (KeyError, ValueError):
            _reject(409, "REFERENCE_ARCHIVE_PLAN_UNAVAILABLE")
        if pinned["content_sha256"] != pack.get("plan_content_sha256"):
            _reject(409, "REFERENCE_ARCHIVE_PLAN_CHANGED")
        document = pinned["document"]
        references = [r for r in document["references"] if r["kind"] == "ASSET"]
        if not references:
            _reject(409, "REFERENCE_ARCHIVE_NO_IMAGES")
        if len(references) > 4:
            _reject(413, "REFERENCE_ARCHIVE_TOO_MANY_IMAGES")
        review = next((v for result in task["results"] for v in result["verifications"]
                       if v["verification_id"] == attempt["base_fingerprint"]
                       and v["checks"].get("revision_requested")), None)
        room = 32 * 1024 * 1024
        manifest = []
        buffer = io.BytesIO()
        source = ImageAssets(self.design_service)
        with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_STORED) as archive:
            for number, ref in enumerate(references, 1):
                try:
                    meta, picture = source.verified_revision(project_id, ref["id"], ref["revision"])
                except (OSError, ValueError):
                    _reject(409, "REFERENCE_ARCHIVE_IMAGE_UNAVAILABLE")
                if meta["sha256"] != ref["sha256"] or meta["id"] != ref["id"]:
                    _reject(409, "REFERENCE_ARCHIVE_IMAGE_CHANGED")
                room -= len(picture)
                if room < 0:
                    _reject(413, "REFERENCE_ARCHIVE_IMAGES_TOO_LARGE")
                extension = {"image/png": "png", "image/jpeg": "jpg"}[meta["media_type"]]
                name = f"references/{number:02d}.{extension}"
                archive.writestr(zipfile.ZipInfo(name), picture)
                manifest.append({"file": name, "asset_id": meta["id"], "version_id": meta["version_id"],
                                 "revision": ref["revision"], "sha256": meta["sha256"], "bytes": len(picture)})
            packet = {"schemaVersion": "ai-work-lab/reference-handoff/v1", "title": task["title"],
                      "task_id": task["task_id"], "attempt_id": attempt["attempt_id"],
                      "plan_content_sha256": pinned["content_sha256"], "binding_sha256": pack["binding_sha256"],
                      "plan_document": document, "images": manifest,
                      "target_version": DESIGN_TARGET_VERSION_PREFIX + str(pinned["revision"]),
                      "requested_changes": review["detail"] if review else None,
                      "note": "本包仅包含固定修订的参考图和任务方案。不会自动发送、启动软件或确认交接。"}
            archive.writestr(zipfile.ZipInfo("task.json"), json.dumps(packet, ensure_ascii=False, indent=2))
        body = buffer.getvalue()
        return {"content_base64": base64.b64encode(body).decode("ascii"), "bytes": len(body),
                "sha256": "sha256:" + hashlib.sha256(body).hexdigest(), "binding_sha256": pack["binding_sha256"],
                "count": len(manifest)}

    # -- pack ------------------------------------------------------------------
    def _v1_build_pack(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        task = self._task_or_404(attempt["task_id"])
        self._attempt_of_task(attempt, task)
        if attempt["execution_state"] not in ("PREPARED",):
            _reject(409, "ATTEMPT_STATE " + repr(attempt["execution_state"]) + " cannot generate a pack")
        value = handler.body(fields={}, optional={"manual", "ordinary_brief"}, limit=16384)
        if value.get("manual") is False:
            _reject(400, "ADAPTER_DISPATCH_NOT_ALLOWED 本轮禁止外部派发；仅支持 manual 人工任务包")
        if "ordinary_brief" in value:
            if (value["ordinary_brief"] is not True or value.get("manual", True) is not True
                    or task["kind"] != "work" or attempt["execution_mode"] != "MANUAL_COPY"
                    or attempt["idempotency_key"].startswith("work-rework:")
                    or task["current_attempt_id"] != attempt["attempt_id"]):
                _reject(409, "ORDINARY_BRIEF_SCOPE_REFUSED")
            payload = self._build_ordinary_brief(attempt, task)
        elif attempt["idempotency_key"].startswith("ordinary-redeclare:"):
            _reject(409, "ORDINARY_REDECLARE_REQUIRES_ORDINARY_BRIEF")
        elif attempt["idempotency_key"].startswith("ordinary-rework:"):
            _reject(409, "ORDINARY_REWORK_REQUIRES_ORDINARY_BRIEF")
        elif task["kind"] in ("work", "repair"):
            payload = self._build_work_pack(attempt, task)
        elif task["kind"] == "design":
            payload = self._build_design_pack(attempt, task)
        else:
            _reject(400, "PACK_KIND_UNSUPPORTED")
            return
        return handler.send_json(201, payload)

    def _read_ordinary_brief(self, attempt):
        pack = attempt["pack_ref"] or {}
        if pack.get("flavor") != "ordinary_work_brief":
            _reject(404, "ORDINARY_BRIEF_NOT_FOUND")
        brief = pack.get("brief")
        if (not isinstance(brief, dict) or brief.get("task_id") != attempt["task_id"]
                or brief.get("attempt_id") != attempt["attempt_id"]):
            _reject(422, "ORDINARY_BRIEF_READBACK_MISMATCH")
        encoded = json.dumps(brief, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
        digest = hashlib.sha256(encoded.encode("utf-8")).hexdigest()
        binding = binding_rules.canonical_digest({"task_id": attempt["task_id"],
            "attempt_id": attempt["attempt_id"], "sha256": digest})
        if (digest != pack.get("body_sha256") or binding != pack.get("binding_sha256")
                or binding != attempt["binding_sha256"]):
            _reject(422, "ORDINARY_BRIEF_READBACK_MISMATCH")
        return {"brief": brief, "body_text": encoded, "sha256": digest,
                "binding_sha256": binding}

    def _build_ordinary_brief(self, attempt, task):
        project = self._work_project(task)
        acceptance = task["acceptance"].get("delivery")
        materials = task["acceptance"].get("materials") or ""
        if not isinstance(acceptance, str) or not acceptance.strip() or not isinstance(materials, str):
            _reject(422, "ORDINARY_BRIEF_ACCEPTANCE_REQUIRED")
        brief = {
            "schema": "awl/ordinary-brief/v1",
            "task_id": task["task_id"], "attempt_id": attempt["attempt_id"],
            "project_name": project["display_name"], "title": task["title"],
            "acceptance": acceptance, "materials": materials, "target_version": "ordinary-brief-v1",
            "transport": "manual_only", "data_origin": attempt["data_origin"],
            "note": "人工交接单，不含执行授权；未发送，不能作为执行或验收证据。",
        }
        if attempt["idempotency_key"].startswith("ordinary-redeclare:"):
            prior_id = attempt["idempotency_key"].split(":", 1)[1]
            earlier = self.unified.get_attempt(prior_id)
            hold = (earlier["handoff"] or {}).get("local_withdrawal") if earlier else None
            if (not earlier or earlier["task_id"] != task["task_id"]
                    or earlier["execution_state"] != "HANDOFF_WITHDRAWN"
                    or not hold or hold.get("replacement_attempt_id") != attempt["attempt_id"]
                    or hold.get("declaration_sha256") != attempt["base_fingerprint"]):
                _reject(409, "ORDINARY_REDECLARE_SOURCE_CHANGED")
            previous_brief = self._read_ordinary_brief(earlier)["brief"]
            brief["replaces_withdrawn_attempt_id"] = prior_id
            if "requested_rework" in previous_brief:
                brief["requested_rework"] = previous_brief["requested_rework"]
        if attempt["idempotency_key"].startswith("ordinary-rework:"):
            source = attempt["idempotency_key"].split(":", 1)[1]
            earlier = self.unified.get_result(source)
            note = self.unified.get_verification(attempt["base_fingerprint"])
            if (not earlier or earlier["task_id"] != task["task_id"] or not note or note["result_id"] != source
                    or note["subject_fingerprint"] != earlier["content_sha256"]
                    or note["checks"].get("ordinary_rework_requested") is not True):
                _reject(409, "ORDINARY_REWORK_SOURCE_CHANGED")
            brief["requested_rework"] = {
                "previous_attempt_id": earlier["attempt_id"], "previous_result_id": source,
                "previous_result_sha256": earlier["content_sha256"], "requested_changes": note["detail"],
            }
        encoded = json.dumps(brief, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
        data = encoded.encode("utf-8")
        if len(data) > 65536:
            _reject(422, "ORDINARY_BRIEF_TOO_LARGE")
        digest = hashlib.sha256(data).hexdigest()
        binding = binding_rules.canonical_digest({"task_id": task["task_id"],
            "attempt_id": attempt["attempt_id"], "sha256": digest})
        pack_ref = {"flavor": "ordinary_work_brief", "brief": brief,
                    "body_sha256": digest, "binding_sha256": binding}
        try:
            attempt = self.unified.update_attempt(attempt["attempt_id"], expected_revision=attempt["revision"],
                execution_state="WAITING_HANDOFF", pack_ref=pack_ref, binding_sha256=binding)
        except StoreError:
            _reject(409, "ORDINARY_BRIEF_ATTEMPT_CHANGED")
        return {"attempt": attempt, "note": "仅生成交接单，未发给任何执行者。"}

    def _build_work_pack(self, attempt, task):
        project = self._work_project(task)
        rework = attempt["idempotency_key"].startswith("work-rework:")
        if rework and task["current_attempt_id"] != attempt["attempt_id"]:
            _reject(409, "WORK_REWORK_SOURCE_NOT_CURRENT")
        try:
            built = self.work.build_and_record_pack(
                project_id=project["project_id"], project_root=project["root_path"] or "",
                **({"rework_scope": attempt["attempt_id"]} if rework else {}))
        except WorkPackError as exc:
            _reject(409, str(exc).split(" ")[0])
            return
        pack = built["pack"]
        record = built["record"]
        pack_body = built["handoff_text"]
        binds = pack.get("binds") or {}
        binding_doc = binding_rules.work_binding_document(
            task_id=task["task_id"], project_id=project["project_id"],
            attempt_id=attempt["attempt_id"], pack_id=pack.get("packId") or "",
            pack_record_version=int(record.get("version") or 1),
            issue_fingerprints=list(binds.get("issueFingerprints") or []),
            target_version=str(pack.get("targetVersion") or record.get("targetVersion") or ""),
            candidate_version=self.candidate()["digest"])
        binding_sha256 = binding_rules.canonical_digest(binding_doc)
        pack_ref = {
            "flavor": "work_repair_pack",
            "pack_id": pack.get("packId"),
            "status": record.get("status"),
            "record_version": record.get("version"),
            "body_sha256": _sha256_text(pack_body),
            "body_chars": len(pack_body),
            "binding": binding_doc,
            "binding_sha256": binding_sha256,
            "issue_fingerprints": sorted(str(fp) for fp in (binds.get("issueFingerprints") or [])),
            "evidence_refs": sorted(str(ref) for ref in (binds.get("evidenceRefs") or [])),
        }
        attempt = self.unified.update_attempt(
            attempt["attempt_id"], execution_state="WAITING_HANDOFF",
            pack_plan_id=pack.get("packId"), pack_ref=pack_ref, binding_sha256=binding_sha256)
        self.unified.set_task_lifecycle(task["task_id"], "ACTIVE",
                                        current_attempt_id=attempt["attempt_id"])
        return {"attempt": attempt, "pack": pack, "handoff_text": pack_body,
                "note": "正文请人工复制给外部执行者；导出不产生接收确认，交接声明须由用户提交"}

    def _build_design_pack(self, attempt, task):
        design_project_id, plan_id = self._design_ref(task)
        if not design_project_id or not plan_id:
            _reject(409, "DESIGN_PLAN_REF_MISSING")
            return
        try:
            plans = self._plans_factory(self.design_service)
            detail = plans.detail(design_project_id, plan_id)
        except ValueError as exc:
            code = getattr(exc, "code", "DESIGN_PLAN_UNAVAILABLE")
            _reject(404 if code == "ASSISTANCE_PLAN_NOT_FOUND" else 400, code)
            return
        revision = task["acceptance"].get("plan_revision", detail.get("latest_revision") or detail.get("revision"))
        # Pin the *stored revision row*, read back through the revision route that
        # itself refuses to serve bytes that no longer hash to their published
        # digest. This is the digest the pack binds; detail()'s newest row is not
        # the same object and is never compared against it again.
        try:
            pinned = plans.revision(design_project_id, plan_id, revision)
        except ValueError as exc:
            _reject(409, getattr(exc, "code", "DESIGN_PLAN_REVISION_UNAVAILABLE"))
            return
        target_bindings = self._pin_target_profiles(task)
        policy = str(task["acceptance"].get("revision_policy") or "LATEST_AT_PACK")
        binding_doc = binding_rules.design_binding_document(
            task_id=task["task_id"], project_id=task["project_id"],
            attempt_id=attempt["attempt_id"], design_project_id=design_project_id,
            plan_id=plan_id, plan_revision=pinned["revision"],
            plan_content_sha256=pinned["content_sha256"], target_bindings=target_bindings,
            revision_policy=policy,
            acceptance_ref_digest=binding_rules.canonical_digest(task["acceptance"]),
            candidate_version=self.candidate()["digest"])
        binding_sha256 = binding_rules.canonical_digest(binding_doc)
        body = json.dumps({
            "kind": "design_task_pack",
            "task_id": task["task_id"],
            "design_project_id": design_project_id,
            "plan_id": plan_id,
            "plan_revision": pinned["revision"],
            "plan_content_sha256": pinned["content_sha256"],
            "plan_document": pinned["document"],
            "target_bindings": target_bindings,
            "revision_policy": policy,
            "binding": binding_doc,
            "binding_sha256": binding_sha256,
            "delivery": task["acceptance"].get("delivery"),
            "acceptance": task["acceptance"],
            "target_version": DESIGN_TARGET_VERSION_PREFIX + str(pinned["revision"]),
            "statement": "本包为可复制正文与引用；执行在外部工具进行；导出不产生接收确认",
        }, ensure_ascii=False, indent=2, sort_keys=True)
        pack_ref = {
            "flavor": "design_task_pack",
            "design_project_id": design_project_id,
            "plan_id": plan_id,
            "plan_revision": pinned["revision"],
            "plan_content_sha256": pinned["content_sha256"],
            "latest_revision_at_pack": detail.get("latest_revision"),
            "target_bindings": target_bindings,
            "revision_policy": policy,
            "binding": binding_doc,
            "binding_sha256": binding_sha256,
            "body_sha256": _sha256_text(body),
            "body_chars": len(body),
        }
        attempt = self.unified.update_attempt(
            attempt["attempt_id"], execution_state="WAITING_HANDOFF", pack_ref=pack_ref,
            binding_sha256=binding_sha256)
        self.unified.set_task_lifecycle(task["task_id"], "ACTIVE",
                                        current_attempt_id=attempt["attempt_id"])
        return {"attempt": attempt, "pack_body": body, "pack_ref": pack_ref}

    def _pin_target_profiles(self, task) -> list[dict]:
        """Resolve every target-profile reference to the row this pack answers.

        A reference that does not address one real profile is a refusal, not a
        silently dropped entry: a "versioned target combination" that quietly lost
        a member is how an unbound pack gets built. A reference addresses a
        profile by ``profile_id`` or by the config's own ``profile_key``; a prose
        hint such as ``software_ref`` is not an address and never resolves.
        """
        profiles = self._profiles_factory(self.design_service)
        bindings: list[dict] = []
        for ref in task["input_refs"]:
            if not isinstance(ref, dict) or ref.get("kind") != "target_profile_ref":
                continue
            profile_id = str(ref.get("profile_id") or "").strip()
            if not profile_id:
                profile_key = str(ref.get("profile_key") or "").strip()
                if profile_key:
                    profile_id = self._seed_profile_id(profile_key)
                    if profile_id is None:
                        _reject(409, "TARGET_PROFILE_KEY_UNKNOWN " + repr(profile_key)
                                + " is not a profile_key in the tracked config")
                        return []
                else:
                    _reject(409, "TARGET_PROFILE_REF_UNRESOLVED a target_profile_ref carries "
                                 "neither profile_id nor profile_key; the pack cannot pin a member "
                                 "of the combination it names, and a prose hint is not an address")
                    return []
            try:
                document = profiles.detail(profile_id)
            except ValueError as exc:
                _reject(409, getattr(exc, "code", "TARGET_PROFILE_UNRESOLVED"))
                return []
            bindings.append({
                "profile_id": profile_id,
                "revision": document.get("revision"),
                "content_sha256": document.get("content_sha256"),
                "origin": document.get("origin"),
                "declared_version": document.get("version"),
            })
        return sorted(bindings, key=lambda row: str(row["profile_id"]))

    @staticmethod
    def _seed_profile_id(profile_key: str) -> str | None:
        from design_lab.target_profile import load_seeds, _seed_id
        for seed in load_seeds():
            if seed.get("profile_key") == profile_key:
                return _seed_id(profile_key)
        return None

    # -- approval / handoff ------------------------------------------------------
    def _v1_approve(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        task = self._task_or_404(attempt["task_id"])
        if task["kind"] not in ("work", "repair"):
            _reject(400, "APPROVAL_WORK_ONLY")
            return
        if not attempt["pack_plan_id"]:
            _reject(409, "ATTEMPT_HAS_NO_PACK")
        value = handler.body(fields={"authorization_ref", "expected_version"}, limit=16384)
        try:
            record = self.work.approve(
                attempt["pack_plan_id"],
                authorization_ref=_require(value, "authorization_ref", "GRANT_REF_REQUIRED"),
                expected_version=int(value["expected_version"]))
        except (WorkPackError, ValueError) as exc:
            _reject(409, str(exc).split(" ")[0] if str(exc) else "WORK_APPROVAL_REFUSED")
            return
        return handler.send_json(200, {"record": record})

    def _v1_declare_handoff(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        task = self._task_or_404(attempt["task_id"])
        if attempt["execution_state"] != "WAITING_HANDOFF":
            _reject(409, "ATTEMPT_STATE " + repr(attempt["execution_state"])
                    + " is not WAITING_HANDOFF")
        value = handler.body(fields={"claim", "target_version", "actor"},
                             optional={"channel", "claimed_recipient", "expected_version", "binding_sha256"},
                             limit=16384)
        claim = _require(value, "claim", "CLAIM_REQUIRED")
        target_version = _require(value, "target_version", "TARGET_VERSION_REQUIRED")
        # An omitted actor used to default to "user" -- a live human -- which is the label the
        # synthetic-on-live guard below reads, so the default disarmed the guard.
        actor = _require(value, "actor", "HANDOFF_ACTOR_REQUIRED")
        declared_version = value.get("expected_version")
        if "expected_version" in value and (isinstance(declared_version, bool)
                                            or not isinstance(declared_version, int)
                                            or declared_version < 1):
            _reject(400, "HANDOFF_EXPECTED_VERSION_INVALID")
            return
        if claim not in ("copiedByUser", "userDeclaredHandoff"):
            _reject(400, "CLAIM_UNKNOWN")
            return
        if origin_rules.is_synthetic(actor_role_of(actor)) and attempt["data_origin"] == "live":
            _reject(409, "HANDOFF_ACTOR_SYNTHETIC_ON_LIVE a simulated actor cannot declare a handoff "
                         "against a live attempt; create the attempt as test/demo instead")
        if (attempt["pack_ref"] or {}).get("flavor") == "ordinary_work_brief":
            if task["current_attempt_id"] != attempt["attempt_id"] or task["lifecycle"] != "ACTIVE":
                _reject(409, "ORDINARY_BRIEF_ATTEMPT_CHANGED")
            brief = self._read_ordinary_brief(attempt)
            if (value.get("binding_sha256") != brief["binding_sha256"]
                    or target_version != brief["brief"]["target_version"]):
                _reject(409, "ORDINARY_BRIEF_BINDING_CHANGED")
            recipient = value.get("claimed_recipient")
            if (value.get("channel") != "manual-file" or not isinstance(recipient, str)
                    or not 0 < len(recipient.strip()) <= 120 or not recipient.strip().isprintable()
                    or actor != ("user" if attempt["data_origin"] == "live" else "test-user")):
                _reject(422, "ORDINARY_BRIEF_DECLARATION_INVALID")
            try:
                attempt = self.unified.update_attempt(attempt["attempt_id"], expected_revision=attempt["revision"],
                    execution_state="HANDOFF_DECLARED", handoff={
                        "claim": claim, "target_version": target_version, "channel": "manual-file",
                        "claimed_recipient": recipient.strip(), "actor": actor, "declared_at": _now(),
                        "actor_origin": actor_role_of(actor), "binding_sha256": brief["binding_sha256"],
                    })
            except StoreError:
                _reject(409, "ORDINARY_BRIEF_ATTEMPT_CHANGED")
            return handler.send_json(200, {"attempt": attempt, "note": "仅记录人工声明，未验证接收或执行。"})
        if "binding_sha256" in value:
            _reject(422, "HANDOFF_BINDING_FIELD_UNSUPPORTED")
        if attempt["pack_plan_id"]:
            current_record = self.work.read_record(attempt["pack_plan_id"]) or {}
            try:
                record = self.work.declare_handoff(
                    attempt["pack_plan_id"], claim=claim,
                    expected_version=(declared_version if declared_version is not None
                                      else int(current_record.get("version") or 1)),
                    target_version=target_version,
                    channel=value.get("channel"),
                    claimed_recipient=value.get("claimed_recipient"))
            except (WorkPackError, ValueError) as exc:
                _reject(409, str(exc).split(" ")[0] if str(exc) else "WORK_HANDOFF_REFUSED")
                return
        else:
            record = None
        handoff = {"claim": claim, "target_version": target_version, "channel": value.get("channel"),
                   "actor": actor, "declared_at": _now(),
                   "actor_origin": actor_role_of(actor),
                   "work_record_version": (record or {}).get("version")}
        attempt = self.unified.update_attempt(attempt["attempt_id"],
                                              execution_state="HANDOFF_DECLARED",
                                              handoff=handoff)
        return handler.send_json(200, {"attempt": attempt, "work_record": record,
                                       "note": "交接声明是用户操作；测试夹具模拟须标记 data_origin=test"})

    def _v1_ordinary_local_blocker(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        value = handler.body(fields={"task_id", "binding_sha256", "expected_revision", "decision",
                                     "category", "reason"}, optional={"dependency_task_id", "expected_dependency_basis_sha256"}, limit=8192)
        task_id, digest, rev = value["task_id"], value["binding_sha256"], value["expected_revision"]
        decision, category, reason = value["decision"], value["category"], value["reason"]
        dependency = value.get("dependency_task_id")
        basis_sha = value.get("expected_dependency_basis_sha256")
        if basis_sha is not None and (not isinstance(basis_sha, str) or not re.fullmatch(r"[a-f0-9]{64}", basis_sha)):
            _reject(422, "ORDINARY_BLOCKER_DEPENDENCY_BASIS_INVALID")
        if (dependency is not None and (not isinstance(dependency, str)
                or not re.fullmatch(r"[a-f0-9]{32}", dependency))):
            _reject(422, "ORDINARY_BLOCKER_DEPENDENCY_INVALID")
        if (not isinstance(task_id,str) or not re.fullmatch(r"[a-f0-9]{32}", task_id)
                or not isinstance(digest,str) or not re.fullmatch(r"[a-f0-9]{64}", digest)
                or type(rev) is not int or rev<1
                or decision not in ("SET", "CLEAR")
                or (category not in ORDINARY_BLOCKER_CATEGORIES if decision=="SET" else category is not None)
                or not isinstance(reason,str) or not 0<len(reason.strip())<=1200 or not reason.strip().isprintable()):
            _reject(422, "ORDINARY_BLOCKER_FIELDS_INVALID")
        try:
            updated, changed = self.unified.record_ordinary_blocker(task_id=task_id, attempt_id=attempt["attempt_id"],
                binding_sha256=digest, expected_revision=rev, decision=decision, category=category, reason=reason.strip(),
                dependency_task_id=dependency, expected_dependency_basis_sha256=basis_sha)
        except StoreError as exc:
            _reject(409, str(exc))
        return handler.send_json(201 if changed else 200, {"attempt":updated,
            "note":"仅记录人工观察的本轮阻塞；不暂停执行、不派单、不发送，也不代表已解决或验收。"})

    def _v1_ordinary_follow_up(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        value = handler.body(fields={"binding_sha256", "expected_revision", "due_local"}, limit=2048)
        digest, rev, local = value["binding_sha256"], value["expected_revision"], value["due_local"]
        if (not isinstance(digest, str) or not re.fullmatch(r"[a-f0-9]{64}", digest)
                or type(rev) is not int or rev < 1):
            _reject(422, "ORDINARY_FOLLOW_UP_FIELDS_INVALID")
        utc = None
        if local is not None:
            syntax = (re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}([+-])([0-9]{2}):([0-9]{2})", local)
                      if isinstance(local, str) else None)
            if not syntax:
                _reject(422, "ORDINARY_FOLLOW_UP_DATE_INVALID")
            offset_minutes = (int(syntax[2])*60 + int(syntax[3])) * (-1 if syntax[1] == "-" else 1)
            if not -720 <= offset_minutes <= 840 or syntax[3] not in ("00", "15", "30", "45") or local.endswith("-00:00"):
                _reject(422, "ORDINARY_FOLLOW_UP_DATE_INVALID")
            try:
                moment = datetime.fromisoformat(local).astimezone(timezone.utc)
            except (ValueError, OverflowError):
                _reject(422, "ORDINARY_FOLLOW_UP_DATE_INVALID")
            now = datetime.now(timezone.utc)
            if not now-timedelta(days=90) <= moment <= now+timedelta(days=366):
                _reject(422, "ORDINARY_FOLLOW_UP_DATE_RANGE")
            utc = moment.isoformat(timespec="minutes").replace("+00:00", "Z")
        try:
            updated, changed = self.unified.set_ordinary_follow_up(attempt_id=attempt["attempt_id"],
                binding_sha256=digest, expected_revision=rev, due_local=local, due_utc=utc)
        except StoreError as exc:
            _reject(409, str(exc).split(" ")[0])
        return handler.send_json(201 if changed else 200, {"attempt": updated,
            "note": "仅记录本机跟进时间；未设置提醒、发送消息、派单或验收。"})

    def _v1_ordinary_handoff_withdrawal(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        value = handler.body(fields={"binding_sha256", "expected_revision", "reason"}, limit=8192)
        digest, rev, reason = value["binding_sha256"], value["expected_revision"], value["reason"]
        if (not isinstance(digest, str) or not re.fullmatch(r"[a-f0-9]{64}", digest)
                or type(rev) is not int or rev < 1 or not isinstance(reason, str)
                or not 0 < len(reason.strip()) <= 1200 or not reason.strip().isprintable()):
            _reject(422, "ORDINARY_WITHDRAW_FIELDS_INVALID")
        try:
            old, replacement = self.unified.withdraw_ordinary_declaration(attempt_id=attempt["attempt_id"],
                binding_sha256=digest, expected_revision=rev, reason=reason.strip(),
                candidate_version=self.candidate()["digest"])
        except StoreError as exc:
            _reject(409, str(exc).split(" ")[0])
        return handler.send_json(201, {"withdrawn_attempt": old, "attempt": replacement,
            "note": "仅撤回本机交接声明，未通知对方或取消外部交付；新一轮待准备。"})

    def _v1_ordinary_acknowledgment(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        value = handler.body(fields={"binding_sha256", "expected_revision", "recipient",
                                     "response_reference"}, limit=8192)
        revision, digest = value["expected_revision"], value["binding_sha256"]
        recipient, reference = value["recipient"], value["response_reference"]
        def short(text, size):
            return isinstance(text, str) and 0 < len(text.strip()) <= size and text.strip().isprintable()
        if (type(revision) is not int or revision < 1 or not short(digest, 80)
                or not short(recipient, 120) or not short(reference, 500)):
            _reject(422, "ORDINARY_ACK_FIELD_INVALID")
        try:
            updated, created = self.unified.record_ordinary_acknowledgment(
                attempt_id=attempt["attempt_id"], binding_sha256=digest, expected_revision=revision,
                recipient=recipient.strip(), response_reference=reference.strip())
        except StoreError as exc:
            _reject(409, str(exc).split(" ")[0])
        return handler.send_json(201 if created else 200, {"attempt": updated,
            "note": "仅记录本机用户报告的接收方回应；工作台未认证、未发消息、未核验执行或验收。"})

    def _v1_ordinary_ack_correction(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        value = handler.body(fields={"binding_sha256", "expected_revision", "recipient",
                                     "previous_reference", "response_reference", "correction_reason"}, limit=8192)
        revision = value["expected_revision"]
        sizes = {"binding_sha256": 80, "recipient": 120, "previous_reference": 500,
                 "response_reference": 500, "correction_reason": 400}
        fields = {}
        for key, size in sizes.items():
            text = value[key]
            if not isinstance(text, str) or not 0 < len(text.strip()) <= size or not text.strip().isprintable():
                _reject(422, "ORDINARY_ACK_CORRECTION_FIELD_INVALID")
            fields[key] = text.strip()
        if type(revision) is not int or revision < 1:
            _reject(422, "ORDINARY_ACK_CORRECTION_FIELD_INVALID")
        try:
            updated, created = self.unified.correct_ordinary_acknowledgment(
                attempt_id=attempt["attempt_id"], expected_revision=revision, **fields)
        except StoreError as exc:
            _reject(409, str(exc).split(" ")[0])
        return handler.send_json(201 if created else 200, {"attempt": updated,
            "note": "已记录人工更正，不替换原回应，不代表身份认证或验收。"})

    # -- results & verification ---------------------------------------------------
    def _v1_run_blender(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        task = self._task_or_404(attempt["task_id"])
        pack = attempt["pack_ref"] or {}
        channel = (attempt.get("handoff") or {}).get("channel")
        if (task["kind"] != "design" or pack.get("flavor") != "design_task_pack"
                or task["current_attempt_id"] != attempt["attempt_id"]
                or task["lifecycle"] in ("CANCELLED", "COMPLETED", "ARCHIVED")
                or not (attempt["execution_state"] == "WAITING_HANDOFF" or
                        (attempt["execution_state"] == "HANDOFF_DECLARED" and channel == "local-blender"))):
            _reject(409, "BLENDER_ATTEMPT_NOT_READY")
        value = handler.body(fields={"binding_sha256"},
                             optional={"source_sha256", "source_blend_base64", "names", "axis", "dimension",
                                       "operation", "name", "dimensions", "pivot_xy", "factor", "source_result_id", "render_visible", "base_color_hex", "shared_mesh_override", "copy_name", "offset", "roughness", "focal_length_mm","donor_result_id","donor_review_id","donor_sha256",
                                       "donor_object_name","placement_name","position","support_name"},
                             limit=((BLEND_LIMIT + 2) // 3 * 4 + 65536))
        if value["binding_sha256"] != pack["binding_sha256"]:
            _reject(409, "BLENDER_PACK_BINDING_CHANGED")
        kind = value.get("operation", "resize")
        ancestry = {}
        if kind == "create_box":
            if set(value) != {"binding_sha256", "operation", "name", "dimensions"}:
                _reject(422, "BLENDER_CREATE_FROM_EMPTY_FIELDS")
            try:
                operation = blender_adapter.create_box(value["name"], value["dimensions"])
            except blender_adapter.BlenderRefused as exc:
                _reject(422, str(exc))
            source = None
        else:
            source_fields = set(value) & {"source_blend_base64", "source_result_id"}
            if ("source_sha256" not in value or len(source_fields) != 1
                    or set(value) & {"name", "dimensions"}):
                _reject(422, "BLENDER_SOURCE_REQUIRED")
            if kind != "scale_wall_xy" and set(value) & {"pivot_xy", "factor"}:
                _reject(422, "BLENDER_WALL_FIELDS_INVALID")
            if kind != "set_render_visibility" and "render_visible" in value:
                _reject(422, "BLENDER_VISIBILITY_FIELDS_INVALID")
            if kind != "set_material_color" and set(value) & {"base_color_hex", "shared_mesh_override"}:
                _reject(422, "BLENDER_MATERIAL_FIELDS_INVALID")
            if kind != "duplicate_mesh" and set(value) & {"copy_name","offset"}:
                _reject(422,"BLENDER_DUPLICATE_FIELDS_INVALID")
            if kind != "set_material_roughness" and "roughness" in value:
                _reject(422, "BLENDER_ROUGHNESS_FIELDS_INVALID")
            if kind != "set_camera_focal_length" and "focal_length_mm" in value:
                _reject(422, "BLENDER_CAMERA_FIELDS_INVALID")
            assembly_fields={"donor_result_id","donor_review_id","donor_sha256","donor_object_name","placement_name","position"}
            if kind!="append_verified_asset" and set(value)&assembly_fields:
                _reject(422,"BLENDER_ASSEMBLY_FIELDS_INVALID")
            if kind!="align_meshes_to_support" and "support_name" in value:
                _reject(422,"BLENDER_SUPPORT_FIELDS_INVALID")
            if kind=="align_meshes_to_support":
                if source_fields!={"source_result_id"} or set(value)!={"binding_sha256","operation","source_sha256",
                        "source_result_id","names","support_name"}:
                    _reject(422,"BLENDER_SUPPORT_FIELDS_INVALID")
                try:
                    operation=blender_adapter.align_meshes_to_support(value["names"],value["support_name"])
                except blender_adapter.BlenderRefused as exc:
                    _reject(422,str(exc))
            elif kind=="append_verified_asset":
                if source_fields!={"source_result_id"} or set(value)!=assembly_fields|{"binding_sha256","operation","source_sha256","source_result_id"}:
                    _reject(422,"BLENDER_ASSEMBLY_FIELDS_INVALID")
                try:
                    operation=blender_adapter.append_verified_asset(value["placement_name"],value["position"])
                    donor_operation=blender_adapter.export_object_asset(value["donor_object_name"])
                except blender_adapter.BlenderRefused as exc:
                    _reject(422,str(exc))
            elif kind == "set_camera_focal_length":
                if source_fields != {"source_result_id"}:
                    _reject(422, "BLENDER_CAMERA_REVIEW_REQUIRED")
                if set(value) != {"binding_sha256","operation","source_sha256","source_result_id","focal_length_mm"}:
                    _reject(422, "BLENDER_CAMERA_FIELDS_INVALID")
                try:
                    operation = blender_adapter.set_camera_focal_length(value["focal_length_mm"])
                except blender_adapter.BlenderRefused as exc:
                    _reject(422, str(exc))
            elif kind == "set_material_roughness":
                if source_fields != {"source_result_id"}:
                    _reject(422, "BLENDER_ROUGHNESS_REVIEW_REQUIRED")
                if set(value) != {"binding_sha256","operation","source_sha256","source_result_id","names","roughness"}:
                    _reject(422, "BLENDER_ROUGHNESS_FIELDS_INVALID")
                try:
                    operation = blender_adapter.set_material_roughness(value["names"], value["roughness"])
                except blender_adapter.BlenderRefused as exc:
                    _reject(422, str(exc))
            elif kind == "duplicate_mesh":
                if source_fields!={"source_result_id"}:
                    _reject(422,"BLENDER_DUPLICATE_REVIEW_REQUIRED")
                if set(value)!={"binding_sha256","operation","source_sha256","source_result_id","names","copy_name","offset"}:
                    _reject(422,"BLENDER_DUPLICATE_FIELDS_INVALID")
                try:
                    operation=blender_adapter.duplicate_mesh(value["names"],value["copy_name"],value["offset"])
                except blender_adapter.BlenderRefused as exc:
                    _reject(422,str(exc))
            elif kind == "inspect":
                if set(value) & {"names", "axis", "dimension"}:
                    _reject(422, "BLENDER_INSPECT_IS_READ_ONLY")
                operation = {"kind": "inspect"}
            elif kind == "scale_wall_xy":
                if set(value) != ({"binding_sha256", "operation", "source_sha256",
                                   "names", "pivot_xy", "factor"} | source_fields):
                    _reject(422, "BLENDER_WALL_FIELDS_INVALID")
                try:
                    operation = blender_adapter.scale_wall_xy(
                        value["names"], value["pivot_xy"], value["factor"])
                except blender_adapter.BlenderRefused as exc:
                    _reject(422, str(exc))
            elif kind == "set_material_color":
                if set(value) - {"shared_mesh_override"} != ({"binding_sha256", "operation", "source_sha256",
                                   "names", "base_color_hex"} | source_fields):
                    _reject(422, "BLENDER_MATERIAL_FIELDS_INVALID")
                try:
                    operation = blender_adapter.set_material_color(
                        value["names"], value["base_color_hex"], value.get("shared_mesh_override", False))
                except blender_adapter.BlenderRefused as exc:
                    _reject(422, str(exc))
            elif kind == "set_render_visibility":
                if set(value) != ({"binding_sha256", "operation", "source_sha256",
                                   "names", "render_visible"} | source_fields):
                    _reject(422, "BLENDER_VISIBILITY_FIELDS_INVALID")
                try:
                    operation = blender_adapter.set_render_visibility(value["names"], value["render_visible"])
                except blender_adapter.BlenderRefused as exc:
                    _reject(422, str(exc))
            else:
                try:
                    operation = blender_adapter.operation(value.get("names"), value.get("axis"),
                                                          value.get("dimension"), kind)
                except blender_adapter.BlenderRefused as exc:
                    _reject(422, str(exc))
            if "source_result_id" in source_fields:
                review = self.unified.get_verification(attempt["base_fingerprint"])
                base = self.unified.get_result(review["result_id"]) if review else None
                prior = self.unified.get_attempt(base["attempt_id"]) if base else None
                native_meta = (base["raw"].get("returnedNative") or {}) if base else {}
                if (not base or base["result_id"] != value["source_result_id"]
                        or base["task_id"] != task["task_id"] or not prior
                        or prior["attempt_id"] == attempt["attempt_id"]
                        or (prior.get("pack_ref") or {}).get("design_project_id") != pack["design_project_id"]
                        or review["axis"] != "professional" or review["outcome"] != "PENDING"
                        or review["subject_fingerprint"] != base["content_sha256"]
                        or not (review.get("checks") or {}).get("revision_requested")
                        or (base["raw"].get("controlReceipt") or {}).get("host") != "Blender"
                        or not native_meta.get("filename", "").endswith(".blend")):
                    _reject(409, "BLENDER_NO_REVIEWED_SOURCE")
                if value["source_sha256"] != native_meta.get("sha256"):
                    _reject(409, "BLENDER_REVIEWED_SOURCE_CHANGED")
                _metadata, source = self._read_native_original(base)
                ancestry = {"source_result_id": base["result_id"], "source_review_id": review["verification_id"]}
            else:
                source = self._decode_blend(value["source_blend_base64"])
                if value["source_sha256"] != "sha256:" + hashlib.sha256(source).hexdigest():
                    _reject(422, "BLENDER_SOURCE_DIGEST_MISMATCH")
        if kind=="append_verified_asset":
            donor_id=value["donor_result_id"]
            if not isinstance(donor_id,str) or not re.fullmatch(RESULT_ID_PATTERN,donor_id):
                _reject(422,"BLENDER_ASSEMBLY_DONOR_INVALID")
            donor=self.unified.get_result(donor_id)
            if not donor or donor["task_id"]!=task["task_id"] or donor_id==base["result_id"]:
                _reject(409,"BLENDER_ASSEMBLY_DONOR_SCOPE_MISMATCH")
            donor_review=value["donor_review_id"]
            def donor_verified():
                return self._native_export_review(self.unified.latest_verdict(donor_id,"technical"),donor,donor_review)
            if not donor_verified():
                _reject(409,"BLENDER_ASSEMBLY_DONOR_REVIEW_CHANGED")
            donor_meta,donor_native=self._read_native_original(donor)
            donor_receipt=donor["raw"].get("controlReceipt") or {}
            if (not donor_meta["filename"].endswith(".blend") or donor_receipt.get("host")!="Blender"
                    or donor_receipt.get("result_sha256")!=donor_meta["sha256"]
                    or donor_receipt.get("binding_sha256")!=donor["binding"].get("binding_sha256")
                    or binding_rules.canonical_digest(donor["raw"])!=donor["content_sha256"]):
                _reject(422,"BLENDER_ASSEMBLY_DONOR_NATIVE_MISMATCH")
            if value["donor_sha256"]!=donor_meta["sha256"]:
                _reject(409,"BLENDER_ASSEMBLY_DONOR_SOURCE_MISMATCH")
        if not BLENDER_RUN_LOCK.acquire(blocking=False):
            _reject(409, "BLENDER_BUSY")
        try:
            try:
                kwargs={}
                if kind=="append_verified_asset":
                    asset_data,proof=blender_adapter.resize(
                        donor_native,donor_operation,workspace=self.unified.path.parent,max_bytes=BLEND_LIMIT)
                    operation.update(donor_unit_system=proof["unit_system"],donor_unit_scale=proof["unit_scale"],
                                     donor_name=proof["object_name"])
                    kwargs={"donor_asset":asset_data}
                    ancestry.update(donor_result_id=donor_id,donor_review_id=donor_review,donor_native_sha256=donor_meta["sha256"])
                bundle = blender_adapter.resize(
                    source, operation, workspace=self.unified.path.parent, max_bytes=BLEND_LIMIT, **kwargs)
                if kind=="append_verified_asset" and not donor_verified():
                    _reject(409,"BLENDER_ASSEMBLY_DONOR_REVIEW_CHANGED")
            except blender_adapter.BlenderRefused as exc:
                _reject(422, str(exc))
            updated = self._attempt_or_404(match[1])
            latest = self._task_or_404(task["task_id"])
            if (updated["revision"] != attempt["revision"] or latest["current_attempt_id"] != attempt["attempt_id"]
                    or latest["lifecycle"] in ("CANCELLED", "COMPLETED", "ARCHIVED")):
                _reject(409, "BLENDER_ATTEMPT_CHANGED")
            if kind == "inspect":
                return handler.send_json(200, {"catalog": bundle, "source_sha256": value["source_sha256"], **ancestry})
            native, preview, receipt = bundle
            # Run success is a local execution observation, not professional sign-off.
            design_project = pack["design_project_id"]
            native_encoded = base64.b64encode(native).decode("ascii")
            self._decode_blend(native_encoded)
            asset = ImageAssets(self.design_service).import_image(
                design_project, base64.b64encode(preview).decode("ascii"),
                hashlib.sha256(preview).hexdigest())["asset"]
            version = DESIGN_TARGET_VERSION_PREFIX + str(pack["plan_revision"])
            if updated["execution_state"] == "WAITING_HANDOFF":
                updated = self.unified.update_attempt(
                    attempt["attempt_id"], expected_revision=attempt["revision"], execution_state="HANDOFF_DECLARED",
                    handoff={"claim": "userDeclaredHandoff", "target_version": version, "channel": "local-blender",
                             "actor": "test-user" if attempt["data_origin"] == "test" else "user",
                             "declared_at": _now(), "actor_origin": attempt["data_origin"],
                             "work_record_version": None})
            if kind == "create_box":
                summary = "Blender · 从空场景创建长方体 %s（%s）" % (
                    operation["name"], " × ".join(str(v) for v in operation["dimensions"]))
            elif kind == "scale_wall_xy":
                summary = "Blender · 按指定支点平面缩放 ×%s（%s 个对象，保持 Z 深度）" % (
                    operation["factor"], len(operation["names"]))
            elif kind == "set_material_color":
                summary = "Blender · 将 %s 个指定网格的材质底色设为 %s（保存为副本）" % (
                    len(operation["names"]), operation["base_color_hex"])
            elif kind == "set_camera_focal_length":
                summary = "Blender · 当前渲染相机焦距 %s mm（保存为副本）" % operation["focal_length_mm"]
            elif kind == "set_material_roughness":
                summary = "Blender · %s 材质粗糙度设为 %s（保存为副本）" % (
                    operation["names"][0], operation["roughness"])
            elif kind == "align_meshes_to_support":
                summary = "Blender · 将 %s 件展品放到 %s 台板（待核验）" % (len(operation["names"]),operation["support_name"])
            elif kind == "append_verified_asset":
                summary = "Blender · 组装 %s（独立网格，待核验）" % operation["placement_name"]
            elif kind == "duplicate_mesh":
                summary = "Blender · %s → %s（独立网格副本）" % (operation["names"][0],operation["copy_name"])
            elif kind == "set_render_visibility":
                summary = "Blender · %s %s 个指定网格的渲染显示（不改编辑视图）" % (
                    "开启" if operation["render_visible"] else "关闭", len(operation["names"]))
            else:
                summary = (("Blender · 沿 %s 轴移动 %s（%s 个对象）" if kind == "move"
                            else "Blender · 绕 %s 欧拉轴旋转 %s°（%s 个对象）" if kind == "rotate"
                            else "Blender · 调整 %s 轴尺寸至 %s（%s 个对象）") %
                           (operation["axis"], operation["dimension"], len(operation["names"])))
            return self._persist_result(handler, latest, updated, {
                "data_origin": updated["data_origin"],
                "native_blend_base64": native_encoded,
                "result": {
                    "schemaVersion": "ai-work-lab/design-result/v1",
                    "resultId": "blender-" + attempt["attempt_id"], "taskId": task["task_id"],
                    "attemptId": attempt["attempt_id"], "designProjectId": design_project,
                    "planId": pack["plan_id"], "planRevision": pack["plan_revision"],
                    "targetVersion": version, "filename": "Blender-preview.png",
                    "summary": summary,
                    "returnedAsset": {k: asset[k] for k in ("id", "version_id", "sha256")},
                    "evidenceRefs": [asset["sha256"], receipt["result_sha256"]],
                },
            }, control_receipt={**receipt, **ancestry, "binding_sha256": pack["binding_sha256"]},
                allow_automatic_technical=kind not in ("append_verified_asset","align_meshes_to_support"))
        finally:
            BLENDER_RUN_LOCK.release()

    def _v1_run_freecad(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        task = self._task_or_404(attempt["task_id"])
        pack = attempt["pack_ref"] or {}
        if (task["kind"] != "design" or pack.get("flavor") != "design_task_pack"
                or task["current_attempt_id"] != attempt["attempt_id"]
                or task["lifecycle"] in ("CANCELLED", "COMPLETED", "ARCHIVED")
                or attempt["execution_state"] != "WAITING_HANDOFF"):
            _reject(409, "FREECAD_ATTEMPT_NOT_READY")
        value = handler.body(fields={"binding_sha256", "operation"},
                             optional={"name", "dimensions_mm", "width_mm", "diameter_mm", "center_xy_mm", "source_sha256"}, limit=4096)
        if value["binding_sha256"] != pack["binding_sha256"]:
            _reject(409, "FREECAD_PACK_BINDING_CHANGED")
        source = digest = None
        ancestry = {}
        try:
            if value["operation"] == "create_box" and set(value) == {
                    "binding_sha256", "operation", "name", "dimensions_mm"}:
                operation = freecad_adapter.create_box(value["name"], value["dimensions_mm"])
            elif value["operation"] in ("set_box_width", "cut_box_centered", "set_hole_diameter", "move_hole_xy", "resize_drilled_panel"):
                selected = value["operation"]
                param = {"set_box_width":"width_mm","move_hole_xy":"center_xy_mm","resize_drilled_panel":"dimensions_mm"}.get(selected,"diameter_mm")
                if set(value) != {"binding_sha256", "operation", param, "source_sha256"}:
                    _reject(422, "FREECAD_OPERATION_FIELDS_INVALID")
                operation = {"set_box_width": freecad_adapter.set_box_width,
                             "cut_box_centered": freecad_adapter.cut_box_centered,
                             "set_hole_diameter": freecad_adapter.set_hole_diameter,
                             "move_hole_xy": freecad_adapter.move_hole_xy,
                             "resize_drilled_panel": freecad_adapter.resize_drilled_panel}[selected](value[param])
                review = self.unified.get_verification(attempt["base_fingerprint"])
                base = self.unified.get_result(review["result_id"]) if review else None
                if (not base or base["task_id"] != task["task_id"]
                        or review["axis"] != "professional" or review["outcome"] != "PENDING"
                        or review["subject_fingerprint"] != base["content_sha256"]
                        or not (review.get("checks") or {}).get("revision_requested")
                        or (base["raw"].get("controlReceipt") or {}).get("host") != "FreeCAD"):
                    _reject(409, "FREECAD_NO_REVIEWED_SOURCE")
                metadata, source = self._read_native_original(base)
                digest = metadata["sha256"]
                if digest != value["source_sha256"]:
                    _reject(409, "FREECAD_SOURCE_CHANGED")
                ancestry = {"source_result_id":base["result_id"], "source_review_id":review["verification_id"]}
            else:
                _reject(422, "FREECAD_OPERATION_FIELDS_INVALID")
            if not FREECAD_RUN_LOCK.acquire(blocking=False):
                _reject(409, "FREECAD_BUSY")
            try:
                native, preview, receipt = freecad_adapter.execute(
                    operation, workspace=self.unified.path.parent, source=source, source_digest=digest)
                updated, latest = self._attempt_or_404(match[1]), self._task_or_404(task["task_id"])
                if (updated["revision"] != attempt["revision"]
                        or latest["current_attempt_id"] != attempt["attempt_id"]
                        or latest["lifecycle"] in ("CANCELLED", "COMPLETED", "ARCHIVED")):
                    _reject(409, "FREECAD_ATTEMPT_CHANGED")
                design_project = pack["design_project_id"]
                asset = ImageAssets(self.design_service).import_image(
                    design_project, base64.b64encode(preview).decode("ascii"),
                    hashlib.sha256(preview).hexdigest())["asset"]
                version = DESIGN_TARGET_VERSION_PREFIX + str(pack["plan_revision"])
                updated = self.unified.update_attempt(
                    attempt["attempt_id"], expected_revision=attempt["revision"], execution_state="HANDOFF_DECLARED",
                    handoff={"claim": "userDeclaredHandoff", "target_version": version, "channel": "local-freecad",
                             "actor": "test-user" if attempt["data_origin"] == "test" else "user",
                             "declared_at": _now(), "actor_origin": attempt["data_origin"],
                             "work_record_version": None})
                model = receipt["box"]
                summary = "FreeCAD · %s · %s mm" % (
                    model["name"], " × ".join(format(x, "g") for x in model["dimensions_mm"]))
                if model.get("through_hole"):
                    opening = model["through_hole"]
                    summary += " · 通孔 Ø%g mm · X %g / Y %g mm" % (
                        opening["diameter_mm"], *opening["center_xy_mm"])
                return self._persist_result(handler, latest, updated, {
                    "data_origin": updated["data_origin"],
                    "result": {
                        "schemaVersion": "ai-work-lab/design-result/v1",
                        "resultId": "freecad-" + attempt["attempt_id"], "taskId": task["task_id"],
                        "attemptId": attempt["attempt_id"], "designProjectId": design_project,
                        "planId": pack["plan_id"], "planRevision": pack["plan_revision"],
                        "targetVersion": version, "filename": "FreeCAD-technical-preview.png",
                        "summary": summary,
                        "returnedAsset": {k: asset[k] for k in ("id", "version_id", "sha256")},
                        "evidenceRefs": [asset["sha256"], receipt["result_sha256"]],
                    },
                }, control_receipt={**receipt, **ancestry, "binding_sha256": pack["binding_sha256"]},
                    controlled_native=(native, "FreeCAD-original.FCStd"))
            finally:
                FREECAD_RUN_LOCK.release()
        except freecad_adapter.FreeCADRefused as exc:
            _reject(422, str(exc))

    def _v1_run_inkscape(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        task = self._task_or_404(attempt["task_id"])
        pack = attempt["pack_ref"] or {}
        if (task["kind"] != "design" or pack.get("flavor") != "design_task_pack"
                or task["current_attempt_id"] != attempt["attempt_id"]
                or task["lifecycle"] in ("CANCELLED", "COMPLETED", "ARCHIVED")
                or attempt["execution_state"] != "WAITING_HANDOFF"):
            _reject(409, "INKSCAPE_ATTEMPT_NOT_READY")
        typed = {"binding_sha256", "source_sha256"}
        value = handler.body(fields=typed, optional={"title", "palette", "add_accent", "operation", "dx_mm", "dy_mm",
                                                     "width_mm", "height_mm", "fill_hex", "stroke_hex", "stroke_width_mm",
                                                     "external_svg_base64","external_input_sha256","title_donor_result_id",
                                                     "title_donor_review_id","title_donor_sha256","frame_mm"}, limit=353000)
        op = value.get("operation")
        move = op == "move_artwork_accent"
        resize = op == "resize_artwork_accent"
        recolor = op == "recolor_artwork_accent"
        outline = op == "outline_artwork_accent"
        external = op == "return_external_title"
        reuse = op == "place_verified_title"
        revise = move or resize or recolor or outline or external or reuse
        if (move and set(value) != typed | {"operation", "dx_mm", "dy_mm"}) or (
            resize and set(value) != typed | {"operation", "width_mm", "height_mm"}) or (
            recolor and set(value) != typed | {"operation", "fill_hex"}) or (
            outline and set(value) != typed | {"operation", "stroke_hex", "stroke_width_mm"}) or (
            external and set(value) != typed | {"operation","external_svg_base64","external_input_sha256"}) or (
            reuse and set(value) != typed | {"operation","title_donor_result_id","title_donor_review_id",
                                             "title_donor_sha256","frame_mm"}) or (
            not revise and (set(value) - {"add_accent"} != typed | {"title", "palette"}
                            or type(value.get("add_accent", False)) is not bool)):
            _reject(422, "INKSCAPE_OPERATION_FIELDS_INVALID")
        if value["binding_sha256"] != pack["binding_sha256"]:
            _reject(409, "INKSCAPE_PACK_BINDING_CHANGED")
        review = self.unified.get_verification(attempt["base_fingerprint"])
        base = self.unified.get_result(review["result_id"]) if review else None
        if (not base or base["task_id"] != task["task_id"] or review["axis"] != "professional"
                or review["outcome"] != "PENDING" or review["subject_fingerprint"] != base["content_sha256"]
                or not (review.get("checks") or {}).get("revision_requested")
                or (base["raw"].get("controlReceipt") or {}).get("host") != ("Inkscape" if revise else "FreeCAD")):
            _reject(409, "INKSCAPE_NO_REVIEWED_SVG" if revise else "INKSCAPE_NO_REVIEWED_CAD")
        meta, source_bytes = self._read_native_original(base)
        prior = base["raw"]["controlReceipt"]
        if (not meta["filename"].endswith(".svg" if revise else ".FCStd")
                or prior.get("result_sha256") != meta["sha256"]):
            _reject(422, "INKSCAPE_NATIVE_MISMATCH")
        if value["source_sha256"] != meta["sha256"]:
            _reject(409, "INKSCAPE_SOURCE_CHANGED")
        if reuse:
            donor_id=value["title_donor_result_id"]
            if not isinstance(donor_id,str) or not re.fullmatch(RESULT_ID_PATTERN,donor_id):
                _reject(422,"INKSCAPE_TITLE_DONOR_INVALID")
            donor=self.unified.get_result(donor_id)
            donor_review=value["title_donor_review_id"]
            if not donor or donor_id==base["result_id"] or donor["task_id"]!=task["task_id"]:
                _reject(409,"INKSCAPE_TITLE_DONOR_SCOPE_MISMATCH")
            def donor_verified():
                return self._native_export_review(self.unified.latest_verdict(donor_id,"technical"),donor,donor_review)
            if not donor_verified():
                _reject(409,"INKSCAPE_TITLE_DONOR_REVIEW_CHANGED")
            donor_receipt,donor_bytes=self._inkscape_export_scope(donor,task["task_id"],value["title_donor_sha256"],
                                                                prefix="INKSCAPE_TITLE_DONOR")
        if not INKSCAPE_RUN_LOCK.acquire(blocking=False):
            _reject(409, "INKSCAPE_BUSY")
        try:
            try:
                if reuse:
                    native,preview,receipt=inkscape_adapter.place_verified_title(source_bytes,prior,donor_bytes,
                        donor_receipt,value["frame_mm"],workspace=self.unified.path.parent)
                    if not donor_verified():
                        _reject(409,"INKSCAPE_TITLE_DONOR_REVIEW_CHANGED")
                    receipt.update(source_result_id=base["result_id"],source_review_id=review["verification_id"],
                                   title_donor_result_id=donor_id,title_donor_review_id=donor_review)
                elif external:
                    data=value["external_svg_base64"]
                    if not isinstance(data,str) or len(data)>349528:
                        _reject(422,"INKSCAPE_EXTERNAL_INPUT_MISMATCH")
                    try:
                        submitted=base64.b64decode(data,validate=True)
                    except (ValueError,binascii.Error):
                        _reject(422,"INKSCAPE_EXTERNAL_INPUT_MISMATCH")
                    native,preview,receipt=inkscape_adapter.return_external_title(
                        source_bytes,prior,submitted,value["external_input_sha256"],workspace=self.unified.path.parent)
                    receipt.update(source_result_id=base["result_id"],source_review_id=review["verification_id"])
                elif outline:
                    native, preview, receipt = inkscape_adapter.outline_artwork_accent(
                        source_bytes, prior, value["stroke_hex"], value["stroke_width_mm"],
                        workspace=self.unified.path.parent)
                    receipt.update(source_result_id=base["result_id"], source_review_id=review["verification_id"])
                elif recolor:
                    native, preview, receipt = inkscape_adapter.recolor_artwork_accent(
                        source_bytes, prior, value["fill_hex"], workspace=self.unified.path.parent)
                    receipt.update(source_result_id=base["result_id"], source_review_id=review["verification_id"])
                elif revise:
                    operator = inkscape_adapter.move_artwork_accent if move else inkscape_adapter.resize_artwork_accent
                    dimensions = (value["dx_mm"],value["dy_mm"]) if move else (value["width_mm"],value["height_mm"])
                    native, preview, receipt = operator(source_bytes, prior, *dimensions, workspace=self.unified.path.parent)
                    receipt.update(source_result_id=base["result_id"], source_review_id=review["verification_id"])
                else:
                    native, preview, receipt = inkscape_adapter.edit_cad_title(
                        prior, value["title"], value["palette"], workspace=self.unified.path.parent,
                        add_accent=value.get("add_accent", False))
            except inkscape_adapter.InkscapeRefused as exc:
                _reject(422, str(exc))
            updated, latest = self._attempt_or_404(match[1]), self._task_or_404(task["task_id"])
            if (updated["revision"] != attempt["revision"]
                    or latest["current_attempt_id"] != attempt["attempt_id"]
                    or latest["lifecycle"] in ("CANCELLED", "COMPLETED", "ARCHIVED")):
                _reject(409, "INKSCAPE_ATTEMPT_CHANGED")
            design_project = pack["design_project_id"]
            asset = ImageAssets(self.design_service).import_image(
                design_project, base64.b64encode(preview).decode("ascii"),
                hashlib.sha256(preview).hexdigest())["asset"]
            version = DESIGN_TARGET_VERSION_PREFIX + str(pack["plan_revision"])
            updated = self.unified.update_attempt(
                attempt["attempt_id"], expected_revision=attempt["revision"], execution_state="HANDOFF_DECLARED",
                handoff={"claim": "userDeclaredHandoff", "target_version": version, "channel": "local-inkscape",
                         "actor": "test-user" if attempt["data_origin"] == "test" else "user",
                         "declared_at": _now(), "actor_origin": attempt["data_origin"], "work_record_version": None})
            return self._persist_result(handler, latest, updated, {
                "data_origin": updated["data_origin"],
                "result": {"schemaVersion": "ai-work-lab/design-result/v1",
                           "resultId": "inkscape-" + attempt["attempt_id"], "taskId": task["task_id"],
                           "attemptId": attempt["attempt_id"], "designProjectId": design_project,
                           "planId": pack["plan_id"], "planRevision": pack["plan_revision"],
                           "targetVersion": version, "filename": "Inkscape-artwork-preview.png",
                           "summary": ("Inkscape · 标记移位 · " if move else "Inkscape · 标记尺寸调整 · " if resize else "Inkscape · ") + receipt["title"],
                           "returnedAsset": {k: asset[k] for k in ("id", "version_id", "sha256")},
                           "evidenceRefs": [asset["sha256"], receipt["result_sha256"]]},
            }, control_receipt={**receipt, "source_sha256": meta["sha256"],
                                "binding_sha256": pack["binding_sha256"]},
                controlled_native=(native, "Inkscape-original.svg"), allow_automatic_technical=not (external or reuse))
        finally:
            INKSCAPE_RUN_LOCK.release()

    @staticmethod
    def _decode_blend(encoded):
        if not isinstance(encoded, str) or len(encoded) > (BLEND_LIMIT + 2) // 3 * 4:
            _reject(422, "NATIVE_BLEND_SIZE_OR_ENCODING")
        try:
            native = base64.b64decode(encoded, validate=True)
        except (binascii.Error, ValueError):
            _reject(422, "NATIVE_BLEND_SIZE_OR_ENCODING")
        if len(native) > BLEND_LIMIT or len(native) < 32 or not BLEND_HEADER.fullmatch(native[:12]):
            _reject(422, "NATIVE_BLEND_UNCOMPRESSED_REQUIRED")
        return native

    def _v1_import_result(self, handler, match):
        """One entry point, one contract, both domains — and no partial write.

        Every problem is collected first. Nothing is stored, and the attempt is
        not advanced, until the document binds to the server's own facts.
        """
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        task = self._task_or_404(attempt["task_id"])
        if attempt["execution_state"] != "HANDOFF_DECLARED":
            _reject(409, "ATTEMPT_STATE " + repr(attempt["execution_state"])
                    + " has no declared handoff to answer")
        if not attempt["pack_ref"]:
            _reject(409, "ATTEMPT_HAS_NO_PACK_REF a result must answer a pinned pack")
        if attempt["pack_ref"].get("flavor") == "ordinary_work_brief":
            return self._import_ordinary_receipt(handler, task, attempt)
        design = (attempt["pack_ref"] or {}).get("flavor") == "design_task_pack" and task["kind"] == "design"
        value = handler.body(fields={"result", "data_origin"},
                             optional={"native_blend_base64"} if design else set(),
                             limit=((BLEND_LIMIT + 2) // 3 * 4 + 262144) if design else 262144)
        return self._persist_result(handler, task, attempt, value)

    def _ordinary_draft_scope(self, attempt_id, data):
        scope = {key: data.get(key) for key in ("project_id", "task_id", "binding_sha256")}
        if any(not isinstance(scope[key], str) or not re.fullmatch(pattern, scope[key])
               for key, pattern in (("project_id", r"[a-f0-9]{32}"), ("task_id", r"[a-f0-9]{32}"),
                                    ("binding_sha256", r"[a-f0-9]{64}"))):
            _reject(422, "ORDINARY_DRAFT_SCOPE_INVALID")
        return {**scope, "attempt_id": attempt_id}

    def _v1_ordinary_draft_read(self, handler, match):
        handler.guard()
        query = _query_pairs(handler)
        if len(query) != 3 or set(dict(query)) != {"project_id", "task_id", "binding_sha256"}:
            _reject(400, "ORDINARY_DRAFT_SCOPE_REQUIRED")
        try:
            snapshot = self.unified.read_ordinary_receipt_draft(**self._ordinary_draft_scope(match[1], dict(query)))
        except StoreError as exc:
            _reject(409, str(exc))
        return handler.send_json(200, snapshot)

    def _v1_ordinary_draft_write(self, handler, match):
        handler.guard()
        data = handler.body(fields={"project_id", "task_id", "binding_sha256", "expected_attempt_revision",
                                    "expected_version", "draft"}, limit=65536)
        rev, version, draft = data["expected_attempt_revision"], data["expected_version"], data["draft"]
        if type(rev) is not int or rev < 1 or type(version) is not int or version < 0:
            _reject(422, "ORDINARY_DRAFT_VERSION_INVALID")
        if draft is not None:
            def text(value, cap):
                return isinstance(value, str) and len(value) <= cap and (not value or value.isprintable())
            limits = {"label": 160, "role": 32, "reason": 400, "event": 160, "hash": 64}
            if (not isinstance(draft, dict) or set(draft) != {"summary", "rows"}
                    or not text(draft["summary"], 1000) or not isinstance(draft["rows"], list)
                    or not 1 <= len(draft["rows"]) <= 32
                    or any(not isinstance(row, dict) or set(row) != set(limits)
                           or any(not text(row[key], cap) for key, cap in limits.items())
                           or row["role"] not in ("", "historical_missing", "historical_unverified",
                                                 "historical_declared", "current_rerun")
                           for row in draft["rows"])):
                _reject(422, "ORDINARY_DRAFT_TEXT_ONLY")
        try:
            snapshot = self.unified.write_ordinary_receipt_draft(
                **self._ordinary_draft_scope(match[1], data), expected_attempt_revision=rev,
                expected_version=version, fields=draft)
        except StoreError as exc:
            _reject(409, str(exc))
        return handler.send_json(200, snapshot)

    def _import_ordinary_receipt(self, handler, task, attempt):
        brief = self._read_ordinary_brief(attempt)
        value = handler.body(fields={"result", "data_origin"},
                             optional={"expected_attempt_revision"}, limit=65536)
        if "expected_attempt_revision" in value:
            expected = value["expected_attempt_revision"]
            if type(expected) is not int or expected < 1:
                _reject(422, "ORDINARY_RECEIPT_ATTEMPT_REVISION_INVALID")
            if expected != attempt["revision"]:
                _reject(409, "ORDINARY_RECEIPT_ATTEMPT_CHANGED")
        doc = value.get("result")
        if (not isinstance(doc, dict) or set(doc) != {
                "schema", "attempt_id", "binding_sha256", "summary", "evidence"}
                or doc["schema"] != "awl/ordinary-receipt/v1"):
            _reject(422, "ORDINARY_RECEIPT_SCHEMA_REQUIRED")
        if (doc["attempt_id"] != attempt["attempt_id"] or doc["binding_sha256"] != brief["binding_sha256"]
                or (attempt["handoff"] or {}).get("binding_sha256") != brief["binding_sha256"]):
            _reject(409, "ORDINARY_RECEIPT_BINDING_CHANGED")
        def short_text(text, size):
            return isinstance(text, str) and 0 < len(text.strip()) <= size and text.strip().isprintable()
        if not short_text(doc["summary"], 1000) or not isinstance(doc["evidence"], list) or not 1 <= len(doc["evidence"]) <= 32:
            _reject(422, "ORDINARY_RECEIPT_EVIDENCE_REQUIRED")
        events = set()
        for row in doc["evidence"]:
            if (not isinstance(row, dict) or not short_text(row.get("label"), 160)
                    or not isinstance(row.get("role"), str)):
                _reject(422, "ORDINARY_RECEIPT_EVIDENCE_INVALID")
            role = row["role"]
            if role in ("historical_missing", "historical_unverified"):
                if set(row) != {"label", "role", "reason"} or not short_text(row.get("reason"), 400):
                    _reject(422, "ORDINARY_RECEIPT_MISSING_SOURCE_INVALID")
            elif role in ("historical_declared", "current_rerun"):
                event = row.get("source_event")
                digest = row.get("sha256")
                if (set(row) != {"label", "role", "source_event", "sha256"}
                        or not short_text(event, 160) or event.strip() in events
                        or not isinstance(digest, str) or not re.fullmatch(r"[a-f0-9]{64}", digest)):
                    _reject(422, "ORDINARY_RECEIPT_PROVENANCE_INVALID")
                events.add(event.strip())
            else:
                _reject(422, "ORDINARY_RECEIPT_EVIDENCE_ROLE_UNKNOWN")
        try:
            declared = origin_rules.check(value["data_origin"])
            effective = origin_rules.refuse_promotion(declared, attempt["data_origin"], where="RESULT")
        except origin_rules.OriginError as exc:
            _reject(409, str(exc).split(" ")[0])
        digest = binding_rules.canonical_digest(doc)
        binding = {"flavor": "ordinary_work_brief", "binding_sha256": brief["binding_sha256"],
                   "task_id": task["task_id"], "attempt_id": attempt["attempt_id"]}
        try:
            result, after = self.unified.record_ordinary_receipt(
                task_id=task["task_id"], attempt_id=attempt["attempt_id"],
                expected_revision=attempt["revision"], binding_sha256=brief["binding_sha256"],
                fields={"pack_id": "ordinary-brief:" + attempt["attempt_id"],
                        "subject_fingerprint": brief["binding_sha256"], "artifact_refs": [],
                        "content_sha256": digest, "raw": doc, "data_origin": effective,
                        "binding": binding, "candidate_version": self.candidate()["digest"],
                        "origin_chain": {"attempt": attempt["data_origin"], "declared": declared,
                                         "effective": effective}})
        except StoreError as exc:
            _reject(409, str(exc).split(" ")[0])
        return handler.send_json(201, {"attempt": after, "result": result,
            "note": "仅登记结果和来源声明，未验原件，不判完成。"})

    def _persist_result(self, handler, task, attempt, value, *, control_receipt=None, controlled_native=None, allow_automatic_technical=True):
        data_origin = _require(value, "data_origin", "DATA_ORIGIN_REQUIRED")
        try:
            origin_rules.check(data_origin)
        except origin_rules.OriginError:
            _reject(400, "DATA_ORIGIN_UNKNOWN")
            return
        result_doc = value.get("result")
        if not isinstance(result_doc, dict):
            _reject(400, "RESULT_DOCUMENT_REQUIRED")
        facts = self._binding_facts(task, attempt)
        try:
            effective_origin = origin_rules.refuse_promotion(data_origin, origin_rules.combine(
                facts["task_origin"], facts["attempt_origin"], facts["pack_origin"],
                facts["project_origin"]), where="RESULT")
        except origin_rules.OriginError as exc:
            _reject(409, str(exc).split(" ")[0])
            return
        problems = self._result_problems(result_doc, task, attempt, facts)
        if problems:
            _reject(422, problems[0].split(" ")[0])
            return
        if task["kind"] == "design" and ("returnedAsset" in result_doc or task["acceptance"].get("returned_asset_required")):
            self._read_returned_asset(result_doc, attempt["pack_ref"])
        if "returnedNative" in result_doc or "controlReceipt" in result_doc:
            _reject(422, "NATIVE_METADATA_SERVER_OWNED")
        native = None
        if "native_blend_base64" in value:
            if not result_doc.get("returnedAsset"):
                _reject(422, "NATIVE_PREVIEW_REQUIRED")
            native = self._decode_blend(value["native_blend_base64"])
            metadata = {"filename": "Blender-original.blend", "byte_size": len(native),
                        "sha256": "sha256:" + hashlib.sha256(native).hexdigest()}
            result_doc = {**result_doc, "returnedNative": metadata}
        if controlled_native is not None:
            native, filename = controlled_native
            if not result_doc.get("returnedAsset"):
                _reject(422, "NATIVE_PREVIEW_REQUIRED")
            result_doc = {**result_doc, "returnedNative": {
                "filename": filename, "byte_size": len(native),
                "sha256": "sha256:" + hashlib.sha256(native).hexdigest(),
            }}
        if control_receipt is not None:
            result_doc = {**result_doc, "controlReceipt": control_receipt}
        content_sha256 = binding_rules.canonical_digest(result_doc)
        binding = {
            "task_id": facts["task_id"], "attempt_id": facts["attempt_id"],
            "project_id": facts["project_id"], "pack_id": facts["pack_id"],
            "flavor": (attempt["pack_ref"] or {}).get("flavor"),
            "plan_id": facts["plan_id"], "plan_revision": facts["plan_revision"],
            "plan_content_sha256": facts["plan_content_sha256"],
            "design_project_id": facts["design_project_id"],
            "binding_sha256": facts["binding_sha256"],
            "revision_policy": facts["revision_policy"],
            "handoff_target_version": facts["handoff_target_version"],
            "handoff_declared_at": facts["handoff_declared_at"],
        }
        origin_chain = {"project": self.unified.get_project(task["project_id"])["data_origin"],
                        "task": facts["task_origin"], "attempt": facts["attempt_origin"],
                        "declared": data_origin, "effective": effective_origin}
        result = self.unified.record_result(
            task_id=task["task_id"], attempt_id=attempt["attempt_id"],
            pack_id=facts["pack_id"],
            declared_result_id=str(result_doc.get("resultId") or ""),
            subject_fingerprint=facts["binding_sha256"],
            artifact_refs=result_doc.get("evidenceRefs") or [],
            content_sha256=content_sha256, raw=result_doc, data_origin=effective_origin,
            binding=binding, candidate_version=self.candidate()["digest"],
            origin_chain=origin_chain, digest_vocabulary=DIGEST_V2, native_original=native)
        attempt = self.unified.update_attempt(attempt["attempt_id"],
                                              execution_state="RESULT_RECEIVED")
        response = {"result": result, "attempt": attempt,
                    "staleness": binding_rules.staleness_assessment(result_doc, facts)}
        state = task["acceptance"].get("design_project_state")
        mode_name = state.get("user_mode") if isinstance(state, dict) else None
        mode = MODE_SEMANTICS.get(mode_name, {}) if isinstance(mode_name, str) else {}
        if allow_automatic_technical and task["kind"] == "design" and mode.get("auto_quality_gate"):
            try:
                verification = self._record_technical(result, attempt, task, automatic=True)
            except (OSError, ValueError, RuntimeError):
                # The artifact is already recorded. Keep its import receipt and
                # leave technical verification available for a manual retry.
                response["automatic_technical"] = {"status": "RETRY_REQUIRED"}
            else:
                response["automatic_technical"] = {"status": "RECORDED", "verification": verification}
                response["task_lifecycle_after"] = self._maybe_complete(task, result)
                response["result"] = self.unified.get_result(result["result_id"])
        return handler.send_json(201, response)

    def _result_problems(self, result_doc, task, attempt, facts):
        """The shared half plus each domain's own validator. Ordered, all collected."""
        if (attempt["pack_ref"] or {}).get("flavor") == "design_task_pack":
            problems = binding_rules.validate_design_result(
                result_doc, facts, allowed_roots=self.evidence_roots())
        else:
            from domains.work.workflow_core import repair_verification
            existing = self._declared_result_ids(facts["pack_id"])
            problems = repair_verification.validate_external_result(
                result_doc, pack_id=facts["pack_id"], project_id=facts["project_id"],
                handoff={"targetVersion": facts["handoff_target_version"],
                         "declaredAt": facts["handoff_declared_at"]},
                existing_result_ids=existing)
            problems = problems + binding_rules.validate_work_envelope(
                result_doc, facts, allowed_roots=self.evidence_roots())
        return problems

    def _read_glb_export(self, result_id, source_sha256):
        row = self.unified.read_design_glb_export(result_id)
        if row is None:
            return None
        source, digest, factor, data = row
        if (source != source_sha256 or digest != "sha256:" + hashlib.sha256(data).hexdigest()):
            _reject(422, "BLENDER_GLB_READBACK_MISMATCH")
        return {"export": {"format": "glb", "source_sha256": source, "sha256": digest, "byte_size": len(data),
                           "meters_per_blender_unit": factor},
                "content_base64": base64.b64encode(data).decode("ascii")}

    def _v1_blender_object_asset(self, handler, match):
        handler.guard()
        value = handler.body(fields={"task_id","source_sha256","review_id","operation"},
                             optional={"object_name"}, limit=2048)
        result = self.unified.get_result(match[1])
        if not result:
            _reject(404,"RESULT_NOT_FOUND")
        if result["task_id"] != value["task_id"]:
            _reject(409,"BLENDER_OBJECT_ASSET_TASK_MISMATCH")
        task=self._task_or_404(value["task_id"])
        attempt=self._attempt_or_404(result["attempt_id"])
        receipt=result["raw"].get("controlReceipt") or {}
        pack=attempt.get("pack_ref") or {}
        if task["kind"]!="design" or pack.get("flavor")!="design_task_pack" or receipt.get("host")!="Blender":
            _reject(422,"BLENDER_OBJECT_ASSET_REQUIRES_REVIEWED_BLEND")
        native,source=self._read_native_original(result)
        if (not native["filename"].endswith(".blend") or receipt.get("result_sha256")!=native["sha256"]
                or receipt.get("binding_sha256")!=attempt["binding_sha256"]
                or result["binding"].get("binding_sha256")!=attempt["binding_sha256"]
                or binding_rules.canonical_digest(result["raw"])!=result["content_sha256"]):
            _reject(422,"BLENDER_OBJECT_ASSET_NATIVE_MISMATCH")
        if native["sha256"]!=value["source_sha256"]:
            _reject(409,"BLENDER_OBJECT_ASSET_SOURCE_MISMATCH")
        def review_current():
            return self._native_export_review(
                self.unified.latest_verdict(result["result_id"],"technical"),result,value["review_id"])
        if not review_current():
            _reject(409,"BLENDER_OBJECT_ASSET_REVIEW_CHANGED")
        listing=value["operation"]=="list" and "object_name" not in value
        try:
            if listing:
                operation={"kind":"list_object_assets"}
            elif value["operation"]=="export" and "object_name" in value:
                operation=blender_adapter.export_object_asset(value["object_name"])
            else:
                _reject(422,"BLENDER_OBJECT_ASSET_FIELDS_INVALID")
        except blender_adapter.BlenderRefused as exc:
            _reject(422,str(exc))
        if not BLENDER_RUN_LOCK.acquire(blocking=False):
            _reject(409,"BLENDER_BUSY")
        try:
            try:
                bundle=blender_adapter.resize(source,operation,workspace=self.unified.path.parent,max_bytes=BLEND_LIMIT)
            except blender_adapter.BlenderRefused as exc:
                _reject(422,str(exc))
            if not review_current():
                _reject(409,"BLENDER_OBJECT_ASSET_REVIEW_CHANGED")
            identity={"source_sha256":native["sha256"],"review_id":value["review_id"]}
            if listing:
                return handler.send_json(200,{"catalog":bundle,**identity})
            data,object_proof=bundle
            return handler.send_json(200,{
                "export":{"format":"blend","purpose":"LOCAL_EDITABLE_MESH_ASSET",**identity,**object_proof,
                          "sha256":"sha256:"+hashlib.sha256(data).hexdigest(),"byte_size":len(data)},
                "content_base64":base64.b64encode(data).decode("ascii")})
        finally:
            BLENDER_RUN_LOCK.release()

    def _v1_export_glb(self, handler, match):
        handler.guard()
        value = handler.body(fields={"source_sha256"}, limit=1024)
        result = self.unified.get_result(match[1])
        if result is None:
            _reject(404, "RESULT_NOT_FOUND")
        native, source = self._read_native_original(result)
        if not native["filename"].endswith(".blend"):
            _reject(422, "BLENDER_GLB_REQUIRES_BLEND")
        if value["source_sha256"] != native["sha256"]:
            _reject(409, "BLENDER_GLB_SOURCE_MISMATCH")
        if not BLENDER_RUN_LOCK.acquire(blocking=False):
            _reject(409, "BLENDER_BUSY")
        try:
            export = self._read_glb_export(result["result_id"], native["sha256"])
            if export is not None:
                return handler.send_json(200, export)
            try:
                data, factor = blender_adapter.resize(source, {"kind": "export_glb"},
                                              workspace=self.unified.path.parent, max_bytes=BLEND_LIMIT)
            except blender_adapter.BlenderRefused as exc:
                _reject(422, str(exc))
            self.unified.save_design_glb_export(result["result_id"], native["sha256"],
                                               "sha256:" + hashlib.sha256(data).hexdigest(), factor, data)
            return handler.send_json(201, self._read_glb_export(result["result_id"], native["sha256"]))
        finally:
            BLENDER_RUN_LOCK.release()

    def _v1_export_cad_review_package(self, handler, match):
        handler.guard()
        value=handler.body(fields={"task_id","source_sha256","review_id"},optional={"callout","blender_mesh","background_id"},limit=2048)
        mesh_bridge=value.get("blender_mesh",False)
        bg_id = value.get("background_id")
        if "background_id" in value and (not isinstance(bg_id, str) or not re.fullmatch(r"[a-f0-9]{32}", bg_id)
                                           or (not mesh_bridge and "callout" not in value)):
            _reject(422, "CAD_BACKGROUND_MODE_INVALID")
        if type(mesh_bridge) is not bool or (mesh_bridge and "callout" in value):
            _reject(422,"FREECAD_REVIEW_PACKAGE_MODE_INVALID")
        callout=None
        if "callout" in value:
            try:
                callout=inkscape_adapter.review_callout(value["callout"])
            except inkscape_adapter.InkscapeRefused as exc:
                _reject(422,str(exc))
        result=self.unified.get_result(match[1])
        if not result:
            _reject(404,"RESULT_NOT_FOUND")
        if result["task_id"]!=value["task_id"]:
            _reject(409,"FREECAD_REVIEW_PACKAGE_TASK_MISMATCH")
        task=self._task_or_404(value["task_id"])
        attempt=self._attempt_or_404(result["attempt_id"])
        pack=attempt.get("pack_ref") or {}
        receipt=result["raw"].get("controlReceipt") or {}
        if task["kind"]!="design" or pack.get("flavor")!="design_task_pack" or receipt.get("host")!="FreeCAD":
            _reject(422,"FREECAD_REVIEW_PACKAGE_NATIVE_REQUIRED")
        native,source=self._read_native_original(result)
        if (not native["filename"].endswith(".FCStd") or receipt.get("result_sha256")!=native["sha256"]
                or receipt.get("binding_sha256")!=attempt["binding_sha256"]
                or result["binding"].get("binding_sha256")!=attempt["binding_sha256"]
                or binding_rules.canonical_digest(result["raw"])!=result["content_sha256"]):
            _reject(422,"FREECAD_REVIEW_PACKAGE_NATIVE_MISMATCH")
        if native["sha256"]!=value["source_sha256"]:
            _reject(409,"FREECAD_REVIEW_PACKAGE_SOURCE_MISMATCH")
        def review_current():
            return self._native_export_review(
                self.unified.latest_verdict(result["result_id"],"technical"),result,value["review_id"])
        if not review_current():
            _reject(409,"FREECAD_REVIEW_PACKAGE_REVIEW_CHANGED")
        if bg_id is not None:
            pin = (task["project_id"], task["task_id"], attempt["attempt_id"], result["result_id"],
                   attempt["revision"], task["revision"], result["content_sha256"], native["sha256"], value["review_id"], mesh_bridge)
            if not self._cad_background_current(pin):
                _reject(409, "CAD_BACKGROUND_SOURCE_CHANGED")
            specification = json.dumps({"source_sha256": native["sha256"], "box": receipt["box"], "callout": callout,
                                        "mesh_bridge": mesh_bridge, "blend_limit": BLEND_LIMIT,
                                        "identity": {"task_id": task["task_id"], "result_id": result["result_id"],
                                                     "review_id": value["review_id"]}},
                                       sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()
            try:
                job = self.cad_annotation_jobs.start(bg_id, pin, source, specification, self.unified.path.parent)
            except ReviewJobError as exc:
                self._reject_cad_background(exc)
            return handler.send_json(202, job)
        if not FREECAD_RUN_LOCK.acquire(blocking=False):
            _reject(409,"FREECAD_BUSY")
        try:
            identity={"task_id":task["task_id"],"result_id":result["result_id"],"review_id":value["review_id"]}
            if mesh_bridge:
                if not BLENDER_RUN_LOCK.acquire(blocking=False):
                    _reject(409,"BLENDER_BUSY")
                try:
                    try:
                        data=build_step_mesh(source, {"box": receipt["box"], "source_sha256": native["sha256"],
                            "identity": identity, "blend_limit": BLEND_LIMIT}, self.unified.path.parent)
                        manifest={"purpose":"LOCAL_EDITABLE_MESH_ONLY"}
                    except (freecad_adapter.FreeCADRefused,blender_adapter.BlenderRefused) as exc:
                        _reject(422,str(exc))
                finally:
                    BLENDER_RUN_LOCK.release()
            else:
                try:
                    data,manifest=freecad_adapter.export_review_views(source,workspace=self.unified.path.parent,
                        source_digest=native["sha256"],expected=receipt["box"],receipt_identity=identity)
                except freecad_adapter.FreeCADRefused as exc:
                    _reject(422,str(exc))
            if callout:
                if not INKSCAPE_RUN_LOCK.acquire(blocking=False):
                    _reject(409,"INKSCAPE_BUSY")
                try:
                    with zipfile.ZipFile(io.BytesIO(data)) as z:
                        original_svg=z.read("orthographic-review.svg")
                    annotated, note=inkscape_adapter.annotate_cad_review(
                        original_svg,manifest,callout,workspace=self.unified.path.parent)
                    manifest["annotation"]=note
                    data=freecad_adapter.review_package_zip(source,original_svg,manifest,annotated)
                except inkscape_adapter.InkscapeRefused as exc:
                    _reject(422,str(exc))
                finally:
                    INKSCAPE_RUN_LOCK.release()
            if not review_current():
                _reject(409,"FREECAD_REVIEW_PACKAGE_REVIEW_CHANGED")
            return handler.send_json(200,{"export":{"format":"zip", "source_sha256":native["sha256"],
                    "review_id":value["review_id"],"sha256":"sha256:"+hashlib.sha256(data).hexdigest(),
                    "byte_size":len(data),"purpose":manifest["purpose"],"annotated":callout is not None,"blender_mesh":mesh_bridge},
                "content_base64":base64.b64encode(data).decode("ascii")})
        finally:
            FREECAD_RUN_LOCK.release()

    @staticmethod
    def _reject_cad_background(exc):
        code = str(exc)
        _reject(404 if code == "CAD_BACKGROUND_NOT_FOUND" else
                422 if code in ("CAD_BACKGROUND_SOURCE_LIMIT",) else 409, code)

    def _cad_background_current(self, pin):
        pid, tid, aid, rid, arev, trev, result_sha, source_sha, review_id, _mesh_bridge = pin
        task = self.unified.get_task(tid)
        attempt = self.unified.get_attempt(aid)
        result = self.unified.get_result(rid)
        metadata = (result or {}).get("raw", {}).get("returnedNative") or {}
        results = ((task or {}).get("results") or [])
        return bool(task and attempt and result and task["kind"] == "design"
                    and task["project_id"] == pid and task["revision"] == trev
                    and task["current_attempt_id"] == aid and task["lifecycle"] in ("ACTIVE", "COMPLETED")
                    and attempt["task_id"] == tid and attempt["revision"] == arev
                    and attempt["execution_state"] == "RESULT_RECEIVED"
                    and (attempt["pack_ref"] or {}).get("flavor") == "design_task_pack"
                    and result["task_id"] == tid and result["attempt_id"] == aid
                    and results and results[-1]["result_id"] == rid
                    and result["content_sha256"] == result_sha and metadata.get("sha256") == source_sha
                    and binding_rules.canonical_digest(result["raw"]) == result_sha
                    and self._native_export_review(self.unified.latest_verdict(rid, "technical"), result, review_id))

    def _cad_background_checked(self, result_id, job_id, identity=None):
        try:
            pin, job = self.cad_annotation_jobs.lookup(job_id, result_id)
        except ReviewJobError as exc:
            self._reject_cad_background(exc)
        if identity is not None and identity != (pin[0], pin[1], pin[7], pin[8]):
            _reject(404, "CAD_BACKGROUND_NOT_FOUND")
        if not self._cad_background_current(pin):
            self.cad_annotation_jobs.discard(job_id, pin)
            _reject(409, "CAD_BACKGROUND_SOURCE_CHANGED")
        return pin, job

    def _v1_cad_background_status(self, handler, match):
        handler.guard()
        _, job = self._cad_background_checked(match[1], match[2])
        return handler.send_json(200, job)

    def _cad_background_identity(self, handler):
        values = handler.body(fields={"project_id", "task_id", "source_sha256", "review_id"}, limit=1536)
        return tuple(values[k] for k in ("project_id", "task_id", "source_sha256", "review_id"))

    def _v1_cad_background_claim(self, handler, match):
        handler.guard()
        pin, _ = self._cad_background_checked(match[1], match[2], self._cad_background_identity(handler))
        # Check actual original bytes again before returning a computed but still unclaimed package.
        result = self.unified.get_result(pin[3])
        try:
            original, _ = self._read_native_original(result)
        except RequestError:
            self.cad_annotation_jobs.discard(match[2], pin)
            _reject(409, "CAD_BACKGROUND_SOURCE_CHANGED")
        if original["sha256"] != pin[7]:
            self.cad_annotation_jobs.discard(match[2], pin)
            _reject(409, "CAD_BACKGROUND_SOURCE_CHANGED")
        try:
            data, digest = self.cad_annotation_jobs.claim(match[2], pin)
        except ReviewJobError as exc:
            self._reject_cad_background(exc)
        handler.send_json(200, {"export": {"format": "zip", "source_sha256": pin[7], "review_id": pin[8],
                                            "sha256": digest, "byte_size": len(data), "annotated": not pin[9],
                                            "blender_mesh": pin[9], "purpose": ("LOCAL_EDITABLE_MESH_ONLY" if pin[9]
                                                else "VISIBLE_GEOMETRY_REVIEW_ONLY")},
                                "content_base64": base64.b64encode(data).decode("ascii")})
        self.cad_annotation_jobs.served(match[2], pin)

    def _v1_cad_background_discard(self, handler, match):
        handler.guard()
        identity = self._cad_background_identity(handler)
        try:
            pin, _ = self.cad_annotation_jobs.lookup(match[2], match[1])
        except ReviewJobError as exc:
            self._reject_cad_background(exc)
        if identity != (pin[0], pin[1], pin[7], pin[8]):
            _reject(404, "CAD_BACKGROUND_NOT_FOUND")
        self.cad_annotation_jobs.discard(match[2], pin)
        return handler.send_json(200, {"job_id": match[2], "state": "DISCARDED"})

    def _v1_export_step(self, handler, match):
        handler.guard()
        value = handler.body(fields={"source_sha256"}, limit=1024)
        result = self.unified.get_result(match[1])
        if result is None:
            _reject(404, "RESULT_NOT_FOUND")
        receipt = result["raw"].get("controlReceipt") or {}
        if receipt.get("host") != "FreeCAD" or not receipt.get("box"):
            _reject(422, "RESULT_STEP_REQUIRES_FREECAD")
        native, source = self._read_native_original(result)
        source_sha = native["sha256"]
        if not native["filename"].endswith(".FCStd") or receipt.get("result_sha256") != source_sha:
            _reject(422, "RESULT_STEP_NATIVE_MISMATCH")
        if value["source_sha256"] != source_sha:
            _reject(409, "RESULT_STEP_SOURCE_CHANGED")
        if not FREECAD_RUN_LOCK.acquire(blocking=False):
            _reject(409, "FREECAD_BUSY")
        try:
            row = self.unified.read_design_step_export(result["result_id"])
            if row is None:
                try:
                    data = freecad_adapter.export_step(source, workspace=self.unified.path.parent,
                                                      source_digest=source_sha, expected=receipt["box"])
                except freecad_adapter.FreeCADRefused as exc:
                    _reject(422, str(exc))
                digest = "sha256:" + hashlib.sha256(data).hexdigest()
                self.unified.save_design_step_export(result["result_id"], source_sha, digest, data)
                status = 201
            else:
                bound, digest, data = row
                if bound != source_sha or digest != "sha256:" + hashlib.sha256(data).hexdigest():
                    _reject(422, "RESULT_STEP_READBACK_MISMATCH")
                status = 200
            return handler.send_json(status, {
                "export": {"format": "step", "source_sha256": source_sha, "byte_size": len(data), "sha256": digest},
                "content_base64": base64.b64encode(data).decode("ascii"),
            })
        finally:
            FREECAD_RUN_LOCK.release()

    def _inkscape_export_scope(self, result, task_id, source_sha256, *, prefix="INKSCAPE_PDF"):
        if result["task_id"] != task_id:
            _reject(409, prefix+"_TASK_MISMATCH")
        task = self._task_or_404(task_id)
        attempt = self._attempt_or_404(result["attempt_id"])
        pack = attempt.get("pack_ref") or {}
        receipt = result["raw"].get("controlReceipt") or {}
        if (task["kind"] != "design" or attempt["task_id"] != task_id
                or pack.get("flavor") != "design_task_pack" or receipt.get("host") != "Inkscape"):
            _reject(422, prefix+"_REQUIRES_REVIEWED_SVG")
        native, source = self._read_native_original(result)
        if (not native["filename"].endswith(".svg") or receipt.get("result_sha256") != native["sha256"]
                or receipt.get("binding_sha256") != attempt["binding_sha256"]
                or result["binding"].get("binding_sha256") != attempt["binding_sha256"]
                or binding_rules.canonical_digest(result["raw"]) != result["content_sha256"]):
            _reject(422, prefix+"_NATIVE_MISMATCH")
        if native["sha256"] != source_sha256:
            _reject(409, prefix+"_SOURCE_MISMATCH")
        return receipt, source

    @staticmethod
    def _native_export_review(review, result, review_id):
        return bool(review and review["verification_id"] == review_id and review["axis"] == "technical"
                    and review["result_id"] == result["result_id"] and review["outcome"] == "PASS"
                    and review["current_validity"] == "CURRENT"
                    and review["subject_fingerprint"] == result["content_sha256"]
                    and review["checks"].get("native_original_matches_readback") is True)

    def _read_inkscape_pdf(self, result, source_sha256, receipt):
        row = self.unified.read_design_inkscape_pdf(result["result_id"])
        if row is None:
            return None
        source, review_id, digest, data = row
        review = self.unified.get_verification(review_id)
        if (source != source_sha256 or digest != "sha256:" + hashlib.sha256(data).hexdigest()
                or not self._native_export_review(review, result, review_id)):
            _reject(422, "INKSCAPE_PDF_CACHE_MISMATCH")
        try:
            inkscape_adapter.check_vector_pdf(data, receipt["dimensions_mm"])
        except inkscape_adapter.InkscapeRefused:
            _reject(422, "INKSCAPE_PDF_CACHE_MISMATCH")
        return {"export":{"format":"pdf", "version":"1.4", "purpose":"LOCAL_VECTOR_REVIEW_ONLY",
                          "source_sha256":source, "review_id":review_id, "sha256":digest,
                          "dimensions_mm":receipt["dimensions_mm"], "byte_size":len(data)},
                "content_base64":base64.b64encode(data).decode("ascii")}

    def _v1_inkscape_render_diff(self, handler, match):
        handler.guard()
        value=handler.body(fields={"task_id","source_sha256","candidate_sha256","source_review_id"},limit=2048)
        candidate=self.unified.get_result(match[1])
        if not candidate:
            _reject(404,"RESULT_NOT_FOUND")
        candidate_receipt,candidate_bytes=self._inkscape_export_scope(
            candidate,value["task_id"],value["candidate_sha256"],prefix="INKSCAPE_DIFF")
        parent_id=candidate_receipt.get("source_result_id")
        review_id=candidate_receipt.get("source_review_id")
        review=self.unified.get_verification(review_id) if review_id else None
        parent=self.unified.get_result(parent_id) if parent_id else None
        attempt=self._attempt_or_404(candidate["attempt_id"])
        if (not parent or parent_id==candidate["result_id"] or parent["task_id"]!=candidate["task_id"]
                or parent["attempt_id"]==candidate["attempt_id"] or not review
                or review_id!=value["source_review_id"] or review_id!=attempt["base_fingerprint"]
                or review["result_id"]!=parent_id or review["axis"]!="professional" or review["outcome"]!="PENDING"
                or (review.get("checks") or {}).get("revision_requested") is not True
                or review["subject_fingerprint"]!=parent["content_sha256"]
                or candidate_receipt.get("source_sha256")!=value["source_sha256"]):
            _reject(409,"INKSCAPE_DIFF_REVISION_BINDING_MISMATCH")
        source_receipt,source_bytes=self._inkscape_export_scope(parent,value["task_id"],value["source_sha256"],
                                                                 prefix="INKSCAPE_DIFF")
        if not INKSCAPE_RUN_LOCK.acquire(blocking=False):
            _reject(409,"INKSCAPE_BUSY")
        try:
            try:
                png,info=inkscape_adapter.render_revision_diff(source_bytes,candidate_bytes,source_receipt,
                    candidate_receipt,workspace=self.unified.path.parent)
            except inkscape_adapter.InkscapeRefused as exc:
                _reject(422,str(exc))
            return handler.send_json(200,{"comparison":{**info,"source_result_id":parent_id,"source_review_id":review_id},
                "overlay_png_base64":base64.b64encode(png).decode("ascii")})
        finally:
            INKSCAPE_RUN_LOCK.release()

    def _v1_export_inkscape_title(self, handler, match):
        handler.guard()
        value = handler.body(fields={"task_id", "source_sha256", "review_id"}, limit=1024)
        result = self.unified.get_result(match[1])
        if result is None:
            _reject(404, "RESULT_NOT_FOUND")
        receipt, source = self._inkscape_export_scope(
            result, value["task_id"], value["source_sha256"], prefix="INKSCAPE_TITLE_ASSET")
        def review_current():
            return self._native_export_review(
                self.unified.latest_verdict(result["result_id"], "technical"), result, value["review_id"])
        if not review_current():
            _reject(409, "INKSCAPE_TITLE_ASSET_REVIEW_CHANGED")
        if not INKSCAPE_RUN_LOCK.acquire(blocking=False):
            _reject(409, "INKSCAPE_BUSY")
        try:
            try:
                data, dimensions = inkscape_adapter.export_editable_title(source, receipt, workspace=self.unified.path.parent)
            except inkscape_adapter.InkscapeRefused as exc:
                _reject(422, str(exc))
            if not review_current():
                _reject(409, "INKSCAPE_TITLE_ASSET_REVIEW_CHANGED")
            return handler.send_json(200, {
                "export": {"format":"svg", "purpose":"LOCAL_EDITABLE_TITLE_ASSET", "target_id":"awl-title",
                           "source_sha256":value["source_sha256"], "review_id":value["review_id"],
                           "dimensions_mm":dimensions, "sha256":"sha256:"+hashlib.sha256(data).hexdigest(),
                           "byte_size":len(data)},
                "content_base64":base64.b64encode(data).decode("ascii")})
        finally:
            INKSCAPE_RUN_LOCK.release()

    def _make_cad_front_review(self,handler,result,target,receipt,review_id,placement,*,trim=False):
        if (not isinstance(placement,dict) or set(placement)!={"donor_id","donor_sha256","donor_review_id","xy_mm"}
                or not isinstance(placement["donor_id"],str) or not re.fullmatch(RESULT_ID_PATTERN,placement["donor_id"])
                or not isinstance(placement["xy_mm"],list) or len(placement["xy_mm"])!=2
                or any(type(n) not in (int,float) or not 0<=n<=100000 for n in placement["xy_mm"])):
            _reject(422,"INKSCAPE_FRONT_FIELDS_INVALID")
        donor_id=placement["donor_id"]
        donor=self.unified.get_result(donor_id)
        if not donor or donor["task_id"]!=result["task_id"] or donor_id==result["result_id"]:
            _reject(409,"INKSCAPE_FRONT_DONOR_SCOPE_MISMATCH")
        attempt=self._attempt_or_404(donor["attempt_id"])
        control=donor["raw"].get("controlReceipt") or {}
        if control.get("host")!="FreeCAD" or not control.get("box"):
            _reject(422,"INKSCAPE_FRONT_REQUIRES_FREECAD")
        native,source=self._read_native_original(donor)
        if (not native["filename"].endswith(".FCStd") or control.get("result_sha256")!=native["sha256"]
                or control.get("binding_sha256")!=attempt["binding_sha256"]
                or donor["binding"].get("binding_sha256")!=attempt["binding_sha256"]
                or binding_rules.canonical_digest(donor["raw"])!=donor["content_sha256"]):
            _reject(422,"INKSCAPE_FRONT_DONOR_NATIVE_MISMATCH")
        if native["sha256"]!=placement["donor_sha256"]:
            _reject(409,"INKSCAPE_FRONT_DONOR_SHA_MISMATCH")
        donor_review=placement["donor_review_id"]
        def verified():
            return all(self._native_export_review(self.unified.latest_verdict(item["result_id"],"technical"),item,vid)
                       for item,vid in ((result,review_id),(donor,donor_review)))
        if not verified():
            _reject(409,"INKSCAPE_FRONT_REVIEW_CHANGED")
        task=self._task_or_404(result["task_id"])
        layout_attempt=self._attempt_or_404(result["attempt_id"])
        def combined_scope():
            fresh=self.unified.get_task(task["task_id"])
            latest=(fresh or {}).get("results") or []
            active=self.unified.get_attempt(layout_attempt["attempt_id"])
            old=self.unified.get_attempt(attempt["attempt_id"])
            return bool(fresh and fresh["project_id"]==task["project_id"] and fresh["lifecycle"]=="ACTIVE"
                        and fresh["revision"]==task["revision"] and fresh["current_attempt_id"]==layout_attempt["attempt_id"]
                        and active and active["revision"]==layout_attempt["revision"]
                        and active["execution_state"]=="RESULT_RECEIVED" and old and old["revision"]==attempt["revision"]
                        and latest and latest[-1]["result_id"]==result["result_id"]
                        and latest[-1]["content_sha256"]==result["content_sha256"])
        if trim and not combined_scope():
            _reject(409,"INKSCAPE_FRONT_TRIM_CURRENT_LAYOUT_REQUIRED")
        identity={"task_id":result["task_id"],"layout_result_id":result["result_id"],"layout_review_id":review_id,
                  "cad_result_id":donor_id,"cad_review_id":donor_review}
        workspace=self.unified.path.parent
        if not FREECAD_RUN_LOCK.acquire(blocking=False):
            _reject(409,"FREECAD_BUSY")
        try:
            try:
                blob,manifest=freecad_adapter.export_review_views(source,workspace=workspace,
                     source_digest=native["sha256"],expected=control["box"],receipt_identity=identity)
                with zipfile.ZipFile(io.BytesIO(blob)) as source_zip:
                    svg=source_zip.read("orthographic-review.svg")
            except freecad_adapter.FreeCADRefused as exc:
                _reject(422,str(exc))
        finally:
            FREECAD_RUN_LOCK.release()
        if not INKSCAPE_RUN_LOCK.acquire(blocking=False):
            _reject(409,"INKSCAPE_BUSY")
        try:
            try:
                payload,record=inkscape_adapter.front_elevation_review(
                    target,receipt,svg,manifest,placement["xy_mm"],identity,workspace=workspace,trim_proof=trim)
            except inkscape_adapter.InkscapeRefused as exc:
                _reject(422,str(exc))
        finally:
            INKSCAPE_RUN_LOCK.release()
        if not verified():
            _reject(409,"INKSCAPE_FRONT_REVIEW_CHANGED")
        if trim:
            if not combined_scope():
                _reject(409,"INKSCAPE_FRONT_TRIM_CURRENT_LAYOUT_REQUIRED")
            current_result=self.unified.get_result(result["result_id"])
            fresh_donor=self.unified.get_result(donor_id)
            if not current_result or not fresh_donor or fresh_donor["task_id"]!=task["task_id"]:
                _reject(409,"INKSCAPE_FRONT_REVIEW_CHANGED")
            _,target_readback=self._inkscape_export_scope(current_result,task["task_id"],receipt["result_sha256"])
            unchanged,cad_readback=self._read_native_original(fresh_donor)
            if (target_readback!=target or cad_readback!=source or unchanged["sha256"]!=native["sha256"]
                    or binding_rules.canonical_digest(fresh_donor["raw"])!=donor["content_sha256"] or not verified()):
                _reject(409,"INKSCAPE_FRONT_REVIEW_CHANGED")
        return handler.send_json(200,{"export":{"format":"zip","purpose":record["purpose"],"binding":identity,
            "layout_sha256":record["layout_sha256"],"cad_native_sha256":record["cad_native_sha256"],
            "sha256":"sha256:"+hashlib.sha256(payload).hexdigest(),"byte_size":len(payload)},
            "content_base64":base64.b64encode(payload).decode("ascii")})

    def _v1_export_inkscape_pdf(self, handler, match):
        handler.guard()
        value = handler.body(fields={"task_id", "source_sha256", "review_id"}, optional={"trim_proof","cad_front"}, limit=2048)
        trim=value.get("trim_proof",False)
        if type(trim) is not bool:
            _reject(422, "INKSCAPE_TRIM_MODE_INVALID")
        result = self.unified.get_result(match[1])
        if result is None:
            _reject(404, "RESULT_NOT_FOUND")
        receipt, source = self._inkscape_export_scope(result, value["task_id"], value["source_sha256"])
        review_id = value["review_id"]
        review = self.unified.latest_verdict(result["result_id"], "technical")
        if not self._native_export_review(review, result, review_id):
            _reject(409, "INKSCAPE_PDF_REVIEW_CHANGED")
        if "cad_front" in value:
            return self._make_cad_front_review(handler,result,source,receipt,review_id,value["cad_front"],trim=trim)
        if not INKSCAPE_RUN_LOCK.acquire(blocking=False):
            _reject(409, "INKSCAPE_BUSY")
        try:
            if trim:
                identity={"task_id":result["task_id"],"result_id":result["result_id"],"review_id":review_id}
                try:
                    data,manifest=inkscape_adapter.export_trim_proof(source,receipt,identity,workspace=self.unified.path.parent)
                except inkscape_adapter.InkscapeRefused as exc:
                    _reject(422,str(exc))
                if not self._native_export_review(self.unified.latest_verdict(result["result_id"],"technical"),result,review_id):
                    _reject(409,"INKSCAPE_PDF_REVIEW_CHANGED")
                return handler.send_json(200,{"export":{"format":"zip","purpose":manifest["purpose"],
                    "source_sha256":value["source_sha256"],"review_id":review_id,"byte_size":len(data),
                    "sha256":"sha256:"+hashlib.sha256(data).hexdigest()},
                    "content_base64":base64.b64encode(data).decode("ascii")})
            export = self._read_inkscape_pdf(result, value["source_sha256"], receipt)
            if export is not None:
                return handler.send_json(200, export)
            try:
                data = inkscape_adapter.export_vector_pdf(source, receipt, workspace=self.unified.path.parent)
                stored = self.unified.save_design_inkscape_pdf(result["result_id"],
                    value["source_sha256"], review_id, "sha256:" + hashlib.sha256(data).hexdigest(), data)
            except inkscape_adapter.InkscapeRefused as exc:
                _reject(422, str(exc))
            except StoreError as exc:
                _reject(409, str(exc))
            return handler.send_json(201 if stored else 200,
                                     self._read_inkscape_pdf(result, value["source_sha256"], receipt))
        finally:
            INKSCAPE_RUN_LOCK.release()

    def _v1_get_result(self, handler, match):
        handler.guard()
        result = self.unified.get_result(match[1])
        if result is None:
            _reject(404, "RESULT_NOT_FOUND")
        query = _query_pairs(handler)
        if query:
            if query and query[0] == ("view", "cad-svg-v1"):
                receipt = result["raw"].get("controlReceipt") or {}
                if receipt.get("host") != "FreeCAD":
                    _reject(422, "RESULT_CAD_SVG_REQUIRES_FREECAD")
                record, _ = self._read_native_original(result)
                if query != [("view", "cad-svg-v1"), ("source_sha256", record["sha256"])]:
                    _reject(409, "RESULT_CAD_SVG_SOURCE_CHANGED")
                if receipt.get("result_sha256") != record["sha256"] or not record["filename"].endswith(".FCStd"):
                    _reject(422, "RESULT_CAD_SVG_NATIVE_MISMATCH")
                try:
                    svg = freecad_svg.project_top_view(receipt)
                except ValueError:
                    _reject(422, "RESULT_CAD_SVG_GEOMETRY_UNSUPPORTED")
                return handler.send_json(200, {
                    "export": {"format": "svg", "projection": "cad-svg-v1", "source_sha256": record["sha256"],
                               "sha256": "sha256:" + hashlib.sha256(svg).hexdigest(), "byte_size": len(svg)},
                    "content_base64": base64.b64encode(svg).decode("ascii"),
                })
            if query[0] == ("view", "inkscape-pdf-v1"):
                if len(query)!=3 or query[1][0]!="task_id" or query[2][0]!="source_sha256":
                    _reject(400, "INKSCAPE_PDF_SCOPE_REQUIRED")
                task_id, source_hash = query[1][1], query[2][1]
                receipt, _ = self._inkscape_export_scope(result, task_id, source_hash)
                export = self._read_inkscape_pdf(result, source_hash, receipt)
                if export is None:
                    _reject(404, "INKSCAPE_PDF_ABSENT")
                return handler.send_json(200, export)
            if query == [("view", "glb")]:
                record, _ = self._read_native_original(result)
                export = self._read_glb_export(result["result_id"], record["sha256"])
                if export is None:
                    _reject(404, "RESULT_GLB_ABSENT")
                return handler.send_json(200, export)
            if query == [("view", "native")]:
                record, data = self._read_native_original(result)
                return handler.send_json(200, {"native": record, "content_base64": base64.b64encode(data).decode("ascii")})
            if query != [("view", "original")]:
                _reject(400, "RESULT_VIEW_UNKNOWN")
            attempt = self._attempt_or_404(result["attempt_id"])
            if (attempt["pack_ref"] or {}).get("flavor") != "design_task_pack" or "returnedAsset" not in result["raw"]:
                _reject(404, "RESULT_ORIGINAL_ABSENT")
            record, data = self._read_returned_asset(result["raw"], attempt["pack_ref"])
            return handler.send_json(200, {"asset": record, "content_base64": base64.b64encode(data).decode("ascii")})
        return handler.send_json(200, result)

    def _ordinary_byte_check(self, handler, result, attempt, value):
        if set(value) != {"axis", "subject_sha256", "evidence_index", "sample_base64"}:
            _reject(422, "ORDINARY_BYTE_FIELDS_INVALID")
        digest = binding_rules.canonical_digest(result["raw"])
        brief = self._read_ordinary_brief(attempt)
        if (digest != result["content_sha256"] or value["subject_sha256"] != digest
                or result["raw"].get("attempt_id") != attempt["attempt_id"]
                or result["raw"].get("binding_sha256") != brief["binding_sha256"]):
            _reject(409, "ORDINARY_BYTE_SUBJECT_CHANGED")
        index = value["evidence_index"]
        rows = result["raw"].get("evidence")
        if type(index) is not int or not isinstance(rows, list) or not 0 <= index < len(rows):
            _reject(422, "ORDINARY_BYTE_ROW_INVALID")
        row = rows[index]
        if row.get("role") not in ("historical_declared", "current_rerun"):
            _reject(422, "ORDINARY_BYTE_ROLE_NOT_CHECKABLE")
        encoded = value.get("sample_base64")
        limit = 1024 * 1024
        if not isinstance(encoded, str) or len(encoded) > ((limit + 2) // 3) * 4:
            _reject(422, "ORDINARY_BYTE_SAMPLE_INVALID")
        try:
            sample = base64.b64decode(encoded, validate=True)
        except (ValueError, binascii.Error):
            _reject(422, "ORDINARY_BYTE_SAMPLE_INVALID")
        if len(sample) > limit:
            _reject(422, "ORDINARY_BYTE_SAMPLE_INVALID")
        actual = hashlib.sha256(sample).hexdigest()
        matched = actual == row["sha256"]
        checks = {"ordinary_byte_match": matched, "evidence_index": index,
                  "declared_sha256": row["sha256"], "observed_sha256": actual, "byte_size": len(sample),
                  "source_identity_verified": False}
        # BLOCKED is intentional even on a match: bytes alone don't verify the producing event.
        record = self.unified.record_verification(result_id=result["result_id"], axis="technical",
            outcome="BLOCKED", subject_fingerprint=digest, checks=checks, data_origin=result["data_origin"],
            detail="所选文件摘要与声明一致；仅核对字节，不核证来源。" if matched else
                   "所选文件摘要与声明不一致；未核证来源。")
        return handler.send_json(201, record)

    def _v1_ordinary_disposition(self, handler, match):
        handler.guard()
        v = handler.body(fields={"subject_sha256", "expected_task_revision", "decision", "reason",
                                 "expected_last_verification_id"}, limit=8192)
        last_id = v["expected_last_verification_id"]
        digest, revision, decision, reason = (v[k] for k in ("subject_sha256", "expected_task_revision", "decision", "reason"))
        if (not isinstance(digest, str) or not re.fullmatch(r"[a-f0-9]{64}", digest)
                or type(revision) is not int or revision < 1
                or (last_id is not None and (not isinstance(last_id, str)
                    or not re.fullmatch(r"[a-f0-9]{32}", last_id)))
                or decision not in ("STOP_WITHOUT_ACCEPTANCE", "RESUME_FOLLOW_UP")
                or not isinstance(reason, str) or not 0 < len(reason.strip()) <= 1200
                or not reason.strip().isprintable()):
            _reject(422, "ORDINARY_DISPOSITION_FIELDS_INVALID")
        try:
            note, created = self.unified.record_ordinary_disposition(result_id=match[1], subject_sha256=digest,
                expected_revision=revision, decision=decision, reason=reason.strip(), expected_last_verification_id=last_id)
        except StoreError as exc:
            _reject(409, str(exc).split(" ")[0])
        return handler.send_json(201 if created else 200, {"record": note,
            "note": "仅登记本机跟进决定，不认证身份，不构成工程通过。"})

    def _v1_open_ordinary_rework(self, handler, match):
        handler.guard()
        value = handler.body(fields={"subject_sha256", "reason", "expected_task_revision",
                                     "expected_attempt_revision", "expected_last_verification_id"}, limit=8192)
        digest, reason = value["subject_sha256"], value["reason"]
        tr, ar, last_id = (value["expected_task_revision"], value["expected_attempt_revision"],
                           value["expected_last_verification_id"])
        if (type(tr) is not int or tr < 1 or type(ar) is not int or ar < 1
                or (last_id is not None and (not isinstance(last_id, str)
                    or not re.fullmatch(r"[a-f0-9]{32}", last_id)))
                or not isinstance(digest, str) or not re.fullmatch(r"[a-f0-9]{64}", digest)
                or not isinstance(reason, str) or not 0 < len(reason.strip()) <= 1200
                or not reason.strip().isprintable()):
            _reject(422, "ORDINARY_REWORK_FIELDS_INVALID")
        try:
            attempt, created = self.unified.create_ordinary_rework(result_id=match[1],
                subject_sha256=digest, reason=reason.strip(), candidate_version=self.candidate()["digest"],
                expected_task_revision=tr, expected_attempt_revision=ar, expected_last_verification_id=last_id)
        except StoreError as exc:
            _reject(409, str(exc).split(" ")[0])
        return handler.send_json(201 if created else 200, {"attempt": attempt,
            "note": "新轮次待准备交接，未发送、未执行、未验收。"})

    def _ordinary_source_review(self, handler, result, value):
        if set(value) != {"axis", "subject_sha256", "evidence_index", "decision",
                          "reviewer", "statement", "byte_check_id", "expected_prior_review_id"}:
            _reject(422, "ORDINARY_SOURCE_FIELDS_INVALID")
        reviewer, statement = value["reviewer"], value["statement"]
        digest, byte_id = value["subject_sha256"], value["byte_check_id"]
        prior_id = value["expected_prior_review_id"]
        if (not isinstance(reviewer, str) or not 0 < len(reviewer.strip()) <= 120
                or not reviewer.strip().isprintable()
                or not isinstance(statement, str) or not 0 < len(statement.strip()) <= 1200
                or not statement.strip().isprintable()
                or not isinstance(digest, str) or not re.fullmatch(r"[a-f0-9]{64}", digest)
                or (byte_id is not None and (not isinstance(byte_id, str)
                    or not re.fullmatch(r"[a-f0-9]{32}", byte_id)))
                or (prior_id is not None and (not isinstance(prior_id, str)
                    or not re.fullmatch(r"[a-f0-9]{32}", prior_id)))):
            _reject(422, "ORDINARY_SOURCE_FIELDS_INVALID")
        try:
            record = self.unified.record_ordinary_source_review(
                result_id=result["result_id"], subject_sha256=digest, index=value["evidence_index"],
                decision=value["decision"], reviewer=reviewer.strip(), statement=statement.strip(),
                byte_check_id=byte_id, expected_prior_review_id=prior_id)
        except StoreError as exc:
            code = str(exc).split(" ")[0]
            _reject(422 if code in ("ORDINARY_SOURCE_ROW_INVALID", "ORDINARY_SOURCE_DECISION_INVALID")
                    else 409, code)
        return handler.send_json(201, record)

    def _v1_verify_result(self, handler, match):
        handler.guard()
        result = self.unified.get_result(match[1])
        if result is None:
            _reject(404, "RESULT_NOT_FOUND")
        attempt = self.unified.get_attempt(result["attempt_id"])
        ordinary = (attempt.get("pack_ref") or {}).get("flavor") == "ordinary_work_brief"
        optional = {"professional_verdict", "verifier_ref", "approval_ref", "statement"}
        if ordinary:
            optional.update({"subject_sha256", "evidence_index", "sample_base64",
                             "decision", "reviewer", "byte_check_id", "expected_prior_review_id"})
        value = handler.body(fields={"axis"}, optional=optional,
                             limit=1408000 if ordinary else 16384)
        axis = _require(value, "axis", "AXIS_REQUIRED")
        task = self.unified.get_task(result["task_id"])
        if ordinary:
            if axis == "ordinary_bytes":
                if task["lifecycle"] == "ARCHIVED":
                    _reject(409, "ORDINARY_DISPOSITION_REOPEN_REQUIRED")
                return self._ordinary_byte_check(handler, result, attempt, value)
            if axis == "ordinary_source_review":
                return self._ordinary_source_review(handler, result, value)
            _reject(409, "ORDINARY_RECEIPT_VERIFICATION_NOT_SUPPORTED")
        if axis == "technical":
            if task["kind"] in ("work", "repair") and task["current_attempt_id"] != attempt["attempt_id"]:
                current = self.unified.get_attempt(task["current_attempt_id"])
                if current and current["idempotency_key"].startswith("work-rework:"):
                    _reject(409, "WORK_REWORK_HISTORICAL_RESULT")
            fields = self._technical_fields(result, attempt, task)
            outcome = fields["outcome"]
            if task["kind"] == "work" and attempt["pack_plan_id"]:
                pack = self.work.read_record(attempt["pack_plan_id"]) if outcome == "PASS" else None
                if outcome != "PASS" or (pack or {}).get("status") == "SUCCEEDED":
                    verification, state = self.unified.record_work_recheck(**fields)
                    return handler.send_json(201, {**verification, "task_lifecycle_after": state})
            verification = self.unified.record_verification(**fields)
            # a PASS closes the work record with the verdict's own evidence; a FAIL
            # leaves it open — the retry path is a new attempt with a new pack
            if outcome == "PASS" and attempt["pack_plan_id"]:
                current = self.work.read_record(attempt["pack_plan_id"]) or {}
                if current.get("status") == "APPROVED":
                    try:
                        self.work.record_outcome(
                            attempt["pack_plan_id"], outcome="SUCCEEDED",
                            evidence_level="independent",
                            evidence_refs=["unified-verification:" + verification["verification_id"]],
                            expected_version=current.get("version"))
                    except (WorkPackError, ValueError) as exc:
                        _reject(409, str(exc).split(" ")[0] if str(exc) else "WORK_OUTCOME_REFUSED")
                        return
            state = self._maybe_complete(task, result)
            return handler.send_json(201, {**verification, "task_lifecycle_after": state})
        if axis == "professional":
            return self._v1_professional(handler, result, attempt, task, value)
        _reject(400, "AXIS_UNSUPPORTED 本批仅支持 technical/professional")

    def _v1_professional(self, handler, result, attempt, task, value):
        """Professional acceptance: a claim is stored, a human verdict is resolved.

        The submitter may state what they believe happened (that becomes a PENDING
        row with the claim kept). A PASS is only minted when the request names an
        approval id the local human-approval ledger resolves for exactly this
        result and these bytes — and even then the row records
        ``identity_state`` so nobody reads it as identity proofing.
        """
        verdict = value.get("professional_verdict")
        approval_ref = value.get("approval_ref")
        verifier_ref = value.get("verifier_ref")
        if verdict == "REQUEST_CHANGES":
            statement = value.get("statement")
            if not isinstance(statement, str) or not 0 < len(statement.strip()) <= 2000:
                _reject(400, "REVISION_REASON_REQUIRED")
            if task["lifecycle"] == "COMPLETED" or task["current_attempt_id"] != attempt["attempt_id"]:
                _reject(409, "REVIEW_SUBJECT_NOT_CURRENT")
            review = self.unified.record_verification(
                result_id=result["result_id"], axis="professional", outcome="PENDING",
                subject_fingerprint=result["content_sha256"], detail=statement.strip(),
                checks={"revision_requested": True}, data_origin=result["data_origin"])
            return handler.send_json(201, {**review, "task_lifecycle_after": task["lifecycle"]})
        if verdict != "PASS":
            verification = self.unified.record_verification(
                result_id=result["result_id"], axis="professional", outcome="PENDING",
                subject_fingerprint=result["content_sha256"],
                detail="无人工评审：保持 PENDING，不以模型或自身总结替代",
                identity_state=None, data_origin=result["data_origin"])
            state = self._maybe_complete(task, result)
            return handler.send_json(201, {**verification, "task_lifecycle_after": state})
        if verifier_ref is not None:
            # Refuse a machine role even before looking for the approval, so the
            # error names the actual mistake in a forged request.
            try:
                validate_human_ref(verifier_ref)
            except ApprovalError as exc:
                _reject(409, str(exc).split(" ")[0])
                return
        if not approval_ref:
            _reject(409, "PROFESSIONAL_VERDICT_NEEDS_LOCAL_APPROVAL a named human verdict resolves "
                         "against scripts/human_approval.py; a verdict string alone is a submission "
                         "claim, not acceptance")
            return
        try:
            approval = self.approvals.resolve(str(approval_ref), result_id=result["result_id"],
                                              subject_fingerprint=result["content_sha256"])
        except ApprovalError as exc:
            _reject(409, str(exc).split(" ")[0])
            return
        scoring = {}
        if "quality_scoring_policy" in task["acceptance"]:
            policy = task["acceptance"]["quality_scoring_policy"]
            try:
                signed = json.loads(approval["statement"])
                scores, note, blockers = signed["scores"], signed["note"], signed["blockers"]
            except (ValueError, KeyError, TypeError):
                _reject(422, "QUALITY_SCORING_SIGNED_STATEMENT_INVALID")
            if (not isinstance(scores, dict)
                    or scores.keys() != {item["id"] for item in policy["dimensions"]}
                    or not isinstance(note, str) or not note.strip()):
                _reject(422, "QUALITY_SCORING_SIGNED_DIMENSIONS_REQUIRED")
            try:
                assessment = quality_scoring.evaluate(scores, policy, blockers)
            except AssuranceError:
                _reject(422, "QUALITY_SCORING_SIGNED_STATEMENT_INVALID")
            if assessment["decision"] != "pass":
                _reject(422, "QUALITY_SCORING_DID_NOT_PASS")
            scoring["quality_scoring"] = assessment
        effective = origin_rules.combine(approval["data_origin"], result["data_origin"])
        verification = self.unified.record_verification(
            result_id=result["result_id"], axis="professional", outcome="PASS",
            subject_fingerprint=result["content_sha256"],
            verifier_ref=approval["verifier_ref"], approval_ref=approval["approval_id"],
            identity_state=approval["identity_state"],
            evidence_refs=["approval:" + approval["approval_id"]],
            detail=approval["statement"], data_origin=effective,
            checks={"approval_resolved": True, "approval_origin": approval["data_origin"],
                    "identity_state": approval["identity_state"], **scoring})
        state = self._maybe_complete(task, result)
        return handler.send_json(201, {**verification, "task_lifecycle_after": state})

    def _record_technical(self, result, attempt, task, *, automatic=False):
        return self.unified.record_verification(
            **self._technical_fields(result, attempt, task, automatic=automatic))

    def _technical_fields(self, result, attempt, task, *, automatic=False):
        outcome, detail, evidence, checks, validity = self._technical_verification(result, attempt, task)
        return dict(
            result_id=result["result_id"], axis="technical", outcome=outcome,
            subject_fingerprint=result["content_sha256"],
            command_ref="backend.v1 technical rules + migrated verify_repair_record",
            evidence_refs=evidence, detail=detail,
            checks={**checks, "automatic_technical": True} if automatic else checks,
            current_validity=validity, candidate_version=self.candidate()["digest"],
            data_origin=result["data_origin"])

    def _technical_verification(self, result, attempt, task):
        """(outcome, detail, evidence, checks, current_validity).

        The work branch asks the migrated projection a factual question. The
        design branch re-reads **the revision the pack pinned** and compares the
        same canonical binding document on both sides. It never answers "the plan
        exists" in place of "revision N still hashes to what was pinned".
        """
        if attempt["pack_plan_id"]:
            pack_row = self.work.read_record(attempt["pack_plan_id"])
            if pack_row is None:
                # The pack row itself is gone. Handing an empty pack to the projection would
                # answer "the pack bound no fingerprint to re-check" -- a different fact, one that
                # hides which identifier dangled and reads as if a re-check had taken place. This
                # call site holds both stores, so it reports what it actually observed: no record.
                dangling = str(attempt["pack_plan_id"])
                return ("BLOCKED",
                        "pack_plan_id %s resolves to no action plan row; the bound fingerprints "
                        "were not re-read because there is no record to read them from" % dangling,
                        [],
                        {"pack_record_absent": True, "pack_plan_id": dangling,
                         "issue_projection_reread": False, "evidence_level": "none",
                         "fingerprints_present": 0, "fingerprints_absent": 0,
                         "sources_unanswered": []},
                        "UNVERIFIABLE")
            pack_payload = pack_row.get("payload") or {}
            pack = pack_payload.get("pack") or {}
            verdict = self.work.verify(pack)
            mapping = {"RESOLVED": "PASS", "UNRESOLVED": "FAIL", "UNVERIFIABLE": "BLOCKED"}
            outcome = mapping.get(verdict.get("outcome"), "BLOCKED")
            checks = {"issue_projection_reread": bool(verdict.get("readPerformed")),
                      "evidence_level": verdict.get("evidenceLevel"),
                      "fingerprints_present": len(verdict.get("fingerprintsPresent") or []),
                      "fingerprints_absent": len(verdict.get("fingerprintsAbsent") or []),
                      "sources_unanswered": verdict.get("sourcesUnanswered") or []}
            validity = "CURRENT" if outcome == "PASS" else "NOT_APPLICABLE"
            return outcome, verdict.get("reason"), [
                "work-issue-projection:" + verdict.get("verifiedAt", "")], checks, validity
        pack_ref = attempt["pack_ref"] or {}
        if pack_ref.get("flavor") == "design_task_pack":
            return self._design_technical(result, attempt, task, pack_ref)
        return ("BLOCKED", "无可执行技术规则", [], {"rule_present": False}, "UNVERIFIABLE")

    def _read_native_original(self, result):
        record = result["raw"].get("returnedNative")
        if not isinstance(record, dict):
            _reject(404, "RESULT_NATIVE_ABSENT")
        data = self.unified.read_design_native_original(result["result_id"])
        if (data is None or len(data) != record.get("byte_size")
                or "sha256:" + hashlib.sha256(data).hexdigest() != record.get("sha256")):
            _reject(422, "RESULT_NATIVE_READBACK_MISMATCH")
        return record, data

    def _read_returned_asset(self, document, pack_ref):
        asset = document.get("returnedAsset")
        if not isinstance(asset, dict) or not all(isinstance(asset.get(key), str) and asset[key]
                                                   for key in ("id", "version_id", "sha256")):
            _reject(422, "RETURNED_ASSET_REQUIRED")
        try:
            record, data = ImageAssets(self.design_service).verified_asset(
                pack_ref["design_project_id"], asset["id"], asset["version_id"])
        except (OSError, ValueError):
            _reject(422, "RETURNED_ASSET_UNREADABLE")
        if any(record[key] != asset[key] for key in ("version_id", "sha256")):
            _reject(422, "RETURNED_ASSET_VERSION_MISMATCH")
        return record, data

    def _design_technical(self, result, attempt, task, pack_ref):
        plans = self._plans_factory(self.design_service)
        pinned_revision = pack_ref.get("plan_revision")
        pinned_digest = pack_ref.get("plan_content_sha256") or ""
        design_project_id = pack_ref.get("design_project_id")
        plan_id = pack_ref.get("plan_id")
        checks = {"pinned_revision": pinned_revision, "pinned_content_sha256": pinned_digest,
                  "revision_readback": None, "binding_recomputed": None,
                  "target_profiles_reread": None, "pinned_is_current": None}
        if not (design_project_id and plan_id and pinned_revision and pinned_digest):
            return ("BLOCKED", "打包时未固定方案修订或内容摘要，无法核验", [], checks, "UNVERIFIABLE")
        try:
            readback = plans.revision(design_project_id, plan_id, pinned_revision)
        except ValueError as exc:
            code = getattr(exc, "code", "DESIGN_PLAN_REVISION_UNAVAILABLE")
            checks["revision_readback"] = code
            outcome = "BLOCKED" if code in ("ASSISTANCE_PLAN_REVISION_UNREADABLE",
                                            "ASSISTANCE_PLAN_REVISION_BYTES_MOVED") else "FAIL"
            return (outcome, "固定修订读回失败：" + repr(code), [], checks, "UNVERIFIABLE")
        matches = readback.get("content_sha256") == pinned_digest
        checks["revision_readback"] = "read"
        checks["pinned_content_matches_readback"] = matches
        checks["pinned_is_current"] = bool(readback.get("is_latest"))
        # Recompute the binding from what the store says now, with the same
        # canonical serializer the pack used. Two vocabularies, compared once.
        current_binding = binding_rules.design_binding_document(
            task_id=task["task_id"], project_id=task["project_id"],
            attempt_id=attempt["attempt_id"], design_project_id=design_project_id,
            plan_id=plan_id, plan_revision=readback["revision"],
            plan_content_sha256=readback["content_sha256"],
            target_bindings=pack_ref.get("target_bindings") or [],
            revision_policy=pack_ref.get("revision_policy") or "LATEST_AT_PACK",
            acceptance_ref_digest=binding_rules.canonical_digest(task["acceptance"]),
            candidate_version=attempt["candidate_version"] or self.candidate()["digest"])
        recomputed = binding_rules.canonical_digest(current_binding)
        checks["binding_recomputed"] = recomputed
        binding_matches = recomputed == (attempt["binding_sha256"] or pack_ref.get("binding_sha256"))
        profiles_state = self._verify_target_profiles(pack_ref.get("target_bindings") or [])
        checks["target_profiles_reread"] = profiles_state
        evidence = ["design-plan-readback:" + str(plan_id) + ":r" + str(pinned_revision)]
        if "returnedAsset" in result["raw"] or task["acceptance"].get("returned_asset_required"):
            try:
                self._read_returned_asset(result["raw"], pack_ref)
            except RequestError as exc:
                checks["returned_asset_matches_readback"] = False
                return ("FAIL", exc.code, evidence, checks, "UNVERIFIABLE")
            checks["returned_asset_matches_readback"] = True
            evidence.append(result["raw"]["returnedAsset"]["sha256"])
        if "returnedNative" in result["raw"]:
            try:
                native, _ = self._read_native_original(result)
            except RequestError as exc:
                checks["native_original_matches_readback"] = False
                return ("FAIL", exc.code, evidence, checks, "UNVERIFIABLE")
            checks["native_original_matches_readback"] = True
            evidence.append(native["sha256"])
        validity = binding_rules.current_validity(
            pinned_matches=matches and binding_matches,
            superseded=not readback.get("is_latest"),
            readable=True, revision_policy=pack_ref.get("revision_policy") or "LATEST_AT_PACK")
        if not (matches and binding_matches):
            return ("FAIL", "固定修订 " + repr(pinned_revision) + " 的读回摘要与打包固定值不一致；"
                            "被固定的内容/摘要/引用不符时不得判为通过", evidence, checks, validity)
        if profiles_state.get("mismatched"):
            return ("FAIL", "目标组合中 " + repr(profiles_state["mismatched"])
                            + " 个档案的读回摘要与打包固定值不一致", evidence, checks, "STALE")
        if validity == "SUPERSEDED":
            return ("BLOCKED", "固定修订 " + repr(pinned_revision) + " 精确读回且摘要一致，但方案已推进到"
                            "修订 " + repr(readback.get("latest_revision"))
                            + "；该任务按 LATEST_AT_PACK 判定当前不成立（历史事实保留，"
                            "如需按不可变旧修订验收请设 acceptance.revision_policy=IMMUTABLE_PIN）",
                    evidence, checks, validity)
        return ("PASS", "固定修订 " + repr(pinned_revision) + " 按同一规范化口径读回且摘要一致；"
                        "目标组合与绑定摘要均匹配", evidence, checks, validity)

    def _verify_target_profiles(self, bindings: list[dict]) -> dict:
        if not bindings:
            return {"read": 0, "mismatched": [], "note": "本包未固定任何目标档案"}
        profiles = self._profiles_factory(self.design_service)
        mismatched: list[str] = []
        for row in bindings:
            try:
                document = profiles.detail(row["profile_id"])
            except ValueError:
                mismatched.append(row["profile_id"] + ":UNREADABLE")
                continue
            if document.get("content_sha256") != row.get("content_sha256"):
                mismatched.append(row["profile_id"])
        return {"read": len(bindings), "mismatched": mismatched}

    def _maybe_complete(self, task, result):
        """Ask the store whether the chain backs COMPLETED *now*, then write it."""
        support = self.unified.completion_support(task["task_id"])
        if support["supported"]:
            try:
                self.unified.set_task_lifecycle(task["task_id"], "COMPLETED")
                return "COMPLETED"
            except StoreError:
                pass
        try:
            self.unified.set_task_lifecycle(task["task_id"], "ACTIVE")
        except StoreError:
            pass
        return "ACTIVE"

    # -- unified retrieval & design reads ---------------------------------------
    def _v1_knowledge_search(self, handler, match):
        handler.guard()
        return self._search(handler, include_knowledge=True)

    def _v1_search(self, handler, match):
        """The one unified retrieval surface both domains answer through."""
        handler.guard()
        return self._search(handler, include_knowledge=True)

    def _search(self, handler, *, include_knowledge: bool):
        params = self._query_params(handler)

        def number(name, default):
            raw = params.get(name)
            if raw is None or raw == "":
                return default
            try:
                return int(raw)
            except ValueError:
                raise RequestError(400, "KNOWLEDGE_FILTER_MALFORMED") from None

        # A blank filter here is a form field left empty, which asks the same question as omitting
        # it -- deliberately the opposite of the evidence-range route, where a blank digest pin is
        # a malformed claim rather than an absent one.
        query = params.get("q") or ""
        try:
            knowledge = self._knowledge_factory(self.design_service).search(
                query=query or None,
                entry_type=params.get("type") or None,
                domain=params.get("domain") or None,
                task=params.get("task") or None,
                target=params.get("target") or None,
                offset=number("offset", 0), limit=number("limit", 20))
        except ValueError as exc:
            raise RequestError(400, getattr(exc, "code", "KNOWLEDGE_QUERY_INVALID")) from None
        solutions = self._solution_search(query, limit=number("limit", 20))
        return handler.send_json(200, {
            "knowledge": knowledge if include_knowledge else None,
            "solutions": solutions,
            "content_types": {"knowledge": "design knowledge entry",
                              "solutions": "work maintenance solution"},
            "query": query,
            "hit_counts": {"knowledge": knowledge.get("total"),
                           "solutions": solutions.get("total")},
        })

    def _solution_search(self, query, *, limit: int = 20) -> dict:
        """Call the real WORK search read-model. A failure is typed, never an empty list.

        The audited bug was an adapter that asked for a ``solution_library.search``
        function that does not exist, threw it away, and reported
        ``unavailable`` over a result the store had already produced.
        ``store_view`` already returns a typed status; the honest move is to pass
        the query through and carry that status back.
        """
        from domains.work.control import solution_library
        try:
            view = solution_library.store_view(self.work.store, query=query or "", limit=limit)
        except Exception as exc:  # noqa: BLE001 - a read failure is reported, not swallowed
            return {"schemaVersion": solution_library.SEARCH_SCHEMA_VERSION,
                    "status": "READ_FAILED", "query": query,
                    "reason": "方案库读取抛出 " + type(exc).__name__ + "：" + str(exc)[:200],
                    "rows": [], "total": 0, "error_type": type(exc).__name__}
        rows = view.get("results") or []
        return {
            "schemaVersion": view.get("schemaVersion"),
            "status": view.get("status"),
            "reason": view.get("reason"),
            "query": view.get("query"),
            "rows": rows,
            "total": (view.get("summary") or {}).get("matched", len(rows)),
            "summary": view.get("summary"),
            "content_type": "work maintenance solution",
            "preserved_fields": ["solutionId", "revision", "status", "recommended", "source",
                                 "software", "versionHint", "matchedTerms", "score"],
        }

    def _v1_design_plans(self, handler, match):
        handler.guard()
        params = self._query_params(handler)
        project_id = params.get("project_id") or ""
        if len(project_id) != 32:
            _reject(400, "DESIGN_PROJECT_ID_REQUIRED")
            return
        try:
            plans = self._plans_factory(self.design_service).list(project_id)
        except ValueError as exc:
            raise RequestError(400, getattr(exc, "code", "DESIGN_PLANS_UNAVAILABLE")) from None
        return handler.send_json(200, plans)

    def _v1_design_plan_revision(self, handler, match):
        """Read one stored revision — the object a pinned pack answers."""
        handler.guard()
        plan_id = match[1]
        try:
            revision = int(match[2])
        except (TypeError, ValueError):
            _reject(400, "PLAN_REVISION_NUMBER_INVALID")
            return
        project_id = self._project_for_plan(plan_id)
        if project_id is None:
            _reject(404, "ASSISTANCE_PLAN_NOT_FOUND")
            return
        try:
            document = self._plans_factory(self.design_service).revision(project_id, plan_id,
                                                                        revision)
        except ValueError as exc:
            code = getattr(exc, "code", "ASSISTANCE_PLAN_REVISION_UNAVAILABLE")
            status = 404 if code.endswith("NOT_FOUND") else 409
            _reject(status, code)
            return
        return handler.send_json(200, document)

    def _project_for_plan(self, plan_id: str):
        for project in self.unified.list_projects():
            if project["source"] != "design":
                continue
            try:
                self._plans_factory(self.design_service).detail(project["root_path"], plan_id)
            except ValueError:
                continue
            return project["root_path"]
        return None

    def _v1_design_target_profiles(self, handler, match):
        handler.guard()
        params = self._query_params(handler)

        def number(name, default):
            raw = params.get(name)
            if raw is None or raw == "":
                return default
            try:
                return int(raw)
            except ValueError:
                raise RequestError(400, "TARGET_PROFILE_FILTER_MALFORMED") from None

        try:
            profiles = self._profiles_factory(self.design_service).list(
                offset=number("offset", 0), limit=number("limit", 20))
        except ValueError as exc:
            raise RequestError(400, getattr(exc, "code", "TARGET_PROFILES_UNAVAILABLE")) from None
        return handler.send_json(200, profiles)

    # -- WORK observer / control surfaces (audit F09) --------------------------
    def _query_params(self, handler) -> dict:
        """The request's query as a mapping -- with the refusal the old one-liner never made.

        ``dict(parse_qsl(...))`` keeps the last of ``?x=1&x=2``, so a caller that sent two values for
        one filter was answered about whichever one happened to sort last. N02 named that collapse for
        the task list (``TASK_FILTER_PROJECT_ID_DUPLICATE``); this is the same rule for every remaining
        GET surface, so the four parsers become one.
        """
        pairs = _query_pairs(handler)
        names = [name for name, _ in pairs]
        if any(names.count(name) > 1 for name in set(names)):
            _reject(400, "QUERY_PARAM_DUPLICATE")
        return dict(pairs)

    def _work_observer_health(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.observer_health(self, handler)

    def _work_observer_projection(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.observer_projection(self, handler)

    def _work_observer_snapshot(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.observer_snapshot(self, handler)

    def _work_observer_repair_packs(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.observer_repair_packs(self, handler)

    def _work_observer_solutions(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        params = self._query_params(handler)
        try:
            limit = int(params.get("limit") or 20)
        except ValueError:
            _reject(400, "SOLUTION_LIMIT_MALFORMED")
            return
        return work_surfaces.observer_solutions(self, handler, query=params.get("q") or "",
                                                software_id=params.get("softwareId") or "",
                                                limit=limit)

    def _work_observer_evidence_range(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        params = self._query_params(handler)
        view = params.get("view")
        if view not in (None, "workflow-envelope"):
            _reject(400, "EVIDENCE_RANGE_VIEW_UNKNOWN")
            return
        try:
            offset = int(params["offset"]) if "offset" in params else 0
            limit = int(params["limit"]) if "limit" in params else 4096
        except ValueError:
            _reject(400, "EVIDENCE_RANGE_QUERY_MALFORMED")
            return
        # A declared empty digest stays empty instead of becoming "no digest": the reader
        # refuses a value that is not 64 hex characters, and an explicitly blank identity pin
        # must not be downgraded into an unpinned read. domains/work/control/sidecar.py already
        # forwards the raw value; the two surfaces of one reader now agree.
        return work_surfaces.observer_evidence_range(
            self, handler, handle=params.get("handle", ""), offset=offset, limit=limit,
            expected_digest=params.get("expectedDigest"), envelope=view == "workflow-envelope")

    def _work_observer_events(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.observer_events(self, handler, match)

    def _work_observer_refusals(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.observer_refusals(self, handler)

    def _work_observer_write_refused(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.refuse_observer_write(self, handler, match)

    def _work_control_write_refused(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.refuse_observer_write(self, handler, match)

    def _work_surface_map(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.surface_map(self, handler)

    def _work_control_descriptor(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.control_descriptor(self, handler)

    def _work_control_receipts(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.control_receipts(self, handler, match)

    def _work_control_execute(self, handler, match):
        from backend.core import work_surfaces
        handler.guard()
        return work_surfaces.control_execute(self, handler)

    # -- probes (server-side only; never an HTTP write) -------------------------
    def run_startup_probes(self) -> None:
        """Record what this process can actually show right now.

        Called by the composition root, not by a request handler: a client must
        not be able to mint its own qualification. Read-only probes against the
        live stores are `live` origin; probes against a scratch fixture are
        `test` and therefore cannot grant a live qualification.
        """
        from backend.core import probes
        if self._probes_run:
            return
        self._probes_run = True
        probes.run_read_probes(api=self)


def actor_role_of(actor: str) -> str:
    """A simulated actor makes the row test data; that is the whole point of the label."""
    text = str(actor or "").strip().lower()
    if any(token in text for token in ("simul", "fixture", "test", "audit", "synthetic", "mock",
                                       "agent", "bot")):
        return "test"
    return "live"
