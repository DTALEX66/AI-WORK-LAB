# SPDX-License-Identifier: MIT
"""Project-owned presentation data; never changes a result or a verification."""
from __future__ import annotations

import json
import re
import sqlite3

MAX_PLACEMENTS = 60
MAX_COORDINATE = 10000
MIN_ZOOM_BP = 200
MAX_ZOOM_BP = 20000
_MAX_REVISION = (2 ** 53) - 1
_ID = re.compile(r"[0-9a-f]{32}")
_HASH = re.compile(r"(?:sha256:)?[0-9a-f]{64}")
SCHEMA_VERSION = "aiwork/result-canvas-layout/v1"
SCHEMA = """
CREATE TABLE IF NOT EXISTS project_result_canvas (
    project_id TEXT PRIMARY KEY NOT NULL REFERENCES projects(project_id),
    revision INTEGER NOT NULL CHECK(revision > 0),
    document TEXT NOT NULL
);
"""


class CanvasLayoutError(ValueError):
    def __init__(self, status, code):
        super().__init__(code)
        self.status = status
        self.code = code


def _number(value, low, high):
    return type(value) is int and low <= value <= high


def _coordinates(value):
    return all(_number(value[k], -MAX_COORDINATE, MAX_COORDINATE) for k in ("x", "y"))


def _document(value, *, stored=False):
    def deny():
        raise CanvasLayoutError(409 if stored else 422,
                                "CANVAS_LAYOUT_UNREADABLE" if stored else "CANVAS_LAYOUT_INVALID")
    if not isinstance(value, dict) or set(value) != {"camera", "placements"}:
        deny()
    camera = value["camera"]
    if camera is not None and (not isinstance(camera, dict) or set(camera) != {"x", "y", "zoom_bp"}
                               or not _coordinates(camera)
                               or not _number(camera["zoom_bp"], MIN_ZOOM_BP, MAX_ZOOM_BP)):
        deny()
    tiles = value["placements"]
    if not isinstance(tiles, list) or len(tiles) > MAX_PLACEMENTS:
        deny()
    seen = set()
    for tile in tiles:
        if not isinstance(tile, dict) or set(tile) != {"result_id", "content_sha256", "x", "y"}:
            deny()
        rid, digest = tile["result_id"], tile["content_sha256"]
        if (not isinstance(rid, str) or not _ID.fullmatch(rid) or rid in seen
                or not isinstance(digest, str) or not _HASH.fullmatch(digest)
                or not _coordinates(tile)):
            deny()
        seen.add(rid)
    return value


def _project(store, project_id):
    project = store.get_project(project_id)
    if project is None:
        raise CanvasLayoutError(404, "CANVAS_PROJECT_NOT_FOUND")
    if project["source"] != "design":
        raise CanvasLayoutError(409, "CANVAS_DESIGN_PROJECT_REQUIRED")


def _stored(conn, project_id):
    if not conn.execute(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='project_result_canvas'"
    ).fetchone():
        # Old read-only SQLite databases are never migrated just by inspection.
        return 0, {"camera": None, "placements": []}
    row = conn.execute("SELECT revision, document FROM project_result_canvas WHERE project_id=?",
                       (project_id,)).fetchone()
    if row is None:
        return 0, {"camera": None, "placements": []}
    if not _number(row["revision"], 1, _MAX_REVISION):
        raise CanvasLayoutError(409, "CANVAS_LAYOUT_UNREADABLE")
    try:
        value = json.loads(row["document"])
    except (ValueError, TypeError, RecursionError):
        raise CanvasLayoutError(409, "CANVAS_LAYOUT_UNREADABLE") from None
    return row["revision"], _document(value, stored=True)


def _availability(conn, project_id, tiles):
    if not tiles:
        return []
    wanted = [tile["result_id"] for tile in tiles]
    params = ",".join("?" for _ in wanted)
    owned = dict(conn.execute(
        "SELECT r.result_id, r.content_sha256 FROM results r "
        "JOIN tasks t ON t.task_id=r.task_id "
        "JOIN attempts a ON a.attempt_id=r.attempt_id AND a.task_id=t.task_id "
        "WHERE t.project_id=? AND t.kind='design' AND r.result_id IN (" + params + ")",
        (project_id, *wanted),
    ).fetchall())
    return [
        {"result_id": tile["result_id"], "reason": "CANVAS_RESULT_VERSION_MISMATCH"
         if tile["result_id"] in owned else "CANVAS_RESULT_OUT_OF_PROJECT"}
        for tile in tiles if owned.get(tile["result_id"]) != tile["content_sha256"]
    ]


def _receipt(project_id, revision, document, unavailable):
    return {"schema_version": SCHEMA_VERSION, "project_id": project_id, "revision": revision,
            "layout": document, "unavailable_placements": unavailable}


def read(store, project_id):
    with store._tx, store.conn:
        store.conn.execute("BEGIN")
        _project(store, project_id)
        revision, document = _stored(store.conn, project_id)
        unavailable = _availability(store.conn, project_id, document["placements"])
    return _receipt(project_id, revision, document, unavailable)


def save(store, project_id, expected_revision, value):
    if not _number(expected_revision, 0, _MAX_REVISION - 1):
        raise CanvasLayoutError(422, "CANVAS_REVISION_INVALID")
    if store.read_only:
        raise CanvasLayoutError(409, "CANVAS_READ_ONLY")
    document = _document(value)
    try:
        with store._tx, store.conn:
            store.conn.execute("BEGIN IMMEDIATE")
            _project(store, project_id)
            revision, previous = _stored(store.conn, project_id)
            if revision != expected_revision:
                raise CanvasLayoutError(409, "CANVAS_REVISION_CONFLICT")
            unavailable = _availability(store.conn, project_id, document["placements"])
            if unavailable:
                reason = unavailable[0]["reason"]
                raise CanvasLayoutError(409 if reason == "CANVAS_RESULT_VERSION_MISMATCH" else 422, reason)
            if revision == 0 or previous != document:
                revision += 1
                store.conn.execute(
                    "INSERT INTO project_result_canvas(project_id, revision, document) VALUES(?,?,?) "
                    "ON CONFLICT(project_id) DO UPDATE SET revision=excluded.revision, document=excluded.document",
                    (project_id, revision, json.dumps(document, sort_keys=True, separators=(",", ":"))),
                )
    except sqlite3.OperationalError as exc:
        if getattr(exc, "sqlite_errorcode", 0) & 0xff in (sqlite3.SQLITE_BUSY, sqlite3.SQLITE_LOCKED):
            raise CanvasLayoutError(409, "CANVAS_WRITE_BUSY") from None
        raise
    return _receipt(project_id, revision, document, [])
