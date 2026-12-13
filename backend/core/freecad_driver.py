# SPDX-License-Identifier: MIT
"""Runs inside the installed FreeCAD Python runtime, not the workbench interpreter."""
import json
import os
from pathlib import Path
import sys


def snapshot(obj, cut=None, tool=None):
    box = obj.Shape.BoundBox
    result = {
        "object_id": obj.Name, "name": obj.Label, "type": obj.TypeId,
        "dimensions_mm": [obj.Length.Value, obj.Width.Value, obj.Height.Value],
        "bounds_mm": [box.XLength, box.YLength, box.ZLength],
        "origin_mm": list(obj.Placement.Base),
        "volume_mm3": obj.Shape.Volume, "solids": len(obj.Shape.Solids),
        "valid": obj.Shape.isValid(),
    }

    if cut is not None:
        import FreeCAD as app
        import Part
        center = tool.Placement.Base
        radius = tool.Radius.Value
        z0 = obj.Placement.Base.z
        eps = min(radius, obj.Height.Value) / 20
        shape = cut.Shape
        result["through_hole"] = {
            "feature_id": cut.Name, "feature_type": cut.TypeId, "tool_id": tool.Name,
            "diameter_mm": 2 * radius, "center_xy_mm": [center.x, center.y],
            "volume_mm3": shape.Volume, "valid": shape.isValid(), "solids": len(shape.Solids),
            "open_at_all_depths": not any(shape.isInside(app.Vector(center.x, center.y, z), 1e-7, False)
                                           for z in (z0+eps, z0+obj.Height.Value/2, z0+obj.Height.Value-eps)),
            "wall_present": all(shape.isInside(app.Vector(center.x+dx,center.y+dy,z0+obj.Height.Value/2),
                                               1e-7,False) for dx,dy in ((radius+eps,0),(-radius-eps,0),
                                                                         (0,radius+eps),(0,-radius-eps))),
            "cylindrical_wall": any(isinstance(face.Surface, Part.Cylinder) for face in shape.Faces),
        }
    return result


def step_snapshot(shape):
    import Part
    box = shape.BoundBox
    return {"bounds_mm": [box.XLength, box.YLength, box.ZLength],
            "origin_mm": [box.XMin, box.YMin, box.ZMin], "volume_mm3": shape.Volume,
            "solids": len(shape.Solids), "valid": shape.isValid(),
            "cylinders": [{"radius_mm": face.Surface.Radius,
                           "center_mm": list(face.Surface.Center),
                           "axis": list(face.Surface.Axis)}
                          for face in shape.Faces if isinstance(face.Surface, Part.Cylinder)]}


