# SPDX-License-Identifier: MIT
"""Assistance stores historical knowledge pins, not unchecked current provenance."""
import json
import secrets
import sqlite3
from contextlib import closing

from design_lab import knowledge_library
from design_lab.service import ProjectService
from tests.legacy.design.test_assistance_plan import plan_body
from tests.legacy.design.test_knowledge_library import entry
from tests.unified.test_v17_process_restart import _boot, _stop


def _must(client, method, path, body=None, *, status=200):
    code, result = client.request(method, path, body)
    assert code == status, (code, result)
    return result


def _fixture(client):
    project = _must(client, "POST", "/api/v1/projects", {
        "name": "knowledge-pin-fixture", "source": "design", "data_origin": "test"}, status=201)
    path = f"/api/projects/{project['root_path']}/assistance-plans"
    foreign = _must(client, "POST", "/api/v1/projects", {
        "name": "other-project-fixture", "source": "design", "data_origin": "test"}, status=201)
    document = _must(client, "POST", "/api/knowledge-entries",
                     entry(title="Fixture knowledge V1"), status=201)["entry"]
    knowledge_path = "/api/knowledge-entries/" + document["knowledge_entry_id"]
    request = plan_body(objective="Fixture pin workflow", created_by="fixture",
                        references=[{"kind": "KNOWLEDGE", "id": document["knowledge_entry_id"]}])
    created = _must(client, "POST", path, request, status=201)["plan"]
    return path, path + "/" + created["plan_id"], foreign["root_path"], document, knowledge_path, request


def _revision_row(workspace, entry_id, revision, replacement=None):
    # Fault injection against a dedicated tmp SQLite only. Retain metadata and the
    # append-only trigger before reopening through a genuine backend process.
    database = ProjectService(workspace).database.resolve(strict=True)
    assert database.is_relative_to(workspace.resolve())
    with closing(sqlite3.connect(database)) as conn, conn:
        raw, digest = conn.execute(
            "SELECT document_json, content_sha256 FROM knowledge_entry_revision "
            "WHERE entry_id=? AND revision=?", (entry_id, revision)).fetchone()
        if replacement is not None:
            trigger = "knowledge_entry_revision_no_update"
            definition, = conn.execute(
                "SELECT sql FROM sqlite_master WHERE type='trigger' AND name=?", (trigger,)).fetchone()
            conn.execute("DROP TRIGGER " + trigger)
            conn.execute(
                "UPDATE knowledge_entry_revision SET document_json=? WHERE entry_id=? AND revision=?",
                (replacement, entry_id, revision))
            conn.execute(definition)
            saved_digest, = conn.execute(
                "SELECT content_sha256 FROM knowledge_entry_revision WHERE entry_id=? AND revision=?",
                (entry_id, revision)).fetchone()
            assert saved_digest == digest
        return raw


