# SPDX-License-Identifier: MIT
"""Opaque, attempt-bound registration for one manually returned XCF or PSD.

A recognized header and exact stored bytes are not host, content, rights, or
professional validation. This module has no pathname or URL from the sender.
The BLOB and receipt share one SQLite commit. The result itself is separate:
registration never links a result, advances an attempt, or opens the bytes.
"""
from __future__ import annotations

from contextlib import contextmanager
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import sqlite3
import struct
import uuid

from . import binding as binding_rules, origins


MAX_NATIVE_RETURN_BYTES = 8 * 1024 * 1024
NATIVE_RETURN_ROLE = "editable_original"
NATIVE_RETURN_FORMATS = {"xcf": "NATIVE_RETURN_XCF_HEADER_REQUIRED",
                         "psd": "NATIVE_RETURN_PSD_HEADER_REQUIRED"}
NATIVE_RETURN_VALIDATION = "HEADER_RECOGNIZED_BYTES_VERIFIED"
_ID = re.compile(r"[0-9a-f]{32}")
_ARTIFACT = re.compile(r"native-return-[0-9a-f]{32}")
_BINDING = re.compile(r"[0-9a-f]{64}")
_SHA = re.compile(r"sha256:[0-9a-f]{64}")
_PLAN = re.compile(r"aplan-[0-9a-f]{32}")
# GIMP's identification tag only, not an interpretation of the image header
# or body. "file" is the historical GIMP v0 tag; v100+ is not this intake's
# GIMP format family. A tag alone without any remaining bytes is refused.
_XCF_TAG = re.compile(rb"gimp xcf (?:file|v0[0-9][0-9])\x00")

_SCHEMA = """
CREATE TABLE IF NOT EXISTS manual_native_returns (
    artifact_id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(project_id),
    task_id TEXT NOT NULL REFERENCES tasks(task_id),
    attempt_id TEXT NOT NULL REFERENCES attempts(attempt_id),
    binding_sha256 TEXT NOT NULL CHECK(length(binding_sha256) = 64),
    role TEXT NOT NULL CHECK(role = 'editable_original'),
    file_format TEXT NOT NULL CHECK(file_format IN ('xcf', 'psd')),
    sha256 TEXT NOT NULL CHECK(length(sha256) = 71),
    byte_size INTEGER NOT NULL CHECK(byte_size BETWEEN 15 AND 8388608),
    body BLOB NOT NULL CHECK(typeof(body) = 'blob' AND length(body) = byte_size),
    data_origin TEXT NOT NULL CHECK(data_origin IN ('live', 'demo', 'test')),
    registered_at TEXT NOT NULL,
    UNIQUE(attempt_id, role)
)
"""


class NativeReturnError(ValueError):
    def __init__(self, status: int, code: str):
        super().__init__(code)
        self.status, self.code = status, code


def _matches(pattern, value) -> bool:
    return isinstance(value, str) and pattern.fullmatch(value) is not None


def _digest(data: bytes) -> str:
    return "sha256:" + hashlib.sha256(data).hexdigest()


def _check_scope(project_id, task_id, attempt_id, binding_sha256) -> None:
    if not (all(_matches(_ID, v) for v in (project_id, task_id, attempt_id))
            and _matches(_BINDING, binding_sha256)):
        raise NativeReturnError(400, "NATIVE_RETURN_REF_INVALID")


def _has_xcf_tag(data: bytes) -> bool:
    return len(data) > 14 and _XCF_TAG.fullmatch(data[:14]) is not None and data[9:13] != b"v000"


