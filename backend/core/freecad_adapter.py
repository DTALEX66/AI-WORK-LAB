# SPDX-License-Identifier: MIT
"""Typed local FreeCAD bridge. Only workbench-produced native files may be revised."""
from __future__ import annotations

import hashlib
import io
import re
import zipfile
from xml.etree import ElementTree as ET
import json
import math
import os
from pathlib import Path
import subprocess
import tempfile

from backend.core.design_runtime_paths import freecad_python


class FreeCADRefused(ValueError):
    pass


def _length(value):
    if type(value) not in (int, float) or not 0.1 <= value <= 100000:
        raise FreeCADRefused("FREECAD_DIMENSIONS_MM_INVALID")
    return float(value)


def create_box(name, dimensions):
    if (not isinstance(name, str) or not name or name.strip() != name
            or not name.isprintable() or len(name.encode("utf-8", errors="replace")) > 80):
        raise FreeCADRefused("FREECAD_NAME_INVALID")
    if not isinstance(dimensions, list) or len(dimensions) != 3:
        raise FreeCADRefused("FREECAD_DIMENSIONS_MM_INVALID")
    return {"kind": "create_box", "name": name, "dimensions_mm": [_length(x) for x in dimensions]}


def set_box_width(width):
    return {"kind": "set_box_width", "width_mm": _length(width)}


def cut_box_centered(diameter):
    return {"kind": "cut_box_centered", "diameter_mm": _length(diameter)}


def set_hole_diameter(diameter):
    return {"kind": "set_hole_diameter", "diameter_mm": _length(diameter)}


def move_hole_xy(center):
    if not isinstance(center,list) or len(center)!=2 or any(
            type(value) not in (int,float) or not .1 <= value <= 100000 for value in center):
        raise FreeCADRefused("FREECAD_HOLE_CENTER_MM_INVALID")
    return {"kind":"move_hole_xy","center_xy_mm":[float(value) for value in center]}


def resize_drilled_panel(dimensions):
    if not isinstance(dimensions, list) or len(dimensions) != 3:
        raise FreeCADRefused("FREECAD_DIMENSIONS_MM_INVALID")
    return {"kind":"resize_drilled_panel","dimensions_mm":[_length(value) for value in dimensions]}


def _hole_anchor(expressions, prior_center):
    if (not isinstance(expressions, dict)
            or set(expressions) != {".Placement.Base.x", ".Placement.Base.y", ".Placement.Base.z", "Height"}
            or expressions[".Placement.Base.z"] != "AWLBox.Placement.Base.z - 1 mm"
            or expressions["Height"] != "AWLBox.Height + 2 mm"):
        raise FreeCADRefused("FREECAD_PANEL_ANCHOR_UNSUPPORTED")
    xy = [expressions[".Placement.Base."+axis] for axis in "xy"]
    if xy == ["AWLBox.Placement.Base.x + AWLBox.Length / 2", "AWLBox.Placement.Base.y + AWLBox.Width / 2"]:
        return "centered"
    for axis, expr, value in zip("xy", xy, prior_center):
        prefix = "AWLBox.Placement.Base." + axis + " + "
        try:
            if (not isinstance(expr,str) or not expr.startswith(prefix) or not expr.endswith(" mm")
                    or not math.isclose(float(expr.removeprefix(prefix).removesuffix(" mm")), value,
                                        abs_tol=1e-6, rel_tol=0)):
                raise ValueError
        except ValueError:
            raise FreeCADRefused("FREECAD_PANEL_ANCHOR_UNSUPPORTED") from None
    return "fixed"


def _hole_within_panel(box, center_local, diameter):
    r = diameter/2
    # Leave enough material to independently sample all four side walls. This
    # is a model check, not a fabrication or structural clearance standard.
    margin = r + max(.1,r/20)
    return all(margin < center < extent-margin for center,extent in zip(center_local,box["dimensions_mm"][:2]))


def _sha(data):
    return "sha256:" + hashlib.sha256(data).hexdigest()


