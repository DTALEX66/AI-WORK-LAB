# SPDX-License-Identifier: MIT
"""Bounded local Blender subprocess. The caller supplies data, never scripts."""
from __future__ import annotations

import hashlib
import json
import math
import os
import re
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile

from backend.core.design_runtime_paths import blender_windows


class BlenderRefused(ValueError):
    pass


def _validate_names(names):
    if not (isinstance(names, list) and 1 <= len(names) <= 16 and
            all(isinstance(n, str) and 0 < len(n) <= 100 and n.strip() == n and
                all(c.isprintable() for c in n) for n in names) and len(set(names)) == len(names)):
        raise BlenderRefused("BLENDER_OBJECTS_INVALID")


def duplicate_mesh(names, copy_name, offset):
    _validate_names(names)
    if len(names)!=1 or not isinstance(copy_name,str) or copy_name in names or not copy_name.isprintable() \
            or copy_name.strip()!=copy_name or not 1<=len(copy_name.encode("utf-8",errors="replace"))<=48:
        raise BlenderRefused("BLENDER_DUPLICATE_NAME_INVALID")
    if (not isinstance(offset,list) or len(offset)!=3 or any(type(v) not in (int,float) or abs(v)>1000
            or not math.isfinite(v) or (v!=0 and abs(v)<.001) for v in offset) or not any(offset)):
        raise BlenderRefused("BLENDER_DUPLICATE_OFFSET_INVALID")
    return dict(kind="duplicate_mesh",names=names,copy_name=copy_name,offset=offset)


def scale_wall_xy(names, pivot_xy, factor):
    """Scale explicit mesh vertices in global XY, in Blender scene units."""
    _validate_names(names)
    if (not isinstance(pivot_xy, list) or len(pivot_xy) != 2 or not all(
            type(x) in (int, float) and -1000 <= x <= 1000 for x in pivot_xy)):
        raise BlenderRefused("BLENDER_WALL_PIVOT_INVALID")
    if type(factor) not in (int, float) or not 0.1 <= factor <= 4 or factor == 1:
        raise BlenderRefused("BLENDER_WALL_FACTOR_INVALID")
    return dict(kind="scale_wall_xy", names=names, pivot_xy=pivot_xy, factor=factor)


def set_material_color(names, base_color_hex, shared_mesh_override=False):
    _validate_names(names)
    if not isinstance(base_color_hex, str) or not re.fullmatch(r"#[0-9A-Fa-f]{6}", base_color_hex):
        raise BlenderRefused("BLENDER_MATERIAL_COLOR_INVALID")
    if type(shared_mesh_override) is not bool or (shared_mesh_override and len(names) != 1):
        raise BlenderRefused("BLENDER_MATERIAL_SHARED_SCOPE_INVALID")
    return dict(kind="set_material_color", names=names, base_color_hex=base_color_hex.upper(),
                shared_mesh_override=shared_mesh_override)


def align_meshes_to_support(names, support):
    _validate_names(names)
    _validate_names([support])
    if not 2<=len(names)<=6 or support in names:
        raise BlenderRefused("BLENDER_SUPPORT_SELECTION_INVALID")
    return dict(kind="align_meshes_to_support",names=names,support_name=support)


def append_verified_asset(name, position):
    _validate_names([name])
    if len(name.encode("utf-8"))>48:
        raise BlenderRefused("BLENDER_ASSEMBLY_NAME_INVALID")
    if (not isinstance(position,list) or len(position)!=3
            or any(type(n) not in (int,float) or not -1000<=n<=1000 for n in position)):
        raise BlenderRefused("BLENDER_ASSEMBLY_POSITION_INVALID")
    return dict(kind="append_verified_asset",placement_name=name,position=position)


def export_object_asset(name):
    _validate_names([name])
    return dict(kind="export_object_asset",object_name=name)


def set_camera_focal_length(focal_length_mm):
    if type(focal_length_mm) not in (int, float) or not 12 <= focal_length_mm <= 200:
        raise BlenderRefused("BLENDER_CAMERA_FOCAL_LENGTH_INVALID")
    return dict(kind="set_camera_focal_length", focal_length_mm=focal_length_mm)


