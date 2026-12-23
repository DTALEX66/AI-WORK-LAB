# SPDX-License-Identifier: MIT
"""Pinned loopback checks for the limited public configuration preview."""
import errno
import json
import os
import subprocess
from pathlib import Path

from jsonschema import Draft202012Validator
import pytest

from backend.core.control_preview import HTTP_CONFIG_TARGETS

CONTROL = "/api/work/control/operations"
DOC_ROOT = "packages/contracts/schemas/workflow/"
TARGET = DOC_ROOT + "control-operation.schema.json"
RESULT = DOC_ROOT + "control-operation-result.schema.json"
REPO = Path(__file__).resolve().parents[2]


def _document(operation="config.diff", **overrides):
    body = {"schema_version": "worklab/control-operation/v1", "operation": operation,
            "project_id": "local-contract-preview", "task_id": None, "revision": 0, "attempt": 0,
            "scope": {"boundaries": [DOC_ROOT], "granted_by": "fixture-operator"},
            "expected_version": None, "idempotency_key": "fixture-preview", "actor": "operator",
            "requested_at": "2026-12-23T02:00:00Z",
            "payload": {"target_file": TARGET, "field": "properties.operation", "value": "fixture"}}
    return dict(body, **overrides)


def _project(server, monkeypatch, tmp_path):
    repo = tmp_path / "synthetic-repo"
    (repo / DOC_ROOT).mkdir(parents=True)
    for rel in HTTP_CONFIG_TARGETS:
        (repo / rel).write_bytes((REPO / rel).read_bytes())
    monkeypatch.setattr(server.api, "repo_root", repo)
    return repo


def test_configuration_preview_reads_only_two_registered_public_contracts(server, monkeypatch, tmp_path):
    repo = _project(server, monkeypatch, tmp_path)
    result_contract = Draft202012Validator(json.loads((repo / RESULT).read_text(encoding="utf-8")))
    request = _document()
    # Put the marker in the isolated file, not the request, to detect content disclosure.
    path = repo / TARGET
    source = json.loads(path.read_text(encoding="utf-8"))
    source["properties"]["operation"]["description"] = "PROBE_NEVER_RETURN_THIS_VALUE"
    path.write_text(json.dumps(source), encoding="utf-8")
    before = {name: (repo / name).read_bytes() for name in HTTP_CONFIG_TARGETS}

    for name, key, expected in ((TARGET, "properties.operation", True),
                                (TARGET, "properties.unlisted", False),
                                (RESULT, "properties.readback", True)):
        body = dict(request, payload={"target_file": name, "field": key, "value": "new-value-marker"})
        status, preview = server.client.post(CONTROL, body)
        assert status == 200 and preview["status"] == "PLANNED", preview
        result_contract.validate(preview)
        assert preview["reason_code"] == "PLAN_COMPUTED"
        assert preview["receipt"] is None
        assert preview["readback"]["written"] is False and preview["readback"]["plan_only"] is True
        assert preview["readback"]["target"] == name
        assert preview["readback"]["changes"] == [
            {"field": key, "before": "<read-only: value not projected>", "after_declared": True,
             "present_before": expected, "presenceBasis": "KEY_PATH_RESOLVES"}]
        serialized = json.dumps(preview)
        assert "PROBE_NEVER_RETURN_THIS_VALUE" not in serialized and "new-value-marker" not in serialized
        assert str(repo) not in serialized

    for op in ("work-unit.create", "work-unit.materialize", "work-unit.revise", "work-unit.dispatch",
               "approval.decide", "execution.cancel", "execution.retry", "execution.resume",
               "config.discover", "config.apply", "config.readback", "config.rollback"):
        status, refused = server.client.post(CONTROL, _document(op))
        result_contract.validate(refused)
        assert (status, refused["status"], refused["reason_code"]) == (
            409, "NOT_IMPLEMENTED", "CONTROL_HTTP_OPERATION_NOT_IMPLEMENTED"), refused
        assert refused["receipt"] is None and refused["readback"] is None
    assert {name: (repo / name).read_bytes() for name in HTTP_CONFIG_TARGETS} == before
    assert server.work.store.list_tasks() == []
    assert not (server.local_root / "control-receipts.jsonl").exists()
    assert server.client.post("/api/work/observer/snapshot", request)[0] == 405


