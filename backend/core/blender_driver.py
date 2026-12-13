# SPDX-License-Identifier: MIT
"""Static driver executed by Blender, not by the AI-WORK-LAB Python process."""
import hashlib
import json
import math
import struct
from pathlib import Path


def build_box(bpy, options):
    from mathutils import Vector

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    dim = Vector(options["dimensions"])
    bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 0))
    obj = bpy.context.object
    obj.name = options["name"]
    # Store dimensions in vertex coordinates, with identity transform.
    for vertex in obj.data.vertices:
        vertex.co = Vector(tuple(v * d / 2 for v, d in zip(vertex.co, dim)))
    obj.data.update()
    material = bpy.data.materials.new("Workbench steel")
    material.diffuse_color = (.22, .37, .55, 1)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (.22, .37, .55, 1)
    shader.inputs["Roughness"].default_value = .38
    obj.data.materials.append(material)
    span = max(dim)
    bpy.ops.object.camera_add(location=(2.4*span, -3.2*span, 2.0*span))
    camera = bpy.context.object
    camera.name = "Workbench preview camera"
    camera.rotation_euler = (-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 1.85*span
    camera.data.clip_end = 12*span
    camera.data.clip_start = .001
    scene.camera = camera
    for name, direction, power in (("Key", (-2,-3,4), 190), ("Fill", (2,1,2), 115)):
        bpy.ops.object.light_add(type='AREA',location=Vector(direction)*span)
        light = bpy.context.object
        light.name = "Workbench " + name
        light.rotation_euler = (-light.location).to_track_quat('-Z','Y').to_euler()
        light.data.energy = power*span**2
        light.data.shape = 'DISK'
        light.data.size = 2*span
    scene.world = bpy.data.worlds.new("Workbench neutral")
    scene.world.color = (.24,.24,.24)
    scene.render.resolution_x, scene.render.resolution_y = 800, 550
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.context.view_layer.update()


def object_asset(bpy, options, root, refuse):
    """Write a one-mesh standalone .blend via Blender's native object library."""
    scene = bpy.context.scene

    def material_signature(mat):
        if not mat:
            return ()
        if (mat.library or mat.override_library or mat.animation_data or not mat.use_nodes or
                not mat.node_tree or mat.node_tree.animation_data or mat.keys() or mat.node_tree.keys()):
            return None
        nodes = mat.node_tree.nodes
        shader = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
        output = next((n for n in nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None)
        links = list(mat.node_tree.links)
        if (len(nodes)!=2 or not shader or not output or len(links)!=1 or
                links[0].from_node!=shader or links[0].to_socket!=output.inputs["Surface"]):
            return None
        def scalar(value):
            return value if isinstance(value, (str,int,float,bool)) else tuple(value)
        return (mat.name, tuple(mat.diffuse_color), mat.metallic, mat.roughness,
                tuple((x.identifier, scalar(x.default_value)) for x in shader.inputs if hasattr(x,"default_value")))

    def eligible(obj):
        return (obj and obj.type=="MESH" and obj.data and obj.mode=="OBJECT"
                and obj.visible_get() and obj.instance_type=="NONE" and not obj.instance_collection
                and not obj.library and not obj.override_library
                and not obj.data.library and not obj.data.override_library
                and not (obj.animation_data or obj.data.animation_data or obj.parent or obj.children
                         or obj.constraints or obj.modifiers or obj.vertex_groups or obj.data.shape_keys
                         or obj.particle_systems or obj.keys() or obj.data.keys())
                and 0 < len(obj.data.vertices) <= 200000 and 0 < len(obj.data.polygons) <= 200000
                and len(obj.material_slots)<=1
                and all(slot.link=="DATA" and material_signature(slot.material) is not None
                        for slot in obj.material_slots))

    def units(s):
        u=s.unit_settings
        return (u.system, u.scale_length, u.length_unit)

    def signature(obj):
        mesh=obj.data
        h=hashlib.sha256()
        for v in mesh.vertices:
            h.update(struct.pack("<3f", *v.co))
        for edge in mesh.edges:
            h.update(struct.pack("<II", *edge.vertices))
        for p in mesh.polygons:
            h.update(struct.pack("<III?",p.loop_start,p.loop_total,p.material_index,p.use_smooth))
        for loop in mesh.loops:
            h.update(struct.pack("<II",loop.vertex_index,loop.edge_index))
        for layer in mesh.uv_layers:
            h.update(layer.name.encode("utf-8"))
            for uv in layer.uv:
                h.update(struct.pack("<2f",*uv.vector))
        return (h.hexdigest(), obj.name, mesh.name, tuple(tuple(row) for row in obj.matrix_world),
                tuple(material_signature(slot.material) for slot in obj.material_slots))

    if options["kind"] == "list_object_assets":
        meshes=sorted((o for o in scene.objects if eligible(o)),key=lambda o:o.name.casefold())
        (root/"catalog.json").write_text(json.dumps({"version":bpy.app.version_string,"total":len(meshes),
            "truncated":len(meshes)>200, "objects":[{"name":o.name,"vertices":len(o.data.vertices)}
                                                    for o in meshes[:200]]},allow_nan=False),encoding="utf-8")
        return

    name=options["object_name"]
    obj=scene.objects.get(name)
    if not eligible(obj):
        refuse("BLENDER_OBJECT_ASSET_TARGET_UNSUPPORTED")
    expected = signature(obj)
    unit_values = units(scene)
    library=root/"only-object.blend"
    target=root/"asset.blend"
    bpy.data.libraries.write(str(library), {obj}, fake_user=False, compress=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with bpy.data.libraries.load(str(library), link=False) as (src,dst):
        if list(src.objects)!=[name]:
            refuse("BLENDER_OBJECT_ASSET_READBACK_FAILED")
        dst.objects=[name]
    exported=dst.objects[0]
    new_scene=bpy.context.scene
    new_scene.collection.objects.link(exported)
    (new_scene.unit_settings.system, new_scene.unit_settings.scale_length, new_scene.unit_settings.length_unit)=unit_values
    bpy.context.view_layer.update()
    bpy.context.view_layer.objects.active=exported
    exported.select_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=False)
    bpy.ops.wm.open_mainfile(filepath=str(target), load_ui=False, use_scripts=False)
    reread=bpy.context.scene
    one=reread.objects.get(name)
    if (not eligible(one) or list(reread.objects)!=[one] or list(bpy.data.objects)!=[one]
            or len(bpy.data.scenes)!=1 or bpy.data.collections or len(bpy.data.meshes)!=1
            or len(bpy.data.materials)!=sum(slot.material is not None for slot in one.material_slots)
            or reread.camera or bpy.data.lights or bpy.data.cameras
            or units(reread)!=unit_values or signature(one)!=expected):
        refuse("BLENDER_OBJECT_ASSET_READBACK_FAILED")
    (root/"object-asset.json").write_text(json.dumps({"version":bpy.app.version_string,"object_name":name,
        "vertices":len(one.data.vertices),"faces":len(one.data.polygons),"mesh_sha256":expected[0],
        "unit_system":unit_values[0],"unit_scale":unit_values[1]},allow_nan=False),encoding="utf-8")


def step_mesh(bpy, options, root, refuse):
    import bmesh
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.unit_settings.system="METRIC"
    scene.unit_settings.scale_length=1
    scene.unit_settings.length_unit="METERS"
    expected=options["box"]
    pts=[tuple(v*.001 for v in point) for point in options["vertices_mm"]]
    faces=options["faces"]
    mesh=bpy.data.meshes.new("STEP triangle mesh")
    mesh.from_pydata(pts,[],faces)
    if mesh.validate(verbose=False):
        refuse("BLENDER_STEP_MESH_INVALID")
    mesh.update()
    obj=bpy.data.objects.new("FreeCAD board (editable mesh)",mesh)
    scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)

    def measure(s):
        if len(s.objects)!=1 or s.unit_settings.system!="METRIC" or s.unit_settings.scale_length!=1:
            refuse("BLENDER_STEP_MESH_READBACK_MISMATCH")
        o=s.objects[0]
        if o.type!="MESH" or len(o.data.vertices)!=len(pts) or len(o.data.polygons)!=len(faces):
            refuse("BLENDER_STEP_MESH_READBACK_MISMATCH")
        if any(any(not math.isclose(a,b,rel_tol=0,abs_tol=1e-7) for a,b in zip(v.co,p))
               for v,p in zip(o.data.vertices,pts)):
            refuse("BLENDER_STEP_MESH_READBACK_MISMATCH")
        if any(list(poly.vertices)!=face for poly,face in zip(o.data.polygons,faces)):
            refuse("BLENDER_STEP_MESH_READBACK_MISMATCH")
        frame=[list(c) for c in o.bound_box]
        dims=[max(x[i] for x in frame)-min(x[i] for x in frame) for i in range(3)]
        origin=[min(x[i] for x in frame) for i in range(3)]
        for got,wanted in zip(dims+origin,expected["dimensions_mm"]+expected["origin_mm"]):
            if not math.isclose(got,wanted*.001,rel_tol=0,abs_tol=1e-6):
                refuse("BLENDER_STEP_MESH_READBACK_MISMATCH")
        bm=bmesh.new()
        try:
            bm.from_mesh(o.data)
            manifold=all(edge.is_manifold and edge.is_contiguous for edge in bm.edges)
            volume=bm.calc_volume(signed=False)
        finally:
            bm.free()
        hole=expected.get("through_hole")
        exact=(hole or expected)["volume_mm3"]*1e-9
        if not manifold or not math.isclose(volume,exact,rel_tol=.001,abs_tol=1e-12):
            refuse("BLENDER_STEP_MESH_READBACK_MISMATCH")
        bvh=BVHTree.FromObject(o,bpy.context.evaluated_depsgraph_get())
        def zhit(x,y):
            result=bvh.ray_cast(Vector((x,y,origin[2]+dims[2]+.01)),Vector((0,0,-1)))
            return result[0] is not None
        if not zhit(origin[0]+.001*dims[0],origin[1]+.001*dims[1]):
            refuse("BLENDER_STEP_MESH_READBACK_MISMATCH")
        if hole:
            cx,cy=[v*.001 for v in hole["center_xy_mm"]]
            if zhit(cx,cy) or any(zhit(cx+dx,cy+dy) for dx,dy in (
                (hole["diameter_mm"]*.00045,0),(-hole["diameter_mm"]*.00045,0),
                (0,hole["diameter_mm"]*.00045),(0,-hole["diameter_mm"]*.00045))):
                refuse("BLENDER_STEP_MESH_HOLE_MISMATCH")
        return {"version":bpy.app.version_string,"dimensions_m":dims,"origin_m":origin,
                "vertices":len(pts),"triangle_faces":len(faces),"closed_manifold":True,
                "bore_sample_open":bool(hole),"volume_m3":volume}

    target=root/"step-mesh.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=False)
    bpy.ops.wm.open_mainfile(filepath=str(target),load_ui=False,use_scripts=False)
    proof=measure(bpy.context.scene)
    (root/"step-mesh.json").write_text(json.dumps(proof,allow_nan=False),encoding="utf-8")


def main():
    import bpy

    root = Path.cwd()
    options = json.loads((root / "operation.json").read_text(encoding="utf-8"))

    def refuse(code):
        (root / "refusal.txt").write_text(code, encoding="utf-8")
        raise ValueError(code)

    kind = options.get("kind", "resize")
    if kind == "step_board_mesh":
        step_mesh(bpy,options,root,refuse)
        return
    if kind == "create_box":
        build_box(bpy, options)
    if (bpy.data.libraries or bpy.data.sounds or bpy.data.movieclips or bpy.data.volumes or
            any(im.source not in ("GENERATED", "VIEWER") and not im.packed_file
                for im in bpy.data.images)):
        refuse("BLENDER_SCENE_REQUIRES_SELF_CONTAINED")
    scene = bpy.context.scene
    def editable(obj):
        return (obj is not None and obj.type == "MESH" and not obj.library and
                not obj.animation_data and not obj.constraints and obj.parent is None)

    if kind in ("list_object_assets","export_object_asset"):
        object_asset(bpy,options,root,refuse)
        return

    if kind == "export_glb":
        meshes = [o for o in bpy.context.view_layer.objects if o.type == "MESH" and o.visible_get()]
        if not meshes:
            refuse("BLENDER_GLB_NO_MESH")
        for obj in bpy.context.view_layer.objects:
            obj.select_set(False)
        for obj in meshes:
            obj.select_set(True)
        exported = bpy.ops.export_scene.gltf(filepath=str(root / "exchange.glb"),
            export_format="GLB", use_selection=True, use_active_scene=True, export_yup=True,
            export_cameras=False, export_lights=False, export_animations=False, export_apply=True)
        if "FINISHED" not in exported:
            refuse("BLENDER_GLB_EXPORT_FAILED")
        units = scene.unit_settings
        (root / "units.json").write_text(json.dumps({
            "meters_per_blender_unit": float(units.scale_length) if units.system in ("METRIC", "IMPERIAL") else 1.0,
        }, allow_nan=False), encoding="utf-8")
        return
    if kind == "inspect":
        meshes = sorted((o for o in scene.objects if editable(o)), key=lambda o: o.name.casefold())
        catalog = [{"name": o.name, "dimensions": list(o.dimensions), "location": list(o.location),
                    "render_visible": not o.hide_render}
                   for o in meshes[:200]]
        (root / "catalog.json").write_text(json.dumps({"version": bpy.app.version_string,
            "objects": catalog, "total": len(meshes), "truncated": len(meshes) > len(catalog)},
            allow_nan=False), encoding="utf-8")
        return
    if not scene.camera:
        refuse("BLENDER_CAMERA_REQUIRED")
    before = {}
    if kind == "align_meshes_to_support":
        from mathutils import Vector
        support_name=options["support_name"]
        target_names=set(options["names"])
        support=scene.objects.get(support_name)
        targets=[scene.objects.get(n) for n in options["names"]]
        meshes=[o for o in scene.objects if o.type=="MESH"]
        if (not editable(support) or any(not editable(o) for o in targets)
                or len(meshes)>60 or sum(len(o.data.vertices) for o in meshes)>250000
                or any(o.modifiers or o.data.shape_keys or o.parent or o.constraints or o.animation_data
                       or o.library or o.override_library for o in meshes)):
            refuse("BLENDER_SUPPORT_SCOPE_UNSUPPORTED")
        eps=1e-5
        def box(o):
            coords=[o.matrix_world@v.co for v in o.data.vertices]
            if not coords or any(not math.isfinite(c) or abs(c)>1000 for p in coords for c in p):
                refuse("BLENDER_SUPPORT_SCOPE_UNSUPPORTED")
            return tuple((min(v[i] for v in coords),max(v[i] for v in coords)) for i in range(3))

        support_box=box(support)
        points=[support.matrix_world@v.co for v in support.data.vertices]
        if len(points)!=8 or len(support.data.polygons)!=6 or any(hi-lo<=eps for lo,hi in support_box):
            refuse("BLENDER_SUPPORT_NOT_RECTANGULAR")
        corners=[tuple(0 if abs(v[k]-support_box[k][0])<=eps else
                       1 if abs(v[k]-support_box[k][1])<=eps else -1 for k in range(3)) for v in points]
        expected_corners={(i,j,k) for i in (0,1) for j in (0,1) for k in (0,1)}
        if set(corners)!=expected_corners or {frozenset(corners[i] for i in poly.vertices) for poly in support.data.polygons}!={
                frozenset(pt for pt in expected_corners if pt[axis]==side) for axis in range(3) for side in (0,1)}:
            refuse("BLENDER_SUPPORT_NOT_RECTANGULAR")

        def preserved(s):
            out={}
            for o in s.objects:
                frame=[list(row) for row in o.matrix_world]
                if o.name in target_names:
                    frame[2][3]=0
                data=None
                if o.type=="MESH":
                    mesh=o.data
                    digest=hashlib.sha256()
                    for v in mesh.vertices:
                        digest.update(struct.pack("<3f",*v.co))
                    for face in mesh.polygons:
                        digest.update(struct.pack("<I",len(face.vertices)))
                        for k in face.vertices:
                            digest.update(struct.pack("<I",k))
                    for layer in mesh.uv_layers:
                        digest.update(layer.name.encode("utf-8"))
                        for uv in layer.uv:
                            digest.update(struct.pack("<2f",*uv.vector))
                    data=(mesh.name,digest.hexdigest(),tuple(slot.material.name if slot.material else None
                                                          for slot in o.material_slots))
                elif o.type=="LIGHT":
                    data=(o.data.name,o.data.type,o.data.energy,tuple(o.data.color))
                elif o.type=="CAMERA":
                    data=(o.data.name,o.data.type,o.data.lens,o.data.ortho_scale,o.data.sensor_width,
                          o.data.sensor_height,o.data.shift_x,o.data.shift_y)
                out[o.name]=(o.type,frame,o.hide_viewport,o.hide_render,tuple(sorted(c.name for c in o.users_collection)),data)
            return (s.camera.name,s.unit_settings.system,s.unit_settings.scale_length,out)
        old_state=preserved(scene)
        plane=support_box[2][1]
        before_boxes={o.name:box(o) for o in meshes}
        final_boxes=dict(before_boxes)
        offsets={}
        for o in targets:
            native=before_boxes[o.name]
            if any(native[k][0]<support_box[k][0]-eps or native[k][1]>support_box[k][1]+eps for k in (0,1)):
                refuse("BLENDER_SUPPORT_FOOTPRINT_OUTSIDE")
            if any(b-a<=eps for a,b in native):
                refuse("BLENDER_SUPPORT_SCOPE_UNSUPPORTED")
            distance=plane-native[2][0]
            if abs(distance)>1000:
                refuse("BLENDER_SUPPORT_SCOPE_UNSUPPORTED")
            offsets[o.name]=distance
            final_boxes[o.name]=(native[0],native[1],(plane,native[2][1]+distance))
        if not any(abs(distance)>eps for distance in offsets.values()):
            refuse("BLENDER_SUPPORT_NO_CHANGE")
        for name in target_names:
            for other,peer in final_boxes.items():
                if other not in (name,support_name) and all(
                    min(b,d)-max(a,c)>eps for (a,b),(c,d) in zip(final_boxes[name],peer)):
                    refuse("BLENDER_SUPPORT_COLLISION")
        for o in targets:
            o.location.z+=offsets[o.name]
        bpy.context.view_layer.update()
    elif kind == "append_verified_asset":
        from mathutils import Vector
        from mathutils import Color
        def scalar(value):
            return value if isinstance(value,(int,float,str,bool)) else tuple(value)
        def mat_state(mat):
            if not mat:
                return ()
            if (not mat.use_nodes or not mat.node_tree or mat.animation_data or mat.node_tree.animation_data
                    or len(mat.node_tree.nodes)!=2):
                refuse("BLENDER_ASSEMBLY_SCOPE_UNSUPPORTED")
            shader=next((n for n in mat.node_tree.nodes if n.type=="BSDF_PRINCIPLED"),None)
            output=next((n for n in mat.node_tree.nodes if n.type=="OUTPUT_MATERIAL" and n.is_active_output),None)
            if not shader or not output or len(mat.node_tree.links)!=1 or not output.inputs["Surface"].is_linked or (
                    output.inputs["Surface"].links[0].from_node!=shader):
                refuse("BLENDER_ASSEMBLY_SCOPE_UNSUPPORTED")
            return (mat.name,tuple(mat.diffuse_color),tuple((x.identifier,scalar(x.default_value))
                    for x in shader.inputs if hasattr(x,"default_value")))
        def mesh_state(o):
            d=o.data
            digest=hashlib.sha256()
            for v in d.vertices:
                digest.update(struct.pack("<3f",*v.co))
            for edge in d.edges:
                digest.update(struct.pack("<2I",*edge.vertices))
            for p in d.polygons:
                digest.update(struct.pack("<III?",p.loop_start,p.loop_total,p.material_index,p.use_smooth))
            for loop in d.loops:
                digest.update(struct.pack("<II",loop.vertex_index,loop.edge_index))
            for layer in d.uv_layers:
                digest.update(layer.name.encode("utf-8"))
                for uv in layer.uv:
                    digest.update(struct.pack("<2f",*uv.vector))
            return (d.name,digest.hexdigest(),tuple((slot.link,mat_state(slot.material)) for slot in o.material_slots))
        def old_states(s,skip=None):
            objs=[o for o in s.objects if o.name!=skip]
            if (not 1<=len(objs)<=80 or
                    sum(len(o.data.vertices) for o in objs if o.type=="MESH")>400000):
                refuse("BLENDER_ASSEMBLY_SCOPE_UNSUPPORTED")
            states={}
            for o in objs:
                if (o.type not in ("MESH","LIGHT","CAMERA") or o.library or o.override_library or o.animation_data
                        or o.constraints or o.parent or o.modifiers or o.instance_type!="NONE"):
                    refuse("BLENDER_ASSEMBLY_SCOPE_UNSUPPORTED")
                d=o.data
                if o.type=="MESH":
                    if d.shape_keys or d.animation_data:
                        refuse("BLENDER_ASSEMBLY_SCOPE_UNSUPPORTED")
                    data=mesh_state(o)
                elif o.type=="CAMERA":
                    data=(d.name,d.type,d.lens,d.ortho_scale,d.shift_x,d.shift_y,d.clip_start,d.clip_end,
                          d.sensor_width,d.sensor_height,d.sensor_fit,d.dof.use_dof,d.dof.focus_distance)
                else:
                    data=(d.name,d.type,d.energy,tuple(d.color),getattr(d,"size",None),getattr(d,"shadow_soft_size",None))
                states[o.name]=(o.type,tuple(tuple(row) for row in o.matrix_world),
                                tuple(sorted(c.name for c in o.users_collection)),o.hide_render,o.hide_viewport,data)
            return ((s.name,s.camera.name, s.unit_settings.system,s.unit_settings.scale_length,s.unit_settings.length_unit,
                    s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage),states)
        placement=options["placement_name"]
        asset_name=options["donor_name"]
        if placement in bpy.data.objects:
            refuse("BLENDER_ASSEMBLY_NAME_EXISTS")
        if (len(bpy.data.scenes)!=1 or scene.unit_settings.system!=options["donor_unit_system"]
                or scene.unit_settings.scale_length!=options["donor_unit_scale"]):
            refuse("BLENDER_ASSEMBLY_UNITS_MISMATCH")
        preserved=old_states(scene)
        with bpy.data.libraries.load(str(root/"donor.blend"),link=False) as (src,dst):
            if list(src.objects)!=[asset_name]:
                refuse("BLENDER_ASSEMBLY_SCOPE_UNSUPPORTED")
            dst.objects=[asset_name]
        imported=dst.objects[0]
        if not imported or not editable(imported) or imported.data.users!=1 or imported.library or imported.modifiers:
            refuse("BLENDER_ASSEMBLY_SCOPE_UNSUPPORTED")
        imported.name=placement
        if imported.name!=placement:
            refuse("BLENDER_ASSEMBLY_NAME_EXISTS")
        scene.collection.objects.link(imported)
        imported.location=Vector(options["position"])
        bpy.context.view_layer.update()
        def box(o):
            coords=[o.matrix_world@Vector(v) for v in o.bound_box]
            return tuple((min(x[k] for x in coords),max(x[k] for x in coords)) for k in range(3))
        target_box=box(imported)
        for peer in scene.objects:
            if peer!=imported and peer.type=="MESH" and all(
                    min(hi,up)-max(lo,down)>1e-5 for (lo,hi),(down,up) in zip(target_box,box(peer))):
                refuse("BLENDER_ASSEMBLY_COLLISION")
        asset_state=mesh_state(imported)
        asset_frame=tuple(tuple(row) for row in imported.matrix_world)
        bpy.context.view_layer.objects.active=imported
        imported.select_set(True)
    elif kind == "set_camera_focal_length":
        camera = scene.camera
        data = camera.data
        if (camera.type != "CAMERA" or camera.library or camera.override_library or camera.animation_data
                or data.library or data.override_library or data.animation_data or data.users != 1
                or data.type != "PERSP" or any(marker.camera for marker in scene.timeline_markers)
                or any(other != scene and camera.name in other.objects for other in bpy.data.scenes)):
            refuse("BLENDER_CAMERA_LENS_UNSUPPORTED")

        def framing(obj):
            d = obj.data
            return (tuple(tuple(row) for row in obj.matrix_world), d.name, d.type, d.sensor_fit, d.sensor_width,
                    d.sensor_height, d.shift_x, d.shift_y, d.clip_start, d.clip_end,
                    d.dof.use_dof, d.dof.focus_distance, d.dof.aperture_fstop)

        camera_before = framing(camera)
        focal_before = float(data.lens)
        if math.isclose(focal_before, options["focal_length_mm"], rel_tol=0, abs_tol=1e-5):
            refuse("BLENDER_CAMERA_LENS_NO_CHANGE")
        camera_name = camera.name
        data.lens = options["focal_length_mm"]
    elif kind == "duplicate_mesh":
        from mathutils import Vector

        def material_signature(material):
            if not material or not material.use_nodes or material.library or material.override_library \
                    or material.animation_data or material.node_tree.animation_data or len(material.node_tree.nodes)!=2:
                return None
            shaders=[n for n in material.node_tree.nodes if n.type=="BSDF_PRINCIPLED"]
            outputs=[n for n in material.node_tree.nodes if n.type=="OUTPUT_MATERIAL" and n.is_active_output]
            if len(shaders)!=1 or len(outputs)!=1 or len(material.node_tree.links)!=1:
                return None
            principled=shaders[0]
            links=outputs[0].inputs["Surface"].links
            if len(links)!=1 or links[0].from_node!=principled:
                return None
            return [list(principled.inputs["Base Color"].default_value),
                    *(float(principled.inputs[key].default_value) for key in ("Roughness","Metallic","Alpha")),
                    list(material.diffuse_color)]

        def mesh_signature(obj):
            mesh=obj.data
            h=hashlib.sha256()
            for vertex in mesh.vertices:
                h.update(struct.pack("<3f", *vertex.co))
            for edge in mesh.edges:
                h.update(struct.pack("<2I", *edge.vertices))
            for face in mesh.polygons:
                h.update(struct.pack("<II", len(face.vertices), face.material_index))
                h.update(struct.pack("<"+"I"*len(face.vertices), *face.vertices))
            return h.hexdigest()

        def object_states(scene, skip):
            return {o.name:([list(row) for row in o.matrix_world],o.data.name if o.data else None,
                            tuple(slot.material.name if slot.material else None for slot in o.material_slots),
                            tuple(c.name for c in o.users_collection),bool(o.hide_render),bool(o.hide_viewport))
                    for o in scene.objects if o.name!=skip}

        source_name,copy_name=options["names"][0],options["copy_name"]
        obj=scene.objects.get(source_name)
        if bpy.data.objects.get(copy_name):
            refuse("BLENDER_DUPLICATE_TARGET_EXISTS")
        if (not editable(obj) or obj.override_library or obj.children or obj.modifiers or obj.particle_systems
                or obj.data.library or obj.data.override_library or obj.data.shape_keys or obj.data.animation_data
                or obj.data.users!=1 or len(obj.users_collection)!=1 or obj.users_collection[0].library
                or len(obj.material_slots)>1 or len(scene.objects)>512 or not 3<=len(obj.data.vertices)<=50000
                or not obj.data.polygons or len(obj.data.loops)>200000 or len(obj.data.edges)>150000
                or any(not all(math.isfinite(v) for v in vert.co) for vert in obj.data.vertices)):
            refuse("BLENDER_DUPLICATE_SOURCE_UNSUPPORTED")
        material=obj.material_slots[0].material if obj.material_slots else None
        original_material_state=material_signature(material)
        if obj.material_slots and (not original_material_state or obj.material_slots[0].link!="DATA"):
            refuse("BLENDER_DUPLICATE_SOURCE_UNSUPPORTED")
        same_objects=object_states(scene,None)
        original_geometry=mesh_signature(obj)
        original_location=list(obj.matrix_world.translation)
        shift=options["offset"]
        if not all(math.isfinite(x) and abs(x)<=1000 and abs(x+y)<=1000 for x,y in zip(original_location,shift)):
            refuse("BLENDER_DUPLICATE_SOURCE_UNSUPPORTED")
        clone=obj.copy()
        clone.data=obj.data.copy()
        clone.name=copy_name
        if material:
            clone.data.materials[0]=material.copy()
        obj.users_collection[0].objects.link(clone)
        clone.location+=Vector(shift)
        bpy.context.view_layer.update()
        if clone.name!=copy_name or clone.data==obj.data:
            refuse("BLENDER_DUPLICATE_READBACK_FAILED")
    elif kind == "scale_wall_xy":
        from mathutils import Vector

        names = options["names"]
        px, py = options["pivot_xy"]
        factor = options["factor"]
        meshes = {}

        def state(vertices):
            data = hashlib.sha256()
            lo, hi = [math.inf]*3, [-math.inf]*3
            for pos in vertices:
                data.update(struct.pack("<3f", *pos))
                lo = [min(a, b) for a, b in zip(lo, pos)]
                hi = [max(a, b) for a, b in zip(hi, pos)]
            return data.hexdigest(), [lo, hi]

        selected = [scene.objects.get(name) for name in names]
        count = 0
        for obj in selected:
            if (not editable(obj) or obj.override_library or obj.data.library or obj.data.override_library
                    or obj.data.users != 1 or obj.data.shape_keys or obj.data.animation_data
                    or obj.modifiers or len(obj.data.vertices) < 3 or not obj.data.polygons):
                refuse("BLENDER_WALL_MESH_UNSUPPORTED")
            count += len(obj.data.vertices)
            if count > 200_000:
                refuse("BLENDER_WALL_MESH_UNSUPPORTED")
        for obj in selected:
            transform = obj.matrix_world.copy()
            try:
                inverse = transform.inverted()
            except ValueError:
                refuse("BLENDER_WALL_MESH_UNSUPPORTED")
            world = [transform @ v.co for v in obj.data.vertices]
            if any(not all(math.isfinite(x) and abs(x) <= 1000 for x in pos) for pos in world):
                refuse("BLENDER_WALL_MESH_UNSUPPORTED")
            _, before_bounds = state(world)
            for vertex, pos in zip(obj.data.vertices, world):
                target_pos = Vector((px + (pos.x-px)*factor, py + (pos.y-py)*factor, pos.z))
                local = inverse @ target_pos
                actual = transform @ local
                if not all(math.isclose(a,b,abs_tol=0.00001,rel_tol=0.0)
                           for a,b in zip(actual,target_pos)):
                    refuse("BLENDER_WALL_MESH_UNSUPPORTED")
                vertex.co = local
            obj.data.update()
            checksum, after_bounds = state(transform @ v.co for v in obj.data.vertices)
            meshes[obj.name] = dict(vertices=len(world), before_bounds=before_bounds,
                                    after_bounds=after_bounds, checksum=checksum)
    elif kind in ("set_material_color", "set_material_roughness"):
        def main_shader(material):
            if (not material or not material.use_nodes or material.library
                    or material.override_library or material.animation_data
                    or material.node_tree.animation_data
                    or len(material.node_tree.nodes) != 2):
                return None
            shaders = [node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"]
            outputs = [node for node in material.node_tree.nodes
                       if node.type == "OUTPUT_MATERIAL" and node.is_active_output]
            if len(shaders) != 1 or len(outputs) != 1 or shaders[0].inputs["Base Color"].is_linked:
                return None
            links = outputs[0].inputs["Surface"].links
            return shaders[0] if len(links) == 1 and links[0].from_node == shaders[0] else None

        if kind == "set_material_roughness":
            def other_surface_settings(material, shader):
                def value(socket):
                    raw = socket.default_value
                    return raw if isinstance(raw, (int, float, bool, str)) else tuple(raw)
                return (tuple(material.diffuse_color), material.roughness, material.metallic,
                        tuple((sock.identifier, sock.is_linked, value(sock)) for sock in shader.inputs
                              if sock.identifier != "Roughness" and hasattr(sock, "default_value")))

            target = scene.objects.get(options["names"][0])
            if (not editable(target) or target.override_library or target.data.library
                    or target.data.override_library or target.data.users != 1
                    or len(target.material_slots) != 1 or target.material_slots[0].link != "DATA"):
                refuse("BLENDER_ROUGHNESS_UNSUPPORTED")
            old = target.material_slots[0].material
            shader = main_shader(old)
            if not shader or shader.inputs["Roughness"].is_linked:
                refuse("BLENDER_ROUGHNESS_UNSUPPORTED")
            before = float(shader.inputs["Roughness"].default_value)
            if math.isclose(before, options["roughness"], rel_tol=0, abs_tol=1e-6):
                refuse("BLENDER_ROUGHNESS_NO_CHANGE")
            untouched = other_surface_settings(old, shader)
            neighbors = {o.name:o.material_slots[0].material.name for o in scene.objects
                         if o != target and len(o.material_slots) > 0 and o.material_slots[0].material == old}
            mesh_name = target.data.name
            variant = old.copy()
            variant.name = "AWL Roughness " + old.name
            main_shader(variant).inputs["Roughness"].default_value = options["roughness"]
            target.data.materials[0] = variant
            measurement_roughness = dict(object_name=target.name, before_material=old.name,
                                         after_material=variant.name, before=before)
        else:
            def linear(srgb):
                return srgb / 12.92 if srgb <= .04045 else ((srgb + .055) / 1.055) ** 2.4

            color_hex = options["base_color_hex"]
            red_green_blue = tuple(linear(int(color_hex[i:i+2], 16)/255) for i in (1,3,5))
            targets = []
            object_only = options.get("shared_mesh_override") is True
            for name in options["names"]:
                obj = scene.objects.get(name)
                if (not editable(obj) or obj.override_library or obj.data.library
                        or obj.data.override_library or len(obj.data.materials) > 1):
                    refuse("BLENDER_MATERIAL_UNSUPPORTED")
                if object_only:
                    if (obj.data.users < 2 or len(obj.data.materials) != 1 or len(obj.material_slots) != 1
                            or not main_shader(obj.data.materials[0])
                            or not main_shader(obj.material_slots[0].material)):
                        refuse("BLENDER_MATERIAL_UNSUPPORTED")
                    material = obj.material_slots[0].material
                else:
                    if (obj.data.users != 1 or (len(obj.material_slots) == 1 and
                        obj.material_slots[0].link != "DATA")):
                        refuse("BLENDER_MATERIAL_UNSUPPORTED")
                    material = obj.data.materials[0] if obj.data.materials else None
                shader = main_shader(material)
                if material and not shader:
                    refuse("BLENDER_MATERIAL_UNSUPPORTED")
                targets.append((obj,material,shader))
            material_colors = {}
            for obj,old,shader in targets:
                before_rgba = list(shader.inputs["Base Color"].default_value) if shader else None
                material = old.copy() if old else bpy.data.materials.new("AWL base material")
                material.name = "AWL Base " + color_hex
                material.use_nodes = True
                shader = main_shader(material)
                if shader is None:
                    refuse("BLENDER_MATERIAL_UNSUPPORTED")
                shader.inputs["Base Color"].default_value = (*red_green_blue, before_rgba[3] if before_rgba else 1)
                material.diffuse_color = (*red_green_blue, material.diffuse_color[3])
                if object_only:
                    slot = obj.material_slots[0]
                    slot.link = "OBJECT"
                    slot.material = material
                elif obj.data.materials:
                    obj.data.materials[0] = material
                else:
                    obj.data.materials.append(material)
                material_colors[obj.name] = {"before_material": old.name if old else None,
                    "after_material": material.name, "before_linear_rgba": before_rgba, "color_hex": color_hex,
                    "material_link": "OBJECT" if object_only else "DATA", "shared_mesh_users": obj.data.users,
                    "mesh_name": obj.data.name}
    elif kind == "set_render_visibility":
        targets = [scene.objects.get(name) for name in options["names"]]
        for obj in targets:
            if not editable(obj) or obj.override_library:
                refuse("BLENDER_OBJECT_NOT_EDITABLE")
        seen = {obj.name: {"before": not obj.hide_render, "viewport_hidden": bool(obj.hide_viewport)}
                for obj in targets}
        target_visible = options["render_visible"]
        if all(item["before"] is target_visible for item in seen.values()):
            refuse("BLENDER_VISIBILITY_NO_CHANGE")
        for obj in targets:
            obj.hide_render = not target_visible
    elif kind != "create_box":
        axis = "XYZ".index(options["axis"])
        names = options["names"]
        target = options["dimension"]
        coordinate = {"move": "location", "rotate": "rotation_euler"}.get(kind, "dimensions")
        is_delta = kind in ("move", "rotate")
        to_display = math.degrees if kind == "rotate" else float
        from_display = math.radians if kind == "rotate" else float
        for name in names:
            obj = scene.objects.get(name)
            if (not editable(obj) or (kind == "resize" and obj.dimensions[axis] <= 0)
                    or (kind == "rotate" and obj.rotation_mode in ("QUATERNION", "AXIS_ANGLE"))):
                refuse("BLENDER_OBJECT_NOT_EDITABLE")
            before[name] = to_display(getattr(obj, coordinate)[axis])
        for name in names:
            obj = scene.objects[name]
            vector = getattr(obj, coordinate).copy()
            vector[axis] = from_display(before[name] + target if is_delta else target)
            setattr(obj, coordinate, vector)
            bpy.context.view_layer.update()
    edited = root / "edited.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(edited), compress=False)
    bpy.ops.wm.open_mainfile(filepath=str(edited), use_scripts=False)
    scene = bpy.context.scene
    if kind == "align_meshes_to_support":
        if preserved(scene)!=old_state or box(scene.objects[support_name])!=support_box:
            refuse("BLENDER_SUPPORT_READBACK_FAILED")
        items={}
        for name in options["names"]:
            actual=box(scene.objects[name])
            if any(not math.isclose(a,b,rel_tol=0,abs_tol=eps)
                   for got,want in zip(actual,final_boxes[name]) for a,b in zip(got,want)):
                refuse("BLENDER_SUPPORT_READBACK_FAILED")
            items[name]={"bottom_before_z":before_boxes[name][2][0],"bottom_after_z":actual[2][0],
                         "moved_z":actual[2][0]-before_boxes[name][2][0]}
        measurement={"support_alignment":{"support_name":support_name,"support_unchanged":True,
                                           "plane_z":plane,"items":items}}
    elif kind == "append_verified_asset":
        placed=scene.objects.get(placement)
        if (not editable(placed) or len(scene.objects)!=len(preserved[1])+1 or old_states(scene,placement)!=preserved
                or placed.data.users!=1 or mesh_state(placed)!=asset_state
                or tuple(tuple(row) for row in placed.matrix_world)!=asset_frame):
            refuse("BLENDER_ASSEMBLY_READBACK_FAILED")
        measurement={"assembly":{"object_name":placement,"donor_name":asset_name,"position":list(placed.location),
                                  "preserved_objects":True,"preserved_object_count":len(preserved[1])}}
    elif kind == "duplicate_mesh":
        original,clone=scene.objects.get(source_name),scene.objects.get(copy_name)
        if not editable(original) or not editable(clone):
            refuse("BLENDER_DUPLICATE_READBACK_FAILED")
        live_material=original.material_slots[0].material if original.material_slots else None
        cloned_material=clone.material_slots[0].material if clone.material_slots else None
        actual=list(clone.matrix_world.translation)
        if (object_states(scene,copy_name)!=same_objects or original.data==clone.data or clone.data.users!=1
                or mesh_signature(original)!=original_geometry or mesh_signature(clone)!=original_geometry
                or (live_material is not None and (cloned_material==live_material
                    or material_signature(live_material)!=original_material_state
                    or material_signature(cloned_material)!=original_material_state))
                or (live_material is None and cloned_material is not None)
                or tuple(clone.users_collection)!=tuple(original.users_collection)
                or any(not math.isclose(a+b,c,abs_tol=1e-5,rel_tol=0) for a,b,c in zip(original_location,shift,actual))
                or any(abs(clone.matrix_world[i][j]-original.matrix_world[i][j])>1e-6
                       for i in range(3) for j in range(3))):
            refuse("BLENDER_DUPLICATE_READBACK_FAILED")
        measurement = {"duplicate":{"source_name":source_name,"copy_name":copy_name,"offset":shift,
                       "source_location":original_location,"copy_location":actual,
                       "source_mesh":original.data.name,"copy_mesh":clone.data.name,"mesh_vertices":len(clone.data.vertices),
                       "mesh_faces":len(clone.data.polygons),"geometry_independent":True,"material_independent":True}}
    elif kind == "scale_wall_xy":
        for name, expected in meshes.items():
            obj = scene.objects.get(name)
            if obj is None or len(obj.data.vertices) != expected["vertices"]:
                refuse("BLENDER_WALL_READBACK_FAILED")
            checksum, _ = state(obj.matrix_world @ v.co for v in obj.data.vertices)
            if checksum != expected.pop("checksum"):
                refuse("BLENDER_WALL_READBACK_FAILED")
        measurement = dict(meshes=meshes, pivot_xy=options["pivot_xy"], factor=options["factor"])
    elif kind == "set_camera_focal_length":
        camera = scene.camera
        if (not camera or camera.name != camera_name or framing(camera) != camera_before
                or not math.isclose(camera.data.lens, options["focal_length_mm"], rel_tol=0, abs_tol=1e-5)):
            refuse("BLENDER_CAMERA_LENS_READBACK_FAILED")
        measurement = {"camera_focal_length":{"camera_name":camera_name, "before_mm":focal_before,
                                               "after_mm":camera.data.lens}}
    elif kind == "set_material_roughness":
        item = measurement_roughness
        obj = scene.objects.get(item["object_name"])
        if (not editable(obj) or obj.data.name != mesh_name or obj.data.users != 1
                or len(obj.material_slots) != 1 or obj.material_slots[0].link != "DATA"):
            refuse("BLENDER_ROUGHNESS_READBACK_FAILED")
        material = obj.material_slots[0].material
        shader = main_shader(material)
        if not shader or material.name != item["after_material"]:
            refuse("BLENDER_ROUGHNESS_READBACK_FAILED")
        item["after"] = float(shader.inputs["Roughness"].default_value)
        if (shader.inputs["Roughness"].is_linked
                or not math.isclose(item["after"], options["roughness"], rel_tol=0, abs_tol=1e-6)
                or other_surface_settings(material, shader) != untouched):
            refuse("BLENDER_ROUGHNESS_READBACK_FAILED")
        for name, original_name in neighbors.items():
            shared = scene.objects.get(name)
            prior = shared.material_slots[0].material if shared and shared.material_slots else None
            prior_shader = main_shader(prior)
            if (not prior_shader or prior.name != original_name
                    or prior_shader.inputs["Roughness"].default_value != item["before"]
                    or other_surface_settings(prior, prior_shader) != untouched):
                refuse("BLENDER_ROUGHNESS_READBACK_FAILED")
        measurement = {"material_roughness":item}
    elif kind == "set_material_color":
        for name, item in material_colors.items():
            obj = scene.objects.get(name)
            if (not editable(obj) or len(obj.material_slots) != 1 or obj.data.name != item["mesh_name"]
                    or obj.material_slots[0].link != item["material_link"]
                    or obj.data.users != item["shared_mesh_users"]):
                refuse("BLENDER_MATERIAL_READBACK_FAILED")
            material = obj.material_slots[0].material
            shader = main_shader(material)
            if not shader or material.name != item["after_material"]:
                refuse("BLENDER_MATERIAL_READBACK_FAILED")
            measured = list(shader.inputs["Base Color"].default_value)
            if any(not math.isclose(a, b, rel_tol=1e-5, abs_tol=1e-6)
                   for a,b in zip(measured[:3],red_green_blue)):
                refuse("BLENDER_MATERIAL_READBACK_FAILED")
            item["after_linear_rgba"] = measured
        measurement = {"material_colors": material_colors}
    elif kind == "set_render_visibility":
        for name, item in seen.items():
            obj = scene.objects.get(name)
            if (not editable(obj) or (not obj.hide_render) is not target_visible
                    or bool(obj.hide_viewport) != item["viewport_hidden"]):
                refuse("BLENDER_VISIBILITY_READBACK_FAILED")
            item["after"] = not obj.hide_render
        measurement = {"render_visibility": seen}
    elif kind == "create_box":
        o = scene.objects[options["name"]]
        measurement = {"created":{"name":o.name, "dimensions":list(o.dimensions),
                       "mesh_vertices":len(o.data.vertices), "mesh_faces":len(o.data.polygons)}}
    else:
        after = {n: to_display(getattr(scene.objects[n], coordinate)[axis]) for n in names}
        if not all(math.isclose(x, target + (before[n] if is_delta else 0),
                                rel_tol=1e-5, abs_tol=1e-6) for n, x in after.items()):
            refuse("BLENDER_DIMENSION_READBACK_FAILED")
        measurement = {"before":before, "after":after}
    # Preview settings are applied after saving and do not change the deliverable.
    scene.use_nodes = False  # prevent external compositor outputs
    scene.render.use_compositing = False
    scene.render.use_sequencer = False
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 8
    scene.cycles.use_denoising = False
    scene.render.resolution_percentage = 100
    scale = min(1, 800 / max(scene.render.resolution_x, scene.render.resolution_y))
    scene.render.resolution_x = max(16, round(scene.render.resolution_x * scale))
    scene.render.resolution_y = max(16, round(scene.render.resolution_y * scale))
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(root / "preview.png")
    scene.render.use_file_extension = True
    bpy.ops.render.render(write_still=True)
    (root / "receipt.json").write_text(json.dumps({
        "host": "Blender", "version": bpy.app.version_string, **measurement,
    }), encoding="utf-8")


if __name__ == "__main__":
    main()