def set_material_roughness(names, roughness):
    _validate_names(names)
    if len(names) != 1:
        raise BlenderRefused("BLENDER_ROUGHNESS_SINGLE_OBJECT_REQUIRED")
    if type(roughness) not in (int, float) or not 0 <= roughness <= 1:
        raise BlenderRefused("BLENDER_ROUGHNESS_INVALID")
    return dict(kind="set_material_roughness", names=names, roughness=roughness)


def set_render_visibility(names, render_visible):
    _validate_names(names)
    if type(render_visible) is not bool:
        raise BlenderRefused("BLENDER_VISIBILITY_FLAG_INVALID")
    return dict(kind="set_render_visibility", names=names, render_visible=render_visible)


def operation(names, axis, dimension, kind="resize"):
    if kind not in ("resize", "move", "rotate"):
        raise BlenderRefused("BLENDER_OPERATION_INVALID")
    _validate_names(names)
    if not isinstance(axis, str) or axis not in ("X", "Y", "Z"):
        raise BlenderRefused("BLENDER_AXIS_INVALID")
    if (type(dimension) not in (int, float) or not 0.001 <= abs(dimension) <= 100000
            or (kind == "resize" and dimension < 0) or (kind == "rotate" and abs(dimension) > 360)):
        raise BlenderRefused("BLENDER_DIMENSION_INVALID")
    return dict(names=names, axis=axis, dimension=dimension, kind=kind)


def create_box(name, dimensions):
    if not isinstance(name, str) or not name or name.strip() != name or len(name.encode("utf-8", errors="replace")) > 48 or not name.isprintable():
        raise BlenderRefused("BLENDER_NEW_NAME_INVALID")
    if not isinstance(dimensions, list) or len(dimensions) != 3 or not all(
            type(value) in (int, float) and 0.01 <= value <= 1000 for value in dimensions):
        raise BlenderRefused("BLENDER_NEW_DIMENSIONS_INVALID")
    return {"kind": "create_box", "name": name, "dimensions": dimensions}


def normalize_glb_meters(data, factor):
    """Apply physical unit scale without changing native mesh bytes or transforms."""
    if not (type(factor) in (int, float) and 1e-9 <= factor <= 1e9):
        raise BlenderRefused("BLENDER_GLB_UNIT_SCALE_UNSUPPORTED")
    if len(data) < 20 or struct.unpack("<4sII", data[:12]) != (b"glTF", 2, len(data)):
        raise BlenderRefused("BLENDER_GLB_HEADER_INVALID")
    length, kind = struct.unpack_from("<I4s", data, 12)
    end = 20 + length
    if kind != b"JSON" or length % 4 or end > len(data):
        raise BlenderRefused("BLENDER_GLB_HEADER_INVALID")
    if factor == 1:
        return data
    try:
        doc = json.loads(data[20:end])
        scenes = doc["scenes"]
        if len(scenes) != 1 or not scenes[0].get("nodes"):
            raise ValueError("expected the active scene")
        nodes = doc["nodes"]
        scenes[0]["nodes"], roots = [len(nodes)], scenes[0]["nodes"]
        nodes.append({"name": "AWL scene units to meters", "scale": [factor] * 3, "children": roots})
        encoded = json.dumps(doc, separators=(",", ":"), ensure_ascii=False, allow_nan=False).encode("utf-8")
        encoded += b" " * ((-len(encoded)) % 4)
        rest = data[end:]
        return struct.pack("<4sII", b"glTF", 2, 20 + len(encoded) + len(rest)) + (
            struct.pack("<I4s", len(encoded), b"JSON") + encoded + rest)
    except (KeyError, TypeError, IndexError, UnicodeError, ValueError):
        raise BlenderRefused("BLENDER_GLB_SCENE_UNSUPPORTED") from None


def runtime_binary():
    path = os.environ.get("AWL_BLENDER_BINARY") or (blender_windows(os.environ) if sys.platform == "win32" else None) or shutil.which("blender")
    if not path or not Path(path).is_absolute() or not Path(path).is_file():
        raise BlenderRefused("BLENDER_BINARY_NOT_FOUND")
    return path


