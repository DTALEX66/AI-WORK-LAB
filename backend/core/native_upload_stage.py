# SPDX-License-Identifier: MIT
"""Phase 4 bounded resumable staging. Staged bytes are never a result or approval."""
from __future__ import annotations

from contextlib import contextmanager
from datetime import datetime, timezone
import hashlib
import struct
import secrets
import re
import sqlite3
import time

from . import native_return_store as native

BLOCK = 1024 * 1024
LIMIT = 64 * BLOCK
TTL = 60 * 60
_SCHEMA = (
    """CREATE TABLE IF NOT EXISTS native_upload_stage (
        upload_id TEXT PRIMARY KEY, project_id TEXT NOT NULL, task_id TEXT NOT NULL,
        attempt_id TEXT NOT NULL UNIQUE, binding TEXT NOT NULL, format TEXT NOT NULL,
        length INTEGER NOT NULL, expected_sha256 TEXT NOT NULL,
        offset INTEGER NOT NULL, expires INTEGER NOT NULL, amend_result_id TEXT,
        CHECK(0 <= offset AND offset <= length), CHECK(format IN ('psd','xcf'))
    )""",
    """CREATE TABLE IF NOT EXISTS native_upload_seal (
        upload_id TEXT PRIMARY KEY REFERENCES native_upload_stage(upload_id) ON DELETE RESTRICT,
        artifact_id TEXT NOT NULL UNIQUE, data_origin TEXT NOT NULL, registered_at TEXT NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS native_upload_chunk (
        upload_id TEXT NOT NULL REFERENCES native_upload_stage(upload_id) ON DELETE CASCADE,
        start INTEGER NOT NULL, size INTEGER NOT NULL, digest TEXT NOT NULL, body BLOB NOT NULL,
        PRIMARY KEY(upload_id, start), CHECK(size BETWEEN 1 AND 1048576),
        CHECK(length(body)=size)
    )""",
)


class _PrintTables:
    """Reuse transport against independent, compile-time print-role tables."""
    def __init__(self, conn, *, dieline=False):
        self.conn = conn
        self.prefix = "dieline_upload_" if dieline else "print_upload_"

    def execute(self, sql, parameters=()):
        return self.conn.execute(sql.replace("native_upload_", self.prefix)
                                 .replace("('psd','xcf')", "('pdf')"), parameters)

    def commit(self):
        return self.conn.commit()


def _table_exists(conn, name):
    return conn.execute("SELECT 1 FROM sqlite_master WHERE name=? AND type='table'", (name,)).fetchone()


def _purge_expired_unsealed(conn, now):
    """Reclaim abandoned chunks across every role within the shared write transaction.

    Sealed registrations are immutable; their staging TTL is not a retention
    policy. One role being used must not leave another role holding expired
    chunks outside the shared quota forever.
    """
    underlying = conn.conn if isinstance(conn, _PrintTables) else conn
    for prefix in ("native", "print", "dieline"):
        if _table_exists(underlying, prefix + "_upload_stage"):
            underlying.execute(
                f"DELETE FROM {prefix}_upload_stage WHERE expires < ? AND NOT EXISTS "
                f"(SELECT 1 FROM {prefix}_upload_seal q WHERE q.upload_id={prefix}_upload_stage.upload_id)",
                (now,))


def _unsealed_reserved(conn):
    underlying = conn.conn if isinstance(conn, _PrintTables) else conn
    total = 0
    for prefix in ("native", "print", "dieline"):
        if _table_exists(underlying, prefix + "_upload_stage"):
            # Prefix is from a fixed tuple, not a caller input.
            total += underlying.execute(f"SELECT COALESCE(SUM(length),0) FROM {prefix}_upload_stage s "
                f"WHERE expires >= ? AND NOT EXISTS (SELECT 1 FROM {prefix}_upload_seal q WHERE q.upload_id=s.upload_id)",
                (int(time.time()),)).fetchone()[0]
    return total


