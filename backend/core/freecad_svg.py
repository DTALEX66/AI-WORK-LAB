# SPDX-License-Identifier: MIT
"""Deterministic 1:1 artwork projection of supported read-back FreeCAD solids."""
from math import isfinite
from xml.etree import ElementTree as ET


def project_top_view(receipt):
    model = receipt.get("box") or {}
    if (receipt.get("host") != "FreeCAD" or model.get("type") != "Part::Box"
            or model.get("object_id") != "AWLBox" or model.get("valid") is not True
            or model.get("solids") != 1):
        raise ValueError("Unsupported solid")
    dimensions = model.get("dimensions_mm")
    origin = model.get("origin_mm")
    def number(value):
        return type(value) in (float, int) and isfinite(value) and abs(value) <= 100000
    if (not isinstance(dimensions, list) or len(dimensions) != 3
            or not all(number(v) and v > 0 for v in dimensions)
            or not isinstance(origin, list) or len(origin) != 3 or not all(number(v) for v in origin)):
        raise ValueError("Unsupported dimensions")
    x, y, _ = dimensions
    def n(value):
        return format(value, ".15g")
    path = f"M0 0H{n(x)}V{n(y)}H0Z"
    hole = model.get("through_hole")
    if hole is not None:
        center = hole.get("center_xy_mm")
        d = hole.get("diameter_mm")
        if (hole.get("feature_type") != "Part::Cut" or not hole.get("open_at_all_depths")
                or hole.get("valid") is not True or not hole.get("cylindrical_wall")
                or not isinstance(center, list) or len(center) != 2 or not all(number(v) for v in center)
                or not number(d) or not 0 < d < min(x, y)):
            raise ValueError("Unsupported opening")
        # SVG is top-left and downward-positive; CAD is bottom-left and upward-positive.
        cx, cy = center[0] - origin[0], y - (center[1] - origin[1])
        radius = d / 2
        if not radius < cx < x-radius or not radius < cy < y-radius:
            raise ValueError("Opening falls outside silhouette")
        path += (f" M{n(cx-radius)} {n(cy)}A{n(radius)} {n(radius)} 0 1 0 {n(cx+radius)} {n(cy)}"
                 f"A{n(radius)} {n(radius)} 0 1 0 {n(cx-radius)} {n(cy)}Z")
    root = ET.Element("svg", {"xmlns": "http://www.w3.org/2000/svg", "width": n(x)+"mm",
                              "height": n(y)+"mm", "viewBox": f"0 0 {n(x)} {n(y)}"})
    ET.SubElement(root, "title").text = str(model.get("name") or "FreeCAD")
    ET.SubElement(root, "desc").text = "Top projection for editable 2D graphics, in mm. Not a fabrication drawing."
    group = ET.SubElement(root, "g", {"id": "geometry"})
    ET.SubElement(group, "path", {"id": "panel-silhouette", "d": path, "fill": "#17191c", "fill-rule": "evenodd"})
    return ET.tostring(root, encoding="utf-8", xml_declaration=True)