def resize(source, options, *, workspace, max_bytes, donor_asset=None):
    path = runtime_binary()
    driver = Path(__file__).with_name("blender_driver.py").resolve()
    # All Blender writes target a new private directory; the source is never a path.
    with tempfile.TemporaryDirectory(prefix="awl-blender-", dir=workspace) as tmp:
        root = Path(tmp)
        if source is not None:
            (root / "input.blend").write_bytes(source)
        if options.get("kind") == "append_verified_asset":
            if (not isinstance(donor_asset,bytes) or not 32<=len(donor_asset)<=max_bytes
                    or not re.fullmatch(rb"BLENDER[_-][vV][0-9]{3}",donor_asset[:12])):
                raise BlenderRefused("BLENDER_ASSEMBLY_ASSET_INVALID")
            (root / "donor.blend").write_bytes(donor_asset)
        (root / "operation.json").write_text(json.dumps(options), encoding="utf-8")
        for name in ("config", "cache", "scripts"):
            (root / name).mkdir()
        env = {**os.environ, "BLENDER_USER_CONFIG": str(root / "config"),
               "BLENDER_USER_SCRIPTS": str(root / "scripts"), "XDG_CACHE_HOME": str(root / "cache")}
        command = [path, "--background", "--factory-startup", "--disable-autoexec",
                   *([str(root / "input.blend")] if source is not None else []),
                   "--threads", "4", "--python-exit-code", "7",
                   "--python", str(driver)]
        try:
            with (root / "blender.log").open("wb") as log:
                process = subprocess.run(command, env=env, cwd=root, stdout=log,
                                         stderr=subprocess.STDOUT, timeout=90)
        except subprocess.TimeoutExpired:
            raise BlenderRefused("BLENDER_RUN_TIMEOUT") from None
        except OSError:
            raise BlenderRefused("BLENDER_START_FAILED") from None
        if process.returncode:
            error = root / "refusal.txt"
            detail = error.read_text(encoding="utf-8") if error.is_file() else ""
            known = {"BLENDER_SCENE_REQUIRES_SELF_CONTAINED", "BLENDER_CAMERA_REQUIRED",
                     "BLENDER_OBJECT_NOT_EDITABLE", "BLENDER_DIMENSION_READBACK_FAILED",
                     "BLENDER_GLB_NO_MESH", "BLENDER_GLB_EXPORT_FAILED",
                     "BLENDER_STEP_MESH_INVALID", "BLENDER_STEP_MESH_READBACK_MISMATCH", "BLENDER_STEP_MESH_HOLE_MISMATCH",
                     "BLENDER_OBJECT_ASSET_TARGET_UNSUPPORTED", "BLENDER_OBJECT_ASSET_READBACK_FAILED",
                     "BLENDER_WALL_MESH_UNSUPPORTED", "BLENDER_WALL_READBACK_FAILED",
                     "BLENDER_VISIBILITY_NO_CHANGE", "BLENDER_VISIBILITY_READBACK_FAILED",
                     "BLENDER_MATERIAL_UNSUPPORTED", "BLENDER_MATERIAL_READBACK_FAILED",
                     "BLENDER_ROUGHNESS_UNSUPPORTED", "BLENDER_ROUGHNESS_NO_CHANGE",
                     "BLENDER_ROUGHNESS_READBACK_FAILED", "BLENDER_CAMERA_LENS_UNSUPPORTED",
                     "BLENDER_CAMERA_LENS_NO_CHANGE", "BLENDER_CAMERA_LENS_READBACK_FAILED",
                     "BLENDER_DUPLICATE_SOURCE_UNSUPPORTED", "BLENDER_DUPLICATE_TARGET_EXISTS",
                     "BLENDER_DUPLICATE_READBACK_FAILED", "BLENDER_ASSEMBLY_SCOPE_UNSUPPORTED",
                     "BLENDER_ASSEMBLY_NAME_EXISTS", "BLENDER_ASSEMBLY_UNITS_MISMATCH", "BLENDER_ASSEMBLY_COLLISION",
                     "BLENDER_ASSEMBLY_READBACK_FAILED", "BLENDER_SUPPORT_SCOPE_UNSUPPORTED", "BLENDER_SUPPORT_NOT_RECTANGULAR",
                     "BLENDER_SUPPORT_FOOTPRINT_OUTSIDE", "BLENDER_SUPPORT_COLLISION","BLENDER_SUPPORT_NO_CHANGE",
                     "BLENDER_SUPPORT_READBACK_FAILED"}
            raise BlenderRefused(detail if detail in known else "BLENDER_RUN_FAILED")
        if options.get("kind") == "step_board_mesh":
            target, proof = root/"step-mesh.blend", root/"step-mesh.json"
            if (not target.is_file() or not proof.is_file() or not 32<=target.stat().st_size<=max_bytes
                    or not 0<proof.stat().st_size<=4096):
                raise BlenderRefused("BLENDER_STEP_MESH_READBACK_MISMATCH")
            asset=target.read_bytes()
            row=json.loads(proof.read_text(encoding="utf-8"))
            if (not re.fullmatch(rb"BLENDER[_-][vV][0-9]{3}", asset[:12])
                    or row.get("triangle_faces")!=len(options["faces"]) or row.get("vertices")!=len(options["vertices_mm"])
                    or row.get("closed_manifold") is not True or row.get("bore_sample_open")!=bool(options["box"].get("through_hole"))):
                raise BlenderRefused("BLENDER_STEP_MESH_READBACK_MISMATCH")
            return asset,row
        if options.get("kind") == "export_glb":
            artifact = root / "exchange.glb"
            if not artifact.is_file() or not 20 <= artifact.stat().st_size <= max_bytes:
                raise BlenderRefused("BLENDER_GLB_SIZE_UNSUPPORTED")
            try:
                unit = json.loads((root / "units.json").read_text(encoding="utf-8"))
                factor = unit["meters_per_blender_unit"]
            except (OSError, ValueError, TypeError, KeyError):
                raise BlenderRefused("BLENDER_GLB_UNIT_SCALE_UNSUPPORTED") from None
            data = normalize_glb_meters(artifact.read_bytes(), factor)
            if len(data) > max_bytes:
                raise BlenderRefused("BLENDER_GLB_SIZE_UNSUPPORTED")
            return data, factor
        if options.get("kind") in ("inspect","list_object_assets"):
            catalog = root / "catalog.json"
            if not catalog.is_file() or catalog.stat().st_size > 262144:
                raise BlenderRefused("BLENDER_CATALOG_UNAVAILABLE")
            data = json.loads(catalog.read_text(encoding="utf-8"))
            return data
        if options.get("kind") == "export_object_asset":
            exported, proof = root/"asset.blend", root/"object-asset.json"
            if (not exported.is_file() or not proof.is_file() or not 32<=exported.stat().st_size<=max_bytes
                    or not 0<proof.stat().st_size<=4096 or (root/"input.blend").read_bytes()!=source):
                raise BlenderRefused("BLENDER_OBJECT_ASSET_READBACK_FAILED")
            data=exported.read_bytes()
            measured=json.loads(proof.read_text(encoding="utf-8"))
            if (not re.fullmatch(rb"BLENDER[_-][vV][0-9]{3}", data[:12])
                    or measured.get("object_name")!=options["object_name"]
                    or any(type(measured.get(k)) is not int or measured[k]<=0 for k in ("vertices","faces"))
                    or not re.fullmatch(r"[0-9a-f]{64}", measured.get("mesh_sha256",""))):
                raise BlenderRefused("BLENDER_OBJECT_ASSET_READBACK_FAILED")
            return data,measured
        edited, preview, record = (root / name for name in ("edited.blend", "preview.png", "receipt.json"))
        if (not all(p.is_file() for p in (edited, preview, record)) or
                not 32 <= edited.stat().st_size <= max_bytes or
                not 8 <= preview.stat().st_size <= max_bytes or record.stat().st_size > 16_384):
            raise BlenderRefused("BLENDER_OUTPUT_UNAVAILABLE")
        result = edited.read_bytes()
        image = preview.read_bytes()
        receipt = json.loads(record.read_text(encoding="utf-8"))
        digest = lambda b: "sha256:" + hashlib.sha256(b).hexdigest()
        if options.get("kind") == "create_box":
            created = receipt.get("created") or {}
            measured = created.get("dimensions") or []
            if (created.get("name") != options["name"] or created.get("mesh_vertices") != 8
                    or created.get("mesh_faces") != 6 or len(measured) != 3 or not all(
                        math.isclose(a, b, rel_tol=1e-5, abs_tol=1e-6)
                        for a, b in zip(measured, options["dimensions"]))):
                raise BlenderRefused("BLENDER_CREATED_MESH_READBACK_FAILED")
            return result, image, dict(receipt, operation="create_box",
                                       source_kind="factory_empty", result_sha256=digest(result),
                                       preview_sha256=digest(image))
        if options.get("kind") == "align_meshes_to_support":
            row=receipt.get("support_alignment",{})
            changes=row.get("items",{})
            if (row.get("support_name")!=options["support_name"] or row.get("support_unchanged") is not True
                    or set(changes)!=set(options["names"]) or type(row.get("plane_z")) not in (int,float)
                    or any(not math.isclose(item["bottom_after_z"],row["plane_z"],rel_tol=0,abs_tol=1e-5)
                           for item in changes.values()) or (root/"input.blend").read_bytes()!=source):
                raise BlenderRefused("BLENDER_SUPPORT_READBACK_FAILED")
            return result,image,dict(receipt,operation="align_meshes_to_support",coordinate_units="blender_scene_units",
                                     source_sha256=digest(source),result_sha256=digest(result),preview_sha256=digest(image))
        if options.get("kind") == "append_verified_asset":
            row=receipt.get("assembly",{})
            point=row.get("position",[])
            if (row.get("object_name")!=options["placement_name"] or row.get("donor_name")!=options["donor_name"]
                    or row.get("preserved_objects") is not True or len(point)!=3
                    or not all(math.isclose(a,b,rel_tol=0,abs_tol=1e-4) for a,b in zip(point,options["position"]))
                    or (root/"input.blend").read_bytes()!=source or (root/"donor.blend").read_bytes()!=donor_asset):
                raise BlenderRefused("BLENDER_ASSEMBLY_READBACK_FAILED")
            return result,image,dict(receipt,operation="append_verified_asset",coordinate_units="blender_scene_units",
                                      source_sha256=digest(source),result_sha256=digest(result),preview_sha256=digest(image),
                                      donor_asset_sha256=digest(donor_asset))
        if options.get("kind") == "duplicate_mesh":
            copied = receipt.get("duplicate") or {}
            before, after = copied.get("source_location",[]), copied.get("copy_location",[])
            if (copied.get("source_name")!=options["names"][0] or copied.get("copy_name")!=options["copy_name"]
                    or copied.get("geometry_independent") is not True or copied.get("material_independent") is not True
                    or copied.get("offset")!=options["offset"] or len(before)!=3 or len(after)!=3
                    or not all(math.isclose(a+delta,b,abs_tol=1e-5,rel_tol=0)
                               for a,b,delta in zip(before,after,options["offset"]))
                    or source is None or digest(source)!=digest((root/"input.blend").read_bytes())):
                raise BlenderRefused("BLENDER_DUPLICATE_READBACK_FAILED")
            return result, image, dict(receipt, operation="duplicate_mesh",coordinate_units="blender_scene_units",
                source_sha256=digest(source),result_sha256=digest(result),preview_sha256=digest(image))
        if options.get("kind") == "scale_wall_xy":
            meshes = receipt.get("meshes", {})
            if (set(meshes) != set(options["names"])
                    or receipt.get("factor") != options["factor"]
                    or receipt.get("pivot_xy") != options["pivot_xy"]
                    or any(not isinstance(m.get("vertices"), int) or m["vertices"] < 3
                           for m in meshes.values())):
                raise BlenderRefused("BLENDER_WALL_READBACK_FAILED")
            if digest(source) != digest((root / "input.blend").read_bytes()):
                raise BlenderRefused("BLENDER_SOURCE_CHANGED")
            return result, image, dict(receipt, operation="scale_wall_xy", plane="world_xy",
                                       coordinate_units="blender_scene_units",
                                       source_sha256=digest(source), result_sha256=digest(result),
                                       preview_sha256=digest(image))
        if options.get("kind") == "set_camera_focal_length":
            row = receipt.get("camera_focal_length", {})
            if (not isinstance(row.get("camera_name"), str) or not row["camera_name"]
                    or type(row.get("before_mm")) not in (int, float) or not math.isfinite(row["before_mm"])
                    or type(row.get("after_mm")) not in (int, float)
                    or not math.isclose(row["after_mm"], options["focal_length_mm"], rel_tol=0, abs_tol=1e-5)):
                raise BlenderRefused("BLENDER_CAMERA_LENS_READBACK_FAILED")
            if digest(source) != digest((root / "input.blend").read_bytes()):
                raise BlenderRefused("BLENDER_SOURCE_CHANGED")
            return result, image, dict(receipt, operation="set_camera_focal_length",
                                       source_sha256=digest(source), result_sha256=digest(result),
                                       preview_sha256=digest(image))
        if options.get("kind") == "set_material_roughness":
            row = receipt.get("material_roughness", {})
            if (row.get("object_name") != options["names"][0] or not row.get("before_material")
                    or not row.get("after_material") or row["before_material"] == row["after_material"]
                    or type(row.get("before")) not in (int, float) or not 0 <= row["before"] <= 1
                    or type(row.get("after")) not in (int, float)
                    or not math.isclose(row["after"], options["roughness"], rel_tol=0, abs_tol=1e-6)):
                raise BlenderRefused("BLENDER_ROUGHNESS_READBACK_FAILED")
            if digest(source) != digest((root / "input.blend").read_bytes()):
                raise BlenderRefused("BLENDER_SOURCE_CHANGED")
            return result, image, dict(receipt, operation="set_material_roughness",
                                       source_sha256=digest(source), result_sha256=digest(result),
                                       preview_sha256=digest(image))
        if options.get("kind") == "set_material_color":
            changes = receipt.get("material_colors", {})
            expected = options["base_color_hex"]
            if (set(changes) != set(options["names"]) or any(
                    row.get("color_hex") != expected or not row.get("after_material")
                    or len(row.get("after_linear_rgba", [])) != 4
                    or row.get("material_link") != ("OBJECT" if options["shared_mesh_override"] else "DATA")
                    or (options["shared_mesh_override"] and
                        (type(row.get("shared_mesh_users")) is not int or row["shared_mesh_users"] < 2))
                    for row in changes.values())):
                raise BlenderRefused("BLENDER_MATERIAL_READBACK_FAILED")
            if digest(source) != digest((root / "input.blend").read_bytes()):
                raise BlenderRefused("BLENDER_SOURCE_CHANGED")
            return result, image, dict(receipt, operation="set_material_color",
                                       source_sha256=digest(source), result_sha256=digest(result),
                                       preview_sha256=digest(image))
        if options.get("kind") == "set_render_visibility":
            changes = receipt.get("render_visibility", {})
            if (set(changes) != set(options["names"]) or not all(
                    type(v.get("before")) is bool and v.get("after") is options["render_visible"]
                    and type(v.get("viewport_hidden")) is bool for v in changes.values())):
                raise BlenderRefused("BLENDER_VISIBILITY_READBACK_FAILED")
            if digest(source) != digest((root / "input.blend").read_bytes()):
                raise BlenderRefused("BLENDER_SOURCE_CHANGED")
            return result, image, dict(receipt, operation="set_render_visibility",
                                       source_sha256=digest(source), result_sha256=digest(result),
                                       preview_sha256=digest(image))
        if (set(receipt["after"]) != set(options["names"]) or not all(
                math.isclose(x, (receipt["before"][n] if options.get("kind") in ("move", "rotate") else 0)
                             + options["dimension"], rel_tol=1e-5, abs_tol=1e-6)
                for n, x in receipt["after"].items())):
            raise BlenderRefused("BLENDER_DIMENSION_READBACK_FAILED")
        if digest(source) != digest((root / "input.blend").read_bytes()):
            raise BlenderRefused("BLENDER_SOURCE_CHANGED")
        return result, image, dict(receipt, operation={"move":"move_mesh_axis", "rotate":"rotate_mesh_euler_axis"}.get(
                                       options.get("kind"), "resize_mesh_dimensions"),
                                   axis=options["axis"],
                                   source_sha256=digest(source), result_sha256=digest(result),
                                   preview_sha256=digest(image))