class UploadStage:
    def __init__(self, unified, *, print_export=False, dieline=False):
        self.native = native.NativeReturnStore(unified)
        self.print_export = print_export
        self.dieline = dieline

    def _tables(self, conn):
        return _PrintTables(conn, dieline=self.dieline) if self.print_export or self.dieline else conn

    @contextmanager
    def _tx(self):
        with self.native._connect(write=True) as database:
            conn = self._tables(database)
            conn.execute("BEGIN IMMEDIATE")
            for statement in _SCHEMA:
                conn.execute(statement)
            if not any(field["name"] == "amend_result_id"
                       for field in conn.execute("PRAGMA table_info(native_upload_stage)")):
                conn.execute("ALTER TABLE native_upload_stage ADD COLUMN amend_result_id TEXT")
            yield conn
            conn.commit()

    @staticmethod
    def _base_id(row):
        return row["amend_result_id"] if "amend_result_id" in row.keys() else None

    def _attempt(self, conn, scope, *, active=True, base_result_id=None):
        row, _ = native._scope(conn, scope["project_id"], scope["task_id"],
                               scope["attempt_id"], scope["binding_sha256"])
        if active and (row["lifecycle"] != "ACTIVE"
                       or row["current_attempt_id"] != scope["attempt_id"]
                       or row["execution_state"] != ("RESULT_RECEIVED" if base_result_id else "HANDOFF_DECLARED")):
            raise native.NativeReturnError(409, "UPLOAD_STAGE_ATTEMPT_NOT_OPEN")
        if active and base_result_id:
            native.amendment_base(conn, scope["attempt_id"], base_result_id, scope["binding_sha256"])
        if active and not (self.print_export or self.dieline) and native._has_table(conn) and conn.execute(
                "SELECT 1 FROM manual_native_returns WHERE attempt_id=?", (scope["attempt_id"],)
        ).fetchone():
            raise native.NativeReturnError(409, "NATIVE_RETURN_SLOT_OCCUPIED")

    @staticmethod
    def _session(conn, scope, upload_id, *, allow_expired=False):
        row = conn.execute("SELECT * FROM native_upload_stage WHERE upload_id=? AND project_id=? "
                           "AND task_id=? AND attempt_id=? AND binding=?",
                           (upload_id, scope["project_id"], scope["task_id"], scope["attempt_id"],
                            scope["binding_sha256"])).fetchone()
        if row is None:
            raise native.NativeReturnError(404, "UPLOAD_STAGE_NOT_FOUND")
        if not allow_expired and row["expires"] < int(time.time()):
            raise native.NativeReturnError(410, "UPLOAD_STAGE_EXPIRED")
        return row

    @staticmethod
    def _receipt(row):
        return {"state": "STAGED_ONLY", "upload_id": row["upload_id"], "format": row["format"],
                "size": row["length"], "expected_sha256": row["expected_sha256"],
                "next_offset": row["offset"], "block_bytes": BLOCK, "expires_at": row["expires"],
                "amend_result_id": UploadStage._base_id(row)}

    def create(self, scope, *, fmt, size, digest, base_result_id=None):
        pdf_role = self.print_export or self.dieline
        allowed = ("pdf",) if pdf_role else native.NATIVE_RETURN_FORMATS
        if not isinstance(fmt, str) or fmt not in allowed:
            raise native.NativeReturnError(415, "NATIVE_RETURN_FORMAT_UNSUPPORTED")
        if pdf_role and base_result_id is not None:
            raise native.NativeReturnError(422, "PRINT_EXPORT_INITIAL_RETURN_ONLY")
        minimum = 63 if pdf_role else native.MAX_NATIVE_RETURN_BYTES
        if type(size) is not int or not minimum < size <= LIMIT:
            raise native.NativeReturnError(422, "UPLOAD_STAGE_SIZE_INVALID")
        if not native._matches(native._SHA, digest):
            raise native.NativeReturnError(422, "UPLOAD_STAGE_DIGEST_INVALID")
        if base_result_id is not None and not native._matches(native._ID, base_result_id):
            raise native.NativeReturnError(422, "NATIVE_RETURN_AMENDMENT_BASE_INVALID")
        with self._tx() as conn:
            self._attempt(conn, scope, base_result_id=base_result_id)
            now = int(time.time())
            _purge_expired_unsealed(conn, now)
            row = conn.execute("SELECT * FROM native_upload_stage WHERE attempt_id=?",
                               (scope["attempt_id"],)).fetchone()
            if row:
                if (row["format"], row["length"], row["expected_sha256"], self._base_id(row)) != (fmt, size, digest, base_result_id):
                    raise native.NativeReturnError(409, "UPLOAD_STAGE_ALREADY_OPEN")
                return self._receipt(row), False
            reserved = _unsealed_reserved(conn)
            if reserved + size > LIMIT:
                raise native.NativeReturnError(409, "UPLOAD_STAGE_QUOTA")
            upload_id = secrets.token_hex(16)
            conn.execute("INSERT INTO native_upload_stage(upload_id,project_id,task_id,attempt_id,binding,"
                         "format,length,expected_sha256,offset,expires,amend_result_id) VALUES (?,?,?,?,?,?,?,?,0,?,?)",
                         (upload_id, scope["project_id"], scope["task_id"], scope["attempt_id"],
                          scope["binding_sha256"], fmt, size, digest, now + TTL, base_result_id))
            return self._receipt(self._session(conn, scope, upload_id)), True

    def status(self, scope, upload_id):
        with self.native._connect(write=False) as database:
            conn = self._tables(database)
            exists = conn.execute("SELECT 1 FROM sqlite_master WHERE name='native_upload_stage' "
                                  "AND type='table'").fetchone()
            if not exists:
                raise native.NativeReturnError(404, "UPLOAD_STAGE_NOT_FOUND")
            conn.execute("BEGIN")
            row = self._session(conn, scope, upload_id)
            self._attempt(conn, scope, base_result_id=self._base_id(row))
            return self._receipt(row)

    def append(self, scope, upload_id, offset, body):
        if type(offset) is not int or offset < 0 or offset % BLOCK or not isinstance(body, bytes):
            raise native.NativeReturnError(400, "UPLOAD_STAGE_OFFSET_INVALID")
        with self._tx() as conn:
            row = self._session(conn, scope, upload_id)
            self._attempt(conn, scope, base_result_id=self._base_id(row))
            if conn.execute("SELECT 1 FROM native_upload_seal WHERE upload_id=?", (upload_id,)).fetchone():
                raise native.NativeReturnError(409, "UPLOAD_STAGE_ALREADY_SEALED")
            end = offset + len(body)
            if offset >= row["length"] or len(body) != min(BLOCK, row["length"] - offset):
                raise native.NativeReturnError(422, "UPLOAD_STAGE_BLOCK_LENGTH_INVALID")
            digest = hashlib.sha256(body).hexdigest()
            if offset < row["offset"]:
                prior = conn.execute("SELECT size,digest,body FROM native_upload_chunk "
                                     "WHERE upload_id=? AND start=?", (upload_id, offset)).fetchone()
                if not prior or (prior["size"], prior["digest"], prior["body"]) != (len(body), digest, body):
                    raise native.NativeReturnError(409, "UPLOAD_STAGE_BLOCK_DIFFERS")
                return self._receipt(row)
            if offset != row["offset"]:
                raise native.NativeReturnError(409, "UPLOAD_STAGE_OFFSET_CONFLICT")
            conn.execute("INSERT INTO native_upload_chunk VALUES (?,?,?,?,?)",
                         (upload_id, offset, len(body), digest, body))
            conn.execute("UPDATE native_upload_stage SET offset=? WHERE upload_id=?", (end, upload_id))
            return self._receipt(self._session(conn, scope, upload_id))

    def cancel(self, scope, upload_id):
        with self._tx() as conn:
            self._attempt(conn, scope, active=False)
            self._session(conn, scope, upload_id, allow_expired=True)
            if conn.execute("SELECT 1 FROM native_upload_seal WHERE upload_id=?", (upload_id,)).fetchone():
                raise native.NativeReturnError(409, "UPLOAD_STAGE_ALREADY_SEALED")
            conn.execute("DELETE FROM native_upload_stage WHERE upload_id=?", (upload_id,))
        return {"state": "STAGING_CANCELLED"}

    def seal(self, scope, upload_id):
        """Mark one complete immutable registration; never link a result."""
        with self._tx() as conn:
            row = self._session(conn, scope, upload_id, allow_expired=True)
            prior = conn.execute("SELECT * FROM native_upload_seal WHERE upload_id=?", (upload_id,)).fetchone()
            if prior:
                self._attempt(conn, scope, active=False)
                _verify(conn, row)
                return _record(row, prior), False
            self._attempt(conn, scope, base_result_id=self._base_id(row))
            if row["expires"] < int(time.time()):
                raise native.NativeReturnError(410, "UPLOAD_STAGE_EXPIRED")
            if row["offset"] != row["length"]:
                raise native.NativeReturnError(409, "UPLOAD_STAGE_INCOMPLETE")
            _verify(conn, row)
            _, origin = native._scope(conn, scope["project_id"], scope["task_id"],
                                      scope["attempt_id"], scope["binding_sha256"])
            kind = "dieline-return-" if self.dieline else "print-return-" if self.print_export else "native-return-"
            artifact_id = kind + secrets.token_hex(16)
            conn.execute("INSERT INTO native_upload_seal VALUES (?,?,?,?)",
                         (upload_id, artifact_id, origin, datetime.now(timezone.utc).isoformat()))
            sealed = conn.execute("SELECT * FROM native_upload_seal WHERE upload_id=?", (upload_id,)).fetchone()
            return _record(row, sealed), True


