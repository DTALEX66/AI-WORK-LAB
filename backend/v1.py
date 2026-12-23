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
import re
import hashlib
import json
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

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
from backend.core import origins as origin_rules
from backend.core import refs as ref_rules
from backend.core.capabilities import CATALOG_SPEC, derive_catalog
from backend.core.design_modes import MODE_SEMANTICS, stage_approval_subject
from backend.core.human_gate import ApprovalLedger, ApprovalError, validate_human_ref
from backend.core.native_return_store import MAX_NATIVE_RETURN_BYTES, NativeReturnError, NativeReturnStore
from backend.core.native_upload_stage import BLOCK as NATIVE_UPLOAD_BLOCK, UploadStage, open_print_stream
from backend.core import project_canvas, video_return
from backend.core.qualifications import (CONNECTION_STATES, QualificationLedger,
                                         candidate_version, derive)
from backend.core.unified_store import (ATTEMPT_STATES, TASK_LIFECYCLE, TASK_KINDS,
                                        UnifiedStore, StoreError, DIGEST_V2)
from backend.core.workpacks import WorkPacks, WorkPackError


from design_lab.assurance import AssuranceError, quality_scoring
from design_lab.design_commands import validate_handoff_commands
from design_lab.http_service import RequestError
from design_lab import packaging_contract
from design_lab.image_assets import ImageAssets
from design_lab.project_state import TRANSITIONS, validate_handoff_state

#: Where a file reference in a result is allowed to resolve. The workspace's own
#: local root and its ``exports`` directory — never an arbitrary absolute path
#: and never a parent-directory hop out of the workspace.
EVIDENCE_ROOT_NAMES = (".project-local/ai-work-lab/evidence", "exports")

