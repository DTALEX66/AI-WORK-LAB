# SPDX-License-Identifier: MIT
"""Typed native Inkscape edits of workbench-generated CAD artwork."""
import hashlib
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from xml.etree import ElementTree as ET

from backend.core.design_runtime_paths import inkscape_windows
from backend.core.freecad_svg import project_top_view

SVG = "{http://www.w3.org/2000/svg}"
INK = "{http://www.inkscape.org/namespaces/inkscape}"
COLORS = {"warm": "#f1d8a8", "ice": "#b9e6ff"}


class InkscapeRefused(ValueError):
    pass


def _digest(data):
    return "sha256:" + hashlib.sha256(data).hexdigest()


def runtime_binary():
    configured = os.environ.get("AWL_INKSCAPE_BIN")
    program = (Path(configured) if configured is not None else
               inkscape_windows(os.environ) if sys.platform == "win32" else Path("/usr/bin/inkscape"))
    if program is None or not program.is_absolute() or not program.is_file():
        raise InkscapeRefused("INKSCAPE_RUNTIME_NOT_AVAILABLE")
    return program


def edit_cad_title(cad_receipt, title, palette, *, workspace, add_accent=False):
    if (not isinstance(title, str) or not title or title != title.strip()
            or not title.isprintable() or len(title) > 48):
        raise InkscapeRefused("INKSCAPE_TITLE_INVALID")
    if not isinstance(palette, str) or palette not in COLORS:
        raise InkscapeRefused("INKSCAPE_PALETTE_INVALID")
    program = runtime_binary()
    try:
        source = project_top_view(cad_receipt)
        doc = ET.fromstring(source)
    except (ValueError, TypeError, ET.ParseError) as exc:
        raise InkscapeRefused("INKSCAPE_SOURCE_PROJECTION_INVALID") from exc
    width, height = cad_receipt["box"]["dimensions_mm"][:2]
    path = doc.find(f".//{SVG}path")
    source_geometry = dict(path.attrib)
    page = {key: doc.get(key) for key in ("width", "height", "viewBox")}
    # Keep a separately named native layer and live text. The actual fill edit and
    # save are performed by Inkscape, not by changing the output ourselves.
    layer = ET.SubElement(doc, SVG+"g", {"id": "awl-artwork", INK+"groupmode": "layer", INK+"label": "Artwork"})
    x, y = width*.07, height*.15
    size = min(width*.026, height*.052)
    accent = {"id": "awl-accent", "x": format(x,".10g"), "y": format(height*.18,".10g"),
              "width": format(width*.085,".10g"), "height": format(height*.012,".10g"),
              "fill": COLORS[palette]}
    if add_accent:
        ET.SubElement(layer, SVG+"rect", accent)
    caption = ET.SubElement(layer, SVG+"text",
                            {"id": "awl-title", "x": format(x,".10g"), "y": format(y,".10g"),
                             "font-family": "sans-serif", "font-size": format(size,".10g"), "fill": "#ffffff"})
    caption.text = title
    with tempfile.TemporaryDirectory(dir=workspace, prefix="awl-inkscape-") as folder:
        directory = Path(folder)
        (directory/"template.svg").write_bytes(ET.tostring(doc, encoding="utf-8", xml_declaration=True,
                                                          default_namespace=None))
        env = {**os.environ, "XDG_CONFIG_HOME": str(directory/"config"),
               "XDG_CACHE_HOME": str(directory/"cache"), "XDG_DATA_HOME": str(directory/"data"),
               "INKSCAPE_PROFILE_DIR": str(directory/"inkscape-profile")}
        def run(args):
            return subprocess.run([str(program), *args], cwd=directory, env=env,
                                  stdin=subprocess.DEVNULL, capture_output=True, timeout=18, check=True).stdout
        try:
            version = run(["--version"]).decode("utf-8", "replace").splitlines()[0].strip()
            if not version.startswith("Inkscape "):
                raise InkscapeRefused("INKSCAPE_VERSION_INVALID")
            run(["--batch-process", "template.svg",
                 "--actions=select-by-id:awl-title;object-set-attribute:fill,"
                 + COLORS[palette] + ";export-filename:result.svg;export-do"])
            native = (directory/"result.svg").read_bytes()
            if len(native)>256*1024:
                raise InkscapeRefused("INKSCAPE_NATIVE_SIZE_INVALID")
            saved = ET.fromstring(native)
            group = saved.find(f"./{SVG}g[@id='geometry']")
            base = group.find(f"{SVG}path[@id='panel-silhouette']") if group is not None else None
            part = saved.find(f"./{SVG}g[@id='awl-artwork']")
            text = part.find(f"{SVG}text[@id='awl-title']") if part is not None else None
            mark = part.find(f"{SVG}rect[@id='awl-accent']") if part is not None else None
            if add_accent and (mark is None or dict(mark.attrib) != accent):
                raise InkscapeRefused("INKSCAPE_NATIVE_READBACK_MISMATCH")
            if (base is None or dict(group.attrib) != {"id": "geometry"} or saved.get("transform") is not None
                    or dict(base.attrib) != source_geometry or len(saved.findall(f".//{SVG}path")) != 1
                    or not all(saved.get(k)==v for k,v in page.items())
                    or part is None or part.get(INK+"groupmode") != "layer"
                    or text is None or text.text != title or text.get("fill") != COLORS[palette]):
                raise InkscapeRefused("INKSCAPE_NATIVE_READBACK_MISMATCH")
            rows = run(["result.svg", "--query-all"]).decode("utf-8", "replace").splitlines()
            outline = next((r for r in rows if r.startswith("panel-silhouette,")), "")
            args = [float(v)*25.4/96 for v in outline.split(",")[1:]]
            if len(args) != 4 or not all(math.isclose(a, b, abs_tol=.003, rel_tol=1e-5)
                                         for a,b in zip(args, [0,0,width,height])):
                raise InkscapeRefused("INKSCAPE_NATIVE_READBACK_MISMATCH")
            hit = next((r for r in rows if r.startswith("awl-title,")), "")
            bounds = [float(v) for v in hit.split(",")[1:]]
            if (len(bounds)!=4 or min(bounds)<0 or min(bounds[2:])<=0
                    or (bounds[0]+bounds[2])*25.4/96 > width
                    or (bounds[1]+bounds[3])*25.4/96 > height):
                raise InkscapeRefused("INKSCAPE_TITLE_OUTSIDE_PAGE")
            run(["result.svg", "--export-area-page", "--export-width=1280", "--export-filename=preview.png"])
            preview = (directory/"preview.png").read_bytes()
            if not preview.startswith(b"\x89PNG\r\n\x1a\n"):
                raise InkscapeRefused("INKSCAPE_PREVIEW_INVALID")
        except InkscapeRefused:
            raise
        except (OSError, subprocess.SubprocessError, ValueError, ET.ParseError, IndexError) as exc:
            raise InkscapeRefused("INKSCAPE_NATIVE_PROCESS_FAILED") from exc
    return native, preview, {"host": "Inkscape", "version": version.strip(), "operation": "color_editable_title",
                             "title": title, "palette": palette, "fill": COLORS[palette],
                             "source_projection_sha256": _digest(source), "result_sha256": _digest(native),
                             "preview_sha256": _digest(preview), "title_id": "awl-title", "dimensions_mm": [width, height],
                             **({"accent_id": "awl-accent"} if add_accent else {})}



def move_artwork_accent(source, receipt, dx, dy, *, workspace):
    return _revise_artwork_accent(source, receipt, dx, dy, workspace=workspace, resize=False)


def resize_artwork_accent(source, receipt, width_mm, height_mm, *, workspace):
    return _revise_artwork_accent(source, receipt, width_mm, height_mm, workspace=workspace, resize=True)