def _sealed_table(conn):
    return conn.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='native_upload_seal'").fetchone()


def has_registered(conn, attempt_id):
    return bool(_sealed_table(conn) and conn.execute(
        "SELECT 1 FROM native_upload_seal q JOIN native_upload_stage s USING(upload_id) WHERE s.attempt_id=?",
        (attempt_id,)).fetchone())


def _blocks(conn, row):
    position = 0
    for chunk in conn.execute("SELECT start,size,digest,body FROM native_upload_chunk "
                              "WHERE upload_id=? ORDER BY start", (row["upload_id"],)):
        data = chunk["body"]
        if (chunk["start"] != position or not isinstance(data, bytes)
                or len(data) != chunk["size"] or len(data) != min(BLOCK, row["length"] - position)
                or hashlib.sha256(data).hexdigest() != chunk["digest"]):
            raise native.NativeReturnError(409, "NATIVE_RETURN_BYTES_UNVERIFIED")
        position += len(data)
        yield data
    if position != row["length"]:
        raise native.NativeReturnError(409, "NATIVE_RETURN_BYTES_UNVERIFIED")


def _read_range(conn, row, start, size):
    if start < 0 or size < 1 or start + size > row["length"]:
        return b""
    offset = start - start % BLOCK
    output = bytearray()
    while start + size > offset:
        item = conn.execute("SELECT body FROM native_upload_chunk WHERE upload_id=? AND start=?",
                            (row["upload_id"], offset)).fetchone()
        if item is None:
            return b""
        output.extend(item["body"][max(start - offset, 0):start + size - offset])
        offset += BLOCK
    return bytes(output)