DESIGN_TARGET_VERSION_PREFIX = "plan-r"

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
        Route("GET", "/api/v1/projects", "_v1_list_projects", exact=True),
        Route("POST", "/api/v1/projects", "_v1_create_project", exact=True),
        Route("GET", "/api/v1/projects/" + PROJECT_ID_PATTERN + "/design-state", "_v1_design_state"),
        Route("POST", "/api/v1/projects/" + PROJECT_ID_PATTERN + "/design-state", "_v1_update_design_state"),
        Route("GET", "/api/v1/projects/" + PROJECT_ID_PATTERN + "/result-canvas", "_v1_result_canvas"),
        Route("POST", "/api/v1/projects/" + PROJECT_ID_PATTERN + "/result-canvas", "_v1_save_result_canvas"),
        Route("GET", "/api/v1/capabilities", "_v1_capabilities", exact=True),
        Route("GET", "/api/v1/qualification-evidence", "_v1_qualification_evidence", exact=True),
        Route("GET", "/api/v1/connections", "_v1_connections", exact=True),
        Route("GET", "/api/v1/tools", "_v1_tools", exact=True),
        Route("GET", "/api/v1/improvements", "_v1_improvements", exact=True),
        Route("GET", "/api/v1/tasks", "_v1_list_tasks", exact=True, path_only=True),
        Route("POST", "/api/v1/tasks", "_v1_create_task", exact=True),
        Route("GET", "/api/v1/tasks/" + TASK_ID_PATTERN, "_v1_get_task"),
        Route("GET", "/api/v1/tasks/" + TASK_ID_PATTERN + "/completion", "_v1_task_completion"),
        Route("POST", "/api/v1/tasks/" + TASK_ID_PATTERN + "/attempts", "_v1_create_attempt"),
        Route("GET", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN, "_v1_get_attempt", path_only=True),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/pack", "_v1_build_pack"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/approval", "_v1_approve"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/handoff-declarations",
              "_v1_declare_handoff"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/attachments/editable-original",
              "_v1_register_native_return"),
        Route("GET", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/attachments/editable-original",
              "_v1_get_native_registration", path_only=True),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/native-upload-staging", "_v1_stage_native_create"),
        Route("GET", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/native-upload-staging/([0-9a-f]{32})",
              "_v1_stage_native_status"),
        Route("PUT", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/native-upload-staging/([0-9a-f]{32})",
              "_v1_stage_native_block"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/native-upload-staging/([0-9a-f]{32})/seal",
              "_v1_stage_native_seal"),
        Route("GET", "/api/v1/results/" + RESULT_ID_PATTERN + "/editable-original-content",
              "_v1_stream_native_original"),
        Route("DELETE", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/native-upload-staging/([0-9a-f]{32})",
              "_v1_stage_native_cancel"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/print-upload-staging", "_v1_stage_native_create"),
        Route("GET", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/print-upload-staging/([0-9a-f]{32})",
              "_v1_stage_native_status"),
        Route("PUT", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/print-upload-staging/([0-9a-f]{32})",
              "_v1_stage_native_block"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/print-upload-staging/([0-9a-f]{32})/seal",
              "_v1_stage_native_seal"),
        Route("DELETE", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/print-upload-staging/([0-9a-f]{32})",
              "_v1_stage_native_cancel"),
        Route("GET", "/api/v1/results/" + RESULT_ID_PATTERN + "/print-export-content",
              "_v1_stream_native_original"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/dieline-upload-staging", "_v1_stage_native_create"),
        Route("GET", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/dieline-upload-staging/([0-9a-f]{32})",
              "_v1_stage_native_status"),
        Route("PUT", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/dieline-upload-staging/([0-9a-f]{32})",
              "_v1_stage_native_block"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/dieline-upload-staging/([0-9a-f]{32})/seal",
              "_v1_stage_native_seal"),
        Route("DELETE", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/dieline-upload-staging/([0-9a-f]{32})",
              "_v1_stage_native_cancel"),
        Route("GET", "/api/v1/results/" + RESULT_ID_PATTERN + "/dieline-content", "_v1_stream_native_original"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/results", "_v1_import_result"),
        Route("POST", "/api/v1/attempts/" + ATTEMPT_ID_PATTERN + "/video-result", "_v1_import_video_result"),
        Route("GET", "/api/v1/results/" + RESULT_ID_PATTERN, "_v1_get_result", path_only=True),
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

    def _assert_open_attempt(self, task, attempt):
        if task["lifecycle"] in ("COMPLETED", "CANCELLED", "ARCHIVED"):
            _reject(409, "TASK_NOT_OPEN")
        if task["kind"] == "design" and task["current_attempt_id"] != attempt["attempt_id"]:
            _reject(409, "DESIGN_ATTEMPT_NOT_CURRENT")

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

    def _v1_result_canvas(self, handler, match):
        handler.guard()
        try:
            receipt = project_canvas.read(self.unified, match[1])
        except project_canvas.CanvasLayoutError as exc:
            _reject(exc.status, exc.code)
        return handler.send_json(200, receipt)

    def _v1_save_result_canvas(self, handler, match):
        handler.guard()
        value = handler.body(fields={"expected_revision", "layout"}, limit=32768)
        try:
            receipt = project_canvas.save(self.unified, match[1], value["expected_revision"], value["layout"])
        except project_canvas.CanvasLayoutError as exc:
            _reject(exc.status, exc.code)
        return handler.send_json(200, receipt)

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
            "capabilities": catalog,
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
                    **derived["probe"],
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
        if "handoff_contract_snapshot" in acceptance:
            _reject(400, "HANDOFF_CONTRACT_SNAPSHOT_SERVER_FIELD")
        if "handoff_contract_ref" in acceptance:
            if kind != "design" or project["source"] != "design" or not professional_required:
                _reject(400, "HANDOFF_CONTRACT_REQUIRES_PROFESSIONAL_DESIGN")
            try:
                acceptance["handoff_contract_snapshot"] = packaging_contract.snapshot(acceptance["handoff_contract_ref"])
            except packaging_contract.ContractError as exc:
                _reject(409, str(exc))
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
        task = self.unified.read_task_snapshot(match[1])
        if task is None:
            _reject(404, "TASK_NOT_FOUND")
        return handler.send_json(200, task)

    def _current_completion_support(self, task):
        """Overlay current fixed plan validity without editing a historical verdict."""
        support = self.unified.completion_support(task["task_id"])
        chain = support["chain"]
        if task["kind"] != "design":
            return support
        attempt = self.unified.get_attempt(chain["attempt_id"]) if chain.get("attempt_id") else None
        pack = (attempt or {}).get("pack_ref") or {}
        if "handoff_contract_snapshot" in task["acceptance"] or "handoff_contract_snapshot" in pack:
            result = self.unified.get_result(chain["result_id"]) if chain.get("result_id") else None
            contract = self._contract_readiness(task, result, attempt)
            support["handoff_contract"] = contract
            if not contract["ready"]:
                support["supported"] = False
                support["problems"].append("HANDOFF_CONTRACT_INCOMPLETE")
        if not chain.get("result_id") or not chain.get("attempt_id"):
            return support
        if pack.get("flavor") != "design_task_pack":
            return support
        validity = "UNVERIFIABLE"
        revision = pack.get("plan_revision")
        pinned_digest = pack.get("plan_content_sha256")
        policy = pack.get("revision_policy") or "LATEST_AT_PACK"
        if (pack.get("design_project_id") and pack.get("plan_id")
                and type(revision) is int and revision > 0 and pinned_digest
                and policy in binding_rules.REVISION_POLICIES):
            try:
                current = self._plans_factory(self.design_service).revision(
                    pack["design_project_id"], pack["plan_id"], revision)
            except (ValueError, OSError, sqlite3.Error):
                pass  # The exact recorded revision is not independently readable now.
            else:
                validity = binding_rules.current_validity(
                    pinned_matches=current.get("content_sha256") == pinned_digest,
                    superseded=not current.get("is_latest"), readable=True,
                    revision_policy=policy)
        chain["design_plan_validity"] = validity
        if validity != "CURRENT":
            support["supported"] = False
            support["problems"].append(
                "DESIGN_PLAN_" + validity + " current support differs from recorded verdict")
        result = self.unified.get_result(chain["result_id"])
        if (result is not None and "returnedVideo" not in result["raw"]
                and (self._has_returned_raster(result) or task["acceptance"].get("returned_asset_required"))):
            try:
                self._result_raster(result, attempt, digest_only=True)
            except RequestError as exc:
                chain["returned_raster_validity"] = "UNVERIFIABLE"
                chain["registered_media_validity"] = "UNVERIFIABLE"
                support["supported"] = False
                support["problems"].append(exc.code + " current fixed raster evidence is unreadable")
            else:
                chain["returned_raster_validity"] = "CURRENT"
        if result is not None and (support["supported"] or support["historical_fact"]):
            try:
                self._read_registered_review_media(result, attempt, check_raster=False)
            except RequestError as exc:
                chain["registered_media_validity"] = "UNVERIFIABLE"
                support["supported"] = False
                support["problems"].append(exc.code + " current source bytes differ from recorded verdict")
        return support

    def _v1_task_completion(self, handler, match):
        """Why this task is or is not backed right now, in the store's own words."""
        handler.guard()
        task = self._task_or_404(match[1])
        support = self._current_completion_support(task)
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
        try:
            attempt, created = self.unified.create_attempt(
                task["task_id"], idempotency_key=idempotency_key,
                execution_mode=execution_mode, base_fingerprint=base_fingerprint,
                data_origin=declared, candidate_version=self.candidate()["digest"],
                                                         strict_design_handoff=task["kind"] == "design")
        except StoreError as exc:
            code = str(exc).split(" ")[0]
            _reject(409 if code.startswith("DESIGN_RETRY_") else 400, code)
            return
        if created and task["kind"] != "design":
            self.unified.set_task_lifecycle(task["task_id"], "ACTIVE",
                                            current_attempt_id=attempt["attempt_id"])
        status = 201 if created else 200
        return handler.send_json(status, self.unified.get_attempt(attempt["attempt_id"]))

    def _v1_get_attempt(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        query = _query_pairs(handler)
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

    # -- pack ------------------------------------------------------------------
    def _v1_build_pack(self, handler, match):
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        task = self._task_or_404(attempt["task_id"])
        self._attempt_of_task(attempt, task)
        self._assert_open_attempt(task, attempt)
        if attempt["execution_state"] not in ("PREPARED",):
            _reject(409, "ATTEMPT_STATE " + repr(attempt["execution_state"]) + " cannot generate a pack")
        value = handler.body(fields={}, optional={"manual"}, limit=16384)
        if value.get("manual") is False:
            _reject(400, "ADAPTER_DISPATCH_NOT_ALLOWED 本轮禁止外部派发；仅支持 manual 人工任务包")
        if task["kind"] in ("work", "repair"):
            payload = self._build_work_pack(attempt, task)
        elif task["kind"] == "design":
            payload = self._build_design_pack(attempt, task)
        else:
            _reject(400, "PACK_KIND_UNSUPPORTED")
            return
        return handler.send_json(201, payload)

    def _build_work_pack(self, attempt, task):
        project = self._work_project(task)
        try:
            built = self.work.build_and_record_pack(
                project_id=project["project_id"], project_root=project["root_path"] or "")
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

    @staticmethod
    def _read_handoff_contract(task, attempt=None):
        acceptance = task["acceptance"]
        fixed = acceptance.get("handoff_contract_snapshot")
        pack = (attempt or {}).get("pack_ref") or {}
        if "handoff_contract_snapshot" not in acceptance:
            # Before this feature, acceptance allowed free-form notes. An old
            # reference-looking note cannot opt a task into new requirements.
            if "handoff_contract_snapshot" in pack:
                raise packaging_contract.ContractError("HANDOFF_CONTRACT_PACK_MISMATCH")
            return None
        document = packaging_contract.read_snapshot(fixed)
        if acceptance.get("handoff_contract_ref") != fixed["ref"]:
            raise packaging_contract.ContractError("HANDOFF_CONTRACT_SNAPSHOT_UNVERIFIED")
        if pack:
            if (pack.get("handoff_contract_snapshot") != fixed
                    or (pack.get("binding") or {}).get("acceptanceRefDigest")
                        != binding_rules.canonical_digest(acceptance)):
                raise packaging_contract.ContractError("HANDOFF_CONTRACT_PACK_MISMATCH")
        return document

    def _contract_readiness(self, task, result=None, attempt=None):
        try:
            document = self._read_handoff_contract(task, attempt)
        except (packaging_contract.ContractError, KeyError):
            return {"ready": False, "state": "UNVERIFIABLE", "roles": [],
                    "pdf_x_validation": "NOT_RUN", "professional_validation": "NOT_RUN"}
        if document is None:
            return None
        raw_binding = (result or {}).get("binding") or {}
        native_state = "MISSING"
        print_state = "MISSING"
        if attempt is not None and result and "editable_original_ref" in raw_binding:
            try:
                source, _ = self._result_native_original(result, attempt)
                native_state = "BYTES_VERIFIED" if source.get("format") == "psd" else "FORMAT_NOT_IN_CONTRACT"
            except RequestError:
                native_state = "UNREADABLE"
        if attempt is not None and result and "print_export_ref" in raw_binding:
            try:
                self._read_print(result, attempt)
                print_state = "BYTES_VERIFIED_PDF_X_NOT_RUN"
            except RequestError:
                print_state = "UNREADABLE"
        dieline_state = "MISSING"
        if attempt is not None and result and "dieline_ref" in raw_binding:
            try:
                self._read_print(result, attempt, dieline=True)
                dieline_state = "BYTES_VERIFIED_EDITABILITY_NOT_RUN"
            except RequestError:
                dieline_state = "UNREADABLE"
        states = {"source-editable": native_state, "die-cut-template": dieline_state,
                  "export-print": print_state, "handoff-package": "NOT_IMPLEMENTED"}
        return {"ready": False, "state": "INCOMPLETE",
                "ref": task["acceptance"]["handoff_contract_snapshot"]["ref"],
                "roles": [{**role, "state": states[role["name"]]} for role in document["deliverables"]],
                "pdf_x_validation": "NOT_RUN", "professional_validation": "NOT_RUN"}

    def _build_design_pack(self, attempt, task):
        try:
            self._read_handoff_contract(task)
        except (packaging_contract.ContractError, KeyError) as exc:
            _reject(409, str(exc))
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
        if "handoff_contract_snapshot" in task["acceptance"]:
            pack_ref["handoff_contract_snapshot"] = task["acceptance"]["handoff_contract_snapshot"]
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
        if attempt["execution_state"] != "WAITING_HANDOFF":
            _reject(409, "WORK_APPROVAL_ATTEMPT_NOT_WAITING_HANDOFF")
        value = handler.body(fields={"authorization_ref", "expected_version"}, limit=16384)
        if type(value["expected_version"]) is not int or value["expected_version"] < 1:
            _reject(400, "WORK_APPROVAL_EXPECTED_VERSION_INVALID")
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
        self._assert_open_attempt(task, attempt)
        if attempt["execution_state"] != "WAITING_HANDOFF":
            _reject(409, "ATTEMPT_STATE " + repr(attempt["execution_state"])
                    + " is not WAITING_HANDOFF")
        value = handler.body(fields={"claim", "target_version", "actor"},
                             optional={"channel", "claimed_recipient", "expected_version"},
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

    # -- results & verification ---------------------------------------------------
    def _native_return_scope(self, attempt_id):
        attempt = self._attempt_or_404(attempt_id)
        task = self._task_or_404(attempt["task_id"])
        pack = attempt.get("pack_ref") or {}
        digest = attempt.get("binding_sha256")
        if (task["kind"] != "design" or attempt.get("execution_mode") != "MANUAL_COPY"
                or pack.get("flavor") != "design_task_pack"
                or not isinstance(digest, str) or len(digest) != 64
                or pack.get("binding_sha256") != digest):
            _reject(409, "NATIVE_RETURN_REQUIRES_FIXED_MANUAL_DESIGN_PACK")
        return {"project_id": task["project_id"], "task_id": task["task_id"],
                "attempt_id": attempt_id, "binding_sha256": digest}

    def _asset_stage(self, match):
        dieline = "/dieline-upload-staging" in match[0]
        if dieline:
            attempt = self._attempt_or_404(match[1])
            task = self._task_or_404(attempt["task_id"])
            try:
                contract = self._read_handoff_contract(task, attempt)
            except packaging_contract.ContractError as exc:
                _reject(409, str(exc))
            if contract is None:
                _reject(409, "DIELINE_REQUIRES_FIXED_PACKAGING_CONTRACT")
        return UploadStage(self.unified, print_export="/print-upload-staging" in match[0], dieline=dieline)

    def _v1_stage_native_create(self, handler, match):
        handler.guard()
        body = handler.body(fields={"confirmed", "file_format", "binding_sha256", "byte_size",
                                    "expected_sha256"}, optional={"amend_result_id"}, limit=2048)
        if body["confirmed"] is not True:
            _reject(422, "NATIVE_RETURN_REQUIRES_EXPLICIT_CONFIRMATION")
        if "amend_result_id" in body and not self._wellformed_amendment_id(body["amend_result_id"]):
            _reject(422, "NATIVE_RETURN_AMENDMENT_BASE_INVALID")
        scope = self._native_return_scope(match[1])
        if body["binding_sha256"] != scope["binding_sha256"]:
            _reject(409, "NATIVE_RETURN_BINDING_MISMATCH")
        try:
            row, created = self._asset_stage(match).create(scope, fmt=body["file_format"],
                size=body["byte_size"], digest=body["expected_sha256"],
                base_result_id=body.get("amend_result_id"))
        except NativeReturnError as exc:
            _reject(exc.status, exc.code)
        return handler.send_json(201 if created else 200, row)

    def _v1_stage_native_status(self, handler, match):
        handler.guard()
        scope = self._native_return_scope(match[1])
        try:
            row = self._asset_stage(match).status(scope, match[2])
        except NativeReturnError as exc:
            _reject(exc.status, exc.code)
        return handler.send_json(200, row)

    def _v1_stage_native_block(self, handler, match):
        handler.guard()
        scope = self._native_return_scope(match[1])
        offsets = handler.headers.get_all("X-Upload-Offset", [])
        if len(offsets) != 1 or not re.fullmatch(r"[0-9]{1,8}", offsets[0]):
            _reject(400, "UPLOAD_STAGE_OFFSET_INVALID")
        stage = self._asset_stage(match)
        try:
            # Authorize the exact staging session before reading binary data.
            stage.status(scope, match[2])
            body = handler.native_upload_block(NATIVE_UPLOAD_BLOCK)
            row = stage.append(scope, match[2], int(offsets[0]), body)
        except NativeReturnError as exc:
            _reject(exc.status, exc.code)
        return handler.send_json(200, row)

    def _v1_stage_native_seal(self, handler, match):
        handler.guard()
        body = handler.body(fields={"confirmed"}, limit=128)
        if body["confirmed"] is not True:
            _reject(422, "NATIVE_RETURN_REQUIRES_EXPLICIT_CONFIRMATION")
        scope = self._native_return_scope(match[1])
        try:
            record, created = self._asset_stage(match).seal(scope, match[2])
        except NativeReturnError as exc:
            _reject(exc.status, exc.code)
        return handler.send_json(201 if created else 200,
                                 {"state": "REGISTERED_ARTIFACT_ONLY", "artifact": record})

    def _v1_stage_native_cancel(self, handler, match):
        handler.guard()
        scope = self._native_return_scope(match[1])
        try:
            row = self._asset_stage(match).cancel(scope, match[2])
        except NativeReturnError as exc:
            _reject(exc.status, exc.code)
        return handler.send_json(200, row)

    def _v1_register_native_return(self, handler, match):
        handler.guard()
        encoded_limit = 4 * ((MAX_NATIVE_RETURN_BYTES + 2) // 3)
        body = handler.body(fields={"confirmed", "file_format", "binding_sha256", "content_base64"},
                            optional={"expected_sha256", "amend_result_id"}, limit=encoded_limit + 1024)
        if body["confirmed"] is not True:
            _reject(422, "NATIVE_RETURN_REQUIRES_EXPLICIT_CONFIRMATION")
        amend_id = body.get("amend_result_id")
        if "amend_result_id" in body and not self._wellformed_amendment_id(amend_id):
            _reject(422, "NATIVE_RETURN_AMENDMENT_BASE_INVALID")
        content = body["content_base64"]
        if not isinstance(content, str) or not content:
            _reject(422, "NATIVE_RETURN_CONTENT_REQUIRED")
        if len(content) > encoded_limit:
            _reject(413, "NATIVE_RETURN_TOO_LARGE")
        try:
            data = base64.b64decode(content, validate=True)
        except ValueError:
            _reject(422, "NATIVE_RETURN_BASE64_INVALID")
        scope = self._native_return_scope(match[1])
        if body["binding_sha256"] != scope["binding_sha256"]:
            _reject(409, "NATIVE_RETURN_BINDING_MISMATCH")
        # The store re-reads binding, active attempt and existing results in
        # the same SQLite transaction as the registration. No result link or
        # transition is written by this endpoint.
        try:
            record, created = NativeReturnStore(self.unified).register(
                **scope, file_format=body["file_format"], data=data,
                expected_sha256=body.get("expected_sha256"), amend_result_id=amend_id)
        except NativeReturnError as exc:
            _reject(exc.status, exc.code)
        return handler.send_json(201 if created else 200,
                                 {"artifact": record, "state": "REGISTERED_ARTIFACT_ONLY"})

    def _v1_get_native_registration(self, handler, match):
        handler.guard()
        pairs = _query_pairs(handler)
        if len(pairs) != 2 or {key for key, _ in pairs} != {"id", "sha256"}:
            _reject(400, "NATIVE_RETURN_READ_QUERY_INVALID")
        ref = dict(pairs)
        scope = self._native_return_scope(match[1])
        try:
            record, data = NativeReturnStore(self.unified).read(
                **scope, artifact_id=ref["id"], sha256=ref["sha256"])
        except NativeReturnError as exc:
            _reject(exc.status, exc.code)
        response = {"role": "editable_original", "asset": record, "state": "REGISTERED_ARTIFACT_ONLY"}
        if data is not None:
            response["content_base64"] = base64.b64encode(data).decode("ascii")
        else:
            response["content_state"] = "REQUIRES_FIXED_RESULT_STREAM"
        return handler.send_json(200, response)

    @staticmethod
    def _wellformed_amendment_id(value):
        return (isinstance(value, str) and len(value) == 32
                and all(ch in "0123456789abcdef" for ch in value))

    def _amend_native_result(self, handler, attempt, value):
        if set(value) != {"amend_result_id", "editable_original_ref"}:
            _reject(400, "INVALID_PROJECT_FIELDS")
        base, ref = value["amend_result_id"], value["editable_original_ref"]
        if not self._wellformed_amendment_id(base):
            _reject(422, "NATIVE_RETURN_AMENDMENT_BASE_INVALID")
        if not isinstance(ref, dict) or set(ref) != {"id", "sha256"}:
            _reject(422, "NATIVE_RETURN_REF_INVALID")
        self._native_return_scope(attempt["attempt_id"])
        task = self._task_or_404(attempt["task_id"])
        try:
            self._read_handoff_contract(task, attempt)
            result, attempt = self.unified.amend_handoff_native_original(
                attempt_id=attempt["attempt_id"], base_result_id=base, ref=ref,
                candidate_version=self.candidate()["digest"])
        except NativeReturnError as exc:
            _reject(exc.status, exc.code)
        except packaging_contract.ContractError as exc:
            _reject(409, str(exc))
        except StoreError as exc:
            _reject(409, str(exc).split(" ")[0])
        except sqlite3.Error:
            _reject(503, "RESULT_STORE_UNAVAILABLE")
        return handler.send_json(201, {"result": result, "attempt": attempt})

    def _v1_import_video_result(self, handler, match):
        return self._v1_import_result(handler, match, video=True)

    def _v1_import_result(self, handler, match, *, video=False):
        """One entry point, one contract, both domains — and no partial write.

        Every problem is collected first. Nothing is stored, and the attempt is
        not advanced, until the document binds to the server's own facts.
        """
        handler.guard()
        attempt = self._attempt_or_404(match[1])
        value = (handler.body(fields={"result", "data_origin", "video"}, limit=video_return.MAX_VIDEO_BODY)
                 if video else handler.body(fields=set(), optional={"result", "data_origin", "editable_original_ref",
                                                                   "amend_result_id", "print_export_ref", "dieline_ref"}, limit=262144))
        if "amend_result_id" in value:
            return self._amend_native_result(handler, attempt, value)
        task = self._task_or_404(attempt["task_id"])
        self._assert_open_attempt(task, attempt)
        try:
            self._read_handoff_contract(task, attempt)
        except (packaging_contract.ContractError, KeyError) as exc:
            _reject(409, str(exc))
        if attempt["execution_state"] != "HANDOFF_DECLARED":
            _reject(409, "ATTEMPT_STATE " + repr(attempt["execution_state"])
                    + " has no declared handoff to answer")
        if not attempt["pack_ref"]:
            _reject(409, "ATTEMPT_HAS_NO_PACK_REF a result must answer a pinned pack")
        if not {"result", "data_origin"} <= set(value):
            _reject(400, "INVALID_PROJECT_FIELDS")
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
        if "returnedVideo" in result_doc:
            _reject(422, "VIDEO_RETURN_SERVER_FIELD_RESERVED")
        media_ref = None
        video_bytes = None
        if video:
            if task["kind"] != "design" or (attempt["pack_ref"] or {}).get("flavor") != "design_task_pack":
                _reject(409, "VIDEO_RETURN_REQUIRES_FIXED_DESIGN_PACK")
            if "returnedAsset" in result_doc:
                _reject(422, "VIDEO_RETURN_RASTER_CONFLICT")
            try:
                media_ref, video_bytes = video_return.inspect_upload(value["video"])
            except video_return.VideoReturnError as exc:
                _reject(exc.status, exc.code)
            result_doc = {**result_doc, "returnedVideo": media_ref,
                          "evidenceRefs": [*result_doc.get("evidenceRefs", result_doc.get("evidence_refs", [])),
                                           media_ref["sha256"]]}
        elif task["kind"] == "design" and ("returnedAsset" in result_doc or task["acceptance"].get("returned_asset_required")):
            self._read_returned_asset(result_doc, attempt["pack_ref"])
        native_ref = value.get("editable_original_ref")
        if {"returnedEditableOriginal", "amendsResultId", "returnedPrintExport", "returnedDieline"} & set(result_doc):
            _reject(422, "NATIVE_RETURN_RESULT_FIELD_RESERVED")
        if "editable_original_ref" in value:
            if not isinstance(native_ref, dict) or set(native_ref) != {"id", "sha256"}:
                _reject(422, "NATIVE_RETURN_REF_INVALID")
            if task["kind"] != "design":
                _reject(409, "NATIVE_RETURN_REQUIRES_FIXED_MANUAL_DESIGN_PACK")
            # Only the server adds this marker. Its exact reference is part of
            # the canonical result fingerprint used by the Human Gate.
            result_doc = {**result_doc, "returnedEditableOriginal": native_ref}
        print_ref = value.get("print_export_ref")
        if "print_export_ref" in value:
            if not isinstance(print_ref, dict) or set(print_ref) != {"id", "sha256"}:
                _reject(422, "PRINT_EXPORT_REF_INVALID")
            if task["kind"] != "design" or "returnedAsset" not in result_doc:
                _reject(409, "PRINT_EXPORT_REQUIRES_INDEPENDENT_PREVIEW")
            result_doc = {**result_doc, "returnedPrintExport": print_ref}
        dieline_ref = value.get("dieline_ref")
        if "dieline_ref" in value:
            if not isinstance(dieline_ref, dict) or set(dieline_ref) != {"id", "sha256"}:
                _reject(422, "DIELINE_REF_INVALID")
            if self._read_handoff_contract(task, attempt) is None:
                _reject(409, "DIELINE_REQUIRES_FIXED_PACKAGING_CONTRACT")
            if "returnedAsset" not in result_doc:
                _reject(409, "DIELINE_REQUIRES_INDEPENDENT_PREVIEW")
            if print_ref and dieline_ref["sha256"] == print_ref.get("sha256"):
                _reject(409, "DIELINE_MUST_DIFFER_FROM_PRINT_EXPORT")
            result_doc = {**result_doc, "returnedDieline": dieline_ref}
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
        if native_ref is not None:
            binding["editable_original_ref"] = native_ref
        if print_ref is not None:
            binding["print_export_ref"] = print_ref
        if dieline_ref is not None:
            binding["dieline_ref"] = dieline_ref
        origin_chain = {"project": self.unified.get_project(task["project_id"])["data_origin"],
                        "task": facts["task_origin"], "attempt": facts["attempt_origin"],
                        "declared": data_origin, "effective": effective_origin}
        try:
            result, attempt = self.unified.record_handoff_result(
                expected_revision=attempt["revision"], video_bytes=video_bytes,
                task_id=task["task_id"], attempt_id=attempt["attempt_id"],
                pack_id=facts["pack_id"],
                declared_result_id=str(result_doc.get("resultId") or ""),
                subject_fingerprint=facts["binding_sha256"],
                artifact_refs=result_doc.get("evidenceRefs") or [],
                content_sha256=content_sha256, raw=result_doc, data_origin=effective_origin,
                binding=binding, candidate_version=self.candidate()["digest"],
                origin_chain=origin_chain, digest_vocabulary=DIGEST_V2)
        except NativeReturnError as exc:
            _reject(exc.status, exc.code)
        except StoreError as exc:
            _reject(409, str(exc).split(" ")[0])
        except sqlite3.Error:
            _reject(503, "RESULT_STORE_UNAVAILABLE")
        response = {"result": result, "attempt": attempt,
                    "staleness": binding_rules.staleness_assessment(result_doc, facts)}
        state = task["acceptance"].get("design_project_state")
        mode_name = state.get("user_mode") if isinstance(state, dict) else None
        mode = MODE_SEMANTICS.get(mode_name, {}) if isinstance(mode_name, str) else {}
        if task["kind"] == "design" and mode.get("auto_quality_gate") and native_ref is None:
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

    def _result_native_reference(self, result, attempt):
        binding = result.get("binding") or {}
        reference = binding.get("editable_original_ref")
        if not isinstance(reference, dict) or set(reference) != {"id", "sha256"}:
            _reject(422, "RESULT_EDITABLE_ORIGINAL_BINDING_INVALID")
        if (result["task_id"] != attempt["task_id"] or result["attempt_id"] != attempt["attempt_id"]
                or binding.get("binding_sha256") != attempt.get("binding_sha256")
                or result["raw"].get("returnedEditableOriginal") != reference
                or result["raw"].get("amendsResultId") != binding.get("amends_result_id")
                or binding_rules.canonical_digest(result["raw"]) != result["content_sha256"]):
            _reject(422, "RESULT_EDITABLE_ORIGINAL_BINDING_INVALID")
        scope = self._native_return_scope(attempt["attempt_id"])
        return {**scope, "artifact_id": reference["id"], "sha256": reference["sha256"],
                "expected_amend_result_id": binding.get("amends_result_id"),
                "verify_amendment_binding": True}

    def _result_native_original(self, result, attempt):
        scope = self._result_native_reference(result, attempt)
        try:
            return NativeReturnStore(self.unified).read(**scope)
        except NativeReturnError as exc:
            _reject(exc.status, exc.code)

    def _print_reference(self, result, attempt, *, dieline=False):
        binding = result.get("binding") or {}
        reference = binding.get("dieline_ref" if dieline else "print_export_ref")
        if reference is None:
            _reject(404, "RESULT_DIELINE_ABSENT" if dieline else "RESULT_EXCHANGE_ABSENT")
        if (not isinstance(reference, dict) or set(reference) != {"id", "sha256"}
                or result["task_id"] != attempt["task_id"] or result["attempt_id"] != attempt["attempt_id"]
                or binding.get("binding_sha256") != attempt.get("binding_sha256")
                or result["raw"].get("returnedDieline" if dieline else "returnedPrintExport") != reference
                or binding_rules.canonical_digest(result["raw"]) != result["content_sha256"]):
            _reject(422, "PRINT_EXPORT_BINDING_INVALID")
        return {**self._native_return_scope(attempt["attempt_id"]),
                "artifact_id": reference["id"], "sha256": reference["sha256"], "dieline": dieline}

    def _read_print(self, result, attempt, *, dieline=False):
        scope = self._print_reference(result, attempt, dieline=dieline)
        try:
            with open_print_stream(self.unified, **scope) as (record, _):
                return record
        except NativeReturnError as exc:
            _reject(exc.status, exc.code)

    def _v1_stream_native_original(self, handler, match):
        handler.guard()
        result = self.unified.get_result(match[1])
        if result is None:
            _reject(404, "RESULT_NOT_FOUND")
        attempt = self._attempt_or_404(result["attempt_id"])
        print_export = match[0].endswith("/print-export-content")
        dieline = match[0].endswith("/dieline-content")
        if print_export or dieline:
            stream = open_print_stream(self.unified, **self._print_reference(result, attempt, dieline=dieline))
        else:
            if not (result.get("binding") or {}).get("editable_original_ref"):
                _reject(404, "RESULT_EDITABLE_ORIGINAL_ABSENT")
            stream = NativeReturnStore(self.unified).open_verified_stream(**self._result_native_reference(result, attempt))
        started = False
        try:
            with stream as (record, blocks):
                handler.send_response(200)
                handler.send_header("Content-Type", "application/octet-stream")
                filename = ("fixed-dieline.pdf" if dieline else "fixed-print-export.pdf" if print_export
                            else "fixed-original." + record["format"])
                handler.send_header("Content-Disposition", 'attachment; filename="' + filename + '"')
                handler.send_header("Content-Length", str(record["byte_size"]))
                handler.send_header("X-Content-SHA256", record["sha256"])
                handler.send_header("Cache-Control", "no-store")
                handler.send_header("X-Content-Type-Options", "nosniff")
                handler.send_header("Connection", "close")
                started = True
                handler.end_headers()
                handler.close_connection = True
                try:
                    for block in blocks:
                        handler.wfile.write(block)
                except (OSError, NativeReturnError, sqlite3.Error):
                    # A disconnect/read error after headers is a truncated response,
                    # never an opportunity to append JSON to original bytes.
                    return
        except (NativeReturnError, OSError) as exc:
            if started:
                return
            if isinstance(exc, NativeReturnError):
                _reject(exc.status, exc.code)
            raise

    def _result_video(self, result, attempt):
        try:
            return video_return.verify_fixed_result(result, attempt, self.unified.read_result_video_bytes)
        except video_return.VideoReturnError as exc:
            _reject(exc.status, exc.code)

    def _v1_get_result(self, handler, match):
        handler.guard()
        result = self.unified.get_result(match[1])
        if result is None:
            _reject(404, "RESULT_NOT_FOUND")
        query = _query_pairs(handler)
        if not query:
            return handler.send_json(200, result)
        views = {"original", "attachments", "preview", "editable-original", "exchange", "dieline", "returned-video"}
        if len(query) != 1 or query[0][0] != "view" or query[0][1] not in views:
            _reject(400, "RESULT_VIEW_UNKNOWN")
        view = query[0][1]
        attempt = self._attempt_or_404(result["attempt_id"])
        pack_ref = attempt["pack_ref"] or {}
        has_raster = pack_ref.get("flavor") == "design_task_pack" and self._has_returned_raster(result)
        native_link = "editable_original_ref" in (result.get("binding") or {})
        if (pack_ref.get("flavor") == "design_task_pack" and not has_raster
                and not native_link and "returnedVideo" not in result["raw"]):
            from backend.core.unified_store import result_digest_matches
            if not result_digest_matches(result):
                _reject(422, "RESULT_FIXED_DIGEST_MISMATCH")
        if view == "returned-video":
            ref, body = self._result_video(result, attempt)
            return handler.send_json(200, {"result_id": result["result_id"], "video": ref,
                                          "content_base64": base64.b64encode(body).decode("ascii")})
        if view == "attachments":
            video_role = {}
            if "returnedVideo" in result["raw"]:
                try:
                    ref, _ = self._result_video(result, attempt)
                except RequestError as exc:
                    video_role["returned_video"] = {"state": "UNREADABLE", "reason": exc.code}
                else:
                    video_role["returned_video"] = {"state": "AVAILABLE", "video": ref}
            preview = {"state": "NOT_REGISTERED"}
            editable = {"state": "NOT_REGISTERED"}
            exchange = {"state": "NOT_REGISTERED"}
            dieline_roles = {}
            if "dieline_ref" in (result.get("binding") or {}):
                try:
                    record = self._read_print(result, attempt, dieline=True)
                except RequestError as exc:
                    dieline_roles["dieline"] = {"state": "UNREADABLE", "reason": exc.code}
                else:
                    dieline_roles["dieline"] = {"state": "AVAILABLE", "asset": record,
                                                "editability_validation": "NOT_RUN"}
            if "print_export_ref" in (result.get("binding") or {}):
                try:
                    document = self._read_print(result, attempt)
                except RequestError as exc:
                    exchange = {"state": "UNREADABLE", "reason": exc.code}
                else:
                    exchange = {"state": "AVAILABLE", "asset": document, "pdf_x_validation": "NOT_RUN"}
            if native_link:
                try:
                    record, _ = self._result_native_original(result, attempt)
                except RequestError as exc:
                    editable = {"state": "UNREADABLE", "reason": exc.code}
                else:
                    editable = {"state": "AVAILABLE", "source": "REGISTERED_NATIVE_BYTES",
                                "asset": record, "host_validation": "NOT_RUN"}
            if has_raster:
                try:
                    record, _ = self._result_raster(result, attempt)
                except RequestError as exc:
                    preview = {"state": "UNREADABLE", "reason": exc.code}
                else:
                    preview = {"state": "AVAILABLE", "source": "VERIFIED_RETURNED_RASTER",
                               "asset": record}
            # Free-form artifact refs in a handoff do not register readable
            # bytes; an imported PNG or JPEG is not an editable project.
            return handler.send_json(200, {
                "result_id": result["result_id"],
                "roles": {"preview": preview,
                          "editable_original": editable,
                          "exchange": exchange, **dieline_roles, **video_role},
            })
        if view == "editable-original":
            if not native_link:
                _reject(404, "RESULT_EDITABLE_ORIGINAL_ABSENT")
            record, data = self._result_native_original(result, attempt)
            reply = {"role": "editable_original", "asset": record, "host_validation": "NOT_RUN"}
            if data is None:
                reply["content_state"] = "REQUIRES_FIXED_RESULT_STREAM"
            else:
                reply["content_base64"] = base64.b64encode(data).decode("ascii")
            return handler.send_json(200, reply)
        if view == "dieline":
            return handler.send_json(200, {"role": "dieline_template", "asset": self._read_print(result, attempt, dieline=True),
                                           "editability_validation": "NOT_RUN",
                                           "content_state": "REQUIRES_FIXED_RESULT_STREAM"})
        if view == "exchange":
            return handler.send_json(200, {"role": "print_export", "asset": self._read_print(result, attempt),
                                           "pdf_x_validation": "NOT_RUN",
                                           "content_state": "REQUIRES_FIXED_RESULT_STREAM"})
        if not has_raster:
            _reject(404, "RESULT_ORIGINAL_ABSENT" if view == "original" else "RESULT_PREVIEW_ABSENT")
        record, data = self._result_raster(result, attempt)
        return handler.send_json(200, {"asset": record, "content_base64": base64.b64encode(data).decode("ascii")})

    def _v1_verify_result(self, handler, match):
        handler.guard()
        result = self.unified.get_result(match[1])
        if result is None:
            _reject(404, "RESULT_NOT_FOUND")
        value = handler.body(fields={"axis"},
                             optional={"professional_verdict", "verifier_ref", "approval_ref",
                                       "statement", "video_range"},
                             limit=16384)
        if "video_range" in value and (value["axis"] != "professional" or
                                       value.get("professional_verdict") != "REQUEST_CHANGES"):
            _reject(422, "VIDEO_REVIEW_RANGE_REQUIRES_REVISION")
        axis = _require(value, "axis", "AXIS_REQUIRED")
        attempt = self.unified.get_attempt(result["attempt_id"])
        task = self.unified.get_task(result["task_id"])
        if axis == "technical":
            verification = self._record_technical(result, attempt, task)
            outcome = verification["outcome"]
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

    def _read_registered_review_media(self, result, attempt, *, check_raster=True, raster_required=False):
        """Recheck exact registered roles without changing historical decisions."""
        from backend.core.unified_store import result_digest_matches
        pack = attempt.get("pack_ref") or {}
        if pack.get("flavor") == "design_task_pack":
            if (check_raster and "returnedVideo" not in result["raw"]
                    and (self._has_returned_raster(result) or raster_required)):
                self._result_raster(result, attempt, digest_only=True)
            elif not result_digest_matches(result):
                _reject(422, "RESULT_FIXED_DIGEST_MISMATCH")
        if "editable_original_ref" in (result.get("binding") or {}):
            self._result_native_original(result, attempt)
        if "returnedVideo" in result["raw"]:
            self._result_video(result, attempt)
        if "print_export_ref" in (result.get("binding") or {}):
            self._read_print(result, attempt)
        if "dieline_ref" in (result.get("binding") or {}):
            self._read_print(result, attempt, dieline=True)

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
            locator = None
            if "video_range" in value:
                ref, _ = self._result_video(result, attempt)
                try:
                    locator = video_return.time_range(value["video_range"], ref)
                except video_return.VideoReturnError as exc:
                    _reject(exc.status, exc.code)
            try:
                review = self.unified.request_current_result_revision(result=result, detail=statement.strip(),
                                                                      video_range=locator)
            except StoreError as exc:
                _reject(409, str(exc).split(" ")[0])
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
        self._read_registered_review_media(result, attempt,
            raster_required=task["acceptance"].get("returned_asset_required", False))
        contract = self._contract_readiness(task, result, attempt)
        if contract is not None and not contract["ready"]:
            _reject(409, "HANDOFF_CONTRACT_INCOMPLETE")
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
        outcome, detail, evidence, checks, validity = self._technical_verification(result, attempt, task)
        contract = self._contract_readiness(task, result, attempt)
        if contract is not None:
            checks["handoff_contract"] = contract
            if any(role["state"] == "UNREADABLE" for role in contract["roles"]):
                outcome, detail, validity = "FAIL", "HANDOFF_CONTRACT_FIXED_MEDIA_UNREADABLE", "UNVERIFIABLE"
            elif outcome != "FAIL" and not contract["ready"]:
                outcome, detail, validity = "BLOCKED", "HANDOFF_CONTRACT_INCOMPLETE", "UNVERIFIABLE"
        return self.unified.record_verification(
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

    def _read_returned_asset(self, document, pack_ref, *, digest_only=False):
        asset = document.get("returnedAsset")
        if not isinstance(asset, dict) or not all(isinstance(asset.get(key), str) and asset[key]
                                                   for key in ("id", "version_id", "sha256")):
            _reject(422, "RETURNED_ASSET_REQUIRED")
        try:
            assets = ImageAssets(self.design_service)
            if digest_only:
                record = assets.verified_asset_digest(
                    pack_ref["design_project_id"], asset["id"], asset["version_id"])
                data = None
            else:
                record, data = assets.verified_asset(
                    pack_ref["design_project_id"], asset["id"], asset["version_id"])
        except (OSError, ValueError):
            _reject(422, "RETURNED_ASSET_UNREADABLE")
        if any(record[key] != asset[key] for key in ("version_id", "sha256")):
            _reject(422, "RETURNED_ASSET_VERSION_MISMATCH")
        return record, data

    @staticmethod
    def _has_returned_raster(result):
        return ("returnedAsset" in result["raw"]
                or any(row.get("checks", {}).get("returned_asset_matches_readback") is True
                       for row in result["verifications"]))

    def _result_raster(self, result, attempt, *, digest_only=False):
        """Read only the asset pinned by this exact persisted result."""
        from backend.core.unified_store import result_digest_matches
        pack_ref = attempt.get("pack_ref") or {}
        binding = result.get("binding") or {}
        raw = result["raw"]
        if (pack_ref.get("flavor") != "design_task_pack"
                or result["task_id"] != attempt["task_id"] or result["attempt_id"] != attempt["attempt_id"]
                or result["subject_fingerprint"] != attempt.get("binding_sha256")
                or binding.get("binding_sha256") != attempt.get("binding_sha256")
                or not result_digest_matches(result)):
            _reject(422, "RETURNED_ASSET_BINDING_INVALID")
        return self._read_returned_asset(raw, pack_ref, digest_only=digest_only)

    def _design_technical(self, result, attempt, task, pack_ref):
        from backend.core.unified_store import result_digest_matches
        if not result_digest_matches(result):
            raster = self._has_returned_raster(result)
            return ("FAIL", "RETURNED_ASSET_BINDING_INVALID" if raster else "RESULT_FIXED_DIGEST_MISMATCH",
                    [], {"fixed_result_digest_matches": False,
                         **({"returned_asset_matches_readback": False} if raster else {})}, "UNVERIFIABLE")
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
        if "returnedVideo" in result["raw"]:
            try:
                ref, _ = self._result_video(result, attempt)
            except RequestError as exc:
                checks["returned_video_bytes_verified"] = False
                return ("FAIL", exc.code, evidence, checks, "UNVERIFIABLE")
            checks["returned_video_bytes_verified"] = True
            checks["returned_video_container_inspection"] = ref["inspection"]
            evidence.append(ref["sha256"])
        elif self._has_returned_raster(result) or task["acceptance"].get("returned_asset_required"):
            try:
                self._result_raster(result, attempt, digest_only=True)
            except RequestError as exc:
                checks["returned_asset_matches_readback"] = False
                return ("FAIL", exc.code, evidence, checks, "UNVERIFIABLE")
            checks["returned_asset_matches_readback"] = True
            evidence.append(result["raw"]["returnedAsset"]["sha256"])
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
        has_print = "print_export_ref" in (result.get("binding") or {})
        if has_print:
            try:
                document = self._read_print(result, attempt)
            except RequestError as exc:
                checks["print_export_bytes_verified"] = False
                return ("FAIL", exc.code, evidence, checks, "UNVERIFIABLE")
            checks["print_export_bytes_verified"] = True
            checks["pdf_x_validation"] = "NOT_RUN"
            evidence.append(document["sha256"])
        if "editable_original_ref" in (result.get("binding") or {}):
            try:
                record, _ = self._result_native_original(result, attempt)
            except RequestError as exc:
                checks["editable_original_bytes_verified"] = False
                return ("FAIL", exc.code, evidence, checks, "UNVERIFIABLE")
            checks["editable_original_bytes_verified"] = True
            checks["editable_original_host_validation"] = "NOT_RUN"
            evidence.append(record["sha256"])
            return ("BLOCKED", "已核对登记时的原件字节；尚未做宿主打开与可编辑性验证。",
                    evidence, checks, "UNVERIFIABLE")
        if has_print:
            return ("BLOCKED", "已核对固定 PDF 印刷交付档字节；未做 PDF/X 合规与专业印刷验收。",
                    evidence, checks, "UNVERIFIABLE")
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
        if task["lifecycle"] in ("CANCELLED", "ARCHIVED"):
            return task["lifecycle"]
        support = self._current_completion_support(task)
        if (task["lifecycle"] == "COMPLETED"
                and (support["chain"].get("design_plan_validity") in ("SUPERSEDED", "STALE", "UNVERIFIABLE")
                     or any(support["chain"].get(key) == "UNVERIFIABLE" for key in (
                         "registered_media_validity", "returned_raster_validity",
                         "returned_video_validity", "fixed_result_validity")))):
            # The historical close happened. The live projection denies current
            # support instead of rewriting that event, even after a fresh check.
            return "COMPLETED"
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
