# SPDX-License-Identifier: MIT
"""One temporary local annotation export. Worker never opens a business store or HTTP handler."""
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
import hashlib
import json
import tempfile
import threading
import time
import zipfile
import io

from backend.core import blender_adapter, freecad_adapter, inkscape_adapter

MAX_ARCHIVE_BYTES = 16 * 1024 * 1024
MAX_SOURCE_BYTES = 16 * 1024 * 1024
LIFETIME = 150.0


class ReviewJobError(ValueError):
    pass


@dataclass
class _ReviewJob:
    job_id: str
    pin: tuple
    spec: str
    deadline: float
    cancel: threading.Event = field(default_factory=threading.Event)
    state: str = "RUNNING"
    running: bool = True
    output: tuple[bytes, str] | None = None
    error: str | None = None
    timer: threading.Timer | None = None


def _compute(source, settings, workspace, freecad_lock, inkscape_lock, blender_lock, cancel):
    # The only captured data are immutable input bytes/settings, and an owned scratch root.
    document = json.loads(settings)
    if not freecad_lock.acquire(blocking=False):
        raise ReviewJobError("FREECAD_BUSY")
    try:
        if cancel.is_set():
            return None
        with tempfile.TemporaryDirectory(prefix="awl-local-cad-export-", dir=workspace) as tmp:
            directory = Path(tmp)
            if document.get("mesh_bridge"):
                if not blender_lock.acquire(blocking=False):
                    raise ReviewJobError("BLENDER_BUSY")
                try:
                    packed = build_step_mesh(source, document, directory, cancel)
                finally:
                    blender_lock.release()
                return _bounded_output(packed)
            original, manifest = freecad_adapter.export_review_views(
                source, workspace=directory, source_digest=document["source_sha256"],
                expected=document["box"], receipt_identity=document["identity"])
            if cancel.is_set():
                return None
            if not inkscape_lock.acquire(blocking=False):
                raise ReviewJobError("INKSCAPE_BUSY")
            try:
                with zipfile.ZipFile(io.BytesIO(original)) as archive:
                    svg = archive.read("orthographic-review.svg")
                annotated, note = inkscape_adapter.annotate_cad_review(
                    svg, manifest, document["callout"], workspace=directory)
                if cancel.is_set():
                    return None
                manifest["annotation"] = note
                data = freecad_adapter.review_package_zip(source, svg, manifest, annotated)
                return _bounded_output(data)
            finally:
                inkscape_lock.release()
    finally:
        freecad_lock.release()


def _bounded_output(data):
    if data is None:
        return None
    if len(data) > MAX_ARCHIVE_BYTES:
        raise ReviewJobError("CAD_BACKGROUND_ARCHIVE_LIMIT")
    return data, _digest(data)


def _digest(data):
    return "sha256:" + hashlib.sha256(data).hexdigest()


def build_step_mesh(source, document, workspace, cancel=None):
    """Same bounded board conversion for explicit synchronous and background paths; no stores."""
    expected = document["box"]
    source_sha = document["source_sha256"]
    step = freecad_adapter.export_step(source, workspace=workspace, source_digest=source_sha, expected=expected)
    if cancel and cancel.is_set():
        return None
    mesh = freecad_adapter.tessellate_verified_step(step, workspace=workspace, expected=expected)
    if cancel and cancel.is_set():
        return None
    blend, proof = blender_adapter.resize(None, {"kind": "step_board_mesh", "box": expected,
        "vertices_mm": mesh["vertices_mm"], "faces": mesh["faces"]}, workspace=workspace,
        max_bytes=document["blend_limit"])
    if cancel and cancel.is_set():
        return None
    manifest = {"format": "awl-cad-blender-mesh-package-v1", "purpose": "LOCAL_EDITABLE_MESH_ONLY",
                "binding": document["identity"], "source_sha256": source_sha, "step_sha256": _digest(step),
                "blend_sha256": _digest(blend), "source_host": {"name": "FreeCAD", "version": mesh["version"]},
                "target_host": {"name": "Blender", **proof}, "step_units": "mm", "blend_units": "m",
                "meters_per_step_millimeter": .001, "requested_tessellation_deflection_mm": .15,
                "authoritative_artifact": "original.FCStd",
                "loss": ["parametric_history", "analytic_surfaces", "engineering_tolerances"]}
    return freecad_adapter.step_blender_package(source, step, blend, manifest)