def _run(runtime, request, directory):
    directory.mkdir()
    (directory / "request.json").write_text(json.dumps(request, allow_nan=False), encoding="utf-8")
    env = {**os.environ, "QT_QPA_PLATFORM": "offscreen",
           "XDG_CONFIG_HOME": str(directory / "config"), "XDG_CACHE_HOME": str(directory / "cache"),
           "XDG_DATA_HOME": str(directory / "data")}
    input_name = "input.step" if request["kind"] in ("read_step","tessellate_step") else "input.FCStd"
    source_name = "source.step" if request["kind"] in ("read_step","tessellate_step") else "source.FCStd"
    if (directory.parent / input_name).is_file():
        (directory / source_name).write_bytes((directory.parent / input_name).read_bytes())
    try:
        subprocess.run(
            [str(runtime[0]), "-I", str(Path(__file__).with_name("freecad_driver.py")), str(runtime[1])],
            cwd=directory, env=env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL, timeout=30, check=True,
        )
        with (directory / "receipt.json").open("rb") as result:
            raw=result.read(2*1024*1024+1)
        if len(raw)>2*1024*1024:
            raise ValueError("Native receipt too large")
        return json.loads(raw)
    except (OSError, subprocess.SubprocessError, ValueError) as exc:
        raise FreeCADRefused("FREECAD_NATIVE_PROCESS_FAILED") from exc


def render_preview(model):
    """A technical isometric projection of the verified rectangular solid, not a host screenshot."""
    from io import BytesIO
    from PIL import Image, ImageDraw
    x, y, z = model["bounds_mm"]
    # Compute projected vertices in physical proportions.
    points = [(0.82*i-0.82*j, 0.42*i+0.42*j-k) for i in (0,x) for j in (0,y) for k in (0,z)]
    low_x = min(a for a,b in points)
    high_x = max(a for a,b in points)
    low_y = min(b for a,b in points)
    high_y = max(b for a,b in points)
    scale = min(680/(high_x-low_x), 440/(high_y-low_y))
    points = [(480+(a-(low_x+high_x)/2)*scale, 310+(b-(low_y+high_y)/2)*scale) for a,b in points]
    image = Image.new("RGB", (960, 650), "#e8e8e8")
    draw = ImageDraw.Draw(image)
    for indices, color in [((1,3,7,5),"#dadfe4"),((3,2,6,7),"#7b8c9c"),((5,4,6,7),"#a1adba")]:
        draw.polygon([points[i] for i in indices], fill=color, outline="#283441", width=2)
    hole = model.get("through_hole")
    if hole:
        radius = hole["diameter_mm"] / 2
        opening = []
        cx, cy = [hole["center_xy_mm"][i]-model["origin_mm"][i] for i in range(2)]
        for t in range(72):
            angle = 2*math.pi*t/72
            i, j = cx + radius*math.cos(angle), cy + radius*math.sin(angle)
            a, b = .82*(i-j), .42*(i+j)-z
            opening.append((480+(a-(low_x+high_x)/2)*scale, 310+(b-(low_y+high_y)/2)*scale))
        draw.polygon(opening, fill="#344150", outline="#172431", width=2)
        draw.text((55,615), f"THROUGH HOLE   D {hole['diameter_mm']:g} mm", fill="#283441")
    draw.text((55,42), "FREECAD / PARAMETRIC SOLID", fill="#283441")
    draw.text((55,592), " x ".join(format(d, "g") for d in (x,y,z))+" mm   |   AXONOMETRIC PREVIEW", fill="#283441")
    result = BytesIO()
    image.save(result, "PNG")
    return result.getvalue()


def _runtime():
    resolved = freecad_python()
    if resolved is None:
        raise FreeCADRefused("FREECAD_RUNTIME_NOT_AVAILABLE")
    return resolved