def test_corrupt_current_knowledge_refuses_new_pin_export_and_restores_after_cold_boot(tmp_path):
    workspace = tmp_path / "isolated"
    workspace.mkdir()
    (workspace / "AGENTS.md").write_text("# fixture", encoding="utf-8")
    token = secrets.token_hex(32)
    process, _, client = _boot(workspace, token)
    try:
        path, plan, foreign, original, knowledge, request = _fixture(client)
        pinned = _must(client, "GET", plan)["current"]["references"][0]
        exported = _must(client, "GET", plan + "/export?format=markdown&expected_revision=1")
        assert exported["reference_snapshot"][0]["content_sha256"] == pinned["sha256"]
        # Knowing the plan ID does not make it available cross-project.
        plan_id = plan.split("/")[-1]
        not_owned = _must(client, "GET", f"/api/projects/{foreign}/assistance-plans/{plan_id}",
                          status=404)
        assert not_owned["error"] == "ASSISTANCE_PLAN_NOT_FOUND"
    finally:
        _stop(process)
    entry_id = original["knowledge_entry_id"]
    raw = _revision_row(workspace, entry_id, 1)
    damaged = json.loads(raw)
    damaged["body"] = "Changed fixture bytes with original embedded digest and original metadata"
    assert damaged["content_sha256"] == pinned["sha256"]
    _revision_row(workspace, entry_id, 1, knowledge_library._canonical(damaged))

    process, _, client = _boot(workspace, token)
    try:
        old = _must(client, "GET", plan)
        assert old["current"]["references"] == [pinned]
        post_code, denied = client.post(path, request)
        export_code, denied_export = client.get(plan + "/export?format=markdown&expected_revision=1")
        assert (post_code, export_code) == (409, 409), (post_code, export_code, old["reference_status"])
        assert denied["error"] == "ASSISTANCE_PLAN_REFERENCE_INTEGRITY_MISMATCH"
        blocked_revision = _must(client, "POST", plan + "/revisions",
                                 dict(request, expected_revision=1), status=409)
        assert blocked_revision["error"] == "ASSISTANCE_PLAN_REFERENCE_INTEGRITY_MISMATCH"
        assert _must(client, "GET", plan)["current"]["revision"] == 1
        assert len(_must(client, "GET", path)["plans"]) == 1
        status = old["reference_status"][0]
        assert (status["state"], status["recorded_integrity"], status["current_revision"]) == (
            "MISSING", "UNVERIFIED", None)
        assert denied_export["error"] == "PLAN_EXPORT_KNOWLEDGE_PIN_UNAVAILABLE"
        assert "body" not in denied_export
    finally:
        _stop(process)

    _revision_row(workspace, entry_id, 1, raw)
    process, _, client = _boot(workspace, token)
    try:
        restored = _must(client, "GET", plan)
        assert restored["current"]["references"] == [pinned]
        assert restored["reference_status"][0]["recorded_integrity"] == "VERIFIED"
        assert restored["reference_status"][0]["state"] == "CURRENT"
        new = _must(client, "POST", path, request, status=201)
        assert new["plan"]["references"] == [pinned]
        restored_export = _must(client, "GET", plan + "/export?format=markdown&expected_revision=1")
        assert restored_export["body_sha256"] == exported["body_sha256"]
    finally:
        _stop(process)


def test_valid_newer_revision_never_substitutes_for_corrupt_historical_pin(server):
    client = server.client
    path, plan, _, original, knowledge, request = _fixture(client)
    pinned = _must(client, "GET", plan)["current"]["references"][0]
    second_entry = entry(title="Fixture knowledge V2", expected_revision=1)
    second_entry.pop("supersedes")
    revised = _must(client, "POST", knowledge + "/revisions", second_entry, status=201)["entry"]
    answer = _must(client, "GET", plan)
    assert answer["reference_status"][0]["state"] == "CHANGED"
    assert _must(client, "GET", plan + "/export?format=txt")["reference_snapshot"][0]["revision"] == 1
    entry_id = original["knowledge_entry_id"]
    raw = _revision_row(server.workspace, entry_id, 1)
    changed = json.loads(raw)
    changed["revision"] = 2   # same content digest, wrong immutable identity
    _revision_row(server.workspace, entry_id, 1, knowledge_library._canonical(changed))
    result = _must(client, "GET", plan)
    assert result["current"]["references"] == [pinned]
    assert result["reference_status"][0]["recorded_integrity"] == "UNVERIFIED"
    assert result["reference_status"][0]["current_revision"] == 2
    assert _must(client, "GET", plan + "/export?format=txt",
                 status=409)["error"] == "PLAN_EXPORT_KNOWLEDGE_PIN_UNAVAILABLE"
    new = _must(client, "POST", path, request, status=201)
    assert new["plan"]["references"][0]["sha256"] == revised["content_sha256"]
    assert new["plan"]["references"][0]["revision"] == 2

    # Restoring V1 while corrupting only V2 still permits the exact old export.
    # A new pin must not silently fall back to that healthy older source.
    _revision_row(server.workspace, entry_id, 1, raw)
    current = json.loads(_revision_row(server.workspace, entry_id, 2))
    current["body"] = "damaged V2"
    _revision_row(server.workspace, entry_id, 2, knowledge_library._canonical(current))
    old = _must(client, "GET", plan)
    assert old["reference_status"][0]["recorded_integrity"] == "VERIFIED"
    assert old["reference_status"][0]["current_revision"] is None
    assert _must(client, "GET", plan + "/export?format=txt")["reference_snapshot"][0]["revision"] == 1
    assert _must(client, "POST", path, request,
                 status=409)["error"] == "ASSISTANCE_PLAN_REFERENCE_INTEGRITY_MISMATCH"