def _has_psd_envelope(data: bytes) -> bool:
    # Adobe PSD v1 only. Read the fixed header and top-level section boundaries;
    # never interpret image resources, layers, or compressed bytes.
    if len(data) < 41:
        return False
    signature, version, reserved, channels, height, width, depth, mode = struct.unpack_from(
        ">4sH6sHIIHH", data)
    if (signature != b"8BPS" or version != 1 or reserved != bytes(6)
            or not 1 <= channels <= 56 or not 1 <= height <= 30000 or not 1 <= width <= 30000
            or depth not in (1, 8, 16, 32) or mode not in (0, 1, 2, 3, 4, 7, 8, 9)):
        return False
    offset = 26
    for section in range(3):
        if offset + 4 > len(data):
            return False
        length = struct.unpack_from(">I", data, offset)[0]
        if section == 0 and ((mode == 2 and length != 768)
                             or (mode not in (2, 8) and length != 0)):
            return False
        offset += 4 + length
    if offset + 2 >= len(data):
        return False
    compression = struct.unpack_from(">H", data, offset)[0]
    remaining = len(data) - offset - 2
    if compression == 0:
        return remaining == channels * height * ((width * depth + 7) // 8)
    return compression in (1, 2, 3)


def _recognized(file_format: str, data: bytes) -> bool:
    if file_format == "xcf":
        return _has_xcf_tag(data)
    return file_format == "psd" and _has_psd_envelope(data)


def _allow_psd(conn) -> None:
    """Preserve the original XCF slots/id/bytes in the same transaction."""
    schema = conn.execute(
        "SELECT sql FROM sqlite_master WHERE type='table' AND name='manual_native_returns'"
    ).fetchone()
    if schema is None:
        conn.execute(_SCHEMA)
        return
    sql = schema["sql"]
    if "CHECK(file_format IN ('xcf', 'psd'))" in sql:
        return
    if "CHECK(file_format = 'xcf')" not in sql:
        raise NativeReturnError(503, "NATIVE_RETURN_STORE_UNAVAILABLE")
    # No FK references the native slot table: result refs remain exact id+digest.
    # Specify every column instead of relying on the legacy table's physical order.
    columns = ("artifact_id,project_id,task_id,attempt_id,binding_sha256,role,file_format,"
               "sha256,byte_size,body,data_origin,registered_at")
    conn.execute("ALTER TABLE manual_native_returns RENAME TO legacy_manual_native_returns")
    conn.execute(_SCHEMA)
    conn.execute(f"INSERT INTO manual_native_returns({columns}) "
                 f"SELECT {columns} FROM legacy_manual_native_returns")
    conn.execute("DROP TABLE legacy_manual_native_returns")


def _object(value) -> dict:
    try:
        obj = json.loads(value) if value is not None else None
    except (TypeError, ValueError, RecursionError):
        obj = None
    return obj if isinstance(obj, dict) else {}


def _has_table(conn) -> bool:
    return conn.execute(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='manual_native_returns'"
    ).fetchone() is not None


def _scope(conn, project_id, task_id, attempt_id, binding_sha256):
    row = conn.execute(
        "SELECT a.execution_mode,a.execution_state,a.pack_plan_id,a.pack_ref,a.binding_sha256,"
        "a.handoff,a.data_origin AS attempt_origin,t.kind AS task_kind,t.lifecycle,"
        "t.current_attempt_id,t.data_origin AS task_origin,p.source,p.root_path,"
        "p.data_origin AS project_origin FROM attempts a JOIN tasks t ON a.task_id=t.task_id "
        "JOIN projects p ON t.project_id=p.project_id "
        "WHERE a.attempt_id=? AND t.task_id=? AND p.project_id=?",
        (attempt_id, task_id, project_id),
    ).fetchone()
    if row is None:
        raise NativeReturnError(404, "NATIVE_RETURN_NOT_FOUND")

    pack = _object(row["pack_ref"])
    binding = pack.get("binding")
    plan_revision = pack.get("plan_revision")
    if not (row["task_kind"] == "design" and row["source"] == "design"
            and row["execution_mode"] == "MANUAL_COPY" and row["pack_plan_id"] is None
            and pack.get("flavor") == "design_task_pack"
            and row["binding_sha256"] == binding_sha256 == pack.get("binding_sha256")
            and _matches(_ID, row["root_path"]) and pack.get("design_project_id") == row["root_path"]
            and _matches(_PLAN, pack.get("plan_id"))
            and type(plan_revision) is int and plan_revision > 0
            and isinstance(binding, dict)
            and binding.get("flavor") == "design_task_pack"
            and binding.get("projectId") == project_id and binding.get("taskId") == task_id
            and binding.get("attemptId") == attempt_id and binding.get("designProjectId") == row["root_path"]
            and binding.get("planId") == pack["plan_id"] and binding.get("planRevision") == plan_revision):
        raise NativeReturnError(409, "NATIVE_RETURN_SCOPE_MISMATCH")
    try:
        valid_binding = binding_rules.canonical_digest(binding) == binding_sha256
        origin = origins.combine(row["project_origin"], row["task_origin"], row["attempt_origin"])
    except (TypeError, ValueError, RecursionError):
        raise NativeReturnError(409, "NATIVE_RETURN_SCOPE_MISMATCH") from None
    if not valid_binding:
        raise NativeReturnError(409, "NATIVE_RETURN_SCOPE_MISMATCH")
    return row, origin


def amendment_base(conn, attempt_id, result_id, binding_sha256):
    """Pin the only eligible base, shared by staged upload and final link."""
    row = conn.execute(
        "SELECT * FROM results WHERE attempt_id=? ORDER BY rowid DESC LIMIT 1",
        (attempt_id,),
    ).fetchone()
    if row is None or row["result_id"] != result_id:
        raise NativeReturnError(409, "NATIVE_RETURN_AMENDMENT_BASE_STALE")
    binding, raw = _object(row["binding"]), _object(row["raw"])
    # The original supplement flow is for image/design outputs. A video result owns
    # a separate immutable BLOB not carried by this registration.
    # Refuse during staging, not just on final attachment after that slot is occupied.
    if "returnedVideo" in raw:
        raise NativeReturnError(409, "VIDEO_RESULT_NATIVE_AMENDMENT_UNSUPPORTED")
    if ("editable_original_ref" in binding or "returnedEditableOriginal" in raw
            or "amendsResultId" in raw):
        raise NativeReturnError(409, "NATIVE_RETURN_AMENDMENT_NOT_MISSING")
    if (binding.get("binding_sha256") != binding_sha256
            or row["subject_fingerprint"] != binding_sha256
            or not raw or binding_rules.canonical_digest(raw) != row["content_sha256"]):
        raise NativeReturnError(409, "NATIVE_RETURN_AMENDMENT_BASE_UNVERIFIABLE")
    if any(_object(review["checks"]).get("revision_requested") is True for review in conn.execute(
            "SELECT checks FROM verifications WHERE result_id=? AND axis='professional'", (result_id,))):
        raise NativeReturnError(409, "NATIVE_RETURN_AMENDMENT_REVISION_REQUESTED")
    if "returnedVideo" in raw:
        raise NativeReturnError(409, "VIDEO_RESULT_NATIVE_AMENDMENT_UNSUPPORTED")
    return row


def _readback(row) -> tuple[dict, bytes]:
    body = row["body"]
    if not (isinstance(body, bytes) and row["role"] == NATIVE_RETURN_ROLE
            and len(body) == row["byte_size"] <= MAX_NATIVE_RETURN_BYTES
            and _recognized(row["file_format"], body) and _digest(body) == row["sha256"]):
        raise NativeReturnError(409, "NATIVE_RETURN_BYTES_UNVERIFIED")
    return {
        "id": row["artifact_id"], "project_id": row["project_id"], "task_id": row["task_id"],
        "attempt_id": row["attempt_id"], "binding_sha256": row["binding_sha256"],
        "role": row["role"], "format": row["file_format"], "sha256": row["sha256"],
        "byte_size": row["byte_size"], "original_validation": NATIVE_RETURN_VALIDATION,
        "data_origin": row["data_origin"], "registered_at": row["registered_at"],
    }, body


class NativeReturnStore:
    """Use an independent short connection to the service's existing database.

    Several older UnifiedStore writers commit on its shared connection. Never
    let their commit end this transaction, or hold our lock while calling back
    into those writers. The bridge should not call register from an already
    open write transaction. The attempt's owner/state are re-read here.
    """

    def __init__(self, unified):
        self._path = Path(unified.path)
        self._read_only = bool(unified.read_only)

    @contextmanager
    def _connect(self, write: bool):
        if (write and self._read_only) or str(self._path) == ":memory:":
            raise NativeReturnError(503, "NATIVE_RETURN_STORE_UNAVAILABLE")
        try:
            uri = self._path.absolute().as_uri() + ("?mode=rw" if write else "?mode=ro")
            conn = sqlite3.connect(uri, uri=True, timeout=5.0, isolation_level=None)
            with closing_connection(conn):
                conn.row_factory = sqlite3.Row
                conn.execute("PRAGMA foreign_keys=ON")
                if write:
                    conn.execute("PRAGMA synchronous=FULL")
                else:
                    conn.execute("PRAGMA query_only=ON")
                yield conn
        except (sqlite3.Error, OSError, ValueError) as exc:
            if isinstance(exc, NativeReturnError):
                raise
            raise NativeReturnError(503, "NATIVE_RETURN_STORE_UNAVAILABLE") from None

    def register(self, *, project_id: str, task_id: str, attempt_id: str, binding_sha256: str,
                 file_format: str, data: bytes, expected_sha256: str | None = None,
                 amend_result_id: str | None = None) -> tuple[dict, bool]:
        """Persist one immutable slot, or return its already-committed receipt."""
        _check_scope(project_id, task_id, attempt_id, binding_sha256)
        if not isinstance(file_format, str) or file_format not in NATIVE_RETURN_FORMATS:
            raise NativeReturnError(415, "NATIVE_RETURN_FORMAT_UNSUPPORTED")
        format_error = NATIVE_RETURN_FORMATS[file_format]
        if not isinstance(data, bytes):
            raise NativeReturnError(400, format_error)
        if len(data) > MAX_NATIVE_RETURN_BYTES:
            raise NativeReturnError(413, "NATIVE_RETURN_TOO_LARGE")
        if not _recognized(file_format, data):
            raise NativeReturnError(400, format_error)
        digest = _digest(data)
        if expected_sha256 is not None:
            if not _matches(_SHA, expected_sha256):
                raise NativeReturnError(400, "NATIVE_RETURN_REF_INVALID")
            if digest != expected_sha256:
                raise NativeReturnError(422, "NATIVE_RETURN_DIGEST_MISMATCH")

        with self._connect(write=True) as conn:
            conn.execute("BEGIN IMMEDIATE")
            row, origin = _scope(conn, project_id, task_id, attempt_id, binding_sha256)
            if amend_result_id is not None:
                if (not _matches(_ID, amend_result_id)
                        or row["execution_state"] != "RESULT_RECEIVED"
                        or row["lifecycle"] != "ACTIVE" or row["current_attempt_id"] != attempt_id):
                    raise NativeReturnError(409, "NATIVE_RETURN_AMENDMENT_STATE_CONFLICT")
                amendment_base(conn, attempt_id, amend_result_id, binding_sha256)
            from .native_upload_stage import has_registered
            if has_registered(conn, attempt_id):
                raise NativeReturnError(409, "NATIVE_RETURN_SLOT_OCCUPIED")
            has_table = _has_table(conn)
            existing = conn.execute(
                "SELECT * FROM manual_native_returns WHERE attempt_id=? AND role=?",
                (attempt_id, NATIVE_RETURN_ROLE),
            ).fetchone() if has_table else None
            if existing is not None:
                if (existing["project_id"], existing["task_id"], existing["binding_sha256"],
                        existing["data_origin"]) != (project_id, task_id, binding_sha256, origin):
                    raise NativeReturnError(409, "NATIVE_RETURN_SCOPE_MISMATCH")
                record, stored = _readback(existing)
                if record["format"] != file_format or record["sha256"] != digest or stored != data:
                    raise NativeReturnError(409, "NATIVE_RETURN_SLOT_OCCUPIED")
                conn.rollback()  # Exact replay: no mutation or updated timestamp.
                return record, False

            handoff = _object(row["handoff"])
            if (row["execution_state"] != ("RESULT_RECEIVED" if amend_result_id else "HANDOFF_DECLARED")
                    or row["lifecycle"] != "ACTIVE"
                    or row["current_attempt_id"] != attempt_id
                    or handoff.get("claim") not in ("copiedByUser", "userDeclaredHandoff")
                    or not isinstance(handoff.get("declared_at"), str) or not handoff["declared_at"]
                    or (amend_result_id is None and conn.execute(
                        "SELECT 1 FROM results WHERE attempt_id=? LIMIT 1", (attempt_id,)).fetchone())):
                raise NativeReturnError(409, "NATIVE_RETURN_STATE_CONFLICT")

            if file_format == "psd":
                _allow_psd(conn)
            elif not has_table:
                conn.execute(_SCHEMA)
            artifact_id = "native-return-" + uuid.uuid4().hex
            registered_at = datetime.now(timezone.utc).isoformat(timespec="microseconds")
            conn.execute(
                "INSERT INTO manual_native_returns(artifact_id,project_id,task_id,attempt_id,"
                "binding_sha256,role,file_format,sha256,byte_size,body,data_origin,registered_at)"
                " VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                (artifact_id, project_id, task_id, attempt_id, binding_sha256, NATIVE_RETURN_ROLE,
                 file_format, digest, len(data), data, origin, registered_at),
            )
            record, _ = _readback(conn.execute(
                "SELECT * FROM manual_native_returns WHERE artifact_id=?", (artifact_id,)
            ).fetchone())
            conn.commit()
            return record, True

    def read(self, **scope) -> tuple[dict, bytes]:
        """Read one exact existing receipt on a single read snapshot."""
        with self._connect(write=False) as conn:
            conn.execute("BEGIN")
            return self.read_in_transaction(conn, **scope)

    @contextmanager
    def open_verified_stream(self, **scope):
        with self._connect(write=False) as conn:
            conn.execute("BEGIN")
            record, data = self.read_in_transaction(conn, **scope, stream=True)
            yield record, (iter((data,)) if isinstance(data, bytes) else data)

    @staticmethod
    def read_in_transaction(conn, *, project_id: str, task_id: str, attempt_id: str,
                            binding_sha256: str, artifact_id: str, sha256: str,
                            require_current: bool = False,
                            current_state: str = "HANDOFF_DECLARED", stream: bool = False,
                            expected_amend_result_id: str | None = None,
                            verify_amendment_binding: bool = False):
        """Use the caller's SQL transaction for scope and opaque byte readback."""
        _check_scope(project_id, task_id, attempt_id, binding_sha256)
        if not (_matches(_ARTIFACT, artifact_id) and _matches(_SHA, sha256)):
            raise NativeReturnError(400, "NATIVE_RETURN_REF_INVALID")
        scope, origin = _scope(conn, project_id, task_id, attempt_id, binding_sha256)
        if require_current and (scope["current_attempt_id"] != attempt_id
                                or scope["lifecycle"] != "ACTIVE"
                                or scope["execution_state"] != current_state):
            raise NativeReturnError(409, "NATIVE_RETURN_STATE_CONFLICT")
        from .native_upload_stage import registered_in_tx
        registered = registered_in_tx(conn, project_id=project_id, task_id=task_id, attempt_id=attempt_id,
                                      binding_sha256=binding_sha256, artifact_id=artifact_id,
                                      sha256=sha256, origin=origin)
        if registered:
            record, blocks = registered
            if ((require_current or verify_amendment_binding)
                    and record.get("amend_result_id") != expected_amend_result_id):
                raise NativeReturnError(409, "NATIVE_RETURN_AMENDMENT_BASE_STALE")
            return record, (blocks if stream else None)
        if not _has_table(conn):
            raise NativeReturnError(404, "NATIVE_RETURN_NOT_FOUND")
        row = conn.execute(
            "SELECT * FROM manual_native_returns WHERE artifact_id=? AND project_id=? AND task_id=? "
            "AND attempt_id=? AND binding_sha256=? AND role=?",
            (artifact_id, project_id, task_id, attempt_id, binding_sha256, NATIVE_RETURN_ROLE),
        ).fetchone()
        if row is None:
            raise NativeReturnError(404, "NATIVE_RETURN_NOT_FOUND")
        if row["data_origin"] != origin:
            raise NativeReturnError(409, "NATIVE_RETURN_SCOPE_MISMATCH")
        if row["sha256"] != sha256:
            raise NativeReturnError(422, "NATIVE_RETURN_DIGEST_MISMATCH")
        return _readback(row)


@contextmanager
def closing_connection(conn):
    try:
        yield conn
    finally:
        # A failed authorization, BLOB readback, or commit must leave no
        # partially installed schema, receipt, or bytes.
        try:
            if conn.in_transaction:
                conn.rollback()
        finally:
            conn.close()