def export_step(source, *, workspace, source_digest, expected):
    """Read the authorized FCStd, export its final solid and independently reopen the STEP."""
    if (not isinstance(source, bytes) or not source.startswith(b"PK\x03\x04")
            or len(source) > 16*1024*1024 or _sha(source) != source_digest):
        raise FreeCADRefused("FREECAD_SOURCE_DIGEST_INVALID")
    runtime = _runtime()
    with tempfile.TemporaryDirectory(dir=workspace, prefix="awl-step-") as folder:
        root = Path(folder)
        (root / "input.FCStd").write_bytes(source)
        primary = _run(runtime, {"kind": "export_step"}, root / "write")
        path = root / "write" / "result.step"
        if not path.is_file() or path.stat().st_size > 16*1024*1024:
            raise FreeCADRefused("FREECAD_STEP_OUTPUT_INVALID")
        data = path.read_bytes()
        if not data.startswith(b"ISO-10303-21;") or not data.rstrip().endswith(b"END-ISO-10303-21;"):
            raise FreeCADRefused("FREECAD_STEP_OUTPUT_INVALID")
        (root / "input.step").write_bytes(data)
        received = _run(runtime, {"kind": "read_step"}, root / "read")
    hole = expected.get("through_hole")
    matches = lambda xs, ys: len(xs) == len(ys) and all(
        math.isclose(a, b, abs_tol=1e-6, rel_tol=1e-8) for a, b in zip(xs, ys))
    if (primary["after"] != expected or received["solids"] != 1 or not received["valid"]
            or not matches(received["bounds_mm"], expected["bounds_mm"])
            or not matches(received["origin_mm"], expected["origin_mm"])
            or not math.isclose(received["volume_mm3"], (hole or expected)["volume_mm3"], rel_tol=1e-8)):
        raise FreeCADRefused("FREECAD_STEP_READBACK_MISMATCH")
    cylinders = received["cylinders"]
    if hole is not None:
        if not cylinders or any(
                not math.isclose(c["radius_mm"]*2, hole["diameter_mm"], rel_tol=1e-8)
                or not matches(c["center_mm"][:2], hole["center_xy_mm"])
                or not matches([abs(x) for x in c["axis"]], [0,0,1])
                for c in cylinders):
            raise FreeCADRefused("FREECAD_STEP_HOLE_MISMATCH")
    elif cylinders:
        raise FreeCADRefused("FREECAD_STEP_HOLE_MISMATCH")
    return data