def _header(conn, row):
    def read(offset, size):
        return _read_range(conn, row, offset, size)
    if row["format"] == "pdf":
        # Restricted framing check only. Never traverse, inflate or execute PDF
        # objects. ISO 32000 file structure: PDF header and final startxref/EOF.
        if not re.match(rb"%PDF-(?:1[.][0-7]|2[.]0)[\r\n]", read(0, 16)):
            return False
        tail_size = min(row["length"], 4096)
        tail = read(row["length"] - tail_size, tail_size)
        match = re.search(rb"(?:^|[\r\n])startxref[\t ]*[\r\n]+([0-9]{1,9})[\t ]*[\r\n]+%%EOF[ \t\r\n]*\Z", tail)
        if not match:
            return False
        offset = int(match[1])
        fragment = read(offset, 32)
        return 8 <= offset < row["length"] - len(tail[match.start():]) and bool(
            re.match(rb"(?:xref[\t \r\n]|[0-9]{1,10}[ \t]+[0-9]{1,10}[ \t]+obj(?:[ \t\r\n<]))", fragment))
    if row["format"] == "xcf":
        return native._has_xcf_tag(read(0, 15))
    if row["format"] != "psd":
        return False
    prefix = read(0, 26)
    if len(prefix) != 26:
        return False
    signature, version, reserved, channels, height, width, depth, mode = struct.unpack(">4sH6sHIIHH", prefix)
    if (signature != b"8BPS" or version != 1 or reserved != bytes(6)
            or not 1 <= channels <= 56 or not 1 <= height <= 30000 or not 1 <= width <= 30000
            or depth not in (1, 8, 16, 32) or mode not in (0, 1, 2, 3, 4, 7, 8, 9)):
        return False
    offset = 26
    for section in range(3):
        chunk = read(offset, 4)
        if len(chunk) != 4:
            return False
        size = struct.unpack(">I", chunk)[0]
        if section == 0 and ((mode == 2 and size != 768) or (mode not in (2, 8) and size != 0)):
            return False
        offset += 4 + size
    compression = read(offset, 2)
    if len(compression) != 2 or offset + 2 >= row["length"]:
        return False
    code = struct.unpack(">H", compression)[0]
    if code == 0:
        return row["length"] - offset - 2 == channels * height * ((width * depth + 7) // 8)
    return code in (1, 2, 3)


def _verify(conn, row):
    minimum = 63 if row["format"] == "pdf" else native.MAX_NATIVE_RETURN_BYTES
    if not minimum < row["length"] <= LIMIT or not _header(conn, row):
        raise native.NativeReturnError(409, "NATIVE_RETURN_BYTES_UNVERIFIED")
    digest = hashlib.sha256()
    for data in _blocks(conn, row):
        digest.update(data)
    if "sha256:" + digest.hexdigest() != row["expected_sha256"]:
        raise native.NativeReturnError(422, "NATIVE_RETURN_DIGEST_MISMATCH")


def _record(row, seal):
    return {"id": seal["artifact_id"], "project_id": row["project_id"], "task_id": row["task_id"],
            "attempt_id": row["attempt_id"], "binding_sha256": row["binding"], "format": row["format"],
            "role": ("dieline_template" if seal["artifact_id"].startswith("dieline-return-") else "print_export")
                    if row["format"] == "pdf" else native.NATIVE_RETURN_ROLE,
            "sha256": row["expected_sha256"],
            "byte_size": row["length"], "original_validation": native.NATIVE_RETURN_VALIDATION,
            "data_origin": seal["data_origin"], "registered_at": seal["registered_at"],
            "transport": "FIXED_BINARY_STREAM",
            **({"amend_result_id": UploadStage._base_id(row)} if UploadStage._base_id(row) else {})}


def registered_in_tx(conn, *, project_id, task_id, attempt_id, binding_sha256, artifact_id, sha256, origin):
    if not _sealed_table(conn):
        return None
    seal = conn.execute("SELECT * FROM native_upload_seal WHERE artifact_id=?", (artifact_id,)).fetchone()
    if not seal:
        return None
    row = UploadStage._session(conn, {"project_id": project_id, "task_id": task_id, "attempt_id": attempt_id,
        "binding_sha256": binding_sha256}, seal["upload_id"], allow_expired=True)
    if row["expected_sha256"] != sha256 or seal["data_origin"] != origin:
        raise native.NativeReturnError(422, "NATIVE_RETURN_DIGEST_MISMATCH")
    _verify(conn, row)
    return _record(row, seal), _blocks(conn, row)

def read_print_in_tx(conn, *, project_id, task_id, attempt_id, binding_sha256,
                     artifact_id, sha256, require_current=False, dieline=False):
    native._check_scope(project_id, task_id, attempt_id, binding_sha256)
    pattern = re.compile(r"dieline-return-[0-9a-f]{32}" if dieline else r"print-return-[0-9a-f]{32}")
    if not native._matches(pattern, artifact_id) or not native._matches(native._SHA, sha256):
        raise native.NativeReturnError(400, "PRINT_EXPORT_REF_INVALID")
    row, origin = native._scope(conn, project_id, task_id, attempt_id, binding_sha256)
    if require_current and (row["current_attempt_id"] != attempt_id or row["lifecycle"] != "ACTIVE"
                            or row["execution_state"] != "HANDOFF_DECLARED"):
        raise native.NativeReturnError(409, "PRINT_EXPORT_ATTEMPT_NOT_OPEN")
    record = registered_in_tx(_PrintTables(conn, dieline=dieline), project_id=project_id, task_id=task_id, attempt_id=attempt_id,
                              binding_sha256=binding_sha256, artifact_id=artifact_id, sha256=sha256, origin=origin)
    if record is None:
        raise native.NativeReturnError(404, "PRINT_EXPORT_NOT_FOUND")
    if record[0]["format"] != "pdf" or record[0]["role"] != ("dieline_template" if dieline else "print_export"):
        raise native.NativeReturnError(409, "PRINT_EXPORT_ROLE_INVALID")
    return record


@contextmanager
def open_print_stream(unified, **scope):
    with native.NativeReturnStore(unified)._connect(write=False) as conn:
        conn.execute("BEGIN")
        yield read_print_in_tx(conn, **scope)