def test_configuration_preview_keeps_kernel_and_exact_payload_checks(server, monkeypatch, tmp_path):
    repo = _project(server, monkeypatch, tmp_path)
    request = _document()
    for body, expected in (
            ({key: value for key, value in request.items() if key != "actor"}, (400, "INVALID_PROJECT_FIELDS")),
            (dict(request, unlisted=True), (400, "INVALID_PROJECT_FIELDS")),
            (dict(request, revision="0"), (400, "INVALID_REQUEST")),
            (dict(request, requested_at="2026-12-23"), (400, "INVALID_REQUEST")),
            (dict(request, operation="unexpected-operation"), (400, "INVALID_REQUEST")),
            (dict(request, payload=dict(request["payload"], additional=True)), (400, "DIFF_INPUT_INVALID")),
            (dict(request, payload={"target_file": TARGET}), (400, "DIFF_INPUT_INVALID")),
            (dict(request, payload={"target_file": TARGET, "field": "properties/operation"}), (400, "DIFF_INPUT_INVALID")),
            (dict(request, scope={"boundaries": [str(repo)], "granted_by": "fixture"}), (409, "CONFIG_PREVIEW_SCOPE_NOT_ALLOWED")),
            (dict(request, payload={"target_file": str(repo / TARGET), "field": "properties"}),
             (409, "CONFIG_PREVIEW_TARGET_NOT_ALLOWED")),
            (dict(request, payload={"target_file": "config/adapter-registry.json", "field": "entries"}),
             (409, "CONFIG_PREVIEW_TARGET_NOT_ALLOWED")),
            (dict(request, payload={"target_file": "packages/contracts/../other.json", "field": "items"}),
             (409, "CONFIG_PREVIEW_TARGET_NOT_ALLOWED")),
            (dict(request, payload=dict(request["payload"], value="x" * 66000)), (413, "BODY_TOO_LARGE")),
    ):
        status, response = server.client.post(CONTROL, body)
        assert (status, response.get("error") or response["reason_code"]) == expected, response
        assert str(repo) not in json.dumps(response)
    assert server.client.post(CONTROL, request, token=None)[0] == 401
    status, host = server.client.post(CONTROL, request, host="wrong.local")
    assert (status, host.get("error")) == (403, "HOST_DENIED")


def test_configuration_preview_refuses_a_hardlinked_public_path(server, monkeypatch, tmp_path):
    repo = _project(server, monkeypatch, tmp_path)
    target = repo / TARGET
    other = tmp_path / "outside.json"
    other.write_text('{"properties": {"operation": "outside"}}', encoding="utf-8")
    target.unlink()
    try:
        os.link(other, target)
    except OSError as exc:
        if exc.errno not in (errno.EPERM, errno.EACCES, errno.ENOTSUP):
            raise
        pytest.skip("test host does not permit a synthetic hardlink")
    assert target.stat().st_nlink == 2
    status, answer = server.client.post(CONTROL, _document())
    assert (status, answer["reason_code"], answer["readback"]) == (409, "CONFIG_PREVIEW_UNAVAILABLE", None)
    assert "outside" not in json.dumps(answer)


def test_configuration_preview_refuses_a_linked_ancestor(server, monkeypatch, tmp_path):
    repo = tmp_path / "synthetic-repo"
    declared = repo / DOC_ROOT
    declared.parent.mkdir(parents=True)
    redirected = tmp_path / "outside"
    redirected.mkdir()
    (redirected / Path(TARGET).name).write_text(
        '{"properties": {"operation": "outside"}}', encoding="utf-8")
    monkeypatch.setattr(server.api, "repo_root", repo)
    try:
        declared.symlink_to(redirected, target_is_directory=True)
    except OSError:
        if os.name != "nt":
            raise
        result = subprocess.run(["cmd", "/c", "mklink", "/J", str(declared), str(redirected)],
                                capture_output=True, check=False)
        if result.returncode != 0:
            pytest.skip("Windows host did not permit creation of an isolated symlink or junction")
    assert (declared / Path(TARGET).name).is_file()  # a naive read would really see the other file
    status, answer = server.client.post(CONTROL, _document())
    assert (status, answer["reason_code"], answer["readback"]) == (409, "CONFIG_PREVIEW_UNAVAILABLE", None)
    assert str(redirected) not in json.dumps(answer)