def execute(operation, *, workspace, source=None, source_digest=None):
    program, modules = _runtime()
    kind = operation.get("kind")
    if kind == "create_box":
        operation = create_box(operation.get("name"), operation.get("dimensions_mm"))
        if source is not None or source_digest is not None:
            raise FreeCADRefused("FREECAD_CREATE_REQUIRES_EMPTY_DOCUMENT")
    elif kind in ("set_box_width", "cut_box_centered", "set_hole_diameter", "move_hole_xy", "resize_drilled_panel"):
        normalize = {"set_box_width": set_box_width, "cut_box_centered": cut_box_centered,
                     "set_hole_diameter": set_hole_diameter, "move_hole_xy": move_hole_xy,
                     "resize_drilled_panel":resize_drilled_panel}[kind]
        field = {"set_box_width":"width_mm","move_hole_xy":"center_xy_mm","resize_drilled_panel":"dimensions_mm"}.get(kind,"diameter_mm")
        operation = normalize(operation.get(field))
        if (not isinstance(source, bytes) or not source.startswith(b"PK\x03\x04")
                or len(source) > 16*1024*1024 or _sha(source) != source_digest):
            raise FreeCADRefused("FREECAD_SOURCE_DIGEST_INVALID")
    else:
        raise FreeCADRefused("FREECAD_OPERATION_INVALID")
    resize = kind == "resize_drilled_panel"
    hole_ops = ("cut_box_centered", "set_hole_diameter", "move_hole_xy", "resize_drilled_panel")
    with tempfile.TemporaryDirectory(dir=workspace, prefix="awl-freecad-") as folder:
        root = Path(folder)
        if source is not None:
            (root / "input.FCStd").write_bytes(source)
        if kind in hole_ops:
            read_kind = "read_drilled_panel" if resize else "read_box"
            before_read = _run((program, modules), {"kind":read_kind}, root / "input-proof")
            original = before_read["after"]
            old_hole = original.get("through_hole")
            if bool(old_hole) != (kind != "cut_box_centered"):
                raise FreeCADRefused("FREECAD_HOLE_REVISION_SOURCE_INVALID")
            prior_center = ([original["dimensions_mm"][i]/2 for i in range(2)] if not old_hole else
                            [old_hole["center_xy_mm"][i]-original["origin_mm"][i] for i in range(2)])
            diameter = old_hole["diameter_mm"] if kind == "move_hole_xy" or resize else operation["diameter_mm"]
            local_center = operation["center_xy_mm"] if kind == "move_hole_xy" else prior_center
            if kind == "move_hole_xy" and all(math.isclose(a,b,abs_tol=1e-6,rel_tol=0)
                                              for a,b in zip(local_center,prior_center)):
                raise FreeCADRefused("FREECAD_HOLE_CENTER_NO_CHANGE")
            layout = original
            if resize:
                targets = operation["dimensions_mm"]
                if all(math.isclose(a,b,abs_tol=1e-6,rel_tol=0) for a,b in zip(targets, original["dimensions_mm"])):
                    raise FreeCADRefused("FREECAD_PANEL_DIMENSIONS_NO_CHANGE")
                expressions = before_read.get("hole_expressions")
                anchor = _hole_anchor(expressions, prior_center)
                if anchor == "centered":
                    local_center = [v/2 for v in targets[:2]]
                layout = {"dimensions_mm": targets}
            if diameter >= min(layout["dimensions_mm"][:2]) * .9 or not _hole_within_panel(layout, local_center, diameter):
                raise FreeCADRefused("FREECAD_HOLE_OUTSIDE_SUPPORTED_BOX")
        primary = _run((program, modules), operation, root / "write")
        model = (root / "write/result.FCStd").read_bytes()
        if not model.startswith(b"PK\x03\x04") or len(model) > 16*1024*1024:
            raise FreeCADRefused("FREECAD_OUTPUT_INVALID")
        (root / "input.FCStd").write_bytes(model)
        reader = _run((program, modules), {"kind":"read_drilled_panel" if resize else "read_box"}, root / "read")
        if resize and reader.get("hole_expressions") != expressions:
            raise FreeCADRefused("FREECAD_PANEL_ANCHOR_CHANGED")
    after = reader["after"]
    expected = list(operation["dimensions_mm"] if source is None else primary["before"]["dimensions_mm"])
    if resize:
        expected = operation["dimensions_mm"]
    elif kind == "set_box_width":
        expected[1] = operation["width_mm"]
    if (primary["version"] != reader["version"] or after != primary["after"]
            or after["dimensions_mm"] != expected
            or after["type"] != "Part::Box" or after["solids"] != 1 or not after["valid"]
            or any(not math.isclose(a, b, rel_tol=1e-8, abs_tol=1e-7)
                   for a,b in zip(after["bounds_mm"], expected))
            or not math.isclose(after["volume_mm3"], math.prod(expected), rel_tol=1e-8)
            or after["origin_mm"] != ([0.0]*3 if source is None else primary["before"]["origin_mm"])):
        raise FreeCADRefused("FREECAD_READBACK_MISMATCH")
    if kind in hole_ops:
        hole = after.get("through_hole") or {}
        if kind != "cut_box_centered" and (primary["before"] != original
                or after["name"] != original["name"] or after["object_id"] != original["object_id"]):
            raise FreeCADRefused("FREECAD_HOLE_REVISION_READBACK_MISMATCH")
        origin = after["origin_mm"]
        center = [origin[i] + local_center[i] for i in range(2)]
        net = math.prod(expected) - math.pi*(diameter/2)**2*expected[2]
        if (hole.get("feature_type") != "Part::Cut" or hole.get("feature_id") != "AWLCut"
                or hole.get("tool_id") != "AWLHoleTool" or hole.get("solids") != 1
                or hole.get("diameter_mm") != diameter or len(hole.get("center_xy_mm", ())) != 2
                or any(not math.isclose(a,b,abs_tol=1e-6,rel_tol=0)
                       for a,b in zip(hole["center_xy_mm"], center))
                or not all(hole.get(k) for k in ("valid", "open_at_all_depths", "wall_present", "cylindrical_wall"))
                or not math.isclose(hole.get("volume_mm3", 0), net, rel_tol=1e-7)):
            raise FreeCADRefused("FREECAD_HOLE_READBACK_MISMATCH")
    elif "through_hole" in after:
        raise FreeCADRefused("FREECAD_UNEXPECTED_HOLE")
    preview = render_preview(after)
    return model, preview, dict(host="FreeCAD", version=reader["version"], operation=kind,
                                before_box=primary["before"], box=after, source_sha256=source_digest,
                                **({"hole_anchor_mode":anchor} if resize else {}),
                                result_sha256=_sha(model), preview_sha256=_sha(preview))