def run():
    # Use the Python shipped with FreeCAD on Windows. Keep its DLL directory
    # registered for the whole process, including late imports inside Part.
    dll_scope = os.add_dll_directory(sys.argv[1]) if sys.platform == "win32" else None
    sys.path.insert(0, sys.argv[1])
    import FreeCAD as app
    import Part  # noqa: F401 - registers the Part::Box factory
    request = json.loads(Path("request.json").read_bytes())
    kind = request["kind"]
    if kind == "read_step":
        model = step_snapshot(Part.read("source.step"))
        Path("receipt.json").write_text(json.dumps(model, allow_nan=False), encoding="utf-8")
        return
    if kind == "tessellate_step":
        import math
        from collections import Counter
        shape=Part.read("source.step")
        step_stats=step_snapshot(shape)
        if not step_stats["valid"] or step_stats["solids"]!=1:
            raise ValueError("Expected one valid STEP solid")
        native_points, native_faces=shape.tessellate(.15)
        if not 4<=len(native_points)<=10000 or not 4<=len(native_faces)<=20000:
            raise ValueError("Unsupported mesh size")
        index={}
        queue=[]; verts=[]; faces=[]
        for p in native_points:
            pt=tuple(round(x,8) for x in p)
            if len(pt)!=3 or not all(math.isfinite(x) and abs(x)<=10000 for x in pt):
                raise ValueError("Unsupported STEP coordinates")
            if pt not in index:
                index[pt]=len(verts); verts.append(pt)
            queue.append(index[pt])
        counts=Counter()
        for ia,ib,ic in native_faces:
            a,b,c=[queue[i] for i in (ia,ib,ic)]
            if len({a,b,c})!=3:
                raise ValueError("Degenerate tessellation face")
            faces.append([a,b,c])
            counts.update(tuple(sorted(edge)) for edge in ((a,b),(b,c),(c,a)))
        if not counts or set(counts.values())!={2}:
            raise ValueError("Non-manifold STEP tessellation")
        Path("receipt.json").write_text(json.dumps({"version":".".join(app.Version()[:3]),"step_snapshot":step_stats,
            "vertices_mm":verts,"faces":faces},allow_nan=False),encoding="utf-8")
        return
    before = cut = tool = None
    if kind == "create_box":
        doc = app.newDocument("AWLCadModel")
        obj = doc.addObject("Part::Box", "AWLBox")
        obj.Label = request["name"]
        obj.Length, obj.Width, obj.Height = request["dimensions_mm"]
    else:
        doc = app.openDocument("source.FCStd")
        obj = doc.getObject("AWLBox")
        if obj is None or obj.TypeId != "Part::Box":
            raise ValueError("Not a supported AWL parametric source")
        if kind in ("read_box", "set_hole_diameter", "move_hole_xy", "export_step", "resize_drilled_panel", "read_drilled_panel", "export_review_views") and len(doc.Objects) == 3:
            cut, tool = doc.getObject("AWLCut"), doc.getObject("AWLHoleTool")
            if (cut is None or tool is None or cut.TypeId != "Part::Cut"
                    or tool.TypeId != "Part::Cylinder" or cut.Base != obj or cut.Tool != tool):
                raise ValueError("Invalid hole feature bindings")
        elif len(doc.Objects) != 1:
            raise ValueError("This operation expects an uncut parametric box")
        before = snapshot(obj, cut, tool)
        if kind == "cut_box_centered":
            diameter = request["diameter_mm"]
            if diameter >= min(obj.Length.Value, obj.Width.Value) * 0.9:
                raise ValueError("The opening must leave material on both sides")
            tool = doc.addObject("Part::Cylinder", "AWLHoleTool")
            tool.Label = "Cable opening tool"
            tool.Radius = diameter / 2
            tool.setExpression("Placement.Base.x", "AWLBox.Placement.Base.x + AWLBox.Length / 2")
            tool.setExpression("Placement.Base.y", "AWLBox.Placement.Base.y + AWLBox.Width / 2")
            tool.setExpression("Placement.Base.z", "AWLBox.Placement.Base.z - 1 mm")
            tool.setExpression("Height", "AWLBox.Height + 2 mm")
            cut = doc.addObject("Part::Cut", "AWLCut")
            cut.Label = obj.Label + " · cable opening"
            cut.Base, cut.Tool = obj, tool
            obj.Visibility = tool.Visibility = False
            cut.Visibility = True
        elif kind == "set_hole_diameter":
            if tool is None or request["diameter_mm"] >= min(obj.Length.Value, obj.Width.Value) * 0.9:
                raise ValueError("The revision needs an existing opening and remaining side walls")
            tool.Radius = request["diameter_mm"] / 2
        elif kind == "move_hole_xy":
            if tool is None:
                raise ValueError("Opening not available")
            x, y = request["center_xy_mm"]
            tool.setExpression("Placement.Base.x", "AWLBox.Placement.Base.x + %s mm" % format(x,".12g"))
            tool.setExpression("Placement.Base.y", "AWLBox.Placement.Base.y + %s mm" % format(y,".12g"))
        elif kind == "resize_drilled_panel":
            if tool is None or obj.ExpressionEngine:
                raise ValueError("An editable drilled panel is required")
            obj.Length, obj.Width, obj.Height = request["dimensions_mm"]
        elif kind == "set_box_width":
            obj.Width = request["width_mm"]
        elif kind not in ("read_box", "export_step", "read_drilled_panel", "export_review_views"):
            raise ValueError("Unsupported operation")
    doc.recompute()
    after = snapshot(obj, cut, tool)
    if not after["valid"] or after["solids"] != 1:
        raise ValueError("FreeCAD did not produce one valid solid")
    if kind == "export_step":
        solid = cut.Shape if cut is not None else obj.Shape
        if not solid.isValid() or len(solid.Solids) != 1:
            raise ValueError("STEP requires exactly one valid solid")
        solid.exportStep(str(Path("result.step").resolve()))
    elif kind == "export_review_views":
        import TechDraw
        solid = cut.Shape if cut is not None else obj.Shape
        if not solid.isValid() or len(solid.Solids)!=1:
            raise ValueError("Expected one valid plate")
        views = {name:TechDraw.projectToSVG(solid,app.Vector(*direction)) for name,direction in (
            ("top",(0,0,1)),("front",(0,-1,0)),("right",(1,0,0)))}
        Path("native-views.json").write_text(json.dumps(views,allow_nan=False),encoding="utf-8")
    elif kind not in ("read_box", "read_drilled_panel"):
        doc.saveAs(str(Path("result.FCStd").resolve()))
    evidence = {}
    if kind == "read_drilled_panel" and tool is not None:
        evidence["hole_expressions"] = dict(tool.ExpressionEngine)
    app.closeDocument(doc.Name)
    Path("receipt.json").write_text(json.dumps(
        dict(version=".".join(app.Version()[:3]), before=before, after=after, **evidence),
        ensure_ascii=False, allow_nan=False), encoding="utf-8")


if __name__ == "__main__":
    run()
