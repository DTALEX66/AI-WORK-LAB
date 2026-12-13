# SPDX-License-Identifier: MIT
"""Direct host action refuses invalid data without advancement."""
import base64
import hashlib

import pytest

from backend.core.blender_adapter import BlenderRefused, operation
from tests.unified.test_v04_design_loop import _handed_off_attempt


@pytest.mark.parametrize(("names", "axis", "size", "expected"), [
    ([], "X", 1, "BLENDER_OBJECTS_INVALID"),
    (["Box", "Box"], "Y", 1, "BLENDER_OBJECTS_INVALID"),
    (["Box\nWall"], "Z", 1, "BLENDER_OBJECTS_INVALID"),
    (["Box"], "W", 1, "BLENDER_AXIS_INVALID"),
    (["Box"], "Y", True, "BLENDER_DIMENSION_INVALID"),
    (["Box"], "Z", float("nan"), "BLENDER_DIMENSION_INVALID"),
])
def test_run_typed_operation_bounds(names, axis, size, expected):
    with pytest.raises(BlenderRefused, match=expected):
        operation(names, axis, size)


def test_manual_attempt_cannot_become_a_run_by_posting(server):
    ctx = _handed_off_attempt(server, "manual-cannot-run")
    route = f"/api/v1/attempts/{ctx['attempt_id']}/blender-run"
    source = b"BLENDER-v430" + b"fixture sample" * 4
    data = {"binding_sha256": "any", "source_sha256": "sha256:" + hashlib.sha256(source).hexdigest(),
            "source_blend_base64": base64.b64encode(source).decode(), "names": ["Cube"],
            "axis": "X", "dimension": 0.5}
    status, body = server.client.post(route, data)
    assert (status, body["error"]) == (409, "BLENDER_ATTEMPT_NOT_READY")
    assert not server.unified.list_results(attempt_id=ctx["attempt_id"])


@pytest.mark.parametrize("angle", (0, 361, -361))
def test_rotate_degrees_must_be_nonzero_and_within_one_turn(angle):
    with pytest.raises(BlenderRefused, match="BLENDER_DIMENSION_INVALID"):
        operation(["Cube"], "Z", angle, "rotate")


def test_rotate_accepts_signed_degrees_without_converting_at_boundary():
    result = operation(["Cube"], "Z", -15, "rotate")
    assert result == {"names": ["Cube"], "axis": "Z", "dimension": -15, "kind": "rotate"}


@pytest.mark.parametrize("bad_sizes", ([1, 2, 0], [1, 2, 1001], [1, True, 3], [1, 2], [1, float("nan"), 3]))
def test_box_creation_rejects_invalid_dimensions(bad_sizes):
    from backend.core.blender_adapter import create_box
    with pytest.raises(BlenderRefused, match="BLENDER_NEW_DIMENSIONS_INVALID"):
        create_box("展台底座", bad_sizes)


def test_box_creation_keeps_typed_dimensions():
    from backend.core.blender_adapter import create_box
    assert create_box("展台底座", [2.4, 1.2, .8]) == {
        "kind":"create_box", "name":"展台底座", "dimensions":[2.4,1.2,.8]}