def export_review_views(source, *, workspace, source_digest, expected, receipt_identity):
    """Deliver original FCStd plus TechDraw visible edges as three editable 1:1 views."""
    if (not isinstance(source,bytes) or not source.startswith(b"PK\x03\x04")
            or len(source)>16*1024*1024 or _sha(source)!=source_digest):
        raise FreeCADRefused("FREECAD_SOURCE_DIGEST_INVALID")
    try:
        length,width,thick=expected["dimensions_mm"]
        if not all(type(n) in (int,float) and .1<=n<=5000 for n in (length,width,thick)):
            raise ValueError
        hole=expected.get("through_hole")
    except (KeyError,ValueError,TypeError) as exc:
        raise FreeCADRefused("FREECAD_REVIEW_VIEWS_SOURCE_INVALID") from exc
    program,modules=_runtime()
    with tempfile.TemporaryDirectory(dir=workspace,prefix="awl-freecad-review-") as folder:
        root=Path(folder)
        original=root/"input.FCStd"
        original.write_bytes(source)
        read=_run((program,modules),{"kind":"export_review_views"},root/"write")
        if read["after"]!=expected or original.read_bytes()!=source or (root/"write/source.FCStd").read_bytes()!=source:
            raise FreeCADRefused("FREECAD_REVIEW_VIEWS_SOURCE_CHANGED")
        native_path=root/"write/native-views.json"
        try:
            with native_path.open("rb") as raw:
                blobs=json.loads(raw.read(24*1024+1))
        except (OSError,ValueError) as exc:
            raise FreeCADRefused("FREECAD_REVIEW_VIEWS_NATIVE_INVALID") from exc
    if not isinstance(blobs,dict) or set(blobs)!={"top","front","right"}:
        raise FreeCADRefused("FREECAD_REVIEW_VIEWS_NATIVE_INVALID")
    number=r"[-+]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][-+]?[0-9]+)?"
    segment=re.compile(rf"\s*M\s+({number})\s+({number})\s+L\s+({number})\s+({number})\s*")
    def equal(a,b):
        return math.isclose(a,b,rel_tol=0,abs_tol=.015)
    def fmt(value):
        return format(value,".12g")
    margin, gap = 16,30
    layouts={
        "top": ((length,width),(margin,margin),lambda x,y:(x,-y)),
        "front": ((length,thick),(margin,margin+width+gap),lambda x,y:(y,x)),
        "right": ((width,thick),(margin+length+gap,margin+width+gap),lambda x,y:(-y,-x)),
    }
    sheet_w=2*margin+length+gap+width
    sheet_h=2*margin+width+gap+thick+12
    page=ET.Element("svg",{"xmlns":"http://www.w3.org/2000/svg","width":fmt(sheet_w)+"mm",
                           "height":fmt(sheet_h)+"mm","viewBox":"0 0 "+fmt(sheet_w)+" "+fmt(sheet_h)})
    for name,(dims,origin,project) in layouts.items():
        try:
            raw=blobs[name]
            if not isinstance(raw,str) or len(raw)>8000 or "<!" in raw:
                raise ValueError
            block=ET.fromstring(raw)
            if (block.tag!="g" or block.get("transform")!="scale(1, -1)" or
                    len(block)!=(5 if name=="top" and hole else 4)):
                raise ValueError
            lines, circles = [],[]
            for node in block:
                if len(node):
                    raise ValueError
                if node.tag=="path":
                    match=segment.fullmatch(node.get("d",""))
                    if not match:
                        raise ValueError
                    values=list(map(float,match.groups()))
                    lines.append([project(*values[:2]),project(*values[2:])])
                elif node.tag=="circle" and name=="top" and hole:
                    circles.append((*project(float(node.attrib["cx"]),float(node.attrib["cy"])),float(node.attrib["r"])))
                else:
                    raise ValueError
            if len(lines)!=4 or len(circles)!=(1 if name=="top" and hole else 0):
                raise ValueError
            points=[point for line in lines for point in line]
            if any(not math.isfinite(v) for point in points+circles for v in point):
                raise ValueError
            low=[min(p[i] for p in points) for i in (0,1)]
            high=[max(p[i] for p in points) for i in (0,1)]
            if not all(equal(b-a,target) for a,b,target in zip(low,high,dims)):
                raise ValueError
            def corner(pt):
                state=tuple(0 if equal(pt[i],low[i]) else 1 if equal(pt[i],high[i]) else -1 for i in (0,1))
                if -1 in state:
                    raise ValueError
                return state
            edges={frozenset(map(corner,line)) for line in lines}
            if edges!={frozenset(pair) for pair in (((0,0),(0,1)),((0,0),(1,0)),
                                                     ((0,1),(1,1)),((1,0),(1,1)))}:
                raise ValueError
            group=ET.SubElement(page,"g",{"id":name+"-view","transform":"translate("+','.join(map(fmt,origin))+")",
                                          "fill":"none","stroke":"#172533","stroke-width":"0.25"})
            for i,line in enumerate(lines,1):
                coords=[fmt(n-low[axis]) for point in line for axis,n in enumerate(point)]
                ET.SubElement(group,"path",{"id":name+"-edge-"+str(i),
                                            "d":"M "+" ".join(coords[:2])+" L "+" ".join(coords[2:])})
            if circles:
                cx,cy,r=circles[0]
                ox,oy,_=expected["origin_mm"]
                hx,hy=hole["center_xy_mm"]
                local=(cx-low[0],cy-low[1],r)
                target=(hx-ox,width-(hy-oy),hole["diameter_mm"]/2)
                if not all(equal(a,b) for a,b in zip(local,target)):
                    raise ValueError
                ET.SubElement(group,"circle",dict(zip(("cx","cy","r"),map(fmt,local)),id="top-through-hole"))
            label=ET.SubElement(page,"text",{"id":name+"-label","x":fmt(origin[0]),"y":fmt(origin[1]-3),
                                              "font-size":"4","fill":"#172533"})
            label.text=name.upper()+" / "+" x ".join(map(fmt,dims))+" mm"
        except (ValueError,TypeError,KeyError,ET.ParseError) as exc:
            raise FreeCADRefused("FREECAD_REVIEW_VIEWS_NATIVE_GEOMETRY_MISMATCH") from exc
    svg=ET.tostring(page,encoding="utf-8",xml_declaration=True)
    manifest={"format":"awl-cad-review-package-v1","unit":"mm","svg_scale":"1:1",
              "purpose":"VISIBLE_GEOMETRY_REVIEW_ONLY","host":{"name":"FreeCAD","version":read["version"],"engine":"TechDraw"},
              "binding":receipt_identity,"source_sha256":source_digest,"artwork_sha256":_sha(svg),
              "dimensions_mm":[length,width,thick],"view_dimensions_mm":{k:list(x[0]) for k,x in layouts.items()},
              "hole":None if not hole else {"diameter_mm":hole["diameter_mm"],"center_xy_mm":hole["center_xy_mm"]}}
    return review_package_zip(source,svg,manifest),manifest