def recolor_artwork_accent(source, receipt, fill_hex, *, workspace):
    if not isinstance(fill_hex, str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", fill_hex):
        raise InkscapeRefused("INKSCAPE_ACCENT_FILL_INVALID")
    return _revise_artwork_accent(source, receipt, None, None, workspace=workspace,
                                 resize=False, fill_hex=fill_hex.lower())


def outline_artwork_accent(source, receipt, stroke_hex, stroke_width_mm, *, workspace):
    if not isinstance(stroke_hex, str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", stroke_hex):
        raise InkscapeRefused("INKSCAPE_ACCENT_STROKE_INVALID")
    if type(stroke_width_mm) not in (int, float) or not .1 <= stroke_width_mm <= 25:
        raise InkscapeRefused("INKSCAPE_ACCENT_STROKE_WIDTH_INVALID")
    # Round-trip the actual serialized value used by Inkscape and the bounds check.
    width = float(format(stroke_width_mm, ".12g"))
    return _revise_artwork_accent(source, receipt, None, None, workspace=workspace,
                                 resize=False, stroke=(stroke_hex.lower(), width))


def _revise_artwork_accent(source, receipt, first, second, *, workspace, resize, fill_hex=None, stroke=None):
    """Change one workbench-created rectangle using fixed Inkscape actions."""
    def valid(value):
        return (type(value) in (int, float) and abs(value) <= 1000 and math.isfinite(value)
                and (value == 0 or abs(value) >= .05))

    if resize:
        if any(type(v) not in (int,float) or not .1 <= v <= 1000 for v in (first,second)):
            raise InkscapeRefused("INKSCAPE_RESIZE_SIZE_INVALID")
    elif fill_hex is None and stroke is None and (not valid(first) or not valid(second) or (first == 0 and second == 0)):
        raise InkscapeRefused("INKSCAPE_MOVE_DISTANCE_INVALID")
    if len(source) > 256*1024 or receipt.get("accent_id") != "awl-accent" or _digest(source) != receipt.get("result_sha256"):
        raise InkscapeRefused("INKSCAPE_ACCENT_SOURCE_INVALID")
    program = runtime_binary()
    width, height = receipt["dimensions_mm"]
    live_ids = ("awl-accent", "awl-title", "panel-silhouette")

    def artwork(svg):
        # Source must be our generated native result; refuse unexpected editable structures.
        if b"<!" in svg or len(svg) > 256*1024:
            raise InkscapeRefused("INKSCAPE_ACCENT_SOURCE_INVALID")
        root = ET.fromstring(svg)
        geometry = root.findall(f"./{SVG}g[@id='geometry']")
        layer = root.findall(f"./{SVG}g[@id='awl-artwork']")
        if (root.tag != SVG+"svg" or root.get("transform") or len(geometry)!=1 or len(layer)!=1
                or len(geometry[0]) != 1 or [node.tag for node in layer[0]] != [SVG+"rect", SVG+"text"]
                or any(len(root.findall(f".//*[@id='{name}']"))!=1 for name in live_ids)
                or geometry[0][0].get("id") != "panel-silhouette"
                or layer[0][0].get("id") != "awl-accent" or layer[0][1].get("id") != "awl-title"):
            raise InkscapeRefused("INKSCAPE_ACCENT_SOURCE_INVALID")
        return root, geometry[0], layer[0], layer[0][0], layer[0][1]

    def attributes(node, ignore=()):
        return {key: val for key, val in node.attrib.items() if key not in ignore}

    def bounds(rows):
        by_id = {}
        for row in rows.decode("utf-8").splitlines():
            name, *coords = row.split(",")
            if name in live_ids:
                vector = [float(value)*25.4/96 for value in coords]
                if (name in by_id or len(vector)!=4 or any(not math.isfinite(x) for x in vector)
                        or min(vector[2:])<=0):
                    raise InkscapeRefused("INKSCAPE_NATIVE_READBACK_MISMATCH")
                by_id[name] = vector
        if by_id.keys() != set(live_ids):
            raise InkscapeRefused("INKSCAPE_NATIVE_READBACK_MISMATCH")
        return by_id

    with tempfile.TemporaryDirectory(dir=workspace, prefix="awl-inkscape-move-") as folder:
        directory = Path(folder)
        (directory/"source.svg").write_bytes(source)
        env = {**os.environ, "XDG_CONFIG_HOME": str(directory/"config"),
               "XDG_CACHE_HOME": str(directory/"cache"), "XDG_DATA_HOME": str(directory/"data"),
               "INKSCAPE_PROFILE_DIR": str(directory/"inkscape-profile")}

        def run(args):
            return subprocess.run([str(program), *args], cwd=directory, env=env,
                                  stdin=subprocess.DEVNULL, capture_output=True, timeout=18, check=True).stdout

        try:
            old, silhouette, layer, accent, label = artwork(source)
            version = run(["--version"]).decode("utf-8", "replace").splitlines()[0].strip()
            if not version.startswith("Inkscape "):
                raise InkscapeRefused("INKSCAPE_VERSION_INVALID")
            previous = bounds(run(["source.svg", "--query-all"]))
            x, y, w, h = previous["awl-accent"]
            intrinsic = {k: float(accent.attrib[k]) for k in ("width","height")}
            before_fill = accent.get("fill", "")
            before_stroke = accent.get("stroke")
            before_stroke_width = accent.get("stroke-width")
            if ((before_stroke is None) != (before_stroke_width is None)
                    or (before_stroke is not None and (
                        not re.fullmatch(r"#[0-9a-fA-F]{6}", before_stroke)
                        or not .1 <= float(before_stroke_width) <= 25))):
                raise InkscapeRefused("INKSCAPE_ACCENT_SOURCE_INVALID")
            outline_width = float(before_stroke_width or "0")
            if stroke is not None:
                color, stroke_width = stroke
                if (old.get("viewBox","").split()!=["0","0",format(width,".15g"),format(height,".15g")]
                        or accent.get("style") is not None
                        or not all(math.isclose(a+outline_width,b,abs_tol=.015,rel_tol=0)
                                   for a,b in zip(intrinsic.values(), (w,h)))):
                    raise InkscapeRefused("INKSCAPE_ACCENT_SOURCE_INVALID")
                if before_stroke == color and outline_width == stroke_width:
                    raise InkscapeRefused("INKSCAPE_ACCENT_STROKE_NO_CHANGE")
                growth = stroke_width - outline_width
                expected = (x-growth/2, y-growth/2, w+growth, h+growth)
                native_action = "object-set-attribute:stroke," + color + ";object-set-attribute:stroke-width," + format(stroke_width, ".12g")
                moving_attributes = ("stroke", "stroke-width")
            elif fill_hex is not None:
                if (not re.fullmatch(r"#[0-9a-fA-F]{6}", before_fill)
                        or accent.get("style") is not None):
                    raise InkscapeRefused("INKSCAPE_ACCENT_SOURCE_INVALID")
                if before_fill.lower() == fill_hex:
                    raise InkscapeRefused("INKSCAPE_ACCENT_FILL_NO_CHANGE")
                expected = (x,y,w,h)
                native_action = "object-set-attribute:fill," + fill_hex
                moving_attributes = ("fill",)
            elif resize:
                # The paired generated viewBox uses 1 SVG unit per mm. Only accept
                # the simple geometry whose intrinsic size matches native query results.
                if (old.get("viewBox","").split()!=["0","0",format(width,".15g"),format(height,".15g")]
                        or not all(math.isclose(a+outline_width,b,abs_tol=.015,rel_tol=0) for a,b in
                                   zip(intrinsic.values(), (w,h)))):
                    raise InkscapeRefused("INKSCAPE_ACCENT_SOURCE_INVALID")
                if math.isclose(w-outline_width,first,abs_tol=.015,rel_tol=0) and math.isclose(h-outline_width,second,abs_tol=.015,rel_tol=0):
                    raise InkscapeRefused("INKSCAPE_RESIZE_NO_CHANGE")
                expected = (x,y,first+outline_width,second+outline_width)
                native_action="object-set-attribute:width,"+format(first,".12g")+";object-set-attribute:height,"+format(second,".12g")
                moving_attributes=("width","height")
            else:
                expected = (x+first,y+second,w,h)
                native_action="transform-translate:"+format(first*96/25.4,".12g")+","+format(second*96/25.4,".12g")
                moving_attributes=("x","y","transform","width","height")
            if min(expected[:2]) < 0 or expected[0]+expected[2] > width or expected[1]+expected[3] > height:
                raise InkscapeRefused("INKSCAPE_ACCENT_OUTSIDE_PAGE")
            run(["--batch-process", "source.svg", "--actions=select-by-id:awl-accent;"
                 +native_action+";export-filename:result.svg;export-do"])
            native = (directory/"result.svg").read_bytes()
            root, new_silhouette, new_layer, mark, title = artwork(native)
            if (any(root.get(k)!=old.get(k) for k in ("width","height","viewBox"))
                    or attributes(layer)!=attributes(new_layer)
                    or attributes(mark, moving_attributes)!=attributes(accent, moving_attributes)
                    or (fill_hex is not None and mark.get("fill") != fill_hex)
                    or (stroke is not None and (mark.get("stroke") != color
                                               or float(mark.get("stroke-width","nan")) != stroke_width))
                    or any(not math.isclose(float(mark.get(k,"nan")),v,abs_tol=1e-5,rel_tol=0)
                           for k,v in zip(("width","height"), (first,second) if resize else intrinsic.values()))
                    or attributes(silhouette)!=attributes(new_silhouette)
                    or attributes(silhouette[0])!=attributes(new_silhouette[0])
                    or attributes(label)!=attributes(title) or label.text!=title.text or len(mark) or len(title)):
                raise InkscapeRefused("INKSCAPE_NATIVE_READBACK_MISMATCH")
            after = bounds(run(["result.svg", "--query-all"]))
            def same(observed, target):
                return all(math.isclose(a,b,abs_tol=.015,rel_tol=0) for a,b in zip(observed,target))
            if (not same(after["awl-accent"], expected)
                    or any(not same(after[name], previous[name]) for name in live_ids[1:])
                    or (directory/"source.svg").read_bytes()!=source):
                raise InkscapeRefused("INKSCAPE_NATIVE_READBACK_MISMATCH")
            run(["result.svg", "--export-area-page", "--export-width=1280", "--export-filename=preview.png"])
            preview = (directory/"preview.png").read_bytes()
            if not preview.startswith(b"\x89PNG\r\n\x1a\n"):
                raise InkscapeRefused("INKSCAPE_PREVIEW_INVALID")
        except InkscapeRefused:
            raise
        except (OSError, subprocess.SubprocessError, UnicodeError, ValueError, ET.ParseError, IndexError) as exc:
            raise InkscapeRefused("INKSCAPE_NATIVE_PROCESS_FAILED") from exc
    return native, preview, {"host":"Inkscape", "version":version,
        "operation":("outline_artwork_accent" if stroke is not None else
                     "recolor_artwork_accent" if fill_hex is not None else
                     "resize_artwork_accent" if resize else "move_artwork_accent"),
        "title":receipt["title"], "fill":receipt["fill"], "title_id":"awl-title", "accent_id":"awl-accent",
        **({"before_accent_stroke":before_stroke, "before_accent_stroke_width_mm":outline_width,
            "accent_stroke":color, "accent_stroke_width_mm":stroke_width} if stroke is not None else
           {"before_accent_fill":before_fill, "accent_fill":fill_hex} if fill_hex is not None else
           {"size_mm":[first,second], "before_size_mm":list(intrinsic.values())} if resize else {"delta_mm":[first,second]}),
        "before_accent_bounds_mm":previous["awl-accent"], "after_accent_bounds_mm":after["awl-accent"],
        "dimensions_mm":[width,height], "result_sha256":_digest(native), "preview_sha256":_digest(preview)}



def check_vector_pdf(data, dimensions):
    """Conservative structural checks for this exact Inkscape PDF 1.4 artwork path.

    This is not a PDF compliance, prepress, font-fidelity, or safety verdict.
    """
    if (not 100 < len(data) <= 4*1024*1024 or not data.startswith(b"%PDF-1.4")
            or not data.rstrip().endswith(b"%%EOF") or b"/Subtype /Image" in data
            or len(re.findall(rb"/Type /Page\b", data)) != 1
            or b"/BaseFont /" not in data or b"/FontFile" not in data):
        raise InkscapeRefused("INKSCAPE_PDF_VECTOR_READBACK_MISMATCH")
    boxes = re.findall(rb"/MediaBox\s*\[\s*0\s+0\s+([0-9.]+)\s+([0-9.]+)\s*\]", data)
    try:
        width, height = dimensions
        points = (width*72/25.4, height*72/25.4)
        if len(boxes) != 1 or not all(math.isclose(float(a), b, rel_tol=0, abs_tol=.05)
                                     for a,b in zip(boxes[0],points)):
            raise InkscapeRefused("INKSCAPE_PDF_PAGE_READBACK_MISMATCH")
    except (TypeError, ValueError) as exc:
        raise InkscapeRefused("INKSCAPE_PDF_PAGE_READBACK_MISMATCH") from exc


def export_vector_pdf(source, receipt, *, workspace):
    """Derive a single-page vector PDF with live text from the exact generated artwork."""
    if (len(source)>256*1024 or _digest(source)!=receipt.get("result_sha256")
            or receipt.get("operation") not in ("color_editable_title","move_artwork_accent","resize_artwork_accent",
                                               "recolor_artwork_accent","outline_artwork_accent","return_external_title","place_verified_title")):
        raise InkscapeRefused("INKSCAPE_PDF_SOURCE_INVALID")
    program = runtime_binary()
    with tempfile.TemporaryDirectory(dir=workspace, prefix="awl-inkscape-pdf-") as folder:
        directory = Path(folder)
        (directory/"source.svg").write_bytes(source)
        env = {**os.environ, "XDG_CONFIG_HOME": str(directory/"config"),
               "XDG_CACHE_HOME": str(directory/"cache"), "XDG_DATA_HOME": str(directory/"data"),
               "INKSCAPE_PROFILE_DIR": str(directory/"inkscape-profile")}
        try:
            subprocess.run([str(program),"source.svg","--export-area-page","--export-pdf-version=1.4",
                            "--export-filename=layout.pdf"], cwd=directory, env=env, stdin=subprocess.DEVNULL,
                           capture_output=True, timeout=25, check=True)
            with (directory/"layout.pdf").open("rb") as f:
                data = f.read(4*1024*1024+1)
            check_vector_pdf(data, receipt.get("dimensions_mm"))
            if (directory/"source.svg").read_bytes()!=source:
                raise InkscapeRefused("INKSCAPE_PDF_SOURCE_CHANGED")
        except InkscapeRefused:
            raise
        except (OSError, subprocess.SubprocessError) as exc:
            raise InkscapeRefused("INKSCAPE_PDF_NATIVE_PROCESS_FAILED") from exc
    return data


def export_editable_title(source, receipt, *, workspace):
    """Reusable isolated title artwork; no page-wide PDF, outline, or embedded font."""
    if (not 0 < len(source) <= 256*1024 or b"<!" in source or _digest(source) != receipt.get("result_sha256")
            or receipt.get("title_id") != "awl-title"):
        raise InkscapeRefused("INKSCAPE_TITLE_ASSET_SOURCE_INVALID")
    program = runtime_binary()
    with tempfile.TemporaryDirectory(dir=workspace, prefix="awl-inkscape-title-") as folder:
        directory = Path(folder)
        (directory/"source.svg").write_bytes(source)
        env = {**os.environ, "XDG_CONFIG_HOME": str(directory/"config"),
               "XDG_CACHE_HOME": str(directory/"cache"), "XDG_DATA_HOME": str(directory/"data"),
               "INKSCAPE_PROFILE_DIR": str(directory/"inkscape-profile")}
        def run(*args):
            return subprocess.run([str(program), *args], cwd=directory, env=env, stdin=subprocess.DEVNULL,
                                  capture_output=True, timeout=20, check=True).stdout

        def bounds(svg):
            x, y, w, h = [float(run(svg, "--query-id=awl-title", "--query-"+dim)) * 25.4 / 96
                         for dim in ("x", "y", "width", "height")]
            if not all(math.isfinite(v) for v in (x,y,w,h)) or min(w,h)<=0:
                raise InkscapeRefused("INKSCAPE_TITLE_ASSET_BOUNDS_MISMATCH")
            return x,y,w,h
        try:
            origin = ET.fromstring(source)
            titles = origin.findall(f"./{SVG}g[@id='awl-artwork']/{SVG}text[@id='awl-title']")
            if len(titles)!=1 or len(origin.findall(".//*[@id='awl-title']"))!=1:
                raise InkscapeRefused("INKSCAPE_TITLE_ASSET_SOURCE_INVALID")
            title = titles[0]
            if (len(title) or title.text != receipt.get("title") or
                    set(title.attrib) != {"id","x","y","font-family","font-size","fill"}):
                raise InkscapeRefused("INKSCAPE_TITLE_ASSET_SOURCE_INVALID")
            x,y,w,h = bounds("source.svg")
            run("source.svg", "--export-id=awl-title", "--export-id-only", "--export-filename=native-title.svg")
            with (directory/"native-title.svg").open("rb") as file:
                raw = file.read(32*1024+1)
            if len(raw)>32*1024 or b"<!" in raw:
                raise InkscapeRefused("INKSCAPE_TITLE_ASSET_READBACK_MISMATCH")
            native = ET.fromstring(raw)
            artwork = native.findall(f"./{SVG}g[@id='awl-artwork']")
            groups = [item for item in native if item.tag==SVG+"g"]
            if (native.tag != SVG+"svg" or len(artwork)!=1 or len(groups)!=1 or len(artwork[0])!=1
                    or artwork[0][0].tag!=SVG+"text" or len(artwork[0][0])
                    or artwork[0][0].text!=title.text
                    or not re.fullmatch(r"translate\([0-9.eE+ ,\-]+\)", artwork[0].get("transform",""))):
                raise InkscapeRefused("INKSCAPE_TITLE_ASSET_READBACK_MISMATCH")
            # Inkscape normalizes a unitless SVG font size to the equivalent px value.
            crop_title = artwork[0][0]
            def equivalent(attrs):
                return {**attrs, "font-size":float(attrs["font-size"].removesuffix("px"))}
            if equivalent(crop_title.attrib) != equivalent(title.attrib):
                raise InkscapeRefused("INKSCAPE_TITLE_ASSET_READBACK_MISMATCH")
            # Strip non-artwork metadata and keep only Inkscape's crop and live text.
            # Retain the live native text and its validated crop translation.
            page = ET.Element("svg", {"xmlns":"http://www.w3.org/2000/svg",
                **{key:native.attrib[key] for key in ("width","height","viewBox")}})
            group = ET.SubElement(page, "g", {"id":"awl-artwork", "transform":artwork[0].attrib["transform"]})
            ET.SubElement(group, "text", crop_title.attrib).text = title.text
            data = ET.tostring(page, encoding="utf-8", xml_declaration=True)
            (directory/"asset.svg").write_bytes(data)
            actual_x,actual_y,actual_w,actual_h = bounds("asset.svg")
            width,height = (float(native.attrib[k].removesuffix("mm")) for k in ("width","height"))
            if (not all(native.attrib[k].endswith("mm") for k in ("width","height"))
                    or not all(math.isclose(a,b,rel_tol=0,abs_tol=.015) for a,b in
                               zip((actual_x,actual_y,actual_w,actual_h,width,height),(0,0,w,h,w,h)))
                    or (directory/"source.svg").read_bytes()!=source):
                raise InkscapeRefused("INKSCAPE_TITLE_ASSET_BOUNDS_MISMATCH")
            return data,[width,height]
        except InkscapeRefused:
            raise
        except (OSError, subprocess.SubprocessError, ValueError, ET.ParseError, KeyError) as exc:
            raise InkscapeRefused("INKSCAPE_TITLE_ASSET_NATIVE_PROCESS_FAILED") from exc


def review_callout(value):
    if (not isinstance(value,dict) or set(value)!={"view","x_percent","y_percent","text"}
            or value["view"] not in ("top","front","right")
            or any(type(value[key]) not in (int,float) or not 0<=value[key]<=100 for key in ("x_percent","y_percent"))):
        raise InkscapeRefused("INKSCAPE_CALLOUT_TARGET_INVALID")
    text=value["text"]
    if (not isinstance(text,str) or not text.strip() or len(text.strip())>70
            or not text.strip().isprintable()):
        raise InkscapeRefused("INKSCAPE_CALLOUT_TEXT_INVALID")
    return {**value,"text":text.strip()}


def annotate_cad_review(svg, manifest, callout, *, workspace):
    """Use Inkscape to emit and independently read one live note on a TechDraw sheet."""
    if (not isinstance(svg,bytes) or len(svg)>32*1024 or b"<!" in svg
            or _digest(svg)!=manifest.get("artwork_sha256")):
        raise InkscapeRefused("INKSCAPE_CALLOUT_SOURCE_INVALID")
    callout=review_callout(callout)
    program=runtime_binary()
    def fmt(v):
        return format(v,".12g")
    def elements(root, prefix):
        found=root.findall(f".//*[@id='{prefix}']")
        if len(found)!=1:
            raise InkscapeRefused("INKSCAPE_CALLOUT_READBACK_MISMATCH")
        return found[0]
    def artwork(root):
        return [(name, tuple((n.tag,n.attrib,n.text.strip() if n.text else "") for n in elements(root,name).iter()))
                for name in ("top-view","front-view","right-view","top-label","front-label","right-label")]
    with tempfile.TemporaryDirectory(dir=workspace,prefix="awl-cad-ink-review-") as folder:
        directory=Path(folder)
        (directory/"unmarked.svg").write_bytes(svg)
        env={**os.environ,"XDG_CONFIG_HOME":str(directory/"config"),"XDG_CACHE_HOME":str(directory/"cache"),
             "XDG_DATA_HOME":str(directory/"data"),"INKSCAPE_PROFILE_DIR":str(directory/"profile")}
        def run(*args):
            return subprocess.run([str(program),*args],cwd=directory,env=env,stdin=subprocess.DEVNULL,
                                  capture_output=True,timeout=25,check=True).stdout
        try:
            root=ET.fromstring(svg)
            old_art=artwork(root)
            w,h=[float(v) for v in root.attrib["viewBox"].split()[2:]]
            old_page=[float(root.attrib[k].removesuffix("mm")) for k in ("width","height")]
            if old_page!=[w,h] or root.attrib["viewBox"].split()[:2]!=["0","0"]:
                raise InkscapeRefused("INKSCAPE_CALLOUT_SOURCE_INVALID")
            transform=elements(root,callout["view"]+"-view").attrib["transform"]
            ox,oy=map(float,transform.removeprefix("translate(").removesuffix(")").split(","))
            vx,vy=manifest["view_dimensions_mm"][callout["view"]]
            tx=ox+vx*callout["x_percent"]/100
            ty=oy+vy*callout["y_percent"]/100
            note_x=w+12
            note_y=max(11,min(h-8,ty))
            new_w=w+24+6*len(callout["text"])
            root.set("width",fmt(new_w)+"mm")
            root.set("viewBox","0 0 "+fmt(new_w)+" "+fmt(h))
            layer=ET.SubElement(root,SVG+"g",{"id":"awl-review-callout",INK+"groupmode":"layer",
                                             INK+"label":"Review note (not approval)"})
            ET.SubElement(layer,SVG+"path",{"id":"awl-review-leader","fill":"none","stroke":"#176a52",
                "stroke-width":"0.4","d":"M "+fmt(tx)+" "+fmt(ty)+" L "+fmt(note_x-4)+" "+fmt(note_y)})
            ET.SubElement(layer,SVG+"circle",{"id":"awl-review-point","fill":"#176a52",
                                               "cx":fmt(tx),"cy":fmt(ty),"r":"1.5"})
            ET.SubElement(layer,SVG+"text",{"id":"awl-review-note","x":fmt(note_x),"y":fmt(note_y),"font-size":"5",
                                             "font-family":"sans-serif"}).text=callout["text"]
            ET.ElementTree(root).write(directory/"candidate.svg",encoding="utf-8",xml_declaration=True)
            version=run("--version").decode().splitlines()[0]
            if not version.startswith("Inkscape "):
                raise InkscapeRefused("INKSCAPE_CALLOUT_READBACK_MISMATCH")
            run("--batch-process","candidate.svg","--actions=select-by-id:awl-review-note;"
                "object-set-attribute:fill,#176a52;export-filename:annotated.svg;export-do")
            with (directory/"annotated.svg").open("rb") as stream:
                data=stream.read(64*1024+1)
            if len(data)>64*1024 or b"<!" in data:
                raise InkscapeRefused("INKSCAPE_CALLOUT_READBACK_MISMATCH")
            final=ET.fromstring(data)
            note=elements(final,"awl-review-note")
            if (artwork(final)!=old_art or note.tag!=SVG+"text" or note.text!=callout["text"]
                    or note.get("fill")!="#176a52"
                    or elements(final,"awl-review-callout").get(INK+"groupmode")!="layer"):
                raise InkscapeRefused("INKSCAPE_CALLOUT_READBACK_MISMATCH")
            def bounds(name):
                entries={}
                for line in run(name,"--query-all").decode().splitlines():
                    key,*values=line.split(",")
                    if key in ("top-view","front-view","right-view","awl-review-note"):
                        entries[key]=list(map(float,values))
                return entries
            original=bounds("unmarked.svg")
            amended=bounds("annotated.svg")
            before_keys={"top-view","front-view","right-view"}
            if (set(original)!=before_keys or set(amended)!=before_keys|{"awl-review-note"}
                    or any(len(amended[k])!=4 or amended[k]!=original[k] for k in before_keys)
                    or (directory/"unmarked.svg").read_bytes()!=svg):
                raise InkscapeRefused("INKSCAPE_CALLOUT_GEOMETRY_CHANGED")
            nx,ny,nw,nh=[v*25.4/96 for v in amended["awl-review-note"]]
            if not (note_x-.1 <= nx < new_w and 0 <= ny < h and nw>0 and nh>0
                    and nx+nw <= new_w and ny+nh <= h):
                raise InkscapeRefused("INKSCAPE_CALLOUT_LABEL_OUTSIDE_PAGE")
            return data,{"host":"Inkscape","version":version,"sha256":_digest(data),"view":callout["view"],
                         "target_percent":[callout["x_percent"],callout["y_percent"]],
                         "target_sheet_mm":[tx,ty],"purpose":"LOCAL_HUMAN_CALLOUT_NOT_APPROVAL"}
        except InkscapeRefused:
            raise
        except (OSError,subprocess.SubprocessError,ValueError,TypeError,KeyError,ET.ParseError,IndexError) as exc:
            raise InkscapeRefused("INKSCAPE_CALLOUT_NATIVE_PROCESS_FAILED") from exc


def return_external_title(source, receipt, submitted, expected_input_sha, *, workspace):
    """Read a constrained external title edit; never open the uploaded XML in Inkscape."""
    if (not isinstance(submitted,bytes) or not 0<len(submitted)<=256*1024
            or _digest(submitted)!=expected_input_sha):
        raise InkscapeRefused("INKSCAPE_EXTERNAL_INPUT_MISMATCH")
    if (not 0<len(source)<=256*1024 or _digest(source)!=receipt.get("result_sha256")
            or receipt.get("title_id")!="awl-title"):
        raise InkscapeRefused("INKSCAPE_EXTERNAL_SOURCE_INVALID")
    sod="{http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd}"
    # Inert stdlib XML parsing with no DTD/entities, external links, stylesheet PI or scripting.
    if b"<!" in submitted or b"\x00" in submitted or b"<?" in re.sub(rb"^\s*<\?xml\s[^?]*\?>", b"", submitted, count=1):
        raise InkscapeRefused("INKSCAPE_EXTERNAL_XML_UNSUPPORTED")
    try:
        base=ET.fromstring(source)
        upload=ET.fromstring(submitted.decode("utf-8"))
    except (UnicodeError,ET.ParseError) as exc:
        raise InkscapeRefused("INKSCAPE_EXTERNAL_XML_UNSUPPORTED") from exc
    def title(root):
        found=root.findall(f"./{SVG}g[@id='awl-artwork']/{SVG}text[@id='awl-title']")
        if len(found)!=1 or len(root.findall(".//*[@id='awl-title']"))!=1 or root.tag!=SVG+"svg":
            raise InkscapeRefused("INKSCAPE_EXTERNAL_TITLE_EXPECTED")
        return found[0]
    original_caption=title(base)
    edited_caption=title(upload)
    if len(original_caption) or original_caption.text!=receipt.get("title"):
        raise InkscapeRefused("INKSCAPE_EXTERNAL_SOURCE_INVALID")
    for node in upload.iter():
        for key,val in node.attrib.items():
            name=key.rsplit("}",1)[-1].lower()
            if (name in ("href","src","base") or name.startswith("on")
                    or re.search(r"url\s*\(|javascript\s*:",val,re.I)):
                raise InkscapeRefused("INKSCAPE_EXTERNAL_XML_UNSUPPORTED")
    def tree_signature(node):
        attrs=dict(node.attrib)
        if node.tag==SVG+"svg":
            # Saving As in Inkscape records filename and app version, not drawing changes.
            attrs.pop(sod+"docname",None)
            attrs.pop(INK+"version",None)
        if node.tag==sod+"namedview" and not len(node):
            return (node.tag,)
        is_title=node.tag==SVG+"text" and node.get("id")=="awl-title"
        if is_title:
            attrs.pop("fill",None)
            size=attrs.get("font-size")
            if size and re.fullmatch(r"[0-9]+(?:\.[0-9]+)?(?:px)?",size):
                attrs["font-size"]=format(float(size.removesuffix("px")),".12g")
        return (node.tag,attrs,None if is_title else (node.text or "").strip(),
                () if is_title else tuple(tree_signature(ch) for ch in node))
    if tree_signature(upload)!=tree_signature(base):
        raise InkscapeRefused("INKSCAPE_EXTERNAL_NON_TITLE_CHANGE")
    if len(edited_caption)>1:
        raise InkscapeRefused("INKSCAPE_EXTERNAL_SINGLE_LINE_ONLY")
    text=edited_caption.text or ""
    if len(edited_caption):
        span=edited_caption[0]
        if (span.tag!=SVG+"tspan" or len(span) or text.strip() or (span.tail or "").strip()
                or set(span.attrib)-{"id","x","y",sod+"role"}
                or span.get(sod+"role","line")!="line"
                or any(span.get(axis,original_caption.get(axis))!=original_caption.get(axis) for axis in "xy")):
            raise InkscapeRefused("INKSCAPE_EXTERNAL_SINGLE_LINE_ONLY")
        text=span.text or ""
    fill=edited_caption.get("fill","")
    if (not 0<len(text.encode("utf-8"))<=96 or not text.isprintable() or text.strip()!=text
            or not re.fullmatch(r"#[0-9a-fA-F]{6}",fill)):
        raise InkscapeRefused("INKSCAPE_EXTERNAL_TITLE_INVALID")
    fill=fill.lower()
    if text==original_caption.text and fill==original_caption.get("fill"):
        raise InkscapeRefused("INKSCAPE_EXTERNAL_TITLE_NO_CHANGE")
    original_title=original_caption.text
    original_fill=original_caption.get("fill")
    original_caption.text=text
    program=runtime_binary()
    with tempfile.TemporaryDirectory(dir=workspace,prefix="awl-ink-return-") as folder:
        directory=Path(folder)
        (directory/"trusted.svg").write_bytes(ET.tostring(base,encoding="utf-8",xml_declaration=True))
        env={**os.environ,"XDG_CONFIG_HOME":str(directory/"config"),"XDG_CACHE_HOME":str(directory/"cache"),
             "XDG_DATA_HOME":str(directory/"data"),"INKSCAPE_PROFILE_DIR":str(directory/"profile")}
        def run(*args):
            return subprocess.run([str(program),*args],cwd=directory,env=env,stdin=subprocess.DEVNULL,
                                  capture_output=True,timeout=18,check=True).stdout
        try:
            version=run("--version").decode().splitlines()[0]
            run("--batch-process","trusted.svg","--actions=select-by-id:awl-title;object-set-attribute:fill,"+fill+
                ";export-filename:result.svg;export-do")
            with (directory/"result.svg").open("rb") as stream:
                native=stream.read(256*1024+1)
            saved=ET.fromstring(native)
            measured=title(saved)
            if (len(native)>256*1024 or len(measured) or measured.text!=text or measured.get("fill")!=fill
                    or not version.startswith("Inkscape ") or tree_signature(base)!=tree_signature(saved)):
                raise InkscapeRefused("INKSCAPE_EXTERNAL_READBACK_MISMATCH")
            hits=[line.split(",")[1:] for line in run("result.svg","--query-all").decode().splitlines()
                  if line.startswith("awl-title,")]
            if len(hits)!=1 or len(hits[0])!=4:
                raise InkscapeRefused("INKSCAPE_EXTERNAL_READBACK_MISMATCH")
            x,y,w,h=[float(v)*25.4/96 for v in hits[0]]
            pw,ph=receipt["dimensions_mm"]
            if not min(x,y)>=0 or not min(w,h)>0 or not (x+w<=pw and y+h<=ph):
                raise InkscapeRefused("INKSCAPE_TITLE_OUTSIDE_PAGE")
            run("result.svg","--export-area-page","--export-width=1280","--export-filename=preview.png")
            preview=(directory/"preview.png").read_bytes()
            if not preview.startswith(b"\x89PNG\r\n\x1a\n"):
                raise InkscapeRefused("INKSCAPE_PREVIEW_INVALID")
        except InkscapeRefused:
            raise
        except (OSError,subprocess.SubprocessError,ValueError,KeyError,ET.ParseError,IndexError) as exc:
            raise InkscapeRefused("INKSCAPE_EXTERNAL_NATIVE_PROCESS_FAILED") from exc
    return native,preview,{"host":"Inkscape","version":version,"operation":"return_external_title",
        "title":text,"fill":fill,"before_title":original_title,"before_fill":original_fill,"title_id":"awl-title",
        **({"accent_id":"awl-accent"} if receipt.get("accent_id")=="awl-accent" else {}),
        "dimensions_mm":receipt["dimensions_mm"],"external_input_sha256":expected_input_sha,
        "result_sha256":_digest(native),"preview_sha256":_digest(preview)}


def render_revision_diff(source, candidate, source_receipt, candidate_receipt, *, workspace):
    """Same-engine visual signal for matched native versions, not a review verdict."""
    import io
    from PIL import Image, ImageChops, ImageOps
    for data, receipt in ((source,source_receipt),(candidate,candidate_receipt)):
        if (not 0<len(data)<=256*1024 or b"<!" in data or _digest(data)!=receipt.get("result_sha256")
                or receipt.get("title_id")!="awl-title"):
            raise InkscapeRefused("INKSCAPE_DIFF_NATIVE_INVALID")
    try:
        w,h=source_receipt["dimensions_mm"]
        if (candidate_receipt.get("dimensions_mm")!=[w,h] or not (0<w<=100000 and 0<h<=100000)
                or not .1<=w/h<=10):
            raise ValueError
        for data in (source,candidate):
            page=ET.fromstring(data)
            if page.tag!=SVG+"svg" or page.get("transform"):
                raise ValueError
            if (any(not page.attrib[axis].endswith("mm") for axis in ("width","height"))
                    or [float(page.attrib[axis].removesuffix("mm")) for axis in ("width","height")]!=[w,h]
                    or list(map(float,page.attrib["viewBox"].split()))!=[0,0,w,h]):
                raise ValueError
    except (KeyError,TypeError,ValueError,ET.ParseError) as exc:
        raise InkscapeRefused("INKSCAPE_DIFF_INCOMPATIBLE_PAGES") from exc
    program=runtime_binary()
    pixel_width=min(1024,int(1536*w/h))
    with tempfile.TemporaryDirectory(dir=workspace,prefix="awl-inkscape-diff-") as folder:
        directory=Path(folder)
        env={**os.environ,"XDG_CONFIG_HOME":str(directory/"config"),"XDG_CACHE_HOME":str(directory/"cache"),
             "XDG_DATA_HOME":str(directory/"data"),"INKSCAPE_PROFILE_DIR":str(directory/"profile")}
        def run(*args):
            return subprocess.run([str(program),*args],cwd=directory,env=env,stdin=subprocess.DEVNULL,
                                  capture_output=True,timeout=20,check=True).stdout
        def render(name, data):
            path=directory/(name+".svg")
            path.write_bytes(data)
            run(path.name,"--export-area-page","--export-width="+str(pixel_width),
                "--export-background=#ffffff","--export-background-opacity=1","--export-filename="+name+".png")
            image_path=directory/(name+".png")
            if image_path.stat().st_size>12*1024*1024 or path.read_bytes()!=data:
                raise InkscapeRefused("INKSCAPE_DIFF_RENDER_INVALID")
            with Image.open(image_path) as image:
                if image.format!="PNG" or image.width!=pixel_width or not 0<image.height<=1537:
                    raise InkscapeRefused("INKSCAPE_DIFF_RENDER_INVALID")
                return image.convert("RGB")
        try:
            version=run("--version").decode().splitlines()[0]
            if not version.startswith("Inkscape "):
                raise InkscapeRefused("INKSCAPE_DIFF_RENDER_INVALID")
            before=render("source",source)
            after=render("candidate",candidate)
            if before.size!=after.size:
                raise InkscapeRefused("INKSCAPE_DIFF_RENDER_INVALID")
            red,green,blue=ImageChops.difference(before,after).split()
            delta=ImageChops.lighter(ImageChops.lighter(red,green),blue)
            mask=delta.point([0]*8+[255]*248)
            changed=mask.histogram()[255]
            box=mask.getbbox()
            faint=Image.blend(Image.new("RGB",before.size,"#ffffff"), ImageOps.grayscale(after).convert("RGB"), .32)
            overlay=Image.composite(Image.new("RGB",before.size,"#d00071"),faint,mask)
            out=io.BytesIO()
            overlay.save(out,format="PNG")
            png=out.getvalue()
        except InkscapeRefused:
            raise
        except (OSError,ValueError,subprocess.SubprocessError,IndexError) as exc:
            raise InkscapeRefused("INKSCAPE_DIFF_NATIVE_PROCESS_FAILED") from exc
    return png,{"host":"Inkscape","version":version,"page_mm":[w,h],"pixel_size":list(before.size),
                "changed_pixels":changed,"bounds_px":list(box) if box else None,"threshold_rgb":8,
                "purpose":"LOCAL_VISUAL_COMPARISON_NOT_VERDICT",
                "source_sha256":_digest(source),"candidate_sha256":_digest(candidate),"overlay_sha256":_digest(png)}


def place_verified_title(source, receipt, donor, donor_receipt, frame, *, workspace):
    """Fit actual known cropped Inkscape title artwork into a returned layout."""
    if (not isinstance(frame,list) or len(frame)!=4 or any(
            type(value) not in (int,float) or not 0<=value<=100000 for value in frame)):
        raise InkscapeRefused("INKSCAPE_TITLE_FRAME_INVALID")
    x,y,w,h=frame
    if (not 0<len(source)<=256*1024 or b"<!" in source or _digest(source)!=receipt.get("result_sha256")
            or receipt.get("title_id")!="awl-title"):
        raise InkscapeRefused("INKSCAPE_TITLE_FRAME_SOURCE_INVALID")
    pw,ph=receipt["dimensions_mm"]
    if min(w,h)<1 or x+w>pw or y+h>ph:
        raise InkscapeRefused("INKSCAPE_TITLE_FRAME_OUTSIDE_PAGE")
    asset,(aw,ah)=export_editable_title(donor,donor_receipt,workspace=workspace)
    program=runtime_binary()
    scale=min(1,(w-.4)/aw,(h-.4)/ah)
    if scale<.05:
        raise InkscapeRefused("INKSCAPE_TITLE_FRAME_TOO_SMALL")
    def fmt(val):
        return format(val,".12g")
    def title(root):
        matches=root.findall(f"./{SVG}g[@id='awl-artwork']/{SVG}text[@id='awl-title']")
        if len(matches)!=1 or len(matches[0]) or len(root.findall(".//*[@id='awl-title']"))!=1:
            raise InkscapeRefused("INKSCAPE_TITLE_FRAME_SOURCE_INVALID")
        return matches[0]
    def fixed(node):
        if node.get("id")=="awl-title":
            return (node.tag,"editable title")
        attrs=dict(node.attrib)
        tail=(node.text or "").strip()
        attrs.pop("{http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd}docname",None)
        attrs.pop(INK+"version",None)
        if node.tag.endswith("}namedview") and not len(node):
            return (node.tag,)
        return node.tag,attrs,tail,tuple(map(fixed,node))
    with tempfile.TemporaryDirectory(dir=workspace,prefix="awl-fit-title-") as folder:
        directory=Path(folder)
        env={**os.environ,"XDG_CONFIG_HOME":str(directory/"config"),"XDG_CACHE_HOME":str(directory/"cache"),
             "XDG_DATA_HOME":str(directory/"data"),"INKSCAPE_PROFILE_DIR":str(directory/"profile")}
        def run(*args):
            return subprocess.run([str(program),*args],cwd=directory,env=env,stdin=subprocess.DEVNULL,
                                  capture_output=True,timeout=20,check=True).stdout
        def bounds(filename):
            result={}
            for entry in run(filename,"--query-all").decode().splitlines():
                name,*coords=entry.split(",")
                if name in ("awl-title","awl-accent","panel-silhouette"):
                    values=[float(v)*25.4/96 for v in coords]
                    if name in result or len(values)!=4 or any(not math.isfinite(v) for v in values) or min(values[2:])<=0:
                        raise InkscapeRefused("INKSCAPE_TITLE_FRAME_READBACK_MISMATCH")
                    result[name]=values
            if not {"awl-title","panel-silhouette"}<=result.keys():
                raise InkscapeRefused("INKSCAPE_TITLE_FRAME_READBACK_MISMATCH")
            return result
        try:
            drawing=ET.fromstring(source)
            original=title(drawing)
            if original.text!=receipt.get("title") or set(original.attrib)!={"id","x","y","font-family","font-size","fill"}:
                raise InkscapeRefused("INKSCAPE_TITLE_FRAME_SOURCE_INVALID")
            before_text=original.text
            frame_page=drawing.attrib["viewBox"].split()
            if list(map(float,frame_page))!=[0,0,pw,ph]:
                raise InkscapeRefused("INKSCAPE_TITLE_FRAME_SOURCE_INVALID")
            asset_root=ET.fromstring(asset)
            asset_title=title(asset_root)
            asset_group=asset_root.find(f"./{SVG}g[@id='awl-artwork']")
            translation=asset_group.attrib["transform"]
            dx,dy=map(float,re.split(r"[\s,]+",translation.removeprefix("translate(").removesuffix(")")))
            attrs=asset_title.attrib
            inset=.15
            # Cropped native asset starts its ink at (0,0); convert its text baseline to target millimeters.
            values={"x":fmt(x+inset+scale*(float(attrs["x"])+dx)),
                    "y":fmt(y+inset+scale*(float(attrs["y"])+dy)),
                    "font-size":fmt(scale*float(attrs["font-size"].removesuffix("px"))),
                    "font-family":attrs["font-family"],"fill":attrs["fill"]}
            if values["font-family"]!="sans-serif" or not re.fullmatch(r"#[0-9a-fA-F]{6}",values["fill"]):
                raise InkscapeRefused("INKSCAPE_TITLE_FRAME_SOURCE_INVALID")
            restore=fixed(drawing)
            (directory/"original.svg").write_bytes(source)
            before=bounds("original.svg")
            original.text=asset_title.text
            ET.ElementTree(drawing).write(directory/"trusted.svg",encoding="utf-8",xml_declaration=True)
            version=run("--version").decode().splitlines()[0]
            actions="select-by-id:awl-title;"+";".join("object-set-attribute:"+k+","+v for k,v in values.items())
            run("--batch-process","trusted.svg","--actions="+actions+";export-filename:result.svg;export-do")
            native=(directory/"result.svg").read_bytes()
            saved=ET.fromstring(native)
            final=title(saved)
            if (len(native)>256*1024 or not version.startswith("Inkscape ") or final.text!=asset_title.text
                    or final.get("fill")!=attrs["fill"] or final.get("font-family")!="sans-serif" or fixed(saved)!=restore):
                raise InkscapeRefused("INKSCAPE_TITLE_FRAME_READBACK_MISMATCH")
            after=bounds("result.svg")
            keys=before.keys()-{"awl-title"}
            if before.keys()!=after.keys() or any(before[k]!=after[k] for k in keys):
                raise InkscapeRefused("INKSCAPE_TITLE_FRAME_READBACK_MISMATCH")
            ox,oy,ow,oh=after["awl-title"]
            if not (x<=ox and y<=oy and ox+ow<=x+w and oy+oh<=y+h
                    and abs(ow-aw*scale)<.12 and abs(oh-ah*scale)<.12):
                raise InkscapeRefused("INKSCAPE_TITLE_FRAME_FIT_MISMATCH")
            if "awl-accent" in keys:
                ax,ay,am,an=after["awl-accent"]
                if ox<ax+am and ax<ox+ow and oy<ay+an and ay<oy+oh:
                    raise InkscapeRefused("INKSCAPE_TITLE_FRAME_COLLIDES_MARKER")
            if (directory/"original.svg").read_bytes()!=source:
                raise InkscapeRefused("INKSCAPE_TITLE_FRAME_SOURCE_CHANGED")
            run("result.svg","--export-area-page","--export-width=1280","--export-filename=preview.png")
            preview=(directory/"preview.png").read_bytes()
            if not preview.startswith(b"\x89PNG\r\n\x1a\n"):
                raise InkscapeRefused("INKSCAPE_PREVIEW_INVALID")
        except InkscapeRefused:
            raise
        except (OSError,TypeError,ValueError,KeyError,AttributeError,subprocess.SubprocessError,ET.ParseError,IndexError) as exc:
            raise InkscapeRefused("INKSCAPE_TITLE_FRAME_NATIVE_FAILED") from exc
    return native,preview,{"host":"Inkscape","version":version,"operation":"place_verified_title",
        "title":final.text,"title_id":"awl-title","fill":final.get("fill"),"before_title":before_text,
        **({"accent_id":"awl-accent"} if "awl-accent" in keys else {}),
        "dimensions_mm":[pw,ph],"title_asset_sha256":_digest(asset),"frame_mm":frame,
        "title_bounds_mm":[ox,oy,ow,oh],"title_scale":scale,"title_donor_native_sha256":_digest(donor),
        "result_sha256":_digest(native),"preview_sha256":_digest(preview)}


def export_trim_proof(source, receipt, identity, *, workspace):
    """Visible crop marks for a canonical layout only; no bleed or PDF/X."""
    return _export_trim_proof(source, receipt, identity, workspace=workspace)


def _export_trim_proof(source, receipt, identity, *, workspace, front=None):
    """A third group is admitted only for a verified derivative from this native run."""
    import io
    import json
    import zipfile
    overlay_id="awl-cad-front-review"
    expected_digest=front[0]["derivative_sha256"] if front else receipt.get("result_sha256")
    if (not 0<len(source)<=256*1024 or b"<!" in source or _digest(source)!=expected_digest
            or receipt.get("title_id")!="awl-title"):
        raise InkscapeRefused("INKSCAPE_TRIM_SOURCE_INVALID")
    try:
        w,h=receipt["dimensions_mm"]
        original=ET.fromstring(source)
        if (not all(30<=v<=5000 for v in (w,h)) or original.tag!=SVG+"svg"
                or list(map(float,original.attrib["viewBox"].split()))!=[0,0,w,h]
                or [float(original.attrib[k].removesuffix("mm")) for k in ("width","height")]!=[w,h]
                or any(not original.attrib[k].endswith("mm") for k in ("width","height"))):
            raise ValueError
        layer_nodes=[n for n in original if n.tag==SVG+"g"]
        layers={"geometry","awl-artwork"}
        if front:
            provenance,target,sheet=front
            layer=next((node for node in layer_nodes if node.get("id")==overlay_id),None)
            tech=ET.fromstring(sheet).find(f"./{SVG}g[@id='front-view']")
            if (provenance["binding"]!=identity or provenance["layout_sha256"]!=_digest(target)
                    or provenance["layout_sha256"]!=receipt["result_sha256"] or provenance["cad_sheet_sha256"]!=_digest(sheet)
                    or provenance["target_page_mm"]!=[w,h] or provenance["front_path_count"]!=4
                    or layer is None or tech is None or len(layer)!=4 or len(tech)!=4
                    or layer.get(INK+"groupmode")!="layer"
                    or any(n.tag!=SVG+"path" or len(n) or set(n.attrib)!={"id","d"}
                           or n.get("id")!=f"awl-cad-front-edge-{i}" or n.get("d")!=from_cad.get("d")
                           for i,(n,from_cad) in enumerate(zip(layer,tech),1))):
                raise ValueError
            x,y=provenance["xy_mm"]
            width,height=provenance["front_dimensions_mm"]
            expected_front=[x-.125,y-.125,width+.25,height+.25]
            layers.add(overlay_id)
        if {node.get("id") for node in layer_nodes}!=layers or len(layer_nodes)!=len(layers):
            raise ValueError
    except (ValueError,TypeError,KeyError,ET.ParseError) as exc:
        raise InkscapeRefused("INKSCAPE_TRIM_PAGE_UNSUPPORTED") from exc
    fmt=lambda v:format(v,".12g")
    margin,gap,line=12,2,5
    dimensions=[w+2*margin,h+2*margin]
    proof_page=ET.Element(SVG+"svg",{"width":fmt(dimensions[0])+"mm","height":fmt(dimensions[1])+"mm",
                                      "viewBox":"0 0 "+" ".join(map(fmt,dimensions))})
    art=ET.SubElement(proof_page,SVG+"g",{"id":"awl-proof-artwork","transform":"translate(12,12)",
                                          INK+"groupmode":"layer",INK+"label":"Original artwork at 1:1"})
    art.extend(layer_nodes)
    marks=ET.SubElement(proof_page,SVG+"g",{"id":"awl-crop-marks","stroke":"#151515","stroke-width":"0.25",
                                           "fill":"none",INK+"groupmode":"layer",INK+"label":"Visible crop marks — no bleed"})
    paths={}
    for i,(x,y,sx,sy) in enumerate(((margin,margin,-1,-1),(margin+w,margin,1,-1),
                                  (margin,margin+h,-1,1),(margin+w,margin+h,1,1)),1):
        for axis,points in (("h",(x+sx*gap,y,x+sx*(gap+line),y)),
                            ("v",(x,y+sy*gap,x,y+sy*(gap+line)))):
            key=f"awl-crop-{i}-{axis}"
            p=[fmt(v) for v in points]
            paths[key]="M "+" ".join(p[:2])+" L "+" ".join(p[2:])
            ET.SubElement(marks,SVG+"path",{"id":key,"d":paths[key]})
    program=runtime_binary()
    with tempfile.TemporaryDirectory(dir=workspace,prefix="awl-ink-trimproof-") as folder:
        directory=Path(folder)
        (directory/"original.svg").write_bytes(source)
        (directory/"guide.svg").write_bytes(ET.tostring(proof_page,encoding="utf-8",xml_declaration=True))
        env={**os.environ,"XDG_CONFIG_HOME":str(directory/"config"),"XDG_CACHE_HOME":str(directory/"cache"),
             "XDG_DATA_HOME":str(directory/"data"),"INKSCAPE_PROFILE_DIR":str(directory/"profile")}
        def run(*args):
            return subprocess.run([str(program),*args],cwd=directory,env=env,stdin=subprocess.DEVNULL,
                                  capture_output=True,timeout=25,check=True).stdout
        def query(filename):
            bounds={}
            for row in run(filename,"--query-all").decode().splitlines():
                key,*coords=row.split(",")
                if key in {"panel-silhouette","awl-title","awl-accent"}|({overlay_id} if front else set()):
                    val=[float(v)*25.4/96 for v in coords]
                    if key in bounds or len(val)!=4 or not all(math.isfinite(v) for v in val):
                        raise InkscapeRefused("INKSCAPE_TRIM_READBACK_MISMATCH")
                    bounds[key]=val
            return bounds
        def fixed(node):
            return (node.tag,node.attrib,(node.text or "").strip(),tuple(map(fixed,node)))
        try:
            version=run("--version").decode().splitlines()[0]
            run("--batch-process","guide.svg","--actions=export-filename:trim-proof.svg;export-do")
            with (directory/"trim-proof.svg").open("rb") as file:
                editable=file.read(256*1024+1)
            saved=ET.fromstring(editable)
            saved_art=saved.find(f"./{SVG}g[@id='awl-proof-artwork']")
            saved_marks=saved.find(f"./{SVG}g[@id='awl-crop-marks']")
            if (len(editable)>256*1024 or not version.startswith("Inkscape ") or saved_art is None or saved_marks is None
                    or tuple(map(fixed,saved_art))!=tuple(map(fixed,layer_nodes))
                    or {n.get("id"):n.get("d") for n in saved_marks}!=paths
                    or saved_marks.get(INK+"groupmode")!="layer"
                    or [float(saved.attrib[k].removesuffix("mm")) for k in ("width","height")]!=dimensions):
                raise InkscapeRefused("INKSCAPE_TRIM_READBACK_MISMATCH")
            before,after=query("original.svg"),query("trim-proof.svg")
            if (before.keys()!=after.keys() or not {"panel-silhouette","awl-title"}<=before.keys()
                    or any(not math.isclose(a, b+delta,rel_tol=0,abs_tol=.015)
                           for k in before for a,b,delta in zip(after[k],before[k],(margin,margin,0,0)))
                    or (front and (overlay_id not in before or
                        any(not math.isclose(a,b,rel_tol=0,abs_tol=.02) for a,b in zip(before[overlay_id],expected_front))))
                    or (directory/"original.svg").read_bytes()!=source):
                raise InkscapeRefused("INKSCAPE_TRIM_READBACK_MISMATCH")
            run("trim-proof.svg","--export-area-page","--export-pdf-version=1.4","--export-filename=trim-proof.pdf")
            with (directory/"trim-proof.pdf").open("rb") as file:
                pdf=file.read(4*1024*1024+1)
            check_vector_pdf(pdf,dimensions)
        except InkscapeRefused:
            raise
        except (OSError,subprocess.SubprocessError,ValueError,KeyError,ET.ParseError,IndexError) as exc:
            raise InkscapeRefused("INKSCAPE_TRIM_NATIVE_PROCESS_FAILED") from exc
    manifest={"format":"awl-visible-trim-proof-v1","purpose":"LOCAL_RGB_TRIM_PROOF_NO_BLEED","binding":identity,
              "source_sha256":_digest(source),"editable_sha256":_digest(editable),"pdf_sha256":_digest(pdf),
              "source_trim_mm":[w,h],"proof_page_mm":dimensions,"artwork_offset_mm":[margin,margin],
              "visible_marks":8,"artwork_scale":"1:1","host":version,
              "bleed_generated":False,"formal_pdf_trimbox":False}
    originals=(("original.svg",source),)
    if front:
        manifest.update(format="awl-visible-front-trim-proof-v1",purpose="LOCAL_RGB_CAD_FRONT_TRIM_PROOF_NO_BLEED",
                        layout_sha256=provenance["layout_sha256"],cad_native_sha256=provenance["cad_native_sha256"],
                        cad_sheet_sha256=provenance["cad_sheet_sha256"],front_derivative_sha256=_digest(source),
                        front_placement_mm=provenance["xy_mm"],front_bounds_in_proof_mm=after[overlay_id],
                        front_path_count=4,front_dimensions_mm=provenance["front_dimensions_mm"])
        originals=(("original-layout.svg",target),("freecad-reviewed-views.svg",sheet),("front-elevation-review.svg",source))
    output=io.BytesIO()
    with zipfile.ZipFile(output,"w") as z:
        for name,data in (*originals,("trim-proof.svg",editable),("trim-proof.pdf",pdf),
                          ("provenance.json",json.dumps(manifest,sort_keys=True,allow_nan=False).encode("utf-8"))):
            z.writestr(zipfile.ZipInfo(name),data,compress_type=zipfile.ZIP_DEFLATED)
    return output.getvalue(),manifest


def front_elevation_review(target, receipt, sheet, cad_manifest, xy, identity, *, workspace, trim_proof=False):
    """Place only a verified TechDraw visible front outline onto a read-only SVG copy."""
    import io
    import json
    import zipfile
    if (not 0<len(target)<=256*1024 or b"<!" in target or _digest(target)!=receipt.get("result_sha256")
            or receipt.get("title_id")!="awl-title" or len(sheet)>32*1024 or b"<!" in sheet
            or _digest(sheet)!=cad_manifest.get("artwork_sha256")):
        raise InkscapeRefused("INKSCAPE_FRONT_SOURCE_INVALID")
    try:
        x,y=xy
        pw,ph=receipt["dimensions_mm"]
        width,thickness=cad_manifest["view_dimensions_mm"]["front"]
        page=ET.fromstring(target)
        native_sheet=ET.fromstring(sheet)
        front=native_sheet.find(f"./{SVG}g[@id='front-view']")
        if (page.tag!=SVG+"svg" or page.get("transform") or front is None or len(front)!=4
                or not all(node.tag==SVG+"path" and not len(node) and set(node.attrib)=={"id","d"} for node in front)
                or [float(v) for v in page.attrib["viewBox"].split()]!=[0,0,pw,ph]
                or any(not page.attrib[k].endswith("mm") for k in ("width","height"))
                or [float(page.attrib[k].removesuffix("mm")) for k in ("width","height")]!=[pw,ph]
                or any((node.get("id") or "").startswith("awl-cad-front") for node in page.iter())):
            raise ValueError
        if x<.125 or y<.125 or x+width+.125>pw or y+thickness+.125>ph:
            raise InkscapeRefused("INKSCAPE_FRONT_OUTSIDE_PAGE")
    except InkscapeRefused:
        raise
    except (ValueError,TypeError,KeyError,ET.ParseError) as exc:
        raise InkscapeRefused("INKSCAPE_FRONT_SOURCE_INVALID") from exc
    def signature(node):
        return node.tag,dict(node.attrib),(node.text or "").strip(),tuple(map(signature,node))
    old_groups={node.get("id"):signature(node) for node in page if node.tag==SVG+"g"}
    if len(old_groups)!=2 or set(old_groups)!={"geometry","awl-artwork"}:
        raise InkscapeRefused("INKSCAPE_FRONT_SOURCE_INVALID")
    overlay_id="awl-cad-front-review"
    fmt=lambda v:format(v,".12g")
    layer=ET.SubElement(page,SVG+"g",{"id":overlay_id,INK+"groupmode":"layer",
        INK+"label":"FreeCAD · visible front elevation 1:1", "transform":"translate("+fmt(x)+","+fmt(y)+")",
        "stroke":"#62e7bc","stroke-width":"0.25","fill":"none"})
    paths={}
    for i,part in enumerate(front,1):
        key="awl-cad-front-edge-"+str(i)
        paths[key]=part.attrib["d"]
        ET.SubElement(layer,SVG+"path",{"id":key,"d":paths[key]})
    program=runtime_binary()
    with tempfile.TemporaryDirectory(dir=workspace,prefix="awl-cad-front-") as folder:
        directory=Path(folder)
        (directory/"source.svg").write_bytes(target)
        (directory/"layout.svg").write_bytes(ET.tostring(page,encoding="utf-8",xml_declaration=True))
        env={**os.environ,"XDG_CONFIG_HOME":str(directory/"config"),"XDG_CACHE_HOME":str(directory/"cache"),
             "XDG_DATA_HOME":str(directory/"data"),"INKSCAPE_PROFILE_DIR":str(directory/"profile")}
        def run(*args):
            return subprocess.run([str(program),*args],cwd=directory,env=env,stdin=subprocess.DEVNULL,
                                  capture_output=True,timeout=20,check=True).stdout
        objects={"panel-silhouette","awl-title","awl-accent"}
        def measure(name):
            result={}
            for line in run(name,"--query-all").decode().splitlines():
                key,*parts=line.split(",")
                if key in objects|{overlay_id}:
                    row=[float(value)*25.4/96 for value in parts]
                    if key in result or len(row)!=4 or not all(math.isfinite(a) for a in row):
                        raise InkscapeRefused("INKSCAPE_FRONT_READBACK_MISMATCH")
                    result[key]=row
            return result
        try:
            before=measure("source.svg")
            if not {"panel-silhouette","awl-title"}<=before.keys():
                raise InkscapeRefused("INKSCAPE_FRONT_SOURCE_INVALID")
            for item in ("awl-title","awl-accent"):
                if item in before:
                    a,b,w,h=before[item]
                    if (x-.125<a+w and a<x+width+.125 and y-.125<b+h and b<y+thickness+.125):
                        raise InkscapeRefused("INKSCAPE_FRONT_COLLIDES_LAYOUT")
            run("--batch-process","layout.svg","--actions=export-filename:review.svg;export-do")
            with (directory/"review.svg").open("rb") as stream:
                edited=stream.read(256*1024+1)
            actual=ET.fromstring(edited)
            after=measure("review.svg")
            version=run("--version").decode().splitlines()[0]
            added=actual.find(f"./{SVG}g[@id='{overlay_id}']")
            survivors={node.get("id"):signature(node) for node in actual if node.tag==SVG+"g" and node!=added}
            if (len(edited)>256*1024 or not version.startswith("Inkscape ") or survivors!=old_groups
                    or added is None or added.get(INK+"groupmode")!="layer"
                    or {n.get("id"):n.get("d") for n in added}!=paths
                    or {k:actual.get(k) for k in ("width","height","viewBox")}!={k:page.get(k) for k in ("width","height","viewBox")}
                    or after.keys()!=before.keys()|{overlay_id} or any(after[k]!=v for k,v in before.items())
                    or not all(math.isclose(a,b,rel_tol=0,abs_tol=.02) for a,b in
                               zip(after[overlay_id],[x-.125,y-.125,width+.25,thickness+.25]))
                    or (directory/"source.svg").read_bytes()!=target):
                raise InkscapeRefused("INKSCAPE_FRONT_READBACK_MISMATCH")
        except InkscapeRefused:
            raise
        except (OSError,subprocess.SubprocessError,ValueError,TypeError,KeyError,ET.ParseError,IndexError) as exc:
            raise InkscapeRefused("INKSCAPE_FRONT_NATIVE_FAILED") from exc
    manifest={"purpose":"LOCAL_VISIBLE_FRONT_ELEVATION_REVIEW_ONLY","binding":identity,"scale":"1:1","units":"mm",
              "layout_sha256":_digest(target),"cad_native_sha256":cad_manifest["source_sha256"],
              "cad_sheet_sha256":_digest(sheet),"derivative_sha256":_digest(edited),"xy_mm":xy,
              "front_dimensions_mm":[width,thickness],"front_path_count":4,
              "target_page_mm":[pw,ph],"freecad":cad_manifest["host"],"inkscape":version}
    if trim_proof:
        return _export_trim_proof(edited,receipt,identity,workspace=workspace,front=(manifest,target,sheet))
    archive=io.BytesIO()
    with zipfile.ZipFile(archive,"w") as z:
        for name,data in (("original-layout.svg",target),("freecad-reviewed-views.svg",sheet),
                         ("front-elevation-review.svg",edited),
                         ("provenance.json",json.dumps(manifest,sort_keys=True,allow_nan=False).encode("utf-8"))):
            z.writestr(zipfile.ZipInfo(name),data,compress_type=zipfile.ZIP_DEFLATED)
    return archive.getvalue(),manifest