class LocalReviewJobs:
    """One bounded, process-owned job and no persisted output, with one-use retrieval."""

    def __init__(self, freecad_lock, inkscape_lock, blender_lock=None):
        self._freecad = freecad_lock
        self._inkscape = inkscape_lock
        self._blender = blender_lock
        self._lock = threading.Lock()
        self._closed = False
        self._active: _ReviewJob | None = None
        self._retired: dict[str, float] = {}

    def start(self, job_id, pin, source, settings, workspace):
        if len(source) > MAX_SOURCE_BYTES:
            raise ReviewJobError("CAD_BACKGROUND_SOURCE_LIMIT")
        spec = hashlib.sha256(settings).hexdigest()
        with self._lock:
            if self._closed:
                raise ReviewJobError("CAD_BACKGROUND_UNAVAILABLE")
            now = time.monotonic()
            self._retired = {key: expires for key, expires in self._retired.items() if expires > now}
            if job_id in self._retired:
                raise ReviewJobError("CAD_BACKGROUND_NOT_FOUND")
            old = self._active
            if old and old.job_id == job_id:
                if old.pin != pin or old.spec != spec:
                    raise ReviewJobError("CAD_BACKGROUND_NOT_FOUND")
                if time.monotonic() >= old.deadline:
                    raise ReviewJobError("CAD_BACKGROUND_NOT_FOUND")
                return self._status(old)
            if old and time.monotonic() >= old.deadline:
                old.cancel.set()
                old.output = None
                old.state = "EXPIRED"
            if old and (old.running or old.state == "READY"):
                raise ReviewJobError("CAD_BACKGROUND_BUSY")
            if old and old.deadline > now:
                if len(self._retired) >= 64:
                    raise ReviewJobError("CAD_BACKGROUND_BUSY")
                self._retired[old.job_id] = old.deadline
            if old and old.timer:
                old.timer.cancel()
            job = _ReviewJob(job_id, pin, spec, time.monotonic() + LIFETIME)
            self._active = job
            worker = threading.Thread(target=self._run, args=(job, source, settings, workspace),
                                      name="local-review-annotation")
            job.timer = threading.Timer(LIFETIME, self._expire, args=(job,))
            job.timer.daemon = True
            job.timer.start()
            worker.start()
            return self._status(job)

    def _run(self, job, source, settings, workspace):
        result = None
        error = None
        try:
            result = _compute(source, settings, workspace, self._freecad, self._inkscape, self._blender, job.cancel)
        except ReviewJobError as exc:
            error = str(exc)
        except (freecad_adapter.FreeCADRefused, inkscape_adapter.InkscapeRefused, blender_adapter.BlenderRefused):
            error = "CAD_BACKGROUND_HOST_REFUSED"
        except Exception:
            # No child arguments, paths, input text or exception traceback in job status.
            error = "CAD_BACKGROUND_BUILD_FAILED"
        finally:
            with self._lock:
                job.running = False
                if self._active is job and not self._closed and not job.cancel.is_set() and time.monotonic() < job.deadline:
                    job.output = result
                    job.state = "READY" if result else "FAILED"
                    job.error = error

    def _expire(self, job):
        with self._lock:
            if self._active is job:
                job.cancel.set()
                job.output = None
                job.state = "EXPIRED"

    @staticmethod
    def _status(job):
        return {"job_id": job.job_id, "state": job.state, **({"error_code": job.error} if job.error else {})}

    def lookup(self, job_id, result_id):
        with self._lock:
            job = self._active
            if (self._closed or not job or job.job_id != job_id or job.pin[3] != result_id
                    or time.monotonic() >= job.deadline):
                raise ReviewJobError("CAD_BACKGROUND_NOT_FOUND")
            return job.pin, self._status(job)

    def claim(self, job_id, pin):
        with self._lock:
            job = self._active
            if self._closed or not job or job.job_id != job_id or job.pin != pin or time.monotonic() >= job.deadline:
                raise ReviewJobError("CAD_BACKGROUND_NOT_FOUND")
            if job.state != "READY" or job.output is None:
                raise ReviewJobError("CAD_BACKGROUND_NOT_READY")
            return job.output

    def served(self, job_id, pin):
        with self._lock:
            job = self._active
            if job and job.job_id == job_id and job.pin == pin and job.state == "READY":
                job.output = None
                job.state = "SERVED"

    def discard(self, job_id, pin):
        with self._lock:
            job = self._active
            if job and job.job_id == job_id and job.pin == pin:
                job.cancel.set()
                job.output = None
                job.state = "DISCARDED"

    def close(self):
        # Clear cached bytes now. A running bounded host checks cancel before each stage and cleans its scratch.
        # Never kill shared hosts or run a worker against closing project stores.
        with self._lock:
            self._closed = True
            self._retired.clear()
            job = self._active
            if job:
                job.cancel.set()
                job.output = None
                if job.timer:
                    job.timer.cancel()