def review_package_zip(source, svg, manifest, annotated=None):
    items=[("original.FCStd",source),("orthographic-review.svg",svg),
           ("provenance.json",json.dumps(manifest,sort_keys=True,allow_nan=False).encode("utf-8"))]
    if annotated is not None:
        items.append(("inkscape-review-annotated.svg",annotated))
    archive=io.BytesIO()
    with zipfile.ZipFile(archive,"w") as z:
        for name,data in items:
            info=zipfile.ZipInfo(name)
            z.writestr(info,data,compress_type=zipfile.ZIP_DEFLATED)
    return archive.getvalue()


def tessellate_verified_step(step, *, workspace, expected):
    """Internal only: re-read the just-verified STEP from this bound native result."""
    if (not isinstance(step,bytes) or not step.startswith(b"ISO-10303-21;")
            or len(step)>16*1024*1024 or not all(.1<=n<=5000 for n in expected["dimensions_mm"])):
        raise FreeCADRefused("FREECAD_STEP_MESH_SCOPE_UNSUPPORTED")
    with tempfile.TemporaryDirectory(dir=workspace,prefix="awl-step-tessellate-") as folder:
        root=Path(folder)
        (root/"input.step").write_bytes(step)
        result=_run(_runtime(),{"kind":"tessellate_step"},root/"read")
        if (root/"read/source.step").read_bytes()!=step:
            raise FreeCADRefused("FREECAD_STEP_MESH_SOURCE_CHANGED")
    snapshot=result["step_snapshot"]
    if (not snapshot["valid"] or snapshot["solids"]!=1
            or any(not math.isclose(a,b,rel_tol=0,abs_tol=1e-6) for a,b in
                   zip(snapshot["bounds_mm"]+snapshot["origin_mm"],expected["dimensions_mm"]+expected["origin_mm"]))):
        raise FreeCADRefused("FREECAD_STEP_MESH_READBACK_MISMATCH")
    return result


def step_blender_package(source,step,blend,manifest):
    output=io.BytesIO()
    with zipfile.ZipFile(output,"w") as z:
        for name,data in (("original.FCStd",source),("interchange.step",step),("editable-mesh.blend",blend),
                          ("provenance.json",json.dumps(manifest,sort_keys=True,allow_nan=False).encode("utf-8"))):
            z.writestr(zipfile.ZipInfo(name),data,compress_type=zipfile.ZIP_DEFLATED)
    return output.getvalue()
