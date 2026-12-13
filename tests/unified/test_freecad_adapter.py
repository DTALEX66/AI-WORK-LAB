# SPDX-License-Identifier: MIT
"""Tests for the typed request boundary; native results require real FreeCAD."""
import pytest

from backend.core.freecad_adapter import FreeCADRefused, create_box, execute, set_box_width
from tests.unified.test_v04_design_loop import _handed_off_attempt


@pytest.mark.parametrize("dimensions", ([2, 0, 4], [2, False, 4], [1, 2], [1, 2, float("inf")]))
def test_dimensions_must_be_three_bounded_millimeter_lengths(dimensions):
    with pytest.raises(FreeCADRefused, match="FREECAD_DIMENSIONS_MM_INVALID"):
        create_box("展台底座", dimensions)


def test_width_revision_changes_only_a_numeric_parameter():
    assert set_box_width(750) == {"kind": "set_box_width", "width_mm": 750.0}
    with pytest.raises(FreeCADRefused, match="FREECAD_DIMENSIONS_MM_INVALID"):
        set_box_width("750 mm")


def test_missing_native_runtime_does_not_forge_outputs(tmp_path, monkeypatch):
    monkeypatch.setenv("AWL_FREECAD_MODULE_DIR", str(tmp_path / "missing"))
    with pytest.raises(FreeCADRefused, match="FREECAD_RUNTIME_NOT_AVAILABLE"):
        execute(create_box("展台底座", [1000, 600, 200]), workspace=tmp_path)
    assert not list(tmp_path.iterdir())


def test_manual_handoff_cannot_be_replaced_by_freecad(server):
    context = _handed_off_attempt(server, "manual-is-not-freecad")
    aid = context["attempt_id"]
    status, body = server.client.post(
        f"/api/v1/attempts/{aid}/freecad-run", {"binding_sha256": "anything", "operation": "create_box"})
    assert (status, body["error"]) == (409, "FREECAD_ATTEMPT_NOT_READY")
    assert not server.unified.list_results(attempt_id=aid)


@pytest.mark.parametrize("diameter", (0, False, "120 mm", float("nan")))
def test_hole_diameter_requires_a_bounded_number(diameter):
    from backend.core.freecad_adapter import cut_box_centered
    with pytest.raises(FreeCADRefused, match="FREECAD_DIMENSIONS_MM_INVALID"):
        cut_box_centered(diameter)
    assert cut_box_centered(120) == {"kind": "cut_box_centered", "diameter_mm": 120.0}


def test_existing_hole_revision_has_separate_typed_operation():
    from backend.core.freecad_adapter import set_hole_diameter
    assert set_hole_diameter(180) == {"kind": "set_hole_diameter", "diameter_mm": 180.0}
    with pytest.raises(FreeCADRefused, match="FREECAD_DIMENSIONS_MM_INVALID"):
        set_hole_diameter(True)


def test_svg_projection_has_physical_page_and_editable_non_painted_opening():
    from xml.etree import ElementTree as ET
    from backend.core.freecad_svg import project_top_view
    model = dict(object_id="AWLBox", name="panel <3", type="Part::Box", valid=True, solids=1,
                 dimensions_mm=[1000, 750, 200], origin_mm=[10, 20, 0])
    receipt = {"host": "FreeCAD", "box": model}
    model["through_hole"] = dict(feature_type="Part::Cut", open_at_all_depths=True,
                                 valid=True, cylindrical_wall=True, center_xy_mm=[110, 220], diameter_mm=120)
    svg = project_top_view(receipt)
    assert svg == project_top_view(receipt)
    root = ET.fromstring(svg)
    ns = "{http://www.w3.org/2000/svg}"
    assert (root.get("width"), root.get("height")) == ("1000mm", "750mm")
    path = root.find(f".//{ns}path")
    assert path.get("fill-rule") == "evenodd"
    assert "M40 550A60 60" in path.get("d")
    assert root.find(ns+"title").text == "panel <3"
    model["through_hole"]["center_xy_mm"] = [20, 20]
    with pytest.raises(ValueError, match="outside"):
        project_top_view(receipt)


def test_step_refuses_mismatched_native_source_before_opening_host(tmp_path, monkeypatch):
    from backend.core.freecad_adapter import export_step
    monkeypatch.setenv("AWL_FREECAD_MODULE_DIR", str(tmp_path / "unavailable"))
    with pytest.raises(FreeCADRefused, match="FREECAD_SOURCE_DIGEST_INVALID"):
        export_step(b"PK\x03\x04example", workspace=tmp_path, source_digest="sha256:"+"0"*64, expected={})
    assert not list(tmp_path.iterdir())
