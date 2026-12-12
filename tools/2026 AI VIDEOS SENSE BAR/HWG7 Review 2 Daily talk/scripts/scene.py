# HWG7 Review 2 Daily talk - Blender still frames (Blender 5.2, Colab G4 Cycles). ASCII only.
# blender -b --factory-startup --python scene.py -- <props_dir> <out_dir> <shots,comma> <samples> <scale%>
# shots: check (overview / lineup / ship), s10a s10b (bench + tablet), s17a s17b (crowd rushes in)
# World: +Z up, camera usually looks +Y toward Ershui station. Character coords: -Y front, -X his right, +Z up.
import bpy, bmesh, math, os, sys
from mathutils import Vector, Quaternion, Matrix, Euler

A = sys.argv[sys.argv.index("--") + 1:]
PROPS, OUT, SHOTS, SAMPLES, SCALE = A[0], A[1], A[2].split(","), int(A[3]), int(A[4])
SHIP_ROT = float(os.environ.get("SHIP_ROT", "0"))      # deg, turn the ship so its round door faces the camera
STATION_ROT = float(os.environ.get("STATION_ROT", "0"))
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
sc.render.resolution_percentage = SCALE
sc.view_settings.view_transform = "Standard"
try: sc.view_settings.look = "Medium High Contrast"
except Exception: pass
sc.render.engine = "CYCLES"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.device = "GPU"
cp = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA"):
    try: cp.compute_device_type = kind; cp.get_devices(); break
    except Exception: pass
for d in cp.devices: d.use = d.type != "CPU"
JPG = bool(os.environ.get("JPG"))    # 12/11: JPEG q95 for the Flow frames (8 MB per batch instead of 40 MB)
sc.render.image_settings.file_format = "JPEG" if JPG else "PNG"
if JPG: sc.render.image_settings.quality = 95


def log(*a): print(*a, flush=True)


def empty(n, loc=(0, 0, 0)):
    e = bpy.data.objects.new(n, None); sc.collection.objects.link(e); e.location = loc; return e


def mat(n, c, r=0.5, emit=0.0):
    m = bpy.data.materials.new(n); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = r
    if emit: b.inputs["Emission Color"].default_value = (*c, 1); b.inputs["Emission Strength"].default_value = emit
    return m


def box(loc, size, m, name="box", rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.name = name
    o.scale = size; o.data.materials.append(m); return o


def cyl(loc, r, d, m, name="cyl", rot=(0, 0, 0), v=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d, location=loc, rotation=rot); o = bpy.context.object; o.name = name
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o


def import_glb(path):
    bpy.ops.import_scene.gltf(filepath=path); objs = list(bpy.context.selected_objects)
    for o in objs:
        if o.type == "ARMATURE" and o.animation_data: o.animation_data.action = None
    return objs


def bbox(objs):
    bpy.context.view_layer.update(); mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
    for o in objs:
        if o.type != "MESH": continue
        for v in o.bound_box:
            p = o.matrix_world @ Vector(v); mn = Vector(map(min, mn, p)); mx = Vector(map(max, mx, p))
    return mn, mx


def fit(objs, size, loc, rot_deg=0.0, by="z", name="root"):
    """scale so height (by z) or footprint (by xy) == size, rotate about Z, put bottom-center at loc"""
    mn, mx = bbox(objs); d = mx - mn; s = size / (d.z if by == "z" else max(d.x, d.y))
    root = empty(name)
    for o in objs:
        if o.parent is None: o.parent = root
    root.scale = (s, s, s); root.rotation_euler = (0, 0, math.radians(rot_deg)); bpy.context.view_layer.update()
    mn, mx = bbox(objs)
    root.location = (loc[0] - (mn.x + mx.x) / 2, loc[1] - (mn.y + mx.y) / 2, loc[2] - mn.z); bpy.context.view_layer.update()
    return root


def no_metal():
    for m in bpy.data.materials:
        bs = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if m.use_nodes else None
        if bs and bs.inputs["Metallic"].links:
            for l in list(bs.inputs["Metallic"].links): m.node_tree.links.remove(l)
            bs.inputs["Metallic"].default_value = 0.0


# ======================= world: warm afternoon =======================
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
nt = w.node_tree; bg = nt.nodes["Background"]
tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); ramp = nt.nodes.new("ShaderNodeValToRGB")
nt.links.new(tc.outputs["Generated"], sep.inputs[0]); nt.links.new(sep.outputs["Z"], ramp.inputs[0]); nt.links.new(ramp.outputs[0], bg.inputs[0])
ramp.color_ramp.elements[0].position = 0.0; ramp.color_ramp.elements[0].color = (1.0, 0.86, 0.70, 1)
ramp.color_ramp.elements[1].position = 0.30; ramp.color_ramp.elements[1].color = (0.22, 0.45, 0.92, 1)
bg.inputs[1].default_value = 0.8
bpy.ops.object.light_add(type="SUN", location=(0, 0, 30)); sun = bpy.context.object
sun.data.energy = 3.2; sun.data.color = (1.0, 0.90, 0.76); sun.data.angle = math.radians(6)
sun.rotation_euler = Euler((math.radians(55), 0, math.radians(-140)))      # sun behind-left of the camera, warm afternoon

# ======================= ground: plaza + park =======================
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -0.01)); g = bpy.context.object
gm = mat("grass", (0.32, 0.55, 0.22), 0.95); g.data.materials.append(gm)
gn = gm.node_tree; nz = gn.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.8
cr = gn.nodes.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].color = (0.25, 0.47, 0.17, 1); cr.color_ramp.elements[1].color = (0.42, 0.62, 0.25, 1)
gn.links.new(nz.outputs["Fac"], cr.inputs[0]); gn.links.new(cr.outputs[0], gn.nodes["Principled BSDF"].inputs["Base Color"])

pave = mat("pave", (0.78, 0.72, 0.64), 0.8)
pn = pave.node_tree; br = pn.nodes.new("ShaderNodeTexBrick"); tco = pn.nodes.new("ShaderNodeTexCoord")
br.inputs["Scale"].default_value = 1.0
br.inputs["Color1"].default_value = (0.66, 0.55, 0.45, 1); br.inputs["Color2"].default_value = (0.56, 0.45, 0.37, 1)
br.inputs["Mortar"].default_value = (0.55, 0.52, 0.48, 1); br.inputs["Mortar Size"].default_value = 0.012
br.inputs["Brick Width"].default_value = 0.6; br.inputs["Row Height"].default_value = 0.3
geo = pn.nodes.new("ShaderNodeNewGeometry"); pn.links.new(geo.outputs["Position"], br.inputs["Vector"]); pn.links.new(br.outputs["Color"], pn.nodes["Principled BSDF"].inputs["Base Color"])
plaza = box((0, 4, 0.0), (36, 26, 0.02), pave, "plaza")     # y -9 .. 17
road = box((0, -12, 0.0), (120, 6, 0.02), mat("road", (0.30, 0.30, 0.33), 0.7), "road")
for x in range(-60, 61, 6): box((x, -12, 0.012), (3.0, 0.18, 0.004), mat("dash", (0.95, 0.95, 0.9), 0.6), "dash")
# park lawn (bench area) on the right side of the plaza
park = box((12.5, 2.0, 0.015), (9.0, 10.0, 0.02), gm, "park")
path_m = mat("path", (0.86, 0.80, 0.70), 0.85)
box((12.0, 2.0, 0.03), (1.6, 10.0, 0.02), path_m, "parkpath")

# distant hills (Bagua mountains behind Ershui) + a few rice-field strips
hill_m = mat("hill", (0.30, 0.48, 0.36), 0.95)
for x, y, rx, rz in ((-60, 120, 70, 22), (10, 140, 80, 30), (80, 115, 60, 20)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, y, 0)); h = bpy.context.object; h.scale = (rx, 30, rz); h.data.materials.append(hill_m)
    bpy.ops.object.shade_smooth()

# ======================= buildings (existing Ershui Planet Tripo models) =======================
def place(glb, size, loc, rot, by="xy"):
    objs = import_glb(f"{PROPS}/{glb}.glb"); r = fit(objs, size, loc, rot, by=by, name="b_" + glb); return r, objs

st_r, st_o = place("bld_station", 22.0, (0, 21, 0), STATION_ROT)
mn, mx = bbox(st_o); log("BUILDING station", "x %.1f..%.1f y %.1f..%.1f h %.1f" % (mn.x, mx.x, mn.y, mx.y, mx.z))
place("station_inn", 9.0, (-17, 21, 0), -90)
place("bld_bookstore", 8.0, (17, 21, 0), -90)
TREES = [(-15, 10), (-15, 3), (-15, -4), (15.5, 9), (16.5, -2.5), (9.0, 6.5), (16.5, 5.0), (-9, 16), (9, 16), (-20, 14), (21, 13)]
for i, (x, y) in enumerate(TREES):
    place("tree", 5.0 + (i % 3) * 0.7, (x, y, 0), i * 41, by="z")
for x, y in ((-7, -6), (7, -6), (-7, 12), (7, 12)):
    place("street_lamp", 4.2, (x, y, 0), 0, by="z")
# flower planters along the plaza edge
pl_m = mat("planter", (0.62, 0.60, 0.58), 0.8)
for x in (-11, -4, 4):
    box((x, -8.0, 0.25), (2.2, 0.8, 0.5), pl_m, "planter")
    for k in range(7):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.16, location=(x - 0.9 + k * 0.3, -8.0 + (k % 2) * 0.18 - 0.09, 0.58))
        bpy.context.object.data.materials.append(mat(f"flw{k}", [(0.95, 0.35, 0.45), (1.0, 0.78, 0.2), (0.95, 0.55, 0.75)][k % 3], 0.6))
no_metal()

# ======================= spaceship (Tripo) + glass dome =======================
SHIP_POS = Vector((-5.5, 4.5, 0))
so = import_glb(f"{PROPS}/spaceship.glb")
sm = next(o for o in so if o.type == "MESH")
bm = bmesh.new(); bm.from_mesh(sm.data)
kill = [v for v in bm.verts if 0.458 < v.co.z < 0.598 and math.hypot(v.co.x, v.co.y) < 0.30]
bmesh.ops.delete(bm, geom=kill, context="VERTS"); bm.to_mesh(sm.data); bm.free()
log("SHIP dome verts removed", len(kill))
glass = bpy.data.materials.new("glass"); glass.use_nodes = True
gb = glass.node_tree.nodes["Principled BSDF"]; gb.inputs["Base Color"].default_value = (0.85, 0.95, 1.0, 1)
gb.inputs["Roughness"].default_value = 0.03; gb.inputs["Transmission Weight"].default_value = 1.0; gb.inputs["IOR"].default_value = 1.45
bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.276, location=(0, 0, 0.452)); dome = bpy.context.object
bm = bmesh.new(); bm.from_mesh(dome.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.001], context="VERTS"); bm.to_mesh(dome.data); bm.free()
dome.scale = (1, 1, 0.61); dome.data.materials.append(glass); bpy.ops.object.shade_smooth()
floor_ = cyl((0, 0, 0.455), 0.27, 0.01, mat("cockpit", (0.30, 0.52, 0.42), 0.6), "cockpit", v=48)
seat = cyl((0, 0.06, 0.48), 0.09, 0.05, mat("seat", (0.95, 0.92, 0.85), 0.5), "seat")
so += [dome, floor_, seat]
ship = fit(so, 3.0, SHIP_POS, SHIP_ROT, by="xy", name="ship")

# ======================= rigged characters + pose helpers =======================
class Rig:
    def __init__(s, glb, height, loc, rot_deg, name):
        s.objs = import_glb(f"{PROPS}/{glb}")
        s.arm = next(o for o in s.objs if o.type == "ARMATURE")
        s.root = fit(s.objs, height, loc, rot_deg, name=name); s.name = name
        s.PB = {b.name.split(":")[-1]: b for b in s.arm.pose.bones}
        for b in s.PB.values(): b.rotation_mode = "QUATERNION"
        bpy.context.view_layer.update()
        s.NLOC = {}
        for sd in ("Right", "Left"):
            hb = s.PB[f"{sd}Hand"]; M3 = hb.matrix.to_3x3()
            yv = (M3 @ Vector((0, 1, 0))).normalized(); across = s.PB[f"{sd}HandPinky1"].head - s.PB[f"{sd}HandIndex1"].head
            nv = yv.cross(across) * (1 if sd == "Right" else -1)
            s.NLOC[sd] = (M3.inverted() @ nv).normalized()
        s.rest_toe = min(s.W(s.PB[f"{sd}ToeBase"].head).z for sd in ("Left", "Right"))

    def W(s, v): return s.arm.matrix_world @ v

    def to_arm(s, d_char):
        wv = s.root.matrix_world.to_3x3().normalized() @ Vector(d_char).normalized()
        return (s.arm.matrix_world.to_3x3().inverted() @ wv).normalized()

    def aim(s, bone, d_char, n_char=None):
        """point bone Y along d_char (character coords); optional palm normal n_char for Hand bones"""
        pb = s.PB[bone]; bpy.context.view_layer.update()
        M = pb.matrix.copy(); y = (M.to_3x3() @ Vector((0, 1, 0))).normalized(); d = s.to_arm(d_char)
        R = y.rotation_difference(d).to_matrix() @ M.to_3x3()
        if n_char is not None:
            sd = "Right" if bone.startswith("Right") else "Left"
            n = (R @ s.NLOC[sd]).normalized(); want = s.to_arm(n_char); want = (want - d * want.dot(d)).normalized()
            R = Quaternion(d, math.atan2(d.dot(n.cross(want)), n.dot(want))).to_matrix() @ R
        N = R.to_4x4(); N.translation = M.translation; pb.matrix = N; bpy.context.view_layer.update()

    def turn(s, bone, axis_char, deg):
        pb = s.PB[bone]; bpy.context.view_layer.update(); M = pb.matrix.copy()
        R = Quaternion(s.to_arm(axis_char), math.radians(deg)).to_matrix() @ M.to_3x3()
        N = R.to_4x4(); N.translation = M.translation; pb.matrix = N; bpy.context.view_layer.update()

    def lean(s, bone, fwd=0.0, side=0.0, twist=0.0):
        if fwd: s.turn(bone, (1, 0, 0), fwd)          # + = bend forward
        if side: s.turn(bone, (0, 1, 0), side)        # + = bend toward his left (+X)
        if twist: s.turn(bone, (0, 0, 1), twist)      # + = turn toward his left

    def curl(s, sd, deg, fingers=("Index", "Middle", "Ring", "Pinky"), thumb=None):
        """bend fingers toward the palm: axis = finger dir x palm normal, measured on the bones themselves"""
        for f in fingers:
            for i in (1, 2, 3):
                b = s.PB.get(f"{sd}Hand{f}{i}")
                if not b: continue
                bpy.context.view_layer.update()
                hb = s.PB[f"{sd}Hand"]; n = (hb.matrix.to_3x3() @ s.NLOC[sd]).normalized()
                y = (b.matrix.to_3x3() @ Vector((0, 1, 0))).normalized()
                ax = y.cross(n).normalized()     # rotating y about (y x n) moves the fingertip toward n = the side the palm faces
                M = b.matrix.copy(); R = Quaternion(ax, math.radians(deg * (0.8 if i == 1 else 1.0))).to_matrix() @ M.to_3x3()
                N = R.to_4x4(); N.translation = M.translation; b.matrix = N
        if thumb:
            for i in (2, 3):
                b = s.PB.get(f"{sd}HandThumb{i}")
                if not b: continue
                bpy.context.view_layer.update()
                hb = s.PB[f"{sd}Hand"]; n = (hb.matrix.to_3x3() @ s.NLOC[sd]).normalized()
                y = (b.matrix.to_3x3() @ Vector((0, 1, 0))).normalized(); ax = y.cross(n).normalized()
                M = b.matrix.copy(); R = Quaternion(ax, math.radians(thumb)).to_matrix() @ M.to_3x3()
                N = R.to_4x4(); N.translation = M.translation; b.matrix = N
        bpy.context.view_layer.update()

    def palm(s, sd):
        """world: palm centre, palm normal (out of the palm), finger dir"""
        bpy.context.view_layer.update(); hb = s.PB[f"{sd}Hand"]; W3 = s.arm.matrix_world.to_3x3()
        y = (W3 @ (hb.matrix.to_3x3() @ Vector((0, 1, 0)))).normalized(); n = (W3 @ (hb.matrix.to_3x3() @ s.NLOC[sd])).normalized()
        i1 = s.W(s.PB[f"{sd}HandIndex1"].head); p1 = s.W(s.PB[f"{sd}HandPinky1"].head); wr = s.W(hb.head)
        return wr.lerp((i1 + p1) / 2, 0.6), n, y

    def ground(s):
        """feet on the ground: lowest toe back to its rest height (teacher: nobody floats)"""
        bpy.context.view_layer.update()
        z = min(s.W(s.PB[f"{sd}ToeBase"].head).z for sd in ("Left", "Right"))
        s.root.location.z -= z - s.rest_toe; bpy.context.view_layer.update()

    def cdir(s, v_world):
        return tuple(s.root.matrix_world.to_3x3().inverted() @ Vector(v_world))

    def reach(s, sd, T, pole_char):
        """two-bone IK: put the wrist (Hand head) at world point T, elbow bends toward pole_char"""
        S = s.j(f"{sd}Arm"); E0 = s.j(f"{sd}ForeArm"); W0 = s.j(f"{sd}Hand")
        L1, L2 = (E0 - S).length, (W0 - E0).length; d = T - S; dist = min(d.length, L1 + L2 - 1e-3); dh = d.normalized()
        ca = max(-1.0, min(1.0, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist)))
        pole = s.root.matrix_world.to_3x3().normalized() @ Vector(pole_char); pole = (pole - dh * pole.dot(dh)).normalized()
        E = S + dh * (L1 * ca) + pole * (L1 * math.sqrt(1 - ca * ca))
        s.aim(f"{sd}Arm", s.cdir(E - S)); s.aim(f"{sd}ForeArm", s.cdir(S + dh * dist - s.j(f"{sd}ForeArm")))
        return (s.j(f"{sd}Hand") - T).length

    def j(s, bone, tail=False):
        bpy.context.view_layer.update(); b = s.PB[bone]; return s.W(b.tail if tail else b.head)


def run_pose(r, lead="Left", wave=None):
    """mid-stride run: lead leg forward, opposite arm forward; wave = 'Right'/'Left' raises that arm high instead"""
    back = "Right" if lead == "Left" else "Left"
    r.lean("Spine", fwd=10)
    r.aim(f"{lead}UpLeg", (0, -0.62, -0.78)); r.aim(f"{lead}Leg", (0, 0.10, -1.0)); r.aim(f"{lead}Foot", (0, -0.9, -0.45))
    r.aim(f"{back}UpLeg", (0, 0.42, -0.90)); r.aim(f"{back}Leg", (0, 0.92, -0.40)); r.aim(f"{back}Foot", (0, 0.35, -0.94))
    sx = {"Left": 1, "Right": -1}
    for sd, fwd in ((back, True), (lead, False)):     # arm opposite the lead leg swings forward
        if sd == wave:
            r.aim(f"{sd}Arm", (0.35 * sx[sd], -0.15, 0.92)); r.aim(f"{sd}ForeArm", (0.15 * sx[sd], -0.25, 0.96))
            r.aim(f"{sd}Hand", (0.05 * sx[sd], -0.2, 0.98), (0, -1, 0)); r.curl(sd, 8, thumb=5)
        elif fwd:
            r.aim(f"{sd}Arm", (0.12 * sx[sd], -0.45, -0.88)); r.aim(f"{sd}ForeArm", (-0.10 * sx[sd], -0.85, 0.50)); r.curl(sd, 35, thumb=15)
        else:
            r.aim(f"{sd}Arm", (0.15 * sx[sd], 0.45, -0.88)); r.aim(f"{sd}ForeArm", (0.05 * sx[sd], -0.15, -0.99)); r.curl(sd, 35, thumb=15)
    r.ground()


def relaxed(r, arms_out=0.0):
    for sd, sx in (("Left", 1), ("Right", -1)):
        r.aim(f"{sd}Arm", ((0.26 + arms_out) * sx, -0.02, -0.97)); r.aim(f"{sd}ForeArm", ((0.16 + arms_out) * sx, -0.22, -0.96))
        r.curl(sd, 12, thumb=6)


def zibo_relaxed(r, up=0.0):
    # Zibo is a round egg: arms must stay well out from the body or they sink into it
    for sd, sx in (("Left", 1), ("Right", -1)):
        r.aim(f"{sd}Arm", (0.85 * sx, -0.12, -0.52 + up)); r.aim(f"{sd}ForeArm", (0.80 * sx, -0.25, -0.45 + up * 1.5))
        r.curl(sd, 10, thumb=5)


# ======================= camera + render =======================
cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(cam); sc.camera = cam
cd.sensor_width = 36


def shoot(name, loc, look, lens, fstop=0.0):
    cam.location = loc; cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cd.lens = lens; cd.dof.use_dof = fstop > 0; cd.dof.aperture_fstop = fstop or 8; cd.dof.focus_distance = (Vector(look) - Vector(loc)).length
    sc.render.filepath = f"{OUT}/{name}." + ("jpg" if JPG else "png"); bpy.ops.render.render(write_still=True); log("FRAME", name)


H_KID, H_ZIBO = 1.45, 0.85
SEAT_X, SEAT_Y = 12.0 - 1.6, 3.2       # bench beside the park path, facing -Y


def bench(seat_z, front_y=None, back_y=None):
    """seat slats fill front_y..back_y (front edge must sit BEHIND the knees so the shins hang free); returns all parts"""
    wood = mat("benchwood", (0.62, 0.38, 0.20), 0.6); iron = mat("iron", (0.15, 0.15, 0.17), 0.4)
    front_y = SEAT_Y - 0.335 if front_y is None else front_y; back_y = SEAT_Y + 0.085 if back_y is None else back_y
    n = max(2, round((back_y - front_y) / 0.11)); w = (back_y - front_y) / n; parts = []
    for k in range(n): parts.append(box((SEAT_X, front_y + w * (k + 0.5), seat_z - 0.0175), (1.9, w - 0.02, 0.035), wood, "slat"))
    for k in range(3): parts.append(box((SEAT_X, back_y + 0.05, seat_z + 0.16 + k * 0.13), (1.9, 0.035, 0.09), wood, "back"))
    for x in (-0.85, 0.85):
        parts.append(box((SEAT_X + x, front_y + 0.04, (seat_z - 0.04) / 2), (0.05, 0.05, seat_z - 0.04), iron, "leg"))
        parts.append(box((SEAT_X + x, back_y + 0.05, (seat_z + 0.5) / 2), (0.05, 0.05, seat_z + 0.5), iron, "leg"))
        parts.append(box((SEAT_X + x, (front_y + back_y) / 2 + 0.025, seat_z - 0.055), (0.05, back_y - front_y + 0.05, 0.04), iron, "rail"))
    return parts


def inside_count(rig, parts, pad=0.0):
    """noThrough check: rig skin vertices inside any box part -> (count, top bones)"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); pen = 0; per = {}
    invs = [(o.matrix_world.inverted(), o.scale) for o in parts]
    for o in rig.objs:
        if o.type != "MESH": continue
        me = o.evaluated_get(dg).to_mesh(); gi = {g_.index: g_.name.split(":")[-1] for g_ in o.vertex_groups}
        for v in me.vertices:
            w = o.matrix_world @ v.co
            for inv, sc in invs:
                q = inv @ w
                if abs(q.x) < 0.5 - pad / sc.x and abs(q.y) < 0.5 - pad / sc.y and abs(q.z) < 0.5 - pad / sc.z:
                    pen += 1; vg = o.data.vertices[v.index].groups
                    if vg:
                        gn = gi[max(vg, key=lambda g_: g_.weight).group]; per[gn] = per.get(gn, 0) + 1
                    break
        o.evaluated_get(dg).to_mesh_clear()
    return pen, sorted(per.items(), key=lambda kv: -kv[1])[:6]


def seat_bottom(rig, y_from, y_to):
    """lowest skin point under the bottom/thighs between y_from..y_to (seat top goes exactly there)"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); lo = 9.0
    for o in rig.objs:
        if o.type != "MESH": continue
        me = o.evaluated_get(dg).to_mesh()
        for v in me.vertices:
            w = o.matrix_world @ v.co
            if y_from < w.y < y_to and abs(w.x - rig.j("Hips").x) < 0.2: lo = min(lo, w.z)
        o.evaluated_get(dg).to_mesh_clear()
    return lo


def tablet_obj():
    body = box((0, 0, 0), (0.25, 0.17, 0.009), mat("tabbody", (0.12, 0.12, 0.14), 0.3), "tablet")
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)      # set_frame() resets scale to 1
    scr = mat("screen", (0.55, 0.80, 1.0), 0.2, emit=2.5)
    sn = scr.node_tree; gr = sn.nodes.new("ShaderNodeTexGradient"); cr2 = sn.nodes.new("ShaderNodeValToRGB"); tco2 = sn.nodes.new("ShaderNodeTexCoord")
    cr2.color_ramp.elements[0].color = (0.45, 0.75, 1.0, 1); cr2.color_ramp.elements[1].color = (1.0, 0.75, 0.55, 1)
    sn.links.new(tco2.outputs["Generated"], gr.inputs[0]); sn.links.new(gr.outputs[0], cr2.inputs[0])
    sn.links.new(cr2.outputs[0], sn.nodes["Principled BSDF"].inputs["Emission Color"]); sn.links.new(cr2.outputs[0], sn.nodes["Principled BSDF"].inputs["Base Color"])
    s_ = box((0, 0, 0.0047), (0.23, 0.15, 0.0005), scr, "screen")
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); s_.parent = body
    return body


def set_frame(o, centre, x_axis, z_axis):
    z = z_axis.normalized(); x = (x_axis - z * x_axis.dot(z)).normalized(); y = z.cross(x)
    M = Matrix((x, y, z)).transposed().to_4x4(); M.translation = centre; o.matrix_world = M


def scene_s10(phase):
    jay = Rig("jay_rigged.glb", H_KID, (SEAT_X - 0.25, SEAT_Y, 0), 0, "jay")
    # sitting: thighs forward, shins straight down, feet flat
    for sd in ("Left", "Right"):
        sx = 1 if sd == "Left" else -1
        jay.aim(f"{sd}UpLeg", (0.08 * sx, -1.0, -0.02)); jay.aim(f"{sd}Leg", (0.02 * sx, 0.05, -1.0)); jay.aim(f"{sd}Foot", (0.05 * sx, -0.9, -0.42))
    hip = jay.j("Hips"); knee_ankle = (jay.j("LeftLeg") - jay.j("LeftFoot")).length
    want_hip_z = jay.rest_toe + knee_ankle + 0.07
    jay.root.location.z += want_hip_z - jay.j("LeftUpLeg").z
    # slide back so the bottom sits on the seat (hip joint ~11 cm in front of the backrest)
    jay.root.location.y += (SEAT_Y + 0.02) - jay.j("Hips").y; bpy.context.view_layer.update()
    knee_y = max(jay.j("LeftLeg").y, jay.j("RightLeg").y)          # knee joints (front = -Y)
    front_y = knee_y + 0.10; back_y = jay.j("Hips").y + 0.13             # seat edge behind the calves, backrest behind the bottom
    seat_z = seat_bottom(jay, front_y, back_y)                           # bottom/thighs rest ON the slats (no sinking, no floating)
    parts = bench(seat_z, front_y, back_y); log("SEAT z %.3f hip %.2f front %.2f back %.2f" % (seat_z, jay.j("Hips").z, front_y - SEAT_Y, back_y - SEAT_Y))
    jay.lean("Spine", fwd=6); jay.lean("Spine2", fwd=4); jay.lean("Neck", fwd=10); jay.lean("Head", fwd=12 if phase == "a" else 8, twist=0)
    # left hand palm-up under the tablet (like holding a plate), right index finger about to swipe
    lift = 0.0 if phase == "a" else 0.05
    jay.aim("LeftArm", (0.20, -0.30, -0.93)); jay.aim("LeftForeArm", (-0.30, -0.90, 0.30 + lift)); jay.aim("LeftHand", (-0.55, -0.82, 0.12 + lift), (0, 0.35, 0.94))
    jay.curl("Left", 14, thumb=-45)        # 12/11: fingers curl UP a little (like holding a plate) so the fingertips touch the tablet underside -> no visible gap
    c, n, y = jay.palm("Left")
    # rest the tablet ON the palm skin: measure the highest left-hand skin vertex above the palm (no floating, no sinking)
    dg0 = bpy.context.evaluated_depsgraph_get(); top = 0.0
    for o in jay.objs:
        if o.type != "MESH": continue
        me = o.evaluated_get(dg0).to_mesh(); gi = {g_.index: g_.name.split(":")[-1] for g_ in o.vertex_groups}
        for v in me.vertices:
            vg = o.data.vertices[v.index].groups
            if not vg or not gi[max(vg, key=lambda g_: g_.weight).group].startswith("LeftHand") or gi[max(vg, key=lambda g_: g_.weight).group][-6:] in ("Thumb2", "Thumb3", "Thumb4"): continue   # 12/11: Thumb1 = the palm's thumb pad, it IS under the tablet
            q = o.matrix_world @ v.co - c
            if (q - n * q.dot(n)).length < 0.10: top = max(top, q.dot(n))     # 12/11: palm + fingers (was palm pad only -> 3 cm gap under the fingers)
        o.evaluated_get(dg0).to_mesh_clear()
    log("TABLET palm skin top %.3f" % top)
    tab = tablet_obj(); set_frame(tab, c + n * (top + 0.008) + y * 0.05, y.cross(n), n)
    def tab_pen():
        bpy.context.view_layer.update(); dg_ = bpy.context.evaluated_depsgraph_get(); inv_ = tab.matrix_world.inverted(); k_ = 0
        for o in jay.objs:
            if o.type != "MESH": continue
            me_ = o.evaluated_get(dg_).to_mesh()
            for v in me_.vertices:
                q = inv_ @ (o.matrix_world @ v.co)
                if abs(q.x) < 0.127 and abs(q.y) < 0.087 and -0.006 < q.z < 0.007: k_ += 1
            o.evaluated_get(dg_).to_mesh_clear()
        return k_
    # 12/11: the left thumb poked into the tablet edge -> slide the tablet away from the thumb 5 mm at a time
    th = jay.j("LeftHandThumb3", tail=True); xa = tab.matrix_world.to_3x3() @ Vector((1, 0, 0)); away = -xa if (th - tab.matrix_world.translation).dot(xa) > 0 else xa
    for k_ in range(12):
        if tab_pen() == 0: break
        tab.matrix_world.translation += away * 0.005
    log("TABLET slid %.3f m away from the thumb" % (0.005 * k_))
    tc_ = tab.matrix_world.translation.copy(); T3 = tab.matrix_world.to_3x3(); tz = (T3 @ Vector((0, 0, 1))).normalized()
    fwd = jay.root.matrix_world.to_3x3().normalized() @ Vector((0, -1, 0)); fwd = (fwd - tz * fwd.dot(tz)).normalized()
    side = tz.cross(fwd).normalized()
    # right wrist hovers ~13 cm above the screen, a bit toward his right; fingers point forward-down at the screen
    rgt = side if side.dot(jay.root.matrix_world.to_3x3() @ Vector((-1, 0, 0))) > 0 else -side     # his right, in the tablet plane
    # right wrist just off the tablet's right edge, low; fingers reach in over the screen (forearm never crosses the tablet)
    wrist_T = tc_ + rgt * 0.17 + tz * 0.11 + fwd * 0.02
    miss = jay.reach("Right", wrist_T, (-0.7, 0.4, -0.6))
    jay.aim("RightHand", jay.cdir(-rgt * 0.88 - tz * 0.28 + fwd * 0.2), jay.cdir(-tz))
    jay.curl("Right", 70, fingers=("Middle", "Ring", "Pinky"), thumb=35); jay.curl("Right", 6, fingers=("Index",))
    log("REACH miss %.3f" % miss)
    tip = jay.j("RightHandIndex3", tail=True); log("TABLET palm gap %.3f  fingertip-screen %.3f" % ((tc_ - c).dot(n), (tip - tc_).dot(tz)))
    # Zibo stands at Jay's left side (screen right), turned toward the tablet; leans in on phase b
    # Zibo stands ON the bench seat beside Jay and peeks at the screen (face 3/4 to camera); leans in closer on phase b
    zy0 = (front_y + back_y) / 2 - 0.02
    zx, zy = (SEAT_X + 0.40, zy0) if phase == "a" else (SEAT_X + 0.30, zy0 - 0.03)
    look = Vector(tc_) - Vector((zx, zy, 0))     # model faces -Y at 0 deg: rot so that (sin, -cos) == look
    # 12/11: turning fully toward the tablet points his right arm into the backrest -> half-turn (body 3/4 to camera, eyes on the tablet)
    zibo = Rig("zibo_rigged.glb", H_ZIBO, (zx, zy, seat_z + 0.0), 0.5 * math.degrees(math.atan2(look.x, -look.y)), "zibo")
    zibo.lean("Spine", fwd=6 if phase == "a" else 16); zibo.lean("Spine1", fwd=4 if phase == "a" else 10)
    zibo_relaxed(zibo, 0.0 if phase == "a" else 0.25)
    # 12/10: Zibo's arm went into the backrest -> step him toward the seat front until nothing is inside the bench
    for k in range(7):
        zc = inside_count(zibo, parts, 0.004)
        if zc[0] == 0 or zibo.root.location.y - 0.02 < front_y + 0.06: break
        zibo.root.location.y -= 0.02; bpy.context.view_layer.update()
    log("BENCH zibo moved %.2f m forward" % (0.02 * k))
    up = 0.0 if phase == "a" else 0.25        # still touching? raise both arms a little at a time until nothing is inside the bench
    while inside_count(zibo, parts, 0.004)[0] and up < 0.9:
        up += 0.1
        for sd, sx in (("Left", 1), ("Right", -1)):   # arms only (calling zibo_relaxed again would curl the fingers twice)
            zibo.aim(f"{sd}Arm", (0.85 * sx, -0.12, -0.52 + up)); zibo.aim(f"{sd}ForeArm", (0.80 * sx, -0.25, -0.45 + up * 1.5))
    log("BENCH zibo arm up %.1f" % up)
    log("BENCH through: jay", *inside_count(jay, parts, 0.004)); log("BENCH through: zibo", *inside_count(zibo, parts, 0.004))
    # noThrough check (teacher 12/01): count Jay's skin vertices inside the tablet box
    dg = bpy.context.evaluated_depsgraph_get(); inv = tab.matrix_world.inverted(); pen = 0; PENG = {}
    for o in jay.objs:
        if o.type != "MESH": continue
        me = o.evaluated_get(dg).to_mesh()
        for v in me.vertices:
            q = inv @ (o.matrix_world @ v.co)
            if abs(q.x) < 0.127 and abs(q.y) < 0.087 and -0.006 < q.z < 0.007:
                pen += 1; vg = o.data.vertices[v.index].groups
                if vg:
                    gname = o.vertex_groups[max(vg, key=lambda g_: g_.weight).group].name.split(":")[-1]; PENG[gname] = PENG.get(gname, 0) + 1
        o.evaluated_get(dg).to_mesh_clear()
    log("TABLET penetrating verts", pen, sorted(PENG.items(), key=lambda kv: -kv[1])[:8])
    # Nina on the other end of the bench reading (background, soft) - keeps the trio in the park
    no_metal()
    cam_loc = (SEAT_X + 0.55, SEAT_Y - 3.2, 1.05) if phase == "a" else (SEAT_X + 0.42, SEAT_Y - 2.7, 1.02)
    shoot(f"s10{phase}", cam_loc, (SEAT_X + 0.18, SEAT_Y - 0.2, 0.78), 40, 4.0)
    if os.environ.get("CU"):   # hand / tablet close-up check (teacher: fingers must not go through props)
        shoot(f"s10{phase}_cu", tuple(Vector(tc_) + Vector((0.35, -0.55, 0.25))), tuple(tc_), 50, 0)
        shoot(f"s10{phase}_side", (SEAT_X - 1.7, (front_y + back_y) / 2 - 0.35, seat_z + 0.15), (SEAT_X - 0.25, (front_y + back_y) / 2 - 0.1, seat_z - 0.05), 45, 0)
        shoot(f"s10{phase}_cu2", tuple(Vector(tc_) + Vector((-0.55, -0.35, 0.05))), tuple(tc_), 50, 0)


def scene_s17(phase):
    TY = 1.0
    turn = 0 if phase == "a" else 165
    jay = Rig("jay_rigged.glb", H_KID, (-1.0, TY, 0), -15 + turn, "jay")
    zibo = Rig("zibo_rigged.glb", H_ZIBO, (0.0, TY - 0.3, 0), 0 + turn, "zibo")
    nina = Rig("nina_rigged.glb", H_KID * 0.98, (1.0, TY, 0), 15 + turn, "nina")
    for r in (jay, nina): relaxed(r, 0.0 if phase == "a" else 0.12)
    zibo_relaxed(zibo, 0.0 if phase == "a" else 0.35)
    if phase == "b":   # surprised: Jay steps in front of Zibo with one arm out (protects him); Nina hands up a little
        jay.aim("LeftArm", (0.85, -0.05, -0.52)); jay.aim("LeftForeArm", (0.90, -0.20, -0.38)); jay.aim("LeftHand", (0.9, -0.2, -0.3), (0, -1, 0))
        nina.aim("LeftArm", (0.45, -0.40, -0.80)); nina.aim("LeftForeArm", (0.10, -0.55, 0.83)); nina.aim("RightArm", (-0.45, -0.40, -0.80)); nina.aim("RightForeArm", (-0.10, -0.55, 0.83))
        nina.curl("Left", 8, thumb=4); nina.curl("Right", 8, thumb=4)
    for r in (jay, zibo, nina): r.ground()
    # the crowd: kids from the other Ershui films running toward them from the station side
    crowd = [("ken_openhand.glb", 1.40, (-2.2, 0.0), "Left", "Right"), ("shuiling_softhand.glb", 1.36, (1.8, 0.6), "Right", "Left"),
             ("zunbo_openhand.glb", 1.38, (-0.4, 1.4), "Right", None), ("ken_openhand.glb", 1.42, (3.4, 1.8), "Left", None),
             ("shuiling_softhand.glb", 1.34, (-3.6, 2.0), "Left", "Right")]
    base_y = 11.5 if phase == "a" else 2.4
    hue = [0.0, 0.0, 0.0, 0.33, 0.55]
    for i, (glb, h, (x, y), lead, wave) in enumerate(crowd):
        before = set(bpy.data.materials)
        k = Rig(glb, h, (x, base_y + y, 0), x * -3.0, f"kid{i}")
        run_pose(k, lead=lead, wave=wave)
        if hue[i]:   # recolor the copies so the crowd is not two identical twins
            for m in set(bpy.data.materials) - before:
                bs = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if m.use_nodes else None
                if not bs or not bs.inputs["Base Color"].links: continue
                lk = bs.inputs["Base Color"].links[0]; hs = m.node_tree.nodes.new("ShaderNodeHueSaturation")
                hs.inputs["Hue"].default_value = 0.5 + hue[i]
                m.node_tree.links.new(lk.from_socket, hs.inputs["Color"]); m.node_tree.links.new(hs.outputs["Color"], bs.inputs["Base Color"])
    no_metal()
    shoot(f"s17{phase}", (0.6, -6.0, 1.25), (0.0, 4.0, 1.25), 30, 0)


# ======================= batch 1: S03-S09 on the plaza (12/11) =======================
from mathutils.bvhtree import BVHTree

HEADG = {"Head", "HeadTop_End", "Neck"}
TORSOG = {"Hips", "Spine", "Spine1", "Spine2", "LeftUpLeg", "RightUpLeg"}


def skin(rig):
    """evaluated skin of a rig: world verts, main bone per vert, polygons"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); V, G, P = [], [], []
    for o in rig.objs:
        if o.type != "MESH": continue
        me = o.evaluated_get(dg).to_mesh(); gi = {g_.index: g_.name.split(":")[-1] for g_ in o.vertex_groups}; off = len(V)
        for v in me.vertices:
            V.append(o.matrix_world @ v.co); vg = o.data.vertices[v.index].groups
            G.append(gi[max(vg, key=lambda g_: g_.weight).group] if vg else "")
        P += [[off + i for i in p.vertices] for p in me.polygons]
        o.evaluated_get(dg).to_mesh_clear()
    return V, G, P


def n_inside(pts, bvh, maxd=0.12, depth=0.015):
    """points at least `depth` inside a surface (nearest normal points away). 12/11: 3 mm gave false hits at the
    cut edges of the head/torso patches (neck, waist) even with arms hanging -> require 1.5 cm"""
    k = 0
    for p in pts:
        loc, nrm, _, d = bvh.find_nearest(p, maxd)
        if loc is not None and (p - loc).dot(nrm) < -depth: k += 1
    return k


def clearance(rigs):
    """noThrough (teacher 12/01): arms inside own head / hands inside own torso / one character inside another"""
    S = {r.name: skin(r) for r in rigs}; bad = 0
    for r in rigs:
        V, G, P = S[r.name]
        for region, keep, who in (("head", HEADG, lambda g: g.startswith(("Left", "Right")) and ("Arm" in g or "Hand" in g) and "Shoulder" not in g),
                                  ("torso", TORSOG, lambda g: g.startswith(("Left", "Right")) and ("ForeArm" in g or "Hand" in g))):
            if region == "torso" and r.name == "zibo": continue     # egg body: arm roots are always inside it
            polys = [p for p in P if sum(G[i] in keep for i in p) * 2 > len(p)]
            if not polys: continue
            n = n_inside([V[i] for i, g in enumerate(G) if who(g)], BVHTree.FromPolygons(V, polys))
            bad += n; log(f"CLEAR {r.name} arms-in-{region} {n}")
    for i, a in enumerate(rigs):
        for b in rigs[i + 1:]:
            Vb, _, Pb = S[b.name]; n = n_inside(S[a.name][0], BVHTree.FromPolygons(Vb, Pb), 0.1)
            Va, _, Pa = S[a.name]; n += n_inside(Vb, BVHTree.FromPolygons(Va, Pa), 0.1)
            bad += n; log(f"CLEAR {a.name}<->{b.name} {n}")
    log(f"CLEAR total {bad}")


def face(p, t):
    """rot_deg so a model (faces -Y at 0) at p looks at t"""
    return math.degrees(math.atan2(t[0] - p[0], -(t[1] - p[1])))


def mixang(a, b, f):
    d = (b - a + 180) % 360 - 180; return a + d * f


def walk_pose(r, lead="Left"):
    back = "Right" if lead == "Left" else "Left"; sx = {"Left": 1, "Right": -1}
    r.aim(f"{lead}UpLeg", (0, -0.36, -0.93)); r.aim(f"{lead}Leg", (0, -0.05, -1.0)); r.aim(f"{lead}Foot", (0, -0.95, -0.3))
    r.aim(f"{back}UpLeg", (0, 0.30, -0.95)); r.aim(f"{back}Leg", (0, 0.50, -0.86)); r.aim(f"{back}Foot", (0, -0.4, -0.92))
    for sd, f in ((back, -1), (lead, 1)):        # arm opposite the lead leg swings forward
        r.aim(f"{sd}Arm", (0.22 * sx[sd], 0.30 * f, -0.93)); r.aim(f"{sd}ForeArm", (0.14 * sx[sd], 0.10 * f - 0.30, -0.94)); r.curl(sd, 14, thumb=6)
    r.ground()


def wave(r, sd="Right", spread=0.78):
    """forearm up beside (not over) the head, open palm to the front"""
    s = 1 if sd == "Left" else -1
    r.aim(f"{sd}Arm", (spread * s, -0.15, 0.45)); r.aim(f"{sd}ForeArm", (0.22 * s, -0.18, 0.96))
    r.aim(f"{sd}Hand", (0.10 * s, -0.15, 0.98), (0, -1, 0)); r.curl(sd, 6, thumb=4)


def zwave(z, sd="Right"):
    s = 1 if sd == "Left" else -1
    z.aim(f"{sd}Arm", (0.80 * s, -0.15, 0.40)); z.aim(f"{sd}ForeArm", (0.55 * s, -0.20, 0.80)); z.curl(sd, 6, thumb=4)


def palm_up(r, sd, d_char):
    """open hand offered toward d_char (character coords), palm up"""
    s = 1 if sd == "Left" else -1; d = Vector(d_char).normalized()
    r.aim(f"{sd}Arm", (0.45 * s + d.x * 0.3, -0.30 + d.y * 0.3, -0.84)); r.aim(f"{sd}ForeArm", (d.x * 0.8 + 0.25 * s, d.y * 0.8 - 0.35, 0.08))
    r.aim(f"{sd}Hand", (d.x * 0.8 + 0.2 * s, d.y * 0.8 - 0.4, 0.0), (0, 0, 1)); r.curl(sd, 10, thumb=-10)


def point_at(r, sd, T, z=False):
    """arm straight toward world point T, index finger out"""
    sh = r.j(f"{sd}Arm"); d = r.cdir((T - sh).normalized())
    r.aim(f"{sd}Arm", d); r.aim(f"{sd}ForeArm", d)
    r.curl(sd, 75, fingers=("Middle", "Ring", "Pinky"), thumb=30); r.curl(sd, 4, fingers=("Index",))


def safe_lean(r, bone, **kw):
    if bone in r.PB: r.lean(bone, **kw)


X0, Y0 = -2.0, 1.5                       # meeting spot in front of the ship (ship at -5.5, 4.5)
JP, ZP, NP = (X0 - 1.0, Y0), (X0, Y0 - 0.25), (X0 + 1.0, Y0)
CAMF = (X0 + 0.2, Y0 - 4.4, 1.2)         # front camera, looking +Y toward the station


def trio(jay_at=JP, zibo_at=ZP, nina_at=NP, jf=0.45, nf=0.45, zf=0.0, ztarget=None):
    """the three at the meeting spot: kids turned jf/nf of the way from the camera toward Zibo"""
    cam = Vector(CAMF)
    jay = Rig("jay_rigged.glb", H_KID, (*jay_at, 0), mixang(face(jay_at, cam), face(jay_at, zibo_at), jf), "jay")
    nina = Rig("nina_rigged.glb", H_KID * 0.98, (*nina_at, 0), mixang(face(nina_at, cam), face(nina_at, zibo_at), nf), "nina")
    zt = ztarget or cam
    zibo = Rig("zibo_rigged.glb", H_ZIBO, (*zibo_at, 0), mixang(face(zibo_at, cam), face(zibo_at, zt), zf), "zibo")
    relaxed(jay); relaxed(nina); zibo_relaxed(zibo)
    return jay, zibo, nina


def finish(name, rigs, cam_loc, look, lens, cu=None):
    for r in rigs:
        if not getattr(r, "air", False): r.ground()
    clearance(rigs); no_metal()
    shoot(name, cam_loc, look, lens, 0)
    if os.environ.get("CU") and cu:      # close-up check of the hands / contact (teacher: look before sending)
        shoot(name + "_cu", cu[0], cu[1], 50, 0)


def scene_s03(ph):
    # Zibo comes out of the ship: a = ship closed, Jay & Nina staring at it; b = Zibo landed in front of the door, waving
    door = Vector((SHIP_POS.x, SHIP_POS.y - 1.4, 0.9))
    jp, np_ = (-7.0, 0.4), (-3.9, 0.5)
    jay = Rig("jay_rigged.glb", H_KID, (*jp, 0), face(jp, door), "jay"); nina = Rig("nina_rigged.glb", H_KID * 0.98, (*np_, 0), face(np_, door), "nina")
    relaxed(jay, 0.08); relaxed(nina, 0.08); rigs = [jay, nina]
    if ph == "b":
        zp = (SHIP_POS.x + 0.1, SHIP_POS.y - 2.3); zibo = Rig("zibo_rigged.glb", H_ZIBO, (*zp, 0), face(zp, (-5.4, -3.0)), "zibo")
        zibo_relaxed(zibo); zwave(zibo, "Right"); rigs.append(zibo)
        wave(nina, "Right", 0.7); safe_lean(jay, "Head", fwd=-4)
    finish(f"s03{ph}", rigs, (-4.6, -4.2, 1.25), (-5.4, 2.6, 1.0), 32, ((-5.0, 0.6, 0.9), (-5.4, 2.2, 0.55)))


def scene_s04(ph):
    # Jay walks up: "Hi! I'm Jay. This is Nina." a = walking in from the left; b = beside Zibo, open hand toward Nina, Nina waves
    zibo = Rig("zibo_rigged.glb", H_ZIBO, (*ZP, 0), face(ZP, (X0 - 2.5, Y0 - 1.0)) * 0.6, "zibo"); zibo_relaxed(zibo)
    if ph == "a":
        jp, np_ = (X0 - 3.2, Y0 - 0.6), (X0 - 3.0, Y0 + 0.6)
        jay = Rig("jay_rigged.glb", H_KID, (*jp, 0), face(jp, ZP), "jay"); nina = Rig("nina_rigged.glb", H_KID * 0.98, (*np_, 0), face(np_, ZP), "nina")
        walk_pose(jay, "Left"); walk_pose(nina, "Right")
    else:
        jp, np_ = (X0 - 1.0, Y0 - 0.1), (X0 - 1.85, Y0 + 0.35)
        jay = Rig("jay_rigged.glb", H_KID, (*jp, 0), mixang(face(jp, CAMF), face(jp, ZP), 0.55), "jay")
        nina = Rig("nina_rigged.glb", H_KID * 0.98, (*np_, 0), mixang(face(np_, CAMF), face(np_, ZP), 0.5), "nina")
        relaxed(jay); relaxed(nina)
        palm_up(jay, "Right", jay.cdir(Vector((*np_, 1.0)) - jay.j("RightArm")))     # his right side = toward Nina
        wave(nina, "Left", 0.75)
    finish(f"s04{ph}", [jay, nina, zibo], (X0 - 0.3, Y0 - 4.0, 1.2), (X0 - 1.8, Y0 + 0.2, 0.85), 32,
           ((X0 - 0.6, Y0 - 1.6, 1.0), (X0 - 1.4, Y0 + 0.1, 0.95)))


def scene_s05(ph):
    # "You look tired. What time do you get up?" a = Jay yawns (head back); b = Zibo steps in and peers up at his face
    jay, zibo, nina = trio(jf=0.55, nf=0.4, zf=0.8, ztarget=JP)
    safe_lean(jay, "Spine2", fwd=-6); safe_lean(jay, "Neck", fwd=-8); safe_lean(jay, "Head", fwd=-14)
    for sd, sx in (("Left", 1), ("Right", -1)):      # tired: arms hang heavy
        jay.aim(f"{sd}Arm", (0.20 * sx, 0.02, -0.98)); jay.aim(f"{sd}ForeArm", (0.12 * sx, -0.08, -0.99)); jay.curl(sd, 18, thumb=8)
    if ph == "b":
        zibo.root.location.x -= 0.32; zibo.root.location.y -= 0.05; bpy.context.view_layer.update()
        safe_lean(zibo, "Spine", fwd=10); safe_lean(zibo, "Spine1", fwd=6); safe_lean(zibo, "Head", fwd=-12)
        zibo_relaxed(zibo, 0.2)
    finish(f"s05{ph}", [jay, zibo, nina], (X0 - 0.3, Y0 - 3.4, 1.0), (X0 - 0.4, Y0, 0.7), 28,
           ((X0 - 0.2, Y0 - 1.3, 0.95), (X0 - 0.75, Y0 - 0.05, 0.8)))


def scene_s06(ph):
    # "I get up at 6:30." a = arms starting to rise; b = big V stretch (hands well outside the head). Clock is added later.
    jay, zibo, nina = trio(jf=0.25, nf=0.4, zf=0.7, ztarget=JP)
    for sd, sx in (("Left", 1), ("Right", -1)):
        if ph == "a":
            jay.aim(f"{sd}Arm", (0.88 * sx, -0.10, 0.10)); jay.aim(f"{sd}ForeArm", (0.55 * sx, -0.20, 0.80)); jay.curl(sd, 10, thumb=4)
        else:
            jay.aim(f"{sd}Arm", (0.66 * sx, -0.05, 0.75)); jay.aim(f"{sd}ForeArm", (0.52 * sx, -0.05, 0.85)); jay.curl(sd, 4, thumb=2)
    safe_lean(jay, "Head", fwd=-6 if ph == "b" else 0)
    finish(f"s06{ph}", [jay, zibo, nina], (X0 - 0.1, Y0 - 3.3, 1.15), (X0 - 0.45, Y0, 0.95), 32,
           ((X0 - 1.0, Y0 - 1.6, 1.4), (X0 - 1.0, Y0, 1.3)))


def scene_s07(ph):
    # "What time does he go to school?" a = Zibo faces Jay; b = Zibo turned to Nina, one arm pointing back at Jay (orbit cam)
    jay, zibo, nina = trio(jf=0.4, nf=0.45, zf=0.55 if ph == "a" else 0.45, ztarget=JP if ph == "a" else NP)
    if ph == "b":   # 12/11: pointing back at Jay while facing Nina wrapped the arm over his own head -> his right arm is on Jay's side
        # 12/11 v3: aiming at Jay's hips still raised the short arm beside the head (looked like a wave) ->
        # aim level with Zibo's own shoulder and a little toward the camera, so the arm sticks out flat toward Jay
        sh = zibo.j("RightArm"); jh = jay.j("Hips")
        point_at(zibo, "Right", Vector((jh.x, jh.y - 0.5, sh.z - 0.02)))
        log("POINT zibo hand %.2f %.2f %.2f  shoulder %.2f" % (*zibo.j("RightHand"), sh.z))
        safe_lean(nina, "Head", fwd=4)
    cam = (X0 - 0.3, Y0 - 3.2, 1.1)
    finish(f"s07{ph}", [jay, zibo, nina], cam, (X0, Y0, 0.75), 35, ((X0 + 0.2, Y0 - 1.5, 0.8), (X0, Y0 - 0.2, 0.55)))


def scene_s08(ph):
    # "He goes to school at 7:30." Nina offers an open hand toward Jay; b = Jay jogs in place (mid-stride). Clock added later.
    jay, zibo, nina = trio(jf=0.2, nf=0.55, zf=0.4, ztarget=NP)
    palm_up(nina, "Right", nina.cdir(jay.j("Spine2") - nina.j("RightArm")))
    if ph == "b":
        jay.root.rotation_euler.z = math.radians(face(JP, (X0 - 3.0, Y0 - 1.5))); bpy.context.view_layer.update()
        run_pose(jay, lead="Left")
    finish(f"s08{ph}", [jay, zibo, nina], (X0, Y0 - 3.9, 1.15), (X0, Y0, 0.8), 32, ((X0 + 0.2, Y0 - 1.6, 1.0), (X0 + 0.55, Y0, 0.9)))


def dir_check(rigs, move):
    """12/12 (teacher: the trio walked backwards in S09): a walking character must FACE the way it moves.
    Compares the body forward axis AND the nose/toe direction with the move; stops before rendering if wrong."""
    m = Vector((move[0], move[1], 0)).normalized()
    for r in rigs:
        f = axes(r)[0]; toe = r.j("LeftToeBase") + r.j("RightToeBase") - r.j("LeftFoot") - r.j("RightFoot"); toe.z = 0
        d1, d2 = f.dot(m), toe.normalized().dot(m)
        log("DIR %s body.move %.2f toes.move %.2f %s" % (r.name, d1, d2, "ok" if min(d1, d2) > 0.8 else "WRONG WAY"))
        if min(d1, d2) <= 0.8: raise SystemExit(f"Error DIR {r.name} faces away from the walking direction")


S09_X = {"a": 5.50, "b": 6.60}                           # Zibo's x: walking at the start, stopped at the park edge (x = 8) at the end
S09_CAM = ((7.3, -4.0, 1.2), (6.35, 0.4, 0.76), 37)       # a little ahead of them: all three faces show, park on the right


def scene_s09(ph):
    """"What do you do in your free time?" 12/12 remake (RDQ s09-walk-direction): all three face screen RIGHT and walk right,
    Jay - Zibo - Nina; b = stopped at the park entrance, Zibo turned back to Jay. One fixed camera for a and b."""
    cam_, look, lens = S09_CAM
    x = S09_X[ph]; jp, zp, np_ = (x - 0.86, 0.30), (x, 0.0), (x + 0.84, 0.42); cv = cam_[:2]
    bench(0.304)
    if ph == "a":
        go = lambda p: (p[0] + 5.0, p[1] - 0.8)           # straight to the right, a touch toward the camera so the faces show
        jay = Rig("jay_rigged.glb", H_KID, (*jp, 0), face(jp, go(jp)), "jay"); nina = Rig("nina_rigged.glb", H_KID * 0.98, (*np_, 0), face(np_, go(np_)), "nina")
        zibo = Rig("zibo_rigged.glb", H_ZIBO, (*zp, 0), face(zp, go(zp)), "zibo")
        walk_pose(jay, "Left"); walk_pose(nina, "Right")
        zibo_relaxed(zibo, 0.12)
        if "LeftUpLeg" in zibo.PB:
            zibo.aim("LeftUpLeg", (0.05, -0.40, -0.92)); zibo.aim("RightUpLeg", (-0.05, 0.34, -0.94))
        zibo.ground(); dir_check([jay, zibo, nina], (S09_X["b"] - S09_X["a"], 0))
    else:
        jay = Rig("jay_rigged.glb", H_KID, (*jp, 0), mixang(face(jp, zp), face(jp, cv), 0.30), "jay")
        nina = Rig("nina_rigged.glb", H_KID * 0.98, (*np_, 0), mixang(face(np_, zp), face(np_, cv), 0.45), "nina")
        zibo = Rig("zibo_rigged.glb", H_ZIBO, (*zp, 0), mixang(face(zp, jp), face(zp, cv), 0.60), "zibo")
        relaxed(jay, 0.08); relaxed(nina, 0.06); zibo_relaxed(zibo, 0.12); safe_lean(zibo, "Head", fwd=-6)
        safe_lean(jay, "Neck", fwd=6); safe_lean(jay, "Head", fwd=8); safe_lean(nina, "Neck", fwd=5); safe_lean(nina, "Head", fwd=7)
    finish(f"s09{ph}", [jay, zibo, nina], cam_, look, lens, ((x + 0.5, -2.6, 1.0), (x, 0.2, 0.66)))


# ======================= batch 2: S11-S16 at the park bench (12/11) =======================
NX = SEAT_X + 0.42                                      # Nina sits on the right half of the bench (screen right)
ZSX = SEAT_X - 0.14                                     # Zibo's place beside her
JST, ZST = (SEAT_X - 0.95, SEAT_Y - 0.90), (SEAT_X - 0.30, SEAT_Y - 0.95)   # Jay / Zibo standing on the path in front
CAMB, LOOKB = (SEAT_X - 0.35, SEAT_Y - 4.9, 1.25), (SEAT_X - 0.15, SEAT_Y - 0.50, 0.80)    # 12/11 v2: pulled back, Jay's cap was cut


def axes(r):
    M = r.root.matrix_world.to_3x3().normalized()
    return (M @ Vector((0, -1, 0))).normalized(), (M @ Vector((1, 0, 0))).normalized(), Vector((0, 0, 1))   # forward, his left, up


def head_c(r):
    return (r.j("Head") + r.j("HeadTop_End")) / 2 if "HeadTop_End" in r.PB else r.j("Head") + Vector((0, 0, 0.10))


def extent(r, groups, d, near, rad=0.45):
    """how far the skin of `groups` reaches from `near` along world dir d"""
    V, G, _ = skin(r); best = 0.0
    for v, g in zip(V, G):
        if g in groups and (v - near).length < rad: best = max(best, (v - near).dot(d))
    return best


def body_hits(r, sd, keep=TORSOG):
    """forearm / hand skin of side sd more than 1.5 cm inside the `keep` part of the same body"""
    V, G, P = skin(r)
    polys = [p for p in P if sum(G[i] in keep for i in p) * 2 > len(p)]
    if not polys: return 0
    return n_inside([V[i] for i, g in enumerate(G) if g.startswith(sd) and ("Hand" in g or "ForeArm" in g)], BVHTree.FromPolygons(V, polys))


def palm_top(r, sd, c, n, rad=0.10):
    """highest hand skin point above the palm centre c along n (props rest ON the skin: no floating, no sinking)"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); top = 0.0
    for o in r.objs:
        if o.type != "MESH": continue
        me = o.evaluated_get(dg).to_mesh(); gi = {g_.index: g_.name.split(":")[-1] for g_ in o.vertex_groups}
        for v in me.vertices:
            vg = o.data.vertices[v.index].groups
            if not vg: continue
            gname = gi[max(vg, key=lambda g_: g_.weight).group]
            if not gname.startswith(f"{sd}Hand") or gname[-6:] in ("Thumb2", "Thumb3", "Thumb4"): continue
            q = o.matrix_world @ v.co - c
            if (q - n * q.dot(n)).length < rad: top = max(top, q.dot(n))
        o.evaluated_get(dg).to_mesh_clear()
    return top


def prop_pen(rigs, o):
    """noThrough (teacher 12/01): skin verts of rigs inside the prop's local box"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); inv = o.matrix_world.inverted(); k = 0
    hx, hy, z0, z1 = o["hx"], o["hy"], o["z0"], o["z1"]
    for r in rigs:
        for m in r.objs:
            if m.type != "MESH": continue
            me = m.evaluated_get(dg).to_mesh()
            for v in me.vertices:
                q = inv @ (m.matrix_world @ v.co)
                if abs(q.x) < hx and abs(q.y) < hy and z0 < q.z < z1: k += 1
            m.evaluated_get(dg).to_mesh_clear()
    return k


def label(s, size, col, centre, x_axis, z_axis, name="label"):
    """flat text in Comic Relief (teacher: all English text in Comic Relief; code-made, not AI text).
    reads along x_axis, faces z_axis, text up = z x x"""
    bpy.ops.object.text_add(location=(0, 0, 0)); o = bpy.context.object; o.name = name
    fp = f"{PROPS}/ComicRelief-Bold.ttf"
    if os.path.exists(fp): o.data.font = bpy.data.fonts.load(fp, check_existing=True)
    else: log("LABEL font missing", fp)
    o.data.body = s; o.data.size = size; o.data.align_x = "CENTER"; o.data.align_y = "CENTER"; o.data.extrude = 0.0004
    o.data.materials.append(mat(name + "m", col, 0.5))
    bpy.ops.object.convert(target="MESH"); o = bpy.context.object
    set_frame(o, Vector(centre), Vector(x_axis), Vector(z_axis)); return o


def book_obj(w, h, cover_c, open_=True, t=0.010, name="book", title=False, pages=False):
    """plain book / notebook: cover box + white pages + gutter line when open.
    12/11 v3 (teacher: 'study English' must read): title=True prints ENGLISH / ABC on the front cover
    (closed: +z face; open: outer -z face under the reader's left page), pages=True prints ABC / abc on the open pages"""
    cv = box((0, 0, 0), (w, h, t), mat(name + "cover", cover_c, 0.55), name); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if open_:
        pg = box((0, 0, t / 2 + 0.0025), (w - 0.014, h - 0.012, 0.005), mat("pages", (0.97, 0.95, 0.88), 0.7), "pages")
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); pg.parent = cv
        gt = box((0, 0, t / 2 + 0.0053), (0.003, h - 0.012, 0.0006), mat("gutter", (0.55, 0.52, 0.48), 0.7), "gutter")
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); gt.parent = cv
    cv["hx"], cv["hy"], cv["z0"], cv["z1"] = w / 2, h / 2, -t / 2, t / 2 + (0.0056 if open_ else 0.0)
    kids = []
    if title:
        if open_: cx, fz, za, us, tw = w / 4, -t / 2 - 0.0006, (0, 0, -1), -1, w / 2 * 0.80     # text up = -y on the outer face
        else: cx, fz, za, us, tw = 0.0, t / 2 + 0.0006, (0, 0, 1), 1, w * 0.80
        s1 = min(0.030, tw / (0.62 * 7))
        kids.append(label("ENGLISH", s1, (0.98, 0.97, 0.92), (cx, us * h * 0.22, fz), (1, 0, 0), za, "t_eng"))
        kids.append(label("ABC", s1 * 1.9, (1.0, 0.82, 0.15), (cx, -us * h * 0.12, fz), (1, 0, 0), za, "t_abc"))
    if open_ and pages:       # reader sits on the +y side: text reads along -x, text up = -y
        pz = t / 2 + 0.0056 + 0.0003; s2 = min(0.040, w / 4 * 0.9 / 1.9)
        kids.append(label("ABC", s2, (0.15, 0.25, 0.60), (w / 4, -h * 0.10, pz), (-1, 0, 0), (0, 0, 1), "p_abc"))
        kids.append(label("abc", s2, (0.80, 0.20, 0.20), (-w / 4, -h * 0.10, pz), (-1, 0, 0), (0, 0, 1), "p_abc2"))
    for k in kids: k.parent = cv
    return cv


def settle(o, rigs, nrm, steps=10):
    """slide the prop off the skin 3 mm at a time until nothing is inside it"""
    for k in range(steps):
        if prop_pen(rigs, o) == 0: return k
        o.matrix_world.translation += nrm * 0.003; bpy.context.view_layer.update()
    return steps


def reach_clear(r, sd, T, pole, push, d, n, keep, steps=7):
    """IK the wrist to T; if hand/forearm is inside `keep` (head, torso, thighs) push T away 1.5 cm at a time"""
    h = -1
    for k in range(steps):
        miss = r.reach(sd, T + push * (0.015 * k), pole)
        r.aim(f"{sd}Hand", r.cdir(d), r.cdir(n))
        h = body_hits(r, sd, keep)
        if h == 0: break
    log("REACH %s %s push %.3f hits %d miss %.3f" % (r.name, sd, 0.015 * k, h, miss))


def sit_legs(r, seat_y=None):
    """bench sitting (same as S10 Jay): thighs forward, shins down, feet flat; hips over the seat"""
    for sd in ("Left", "Right"):
        sx = 1 if sd == "Left" else -1
        r.aim(f"{sd}UpLeg", (0.08 * sx, -1.0, -0.02)); r.aim(f"{sd}Leg", (0.02 * sx, 0.05, -1.0)); r.aim(f"{sd}Foot", (0.05 * sx, -0.9, -0.42))
    knee_ankle = (r.j("LeftLeg") - r.j("LeftFoot")).length
    r.root.location.z += (r.rest_toe + knee_ankle + 0.07) - r.j("LeftUpLeg").z
    r.root.location.y += ((SEAT_Y if seat_y is None else seat_y) + 0.02) - r.j("Hips").y; bpy.context.view_layer.update(); r.air = True


def nina_seated():
    nina = Rig("nina_rigged.glb", H_KID * 0.98, (NX, SEAT_Y, 0), -10, "nina"); sit_legs(nina)
    front_y = max(nina.j("LeftLeg").y, nina.j("RightLeg").y) + 0.10
    # 12/11: Nina's hoodie hood sticks out behind her back (Spine2 59 verts were inside the backrest with Jay's +0.13 rule)
    # -> measure how far her back/hood actually reaches and put the backrest boards just behind it
    V, G, _ = skin(nina); hz = nina.j("Hips").z
    reach_back = max(v.y for v, g in zip(V, G) if hz - 0.02 < v.z < hz + 0.55 and abs(v.x - nina.j("Hips").x) < 0.35 and not (g.startswith(("Left", "Right")) and ("Arm" in g or "Hand" in g)))
    back_y = max(nina.j("Hips").y + 0.13, reach_back - 0.0325 + 0.008)
    seat_z = seat_bottom(nina, front_y, back_y); parts = bench(seat_z, front_y, back_y)
    log("SEAT back reach %.3f -> back_y %.3f" % (reach_back - SEAT_Y, back_y - SEAT_Y))
    log("SEAT z %.3f front %.2f back %.2f" % (seat_z, front_y - SEAT_Y, back_y - SEAT_Y))
    return nina, parts, seat_z, front_y, back_y


def lap_book(r, kind="read", hands=("Left", "Right")):
    """12/11 v2: book / notebook lying ON her lap (measured thigh skin top), hands pressing its near corners.
    v1 held it on the palms like a plate -> it floated 3 cm above the hands and the writing hand pushed it up."""
    fw, lf, up = axes(r)
    w, h = (0.30, 0.20) if kind == "read" else (0.24, 0.17)
    C = r.j("Hips") + fw * 0.23
    V, G, _ = skin(r); top = -9.0
    hz = r.j("Hips").z      # 12/11 v3: only the lap (thighs / hoodie hem below hip+15 cm); v2 took her chest/hair -> book at 1.05 m
    for v, g in zip(V, G):
        if g.startswith(("Left", "Right")) and ("Arm" in g or "Hand" in g): continue
        q = v - C
        if v.z < hz + 0.15 and abs(q.dot(lf)) < w / 2 + 0.01 and abs(q.dot(fw)) < h / 2 + 0.01: top = max(top, v.z)
    return surface_book(r, kind, C, top, hands, "lap")


def surface_book(r, kind, C, top, hands, where="desk"):
    """open book / notebook lying flat on a surface whose top is at z=top (lap or desk), hands on its near corners"""
    fw, lf, up = axes(r)
    w, h, col = (0.30, 0.20, (0.18, 0.42, 0.85)) if kind == "read" else (0.24, 0.17, (0.98, 0.78, 0.22))
    bk = book_obj(w, h, col, True, name="book" if kind == "read" else "notebook", title=kind == "read", pages=kind == "read")
    set_frame(bk, Vector((C.x, C.y, top + 0.005 + 0.003)), lf, up)
    zt = top + 0.003 + 0.010 + 0.0056
    for sd in hands: hand_on(r, sd, bk, zt, w, h)
    log("BOOK %s %s %s top %.3f pen %d" % (r.name, kind, where, top, prop_pen([r], bk)))
    return bk


def hand_on(r, sd, bk, zt, w, h):
    """palm down on the near corner of the book: lowest hand skin 2 mm above the pages (touching, not sinking)"""
    s = 1 if sd == "Left" else -1; fw, lf, up = axes(r); C = bk.matrix_world.translation.copy()
    P = C + lf * (s * (w / 2 - 0.05)) - fw * (h / 2 - 0.05); P.z = zt
    r.curl(sd, 12, thumb=6); dz = 0.07; low = None
    for it in range(5):
        r.reach(sd, P + up * dz - fw * 0.06 + lf * (0.03 * s), (0.7 * s, 0.5, -0.4))
        r.aim(f"{sd}Hand", r.cdir(fw * 0.85 - lf * (0.25 * s) - up * 0.25), r.cdir(-up))
        V, G, _ = skin(r)
        low = min((v.z for v, g in zip(V, G) if g.startswith(f"{sd}Hand") and abs((v - C).dot(lf)) < w / 2 and abs((v - C).dot(fw)) < h / 2), default=None)
        if low is None: break
        if abs((zt + 0.002) - low) < 0.003: break
        dz += (zt + 0.002) - low
    log("BOOK hand %s %s gap %.3f" % (r.name, sd, (low - zt) if low is not None else -1))


def read_book(r, look="down"):
    bk = lap_book(r, "read")
    if look == "down": safe_lean(r, "Neck", fwd=14); safe_lean(r, "Head", fwd=18)
    elif look: safe_lean(r, "Neck", fwd=6); safe_lean(r, "Head", fwd=4, twist=look)
    return bk


def show_book(r, sd="Left"):
    """closed book held up beside the head like a sign: palm behind the book, cover toward the camera"""
    s = 1 if sd == "Left" else -1; fw, lf, up = axes(r)
    r.curl(sd, 10, thumb=-20)
    r.reach(sd, r.j(f"{sd}Arm") + lf * (0.20 * s) + fw * 0.16 + up * 0.26, (0.9 * s, 0.3, -0.4))
    r.aim(f"{sd}Hand", r.cdir(up * 0.95 + lf * (0.1 * s)), r.cdir(fw))
    c, n, y = r.palm(sd); tp = palm_top(r, sd, c, n)
    bk = book_obj(0.17, 0.24, (0.18, 0.42, 0.85), False, t=0.020, title=True)
    # 12/11 v2: book sits ABOVE the palm, only its lower 2.5 cm over the fingers -> wrist and palm show under it
    set_frame(bk, c + n * (tp + 0.011) + y * (0.12 - 0.025), lf, n)
    k = settle(bk, [r], n); log("BOOK %s show slid %d pen %d" % (r.name, k, prop_pen([r], bk)))
    return bk


def lap_hand(r, sd):
    """hand resting on the thigh (sitting)"""
    s = 1 if sd == "Left" else -1; fw, lf, up = axes(r)
    T = r.j(f"{sd}UpLeg").lerp(r.j(f"{sd}Leg"), 0.55) + up * 0.12 + lf * (0.02 * s)
    r.curl(sd, 20, thumb=8)
    reach_clear(r, sd, T, (0.6 * s, 0.4, -0.6), up, fw * 0.85 - up * 0.45, -up, TORSOG)


def lap_notebook(r, hands=("Left",)):
    return lap_book(r, "note", hands)


def pencil_hand(r, nb):
    """right hand writing on the notebook: pencil between thumb and index pads, tip toward the page"""
    fw, lf, up = axes(r); C = nb.matrix_world.translation.copy(); nrm = (nb.matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
    r.curl("Right", 70, fingers=("Middle", "Ring", "Pinky"), thumb=28); r.curl("Right", 28, fingers=("Index",))
    r.reach("Right", C - lf * 0.09 + nrm * 0.10 + fw * 0.03, (-0.8, 0.3, -0.5))
    r.aim("RightHand", r.cdir(fw * 0.5 + lf * 0.5 - nrm * 0.7), r.cdir(-nrm * 0.7 + lf * 0.3))
    a0 = (r.j("RightHandIndex1") + r.j("RightHandThumb2")) / 2
    a1 = (r.j("RightHandIndex3", tail=True) + r.j("RightHandThumb3", tail=True)) / 2
    ax = (a1 - a0).normalized(); mid = a0 + (a1 - a0) * 0.5 + ax * 0.03
    pen = cyl((0, 0, 0), 0.0045, 0.15, mat("pencil", (0.98, 0.72, 0.12), 0.5), "pencil", v=6)
    perp = ax.cross(up).normalized() if abs(ax.dot(up)) < 0.95 else ax.cross(lf).normalized()
    V, G, _ = skin(r); hv = [v for v, g in zip(V, G) if g.startswith("RightHand")]

    def hits(m):
        k = 0
        for v in hv:
            q = v - m; t_ = q.dot(ax)
            if -0.075 < t_ < 0.075 and (q - ax * t_).length < 0.0045: k += 1
        return k
    best = (hits(mid), mid)
    for rr in (0.002, 0.004, 0.006, 0.008, 0.010):
        if best[0] == 0: break
        for ang in range(0, 360, 45):
            m = mid + Quaternion(ax, math.radians(ang)) @ perp * rr; hh = hits(m)
            if hh < best[0]: best = (hh, m)
    # 12/11: a fixed 15 cm pencil went 5 cm through the notebook -> the tip ends ON the page (2 mm above), back end 7.5 cm behind the grip
    m0 = best[1]; an = ax.dot(nrm)
    s = (0.002 - (m0 - C).dot(nrm)) / an if an < -0.2 else 0.075
    s = max(0.02, min(0.10, s))
    pen.scale = (1, 1, (s + 0.075) / 0.15); set_frame(pen, m0 + ax * ((s - 0.075) / 2), perp, ax); pen.scale = (1, 1, (s + 0.075) / 0.15)
    log("PENCIL hits %d tip-page %.3f len %.3f" % (best[0], (m0 + ax * s - C).dot(nrm), s + 0.075))
    return pen


def zibo_seated(seat_z, front_y, back_y, parts, look_at, f=0.5):
    """Zibo sits on the seat beside Nina: legs forward, egg bottom on the slats, nothing inside the bench"""
    zp = (ZSX, (front_y + back_y) / 2 - 0.03)
    z = Rig("zibo_rigged.glb", H_ZIBO, (*zp, 0), mixang(0.0, face(zp, look_at), f), "zibo")
    for sd, sx in (("Left", 1), ("Right", -1)):
        if f"{sd}UpLeg" in z.PB: z.aim(f"{sd}UpLeg", (0.2 * sx, -1.0, 0.05))
        if f"{sd}Leg" in z.PB: z.aim(f"{sd}Leg", (0.05 * sx, -0.25, -1.0))
    zibo_relaxed(z)
    zb = seat_bottom(z, front_y, back_y); z.root.location.z += seat_z - zb + 0.002; bpy.context.view_layer.update()
    for k in range(10):
        if inside_count(z, parts, 0.004)[0] == 0: break
        z.root.location.y -= 0.02; bpy.context.view_layer.update()
    up = 0.0
    while inside_count(z, parts, 0.004)[0] and up < 0.9:
        up += 0.1
        for sd, sx in (("Left", 1), ("Right", -1)):
            z.aim(f"{sd}Arm", (0.85 * sx, -0.12, -0.52 + up)); z.aim(f"{sd}ForeArm", (0.80 * sx, -0.25, -0.45 + up * 1.5))
    log("ZSIT bottom %.3f slid %.2f arms up %.1f" % (zb, 0.02 * k, up)); z.air = True
    return z


def standing(glb, h, at, name, look_at, f):
    r = Rig(glb, h, (*at, 0), mixang(face(at, CAMB), face(at, look_at), f), name)
    (zibo_relaxed if name == "zibo" else relaxed)(r); return r


def sweat(r):
    """three sweat drops beside his forehead (S15/S16: he just ran)"""
    m = mat("sweat", (0.60, 0.85, 1.0), 0.05); m.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 0.5
    fw, lf, up = axes(r); hc = head_c(r)
    for s, u, f in ((1, 0.06, 0.02), (-1, 0.03, 0.03), (1, -0.04, 0.05)):
        d = lf * s; p = hc + d * (extent(r, HEADG, d, hc) + 0.025) + up * u + fw * f
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.013, location=p); o = bpy.context.object; o.scale = (1, 1, 1.6)
        o.data.materials.append(m); bpy.ops.object.shade_smooth()


def bench_log(rigs, parts):
    for r in rigs: log("BENCH through:", r.name, *inside_count(r, parts, 0.004))


def book_cu(o):
    c = o.matrix_world.translation; return (tuple(c + Vector((0.30, -0.50, 0.22))), tuple(c))


def scene_s11(ph):
    # Zibo: "What does she do in her free time?"  Nina reads on the bench; b = Zibo points at her (arm flat, at shoulder height)
    nina, parts, *_ = nina_seated(); bk = read_book(nina)
    jay = standing("jay_rigged.glb", H_KID, JST, "jay", (NX, SEAT_Y), 0.55)
    # 12/11 v2: right arm pointing back at Nina crossed through his own head (720) -> Zibo stands further left, faces the
    # camera (a little toward Jay, whom he asks) and points sideways at Nina with his LEFT arm (her side), arm flat at shoulder height
    zp = (SEAT_X - 0.45, SEAT_Y - 0.80)
    zibo = Rig("zibo_rigged.glb", H_ZIBO, (*zp, 0), mixang(face(zp, CAMB), face(zp, JST), 0.2), "zibo"); zibo_relaxed(zibo)
    if ph == "b":
        sh = zibo.j("LeftArm"); nh = nina.j("Spine2")
        point_at(zibo, "Left", Vector((nh.x, nh.y, sh.z - 0.02)))
        log("POINT zibo hand %.2f %.2f %.2f  shoulder %.2f  head-hits %d" % (*zibo.j("LeftHand"), sh.z, body_hits(zibo, "Left", HEADG)))
    bench_log([nina, jay, zibo], parts)
    finish(f"s11{ph}", [jay, zibo, nina], CAMB, LOOKB, 32, book_cu(bk))


def scene_s12(ph):
    # Jay: "She studies English in her free time."  a = Nina reading; b = Nina holds the book up, Jay's open hand toward her
    nina, parts, *_ = nina_seated()
    if ph == "a": bk = read_book(nina)
    else: bk = show_book(nina, "Left"); lap_hand(nina, "Right"); safe_lean(nina, "Head", twist=-12)
    jay = standing("jay_rigged.glb", H_KID, JST, "jay", (NX, SEAT_Y), 0.55)
    if ph == "b": palm_up(jay, "Left", jay.cdir(nina.j("Spine2") - jay.j("LeftArm")))
    zibo = standing("zibo_rigged.glb", H_ZIBO, ZST, "zibo", (NX, SEAT_Y), 0.6)
    bench_log([nina, jay, zibo], parts)
    finish(f"s12{ph}", [jay, zibo, nina], CAMB, LOOKB, 32, book_cu(bk))


def scene_s13(ph):
    # Zibo: "What time do you do your homework?"  a = Zibo walks up in front of Nina; b = Zibo sits beside her and asks
    nina, parts, seat_z, fy, by = nina_seated()
    bk = read_book(nina, "down" if ph == "a" else -25)
    jay = standing("jay_rigged.glb", H_KID, JST, "jay", (NX, SEAT_Y), 0.45)
    if ph == "a": zibo = standing("zibo_rigged.glb", H_ZIBO, (ZSX - 0.05, SEAT_Y - 0.80), "zibo", (NX, SEAT_Y), 0.25)   # 12/11 v2: speaker, was back to camera
    else: zibo = zibo_seated(seat_z, fy, by, parts, (NX, SEAT_Y - 0.3), 0.45)
    bench_log([nina, jay, zibo], parts)
    finish(f"s13{ph}", [jay, zibo, nina], CAMB, LOOKB, 32, book_cu(bk))


def scene_s14(ph):
    # Nina: "I do my homework at 7:00."  a = still reading, turned to Zibo; b = notebook on her lap, pencil writing. Clock added later.
    nina, parts, seat_z, fy, by = nina_seated()
    if ph == "a": bk = read_book(nina, -25)
    else: bk = lap_notebook(nina); pencil_hand(nina, bk); safe_lean(nina, "Neck", fwd=8); safe_lean(nina, "Head", fwd=6, twist=-14)
    jay = standing("jay_rigged.glb", H_KID, JST, "jay", (NX, SEAT_Y), 0.45)
    zibo = zibo_seated(seat_z, fy, by, parts, (NX, SEAT_Y - 0.3), 0.45)
    if ph == "b": safe_lean(zibo, "Spine", fwd=10)
    bench_log([nina, jay, zibo], parts)
    finish(f"s14{ph}", [jay, zibo, nina], CAMB, LOOKB, 32, book_cu(bk))


def nina_notebook_watch(twist, hands=("Left",)):
    nina, parts, seat_z, fy, by = nina_seated(); bk = lap_notebook(nina, hands)
    safe_lean(nina, "Head", fwd=2, twist=twist)
    return nina, parts, seat_z, fy, by, bk


def scene_s15(ph):
    # Zibo: "What time does he take a shower?"  a = Jay runs in, sweaty; b = Jay stops, hands on his thighs, Zibo leans back holding his nose
    nina, parts, seat_z, fy, by, bk = nina_notebook_watch(-22, ("Left", "Right"))
    if ph == "a":
        jp = (SEAT_X - 1.75, SEAT_Y - 1.0)     # 12/11 v2: v1 was out of frame (only his feet)
        jay = Rig("jay_rigged.glb", H_KID, (*jp, 0), face(jp, JST) * 0.7 + face(jp, CAMB) * 0.3, "jay"); run_pose(jay, "Left")
    else:
        jay = Rig("jay_rigged.glb", H_KID, (*JST, 0), mixang(face(JST, CAMB), face(JST, (ZSX, SEAT_Y)), 0.4), "jay"); relaxed(jay)
        jay.lean("Spine", fwd=16); jay.lean("Spine1", fwd=10); safe_lean(jay, "Head", fwd=-14)
        fw, lf, up = axes(jay)
        # 12/11 v2: hands on the thighs sank the forearms into the legs (38/42) -> catching his breath, arms hanging loose
        # in front of the body (not touching anything); Flow can bring the hands to the knees
        for sd, s in (("Left", 1), ("Right", -1)):
            jay.curl(sd, 18, thumb=8)
            T = jay.j(f"{sd}Arm") - up * 0.40 + fw * 0.14 + lf * (0.10 * s)
            reach_clear(jay, sd, T, (0.6 * s, 0.4, -0.3), fw + lf * (0.4 * s), -up * 0.95 + fw * 0.2, -lf * s, TORSOG | {"LeftLeg", "RightLeg"})
    jay.ground(); sweat(jay)
    zibo = zibo_seated(seat_z, fy, by, parts, JST, 0.5)
    if ph == "b":
        # 12/11 v2: his short egg arms cannot reach his face (miss 25 cm, 407 verts in the head) -> lean back away from Jay
        # and fan the air with the right hand on Jay's side (the S03-tested raised-arm pose, outside the head)
        zibo.lean("Spine", fwd=-10, side=6); zwave(zibo, "Right")
        log("HEADPT zibo fan head-hits %d" % body_hits(zibo, "Right", HEADG))
    bench_log([nina, jay, zibo], parts)
    finish(f"s15{ph}", [jay, zibo, nina], CAMB, LOOKB, 32, ((head_c(zibo) + Vector((0.35, -0.65, 0.10)))[:], head_c(zibo)[:]))


def scene_s16(ph):
    # Nina: "He takes a shower at 8:30."  Nina laughs and fans the air; b = Jay scratches the back of his head. Clock added later.
    nina, parts, seat_z, fy, by, bk = nina_notebook_watch(-22)
    fw, lf, up = axes(nina); hc = head_c(nina)
    if ph == "a":
        nina.curl("Right", 6, thumb=4)
        reach_clear(nina, "Right", nina.j("Spine2") + fw * 0.25 - lf * 0.10 + up * 0.02, (-0.8, 0.2, -0.6), fw, up * 0.8 + fw * 0.2, -fw * 0.6 + lf * 0.4, TORSOG)
    else:
        nina.curl("Right", 6, thumb=4); ef = extent(nina, HEADG, fw, hc)
        reach_clear(nina, "Right", hc + fw * (ef + 0.12) - lf * 0.13 - up * 0.15, (-0.8, -0.2, -0.6), fw - lf * 0.5, up * 0.9 - lf * 0.1, -fw * 0.7 + lf * 0.3, HEADG)   # 12/11 v2: was covering her eye
    jay = Rig("jay_rigged.glb", H_KID, (*JST, 0), mixang(face(JST, CAMB), face(JST, (NX, SEAT_Y)), 0.4), "jay"); relaxed(jay)
    if ph == "b":
        jfw, jlf, jup = axes(jay); jh = head_c(jay); es = extent(jay, HEADG, -jlf, jh)
        jay.curl("Right", 25, thumb=10); safe_lean(jay, "Head", fwd=6, side=6)
        reach_clear(jay, "Right", jh - jlf * (es + 0.03) - jfw * 0.06 + jup * 0.04, (-0.9, -0.3, 0.3), -jlf,
                    (jh - jfw * 0.10 + jup * 0.08) - (jh - jlf * (es + 0.03)), jlf * 0.8 + jfw * 0.2, HEADG)
    jay.ground(); sweat(jay)
    zibo = zibo_seated(seat_z, fy, by, parts, JST, 0.5)
    bench_log([nina, jay, zibo], parts)
    finish(f"s16{ph}", [jay, zibo, nina], CAMB, LOOKB, 32, ((hc + Vector((-0.30, -0.70, 0.05)))[:], hc[:]))


# ======================= 12/11 v3: imagination inserts I1 / I2 (Nina's room) and I3 (bathroom) =======================
# RDQ rdq/RDQ-spec-hwg7r2-three-actions-20261211.md: study English / do homework / take a shower must be acted out.
# Sets are open-front boxes far from the town (x 150 / 175) with a ceiling, so the town is never in frame.
def daylight(on):
    sun.data.energy = 3.2 if on else 0.0
    bg.inputs[1].default_value = 0.8 if on else 0.02


def area(loc, look, size, watt, col=(1.0, 0.95, 0.88), name="area"):
    bpy.ops.object.light_add(type="AREA", location=loc); o = bpy.context.object; o.name = name
    o.data.size = size; o.data.energy = watt; o.data.color = col
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o


def tile_mat(n, c1, c2, scale, mortar=(0.85, 0.85, 0.85)):
    m = mat(n, c1, 0.35); nt_ = m.node_tree; b_ = nt_.nodes.new("ShaderNodeTexBrick"); g_ = nt_.nodes.new("ShaderNodeNewGeometry")
    b_.inputs["Scale"].default_value = scale; b_.inputs["Color1"].default_value = (*c1, 1); b_.inputs["Color2"].default_value = (*c2, 1)
    b_.inputs["Mortar"].default_value = (*mortar, 1); b_.inputs["Mortar Size"].default_value = 0.02
    b_.inputs["Brick Width"].default_value = 1.0; b_.inputs["Row Height"].default_value = 1.0; b_.offset = 0.0      # Offset is a node property, not a socket
    nt_.links.new(g_.outputs["Position"], b_.inputs["Vector"]); nt_.links.new(b_.outputs["Color"], nt_.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def shell(cx, front_y, back_y, wall_m, floor_m, half_w=2.2, h=2.6):
    """open-front room: floor, back wall, side walls, ceiling (blocks the sun from above)"""
    d = back_y - front_y; my = (front_y + back_y) / 2
    box((cx, my, -0.004), (2 * half_w, d, 0.008), floor_m, "floor")
    box((cx, back_y + 0.05, h / 2), (2 * half_w + 0.2, 0.1, h), wall_m, "wall_b")
    for s in (-1, 1): box((cx + s * (half_w + 0.05), my, h / 2), (0.1, d, h), wall_m, "wall_s")
    box((cx, my, h + 0.05), (2 * half_w + 0.2, d, 0.1), wall_m, "ceiling")


def window(cx, wall_y, z0, w, h, night):
    sky = mat("sky_n" if night else "sky_d", (0.04, 0.06, 0.20) if night else (0.55, 0.78, 1.0), 0.5, emit=0.8 if night else 1.0)
    box((cx, wall_y - 0.015, z0 + h / 2), (w, 0.01, h), sky, "sky")
    frame = mat("frame", (0.97, 0.96, 0.93), 0.5)
    for dz in (0, h): box((cx, wall_y - 0.03, z0 + dz), (w + 0.08, 0.05, 0.05), frame, "wframe")
    for dx in (-w / 2, 0, w / 2): box((cx + dx, wall_y - 0.03, z0 + h / 2), (0.05, 0.04, h - 0.002), frame, "wframe")
    if night:
        bpy.ops.mesh.primitive_circle_add(vertices=32, radius=0.09, fill_type="NGON", location=(cx + w * 0.22, wall_y - 0.022, z0 + h * 0.72), rotation=(math.radians(90), 0, 0))
        bpy.context.object.data.materials.append(mat("moon", (1.0, 0.95, 0.75), 0.5, emit=4.0))
        for k in range(9):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.008, location=(cx - w * 0.4 + (k * 0.37 % 0.8) * w, wall_y - 0.022, z0 + h * (0.2 + (k * 0.53 % 0.75))))
            bpy.context.object.data.materials.append(mat("star", (1, 1, 0.9), 0.5, emit=6.0))
    else:
        for dx, dz in ((-0.2, 0.62), (0.18, 0.75)):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.08, location=(cx + dx * w, wall_y - 0.022, z0 + dz * h)); o = bpy.context.object
            o.scale = (1.8, 0.1, 0.7); o.data.materials.append(mat("cloud", (1, 1, 1), 0.5, emit=2.0))


def ROOM_X(): return 150.0


def nina_room(night):
    """Nina sits on a chair at her desk facing the camera (-Y); desk / chair are built from her measured body"""
    RX = ROOM_X(); daylight(not night)
    nina = Rig("nina_rigged.glb", H_KID * 0.98, (RX, 0.0, 0), 0, "nina"); sit_legs(nina, 0.0)
    front_y = max(nina.j("LeftLeg").y, nina.j("RightLeg").y) + 0.10
    V, G, _ = skin(nina); hz = nina.j("Hips").z; hx = nina.j("Hips").x
    body = [(v, g) for v, g in zip(V, G) if not (g.startswith(("Left", "Right")) and ("Arm" in g or "Hand" in g))]
    reach_back = max(v.y for v, g in body if hz - 0.02 < v.z < hz + 0.55 and abs(v.x - hx) < 0.35)
    back_y = max(nina.j("Hips").y + 0.13, reach_back - 0.0325 + 0.008)
    seat_z = seat_bottom(nina, front_y, back_y)
    wood = mat("chairwood", (0.80, 0.62, 0.42), 0.6); parts = []
    parts.append(box((RX, (front_y + back_y) / 2, seat_z - 0.02), (0.44, back_y - front_y, 0.04), wood, "chairseat"))
    for x in (-0.19, 0.19):
        for y in (front_y + 0.03, back_y - 0.03): parts.append(box((RX + x, y, (seat_z - 0.04) / 2), (0.035, 0.035, seat_z - 0.04), wood, "chairleg"))
        parts.append(box((RX + x, back_y + 0.045, seat_z + 0.22), (0.035, 0.022, 0.48), wood, "chairpost"))
    parts.append(box((RX, back_y + 0.045, seat_z + 0.36), (0.42, 0.030, 0.14), wood, "chairback"))
    log("CHAIR through:", *inside_count(nina, parts, 0.004))
    # desk: top 13 cm above the thighs, near edge 6 cm in front of her belly
    thigh_top = max(v.z for v, g in body if g in ("LeftUpLeg", "RightUpLeg"))
    top = max(thigh_top + 0.13, seat_z + 0.24)
    belly = min(v.y for v, g in body if seat_z < v.z < top + 0.15 and abs(v.x - hx) < 0.25 and g not in ("LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg", "LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase"))
    near = belly - 0.06; far = near - 0.58
    dm = mat("desk", (0.92, 0.86, 0.74), 0.45); legm = mat("deskleg", (0.55, 0.42, 0.30), 0.5); desk = []
    desk.append(box((RX, (near + far) / 2, top - 0.015), (1.10, near - far, 0.03), dm, "desktop"))
    for x in (-0.51, 0.51):
        for y in (near - 0.03, far + 0.03): desk.append(box((RX + x, y, (top - 0.03) / 2), (0.04, 0.04, top - 0.03), legm, "deskleg"))
    log("DESK top %.3f thigh %.3f near %.3f belly %.3f through:" % (top, thigh_top, near, belly), *inside_count(nina, desk, 0.004))
    # room
    back = back_y + 0.95
    wall_m = mat("wall_n" if night else "wall_d", (0.96, 0.90, 0.80), 0.8); floor_m = tile_mat("woodfloor", (0.72, 0.52, 0.34), (0.66, 0.47, 0.30), 1.2, (0.55, 0.40, 0.26))
    shell(RX, far - 2.6, back, wall_m, floor_m)
    window(RX + 0.85, back, 0.85, 0.95, 0.75, night)       # low enough to stay in frame (camera ~1.25 m, tilted down)
    poster = box((RX - 0.90, back - 0.012, 1.20), (0.72, 0.01, 0.52), mat("poster", (1, 1, 1), 0.6), "poster")
    for k, (ch, c) in enumerate((("A", (0.90, 0.20, 0.20)), ("B", (0.15, 0.60, 0.25)), ("C", (0.15, 0.35, 0.85)))):
        label(ch, 0.30, c, (RX - 1.10 + k * 0.20, back - 0.019, 1.23), (1, 0, 0), (0, -1, 0), "poster_" + ch)
    label("abc", 0.12, (0.30, 0.30, 0.35), (RX - 0.90, back - 0.019, 1.02), (1, 0, 0), (0, -1, 0), "poster_abc")
    shelf_m = mat("shelf", (0.70, 0.52, 0.36), 0.6)
    sx = RX + 1.65
    for z in (0.02, 0.45, 0.90, 1.35): box((sx, back - 0.17, z), (0.80, 0.30, 0.03), shelf_m, "shelf")
    for s in (-1, 1): box((sx + s * 0.40, back - 0.17, 0.69), (0.03, 0.31, 1.40), shelf_m, "shelfside")
    cols = [(0.85, 0.25, 0.25), (0.25, 0.55, 0.85), (0.95, 0.75, 0.20), (0.35, 0.70, 0.40), (0.70, 0.40, 0.80)]
    for zi, z in enumerate((0.04, 0.47, 0.92)):
        x = sx - 0.34
        for k in range(6 - zi):
            bw = 0.05 + (k % 3) * 0.015; bh = 0.26 + (k * 7 % 5) * 0.025
            box((x + bw / 2, back - 0.17, z + 0.015 + bh / 2), (bw, 0.20, bh), mat(f"bk{zi}{k}", cols[(k + zi) % 5], 0.6), "shelfbook"); x += bw + 0.01
    # desk lamp (left end of the desk)
    lx, ly = RX - 0.42, far + 0.14
    cyl((lx, ly, top + 0.01), 0.07, 0.02, mat("lampbase", (0.25, 0.45, 0.80), 0.4), "lamp")
    cyl((lx, ly, top + 0.20), 0.012, 0.38, mat("lamppole", (0.25, 0.45, 0.80), 0.4), "lamp")
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.10, radius2=0.04, depth=0.12, location=(lx + 0.06, ly + 0.04, top + 0.40), rotation=(math.radians(-25), math.radians(20), 0))
    bpy.context.object.data.materials.append(mat("shade", (0.25, 0.45, 0.80), 0.4))
    # light
    cam_side = (RX + 0.6, far - 1.6, 1.5)
    if night:
        bpy.ops.object.light_add(type="POINT", location=(lx + 0.07, ly + 0.05, top + 0.32)); pl = bpy.context.object
        pl.data.energy = 4; pl.data.color = (1.0, 0.78, 0.50); pl.data.shadow_soft_size = 0.03
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.025, location=(lx + 0.07, ly + 0.05, top + 0.34)); bpy.context.object.data.materials.append(mat("bulb", (1, 0.9, 0.7), 0.5, emit=8.0))
        area((RX, (far + back) / 2, 2.5), (RX, (far + back) / 2, 0), 2.0, 9, (1.0, 0.85, 0.65), "ceil")
        area(cam_side, (RX, near, 0.9), 1.2, 6, (0.75, 0.82, 1.0), "fill")
    else:
        area((RX, (far + back) / 2, 2.5), (RX, (far + back) / 2, 0), 2.5, 32, (1.0, 0.97, 0.92), "ceil")
        area(cam_side, (RX, near, 0.9), 1.5, 14, (1.0, 0.96, 0.90), "fill")
    log("ROOM night %s seat %.3f desk %.3f back wall %.2f" % (night, seat_z, top, back))
    return nina, parts + desk, seat_z, top, near, far


def room_cam(ph, seat_z, top, near, far):
    RX = ROOM_X()
    if ph == "a": return (RX + 0.18, far - 1.55, seat_z + 0.80), (RX, near - 0.05, top + 0.20)
    return (RX + 0.12, far - 1.05, seat_z + 0.76), (RX, near - 0.02, top + 0.22)      # b: slow push-in


def scene_i1(ph):
    # I1 (after S12): Nina studies English at her desk in the daytime; the open ENGLISH book stands on a reading stand facing her,
    # so the camera sees its front cover; both hands rest on the desk
    nina, parts, seat_z, top, near, far = nina_room(False)
    RX = ROOM_X(); fw, lf, up = axes(nina)
    by = near - 0.30; P_bottom = Vector((RX, by, top + 0.012))
    eye = head_c(nina); zb = (eye - P_bottom).normalized(); zb = (zb - lf * zb.dot(lf)).normalized()
    y_b = zb.cross(lf).normalized()          # book +y (set_frame: y = z x x) points down toward her
    ctr = P_bottom - y_b * 0.10 + zb * 0.012
    bk = book_obj(0.30, 0.20, (0.18, 0.42, 0.85), True, name="book", title=True, pages=True); set_frame(bk, ctr, lf, zb)
    st = mat("stand", (0.55, 0.42, 0.30), 0.5)
    box((RX, by + 0.01, top + 0.008), (0.32, 0.05, 0.016), st, "standbase")
    box((RX, by - 0.008, top + 0.028), (0.32, 0.012, 0.03), st, "standlip")
    for s in (-1, 1):
        rod_top = ctr - y_b * 0.06 - zb * 0.012 + lf * (s * 0.138)      # at the outer edges, clear of the cover title
        rod_bot = Vector((rod_top.x, by - 0.12, top)); mid = (rod_top + rod_bot) / 2; L = (rod_top - rod_bot).length
        o = cyl(mid, 0.005, L, st, "standrod", v=8); set_frame(o, mid, lf, (rod_top - rod_bot))
    dummy = empty("handrect", (RX, near - 0.12, top)); bpy.context.view_layer.update()
    for sd in ("Left", "Right"): hand_on(nina, sd, dummy, top, 0.52, 0.20)
    safe_lean(nina, "Neck", fwd=6); safe_lean(nina, "Head", fwd=4)
    log("BOOK i1 stand pen %d tilt %.0f deg" % (prop_pen([nina], bk), math.degrees(math.asin(max(-1, min(1, zb.z))))))
    cam, look = room_cam(ph, seat_z, top, near, far)
    finish(f"i1{ph}", [nina], cam, look, 35, (tuple(ctr + Vector((0.05, -0.55, 0.10))), tuple(ctr)))


def scene_i2(ph):
    # I2 (after S14): night, desk lamp on, Nina does her homework: notebook on the desk, left hand holds it, right hand writes
    nina, parts, seat_z, top, near, far = nina_room(True)
    RX = ROOM_X()
    nb = surface_book(nina, "note", Vector((RX + 0.03, near - 0.17, 0)), top, ("Left",)); pencil_hand(nina, nb)
    safe_lean(nina, "Neck", fwd=12); safe_lean(nina, "Head", fwd=10)
    eb = book_obj(0.17, 0.24, (0.18, 0.42, 0.85), False, t=0.020, name="engbook", title=True)
    set_frame(eb, Vector((RX + 0.38, near - 0.30, top + 0.010)), Vector((1, 0, 0)), Vector((0, 0, 1)))
    log("BOOK i2 engbook pen %d" % prop_pen([nina], eb))
    cam, look = room_cam(ph, seat_z, top, near, far)
    finish(f"i2{ph}", [nina], cam, look, 35, (tuple(nb.matrix_world.translation + Vector((0.25, -0.45, 0.25))), tuple(nb.matrix_world.translation)))


def scene_i3(ph):
    # I3 (after S16): 8:30 pm, Jay takes a shower. v2 (12/11): RDQ assumption 'curtain up to the chin, no clothes or body seen'.
    # v1 leaned him forward to peek round the curtain edge -> face pointed at the floor, and a cap wrapped round his baseball cap
    # was 40 cm wide and hid the whole face. Now: he stands facing the camera behind a curtain whose top edge sits under his chin;
    # his baseball cap (worn backwards, brim at the back) is made invisible and a head-sized shower cap covers the skull.
    BX = 175.0; daylight(False)
    jay = Rig("jay_rigged.glb", H_KID, (BX, 0.0, 0), 0, "jay"); relaxed(jay)          # faces -Y = the camera
    safe_lean(jay, "Head", side=5, fwd=-3)
    jay.ground()
    V, G, P = skin(jay); g0 = min(v.z for v in V); Ht = max(v.z for v in V) - g0; s = Ht / 0.977       # model is 0.977 tall in its own units
    fr = lambda v: (v.z - g0) / Ht * 0.977                                                           # height in model units
    band = [v for v, g in zip(V, G) if g in HEADG and 0.79 < fr(v) < 0.81]
    y0 = min(v.y for v in band) + 0.104 * s                                                          # face front there is 0.104 ahead of the axis
    fwd = lambda v: (y0 - v.y) / s
    # v3: elastic shower cap. Rim = a plane tilted back (brow line 0.875 at the front, 0.80 at the back) so it covers the backwards
    # baseball cap and its brim and the tops of the ears; everything of the head above the rim is made invisible and the cap is
    # built from the head's own cross-section at the rim (hugs the head there) and puffs out above (v2 hovered like a lampshade).
    BK = Vector((0, 1, 0)); UPW = Vector((0, 0, 1)); X_ = Vector((1, 0, 0))
    eu = (UPW + BK * 0.417).normalized(); ey = eu.cross(X_).normalized(); ex = ey.cross(eu).normalized()
    zr = g0 + (0.875 - 0.10 * 0.417) / 0.977 * Ht                    # rim plane height on the head axis (fwd = 0)
    O = Vector((sum(v.x for v in band) / len(band), y0, zr))
    hgt = lambda v: (v - O).dot(eu)
    hide = [g in HEADG and hgt(v) > 0 for v, g in zip(V, G)]
    clear = mat("hidden", (1, 1, 1), 0.5); clear.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.0
    off = 0; nh = 0
    for o in jay.objs:
        if o.type != "MESH": continue
        o.data.materials.append(clear); mi = len(o.data.materials) - 1; n = len(o.data.vertices)
        for p in o.data.polygons:
            if all(hide[off + i] for i in p.vertices): p.material_index = mi; nh += 1     # v5: all, not any (any cut a hole above the eyes)
        off += n
    brim = lambda v: fwd(v) < -0.085 and fr(v) < 0.88          # backwards baseball-cap brim: invisible, never used to size the cap
    ring = [v for v, g in zip(V, G) if g in HEADG and abs(hgt(v)) < 0.015 and not brim(v)]
    lxs = [(v - O).dot(ex) for v in ring]; lys = [(v - O).dot(ey) for v in ring]
    cxo, cyo = (max(lxs) + min(lxs)) / 2, (max(lys) + min(lys)) / 2; O = O + ex * cxo + ey * cyo
    lx, ly = (max(lxs) - min(lxs)) / 2 + 0.010, (max(lys) - min(lys)) / 2 + 0.010
    sk = [v for v, h in zip(V, hide) if h and not brim(v)]
    # v5: no fit-to-contain loop: the hidden head is invisible anyway, and the back band of the baseball cap just above the rim
    # (unseen from the front) kept inflating the rim to 37 cm (v3/v4). Rim = the head's own cross-section, top = skull top + 2 cm.
    H = max(hgt(v) for v in sk) + 0.02; BU = 0.20
    bm = bmesh.new(); NU, NV = 48, 14; rows = []
    for j in range(NV + 1):
        tt = j / NV; s_ = math.cos(tt * math.pi / 2); m_ = 1 + BU * math.sin(math.pi * tt); row = []
        for i in range(NU):
            a_ = 2 * math.pi * i / NU
            row.append(bm.verts.new(O + ex * (math.cos(a_) * lx * m_ * s_) + ey * (math.sin(a_) * ly * m_ * s_) + eu * (math.sin(tt * math.pi / 2) * H)))
        rows.append(row)
    for j in range(NV):
        for i in range(NU): bm.faces.new((rows[j][i], rows[j][(i + 1) % NU], rows[j + 1][(i + 1) % NU], rows[j + 1][i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    me = bpy.data.meshes.new("showercap"); bm.to_mesh(me); bm.free(); cap = bpy.data.objects.new("showercap", me); sc.collection.objects.link(cap)
    capm = mat("showercap", (1.0, 0.70, 0.80), 0.45); me.materials.append(capm)
    for p in me.polygons: p.use_smooth = True
    cap.modifiers.new("solid", "SOLIDIFY").thickness = 0.006
    for k in range(NU):                                              # gathered elastic rim: small puffs all round, hugging the head
        a_ = 2 * math.pi * k / NU
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.017, segments=12, ring_count=8, location=O + ex * (math.cos(a_) * (lx + 0.002)) + ey * (math.sin(a_) * (ly + 0.002)) + eu * 0.004)
        bpy.context.object.data.materials.append(capm); bpy.ops.object.shade_smooth()
    rx, ry, rz = lx * (1 + BU), ly * (1 + BU), H; cen = O
    eyes = min(v.z for v, g in zip(V, G) if g in HEADG and fr(v) > 0.83 and fwd(v) > 0.07)
    rim_front = max(((O + ey * (-ly)).z, (O + ey * ly).z)); rim_lo = min(((O + ey * (-ly)).z, (O + ey * ly).z))
    log("CAP bulge %.2f ring %d skull %d hidden faces %d rim %.3f x %.3f height %.3f, rim z %.3f..%.3f, eye-top z %.3f" % (BU, len(ring), len(sk), nh, lx, ly, H, rim_lo, rim_front, eyes))
    foam = mat("foam", (0.97, 0.98, 1.0), 0.3)
    for i in range(16):
        th = i * 2.4; el = 0.15 + (i * 0.37 % 1.1)
        tt = min(el / 1.25, 1.0); m_ = 1 + BU * math.sin(math.pi * tt); s_ = math.cos(tt * math.pi / 2)
        d_ = ex * (math.cos(th) * lx * m_ * s_) + ey * (math.sin(th) * ly * m_ * s_) + eu * (math.sin(tt * math.pi / 2) * H)
        if tt < 0.45 and math.sin(th) < -0.3: continue                # keep foam off the forehead / eyes
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.016 + (i % 4) * 0.007, location=cen + d_); bpy.context.object.data.materials.append(foam); bpy.ops.object.shade_smooth()
    hc = head_c(jay)
    for i, (dx, dz) in enumerate(((0.26, 0.20), (0.34, 0.05), (-0.30, 0.16), (-0.24, 0.32), (0.18, 0.36))):      # floating bubbles beside the head
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.020 + i * 0.005, location=(hc.x + dx, hc.y - 0.12, hc.z + dz))
        m_ = mat(f"bubble{i}", (0.85, 0.95, 1.0), 0.05); m_.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 0.9
        bpy.context.object.data.materials.append(m_); bpy.ops.object.shade_smooth()
    # curtain: rod just under the chin, sheet down to the floor, in front of every part of him below the chin
    chin = g0 + 0.775 / 0.977 * Ht
    body = [v for v, g in zip(V, G) if v.z < chin + 0.01]
    yc = min(v.y for v in body) - 0.05
    x0, x1 = BX - 1.0, BX + 1.0; bm = bmesh.new(); cols = []
    for i in range(81):
        x = x0 + (x1 - x0) * i / 80; y = yc + 0.025 * math.sin(2 * math.pi * (x - x0) / 0.16)
        cols.append((bm.verts.new((x, y, 0.03)), bm.verts.new((x, y, chin - 0.01))))
    for i in range(80): bm.faces.new((cols[i][0], cols[i + 1][0], cols[i + 1][1], cols[i][1]))
    me = bpy.data.meshes.new("curtain"); bm.to_mesh(me); bm.free(); cu = bpy.data.objects.new("curtain", me); sc.collection.objects.link(cu)
    cm = mat("curtain", (0.55, 0.82, 0.92), 0.6); cnt = cm.node_tree; wv = cnt.nodes.new("ShaderNodeTexWave"); cr_ = cnt.nodes.new("ShaderNodeValToRGB")
    wv.inputs["Scale"].default_value = 6.0; cr_.color_ramp.elements[0].color = (0.55, 0.82, 0.92, 1); cr_.color_ramp.elements[1].color = (0.95, 0.97, 1.0, 1)
    cr_.color_ramp.interpolation = "CONSTANT"; cr_.color_ramp.elements[1].position = 0.5
    cnt.links.new(wv.outputs["Fac"], cr_.inputs[0]); cnt.links.new(cr_.outputs[0], cnt.nodes["Principled BSDF"].inputs["Base Color"])
    me.materials.append(cm); cu.modifiers.new("solid", "SOLIDIFY").thickness = 0.004
    chrome = mat("chrome", (0.80, 0.82, 0.85), 0.25)
    cyl((BX, yc, chin + 0.005), 0.012, x1 - x0 + 0.2, chrome, "rod", rot=(0, math.radians(90), 0))
    for i in range(16):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.018, minor_radius=0.004, location=(x0 + 0.05 + i * (x1 - x0 - 0.1) / 15, yc, chin + 0.005), rotation=(0, math.radians(90), 0))
        bpy.context.object.data.materials.append(chrome)
    seen = sum(1 for v, g in zip(V, G) if g not in HEADG and v.z > chin + 0.002)
    log("SHOWER curtain top %.3f yc %.3f body-above-curtain %d (jacket must be 0)" % (chin, yc, seen))
    # bathroom
    back = max(v.y for v in V) + 0.40
    wall_t = tile_mat("walltile", (0.93, 0.97, 1.0), (0.80, 0.90, 0.98), 6.0, (0.70, 0.75, 0.80)); floor_t = tile_mat("floortile", (0.85, 0.87, 0.90), (0.75, 0.78, 0.82), 4.0)
    shell(BX, yc - 2.6, back, wall_t, floor_t, half_w=1.1, h=2.5)
    top = max(v.z for v in V)
    cyl((BX - 0.10, back - 0.05, top + 0.45), 0.012, 0.30, chrome, "showerpipe")
    cyl((BX - 0.10, back - 0.10, top + 0.30), 0.012, 0.12, chrome, "showerarm", rot=(math.radians(90), 0, 0))
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.08, radius2=0.025, depth=0.05, location=(BX - 0.10, back - 0.17, top + 0.28), rotation=(math.radians(-35), 0, 0))
    bpy.context.object.data.materials.append(chrome)
    drop = mat("water", (0.80, 0.92, 1.0), 0.05); drop.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 0.85
    for i in range(10):
        a_ = i * 0.63; r_ = 0.02 + (i * 0.013 % 0.05)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.006, location=(BX - 0.10 + r_ * math.cos(a_), back - 0.20 - r_ * 0.5, top + 0.22 - (i % 3) * 0.035)); o = bpy.context.object
        o.scale = (1, 1, 2.2); o.data.materials.append(drop); bpy.ops.object.shade_smooth()
    box((BX + 0.62, back - 0.09, chin + 0.12), (0.30, 0.16, 0.02), mat("shelfw", (0.97, 0.97, 0.98), 0.3), "duckshelf")
    duckm = mat("duck", (1.0, 0.85, 0.10), 0.4); sx = BX + 0.58; sz = chin + 0.13
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.05, location=(sx, back - 0.09, sz + 0.045)); o = bpy.context.object; o.scale = (1.3, 1, 0.8); o.data.materials.append(duckm); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.032, location=(sx - 0.045, back - 0.09, sz + 0.11)); o = bpy.context.object; o.data.materials.append(duckm); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.014, radius2=0.0, depth=0.03, location=(sx - 0.085, back - 0.09, sz + 0.11), rotation=(0, math.radians(-90), 0))
    bpy.context.object.data.materials.append(mat("beak", (1.0, 0.5, 0.1), 0.4))
    cyl((BX + 0.70, back - 0.09, sz + 0.09), 0.030, 0.15, mat("shampoo", (0.30, 0.75, 0.55), 0.3), "shampoo", v=16)
    area((BX, (yc + back) / 2 - 0.5, 2.45), (BX, (yc + back) / 2 - 0.5, 0), 1.4, 16, (1.0, 0.95, 0.88), "ceil")
    area((BX + 0.5, yc - 1.8, 1.6), (BX, yc, 1.3), 1.0, 7, (0.95, 0.97, 1.0), "fill")
    # v3: camera at eye height looking a little down, so the cap is seen from the side / above (v2 looked up into it)
    if ph == "a": cam, look = (BX + 0.20, yc - 1.75, eyes + 0.16), (BX, yc + 0.2, chin + 0.10)
    else: cam, look = (BX + 0.14, yc - 1.20, eyes + 0.14), (BX, yc + 0.2, chin + 0.14)
    finish(f"i3{ph}", [jay], cam, look, 35, (tuple(hc + Vector((0.08, -0.70, 0.02))), tuple(hc)))


# ======================= S01 / S02 / S21: spaceship shots for Muse (12/12, start frames only) =======================
SHIP0 = ship.matrix_world.copy(); SKY0 = [(e.position, tuple(e.color)) for e in ramp.color_ramp.elements]
SUN0 = (sun.data.energy, tuple(sun.data.color), sun.rotation_euler.copy())


def ship_to(loc, rx=0.0, ry=0.0, rz=0.0):
    """move the whole ship: bottom-centre to loc, tilted about its own centre (deg)"""
    c = Vector((SHIP_POS.x, SHIP_POS.y, 0.9))
    R = Euler((math.radians(rx), math.radians(ry), math.radians(rz))).to_matrix().to_4x4()
    ship.matrix_world = Matrix.Translation(Vector(loc) + Vector((0, 0, 0.9))) @ R @ Matrix.Translation(-c) @ SHIP0
    bpy.context.view_layer.update()


def reset_ship_sky():
    ship.matrix_world = SHIP0; seat.hide_render = False; gb.inputs["IOR"].default_value = 1.45
    for e, (pos, col) in zip(ramp.color_ramp.elements, SKY0): e.position = pos; e.color = col
    sun.data.energy, sun.data.color, sun.rotation_euler = SUN0[0], SUN0[1], SUN0[2]
    bpy.context.view_layer.update()


def sunset():
    el = ramp.color_ramp.elements
    el[0].color = (1.0, 0.46, 0.16, 1); el[1].position = 0.42; el[1].color = (0.30, 0.26, 0.58, 1)
    sun.data.energy = 3.0; sun.data.color = (1.0, 0.62, 0.34); sun.rotation_euler = Euler((math.radians(72), 0, math.radians(-128)))


def rice_fields():
    """paddies south of the road: earth banks, shallow water, rows of rice tufts (one mesh per field colour)"""
    import random
    rnd = random.Random(7); bank = mat("bank", (0.46, 0.40, 0.24), 0.95); water = mat("paddywater", (0.22, 0.34, 0.30), 0.15)
    box((0, -58, 0.02), (150, 82, 0.04), bank, "banks")
    greens = [(0.30, 0.56, 0.12), (0.42, 0.62, 0.14), (0.62, 0.62, 0.16), (0.36, 0.60, 0.18)]
    W_, D_ = 19.0, 13.0; n = 0
    for ix in range(-3, 4):
        for iy in range(6):
            cx, cy = ix * (W_ + 1.4), -24.5 - iy * (D_ + 1.2)
            box((cx, cy, 0.05), (W_, D_, 0.04), water, "paddy"); V, F = [], []
            for a in range(int(W_ / 0.42)):
                for b in range(int(D_ / 0.34)):
                    x = cx - W_ / 2 + 0.3 + a * 0.42 + rnd.uniform(-.04, .04); y = cy - D_ / 2 + 0.25 + b * 0.34 + rnd.uniform(-.04, .04)
                    for k in range(5):
                        t = k * 1.256 + rnd.random(); dx, dy = math.cos(t), math.sin(t); h = rnd.uniform(.42, .62); i = len(V)
                        V += [(x - dy * .035, y + dx * .035, .06), (x + dy * .035, y - dx * .035, .06), (x + dx * .20, y + dy * .20, h)]; F.append((i, i + 1, i + 2))
            me = bpy.data.meshes.new("rice"); me.from_pydata(V, [], F); o = bpy.data.objects.new("rice", me); sc.collection.objects.link(o)
            me.materials.append(mat(f"rice{n}", greens[(ix * 3 + iy * 5) % 4], 0.8)); n += 1
    log("RICE fields", n)


def own_hits(r):
    """arm vertices inside the character's own head, hand / forearm vertices inside its own torso (same test as clearance)"""
    V, G, P = skin(r); out = []
    for keep, who in ((HEADG, lambda g: g.startswith(("Left", "Right")) and ("Arm" in g or "Hand" in g) and "Shoulder" not in g),
                      (TORSOG, lambda g: g.startswith(("Left", "Right")) and ("ForeArm" in g or "Hand" in g))):
        polys = [p for p in P if sum(G[i] in keep for i in p) * 2 > len(p)]
        out.append(n_inside([V[i] for i, g in enumerate(G) if who(g)], BVHTree.FromPolygons(V, polys)))
    return out


def run_clear(r, lead, wave=None, up=20):
    """run pose looking up; open the arms a little more until nothing touches the head or the body"""
    run_pose(r, lead, wave); sx = {"Left": 1, "Right": -1}; back = "Right" if lead == "Left" else "Left"
    best = None
    for k in range(9):
        e = 0.07 * k; h = up * (1 - 0.07 * k)
        for b in ("Neck", "Head"): r.PB[b].rotation_quaternion = (1, 0, 0, 0)
        safe_lean(r, "Neck", fwd=-h * 0.4); safe_lean(r, "Head", fwd=-h * 0.6)
        for sd, fwd in ((back, True), (lead, False)):
            x = sx[sd]
            if sd == wave:
                r.aim(f"{sd}Arm", ((0.50 + e) * x, -0.22, 0.80)); r.aim(f"{sd}ForeArm", ((0.22 + e) * x, -0.22, 0.95)); r.aim(f"{sd}Hand", (0.10 * x, -0.2, 0.97), (0, -1, 0))
            elif fwd:
                r.aim(f"{sd}Arm", ((0.24 + e) * x, -0.42, -0.86)); r.aim(f"{sd}ForeArm", ((0.05 + e) * x, -0.88, 0.42))
            else:
                r.aim(f"{sd}Arm", ((0.24 + e) * x, 0.42, -0.86)); r.aim(f"{sd}ForeArm", ((0.20 + e) * x, -0.05, -0.97))
        hh = own_hits(r); log(f"REACH {r.name} run arms step {k} head {hh[0]} torso {hh[1]}")
        if best is None or sum(hh) < best: best = sum(hh)
        if sum(hh) == 0: break
    r.ground()


def scene_s01(ph):
    # aerial: the little ship skims over the rice fields toward Ershui station
    rice_fields()
    ship_to((-1.5, -53.0, 9.6), rx=-10, ry=8, rz=18)
    no_metal(); shoot(f"s01{ph}", (5.5, -66.0, 12.2), (-1.0, -20.0, 5.6), 27, 0)


def scene_s02(ph):
    # low angle: the ship comes down over the plaza, Jay and Nina run in from the front and look up (S03 starts from the same spot)
    jp, np_ = (-7.3, -1.3), (-3.7, -1.1); tgt = (SHIP_POS.x, SHIP_POS.y)
    ship_to((SHIP_POS.x, SHIP_POS.y + 0.5, 3.3), rx=4, ry=-5)
    jay = Rig("jay_rigged.glb", H_KID, (*jp, 0), face(jp, tgt), "jay"); nina = Rig("nina_rigged.glb", H_KID * 0.98, (*np_, 0), face(np_, tgt), "nina")
    run_clear(jay, "Left"); run_clear(nina, "Right")
    finish(f"s02{ph}", [jay, nina], (-4.9, -6.2, 0.95), (-5.4, 2.6, 2.35), 27, ((-5.5, 2.6, 1.3), (-5.5, -1.2, 0.85)))


def scene_s21(ph):
    # sunset: the ship lifts off, Zibo waves inside the glass dome, Jay and Nina run after it waving (seen from behind, low angle)
    sunset(); seat.hide_render = True; gb.inputs["IOR"].default_value = 1.03
    c = dome.matrix_world @ Vector((0, 0, 0)); Rx = (dome.matrix_world @ Vector((0.276, 0, 0)) - c).length; Rz = (dome.matrix_world @ Vector((0, 0, 0.276)) - c).length
    zibo = Rig("zibo_rigged.glb", 0.80, (c.x, c.y, c.z - 0.29), 0, "zibo"); zibo_relaxed(zibo); zwave(zibo, "Right"); zibo.air = True
    zibo.aim("LeftArm", (0.92, -0.20, 0.10)); zibo.aim("LeftForeArm", (0.85, -0.40, 0.25))
    for k in range(20):      # everything above the cockpit floor must stay inside the glass
        V, G, _ = skin(zibo)
        r_ = [(math.hypot(v.x - c.x, v.y - c.y) / Rx) ** 2 + ((v.z - c.z) / Rz) ** 2 for v in V if v.z > c.z]; m = math.sqrt(max(r_))
        if m < 0.95: break
        zibo.root.location.z -= 0.015
    log("DOME step", k, "max ratio %.2f" % m, "Rx %.2f Rz %.2f" % (Rx, Rz))
    M = zibo.root.matrix_world.copy(); zibo.root.parent = ship; zibo.root.matrix_parent_inverse = ship.matrix_world.inverted(); zibo.root.matrix_world = M
    # 12/12 v3: closer and just off the ground - at 3 m up Zibo was 30 px wide and Muse swapped him for a generic grey alien
    S = (0.0, 5.0, 1.5); ship_to(S, rx=14, ry=-4)
    jp, np_ = (-1.35, 1.75), (1.35, 1.85)
    jay = Rig("jay_rigged.glb", H_KID, (*jp, 0), face(jp, S), "jay"); nina = Rig("nina_rigged.glb", H_KID * 0.98, (*np_, 0), face(np_, S), "nina")
    run_clear(jay, "Right", wave="Left"); run_clear(nina, "Left", wave="Right")
    finish(f"s21{ph}", [jay, nina], (0.0, -0.55, 1.55), (0.0, 5.0, 2.65), 27, ((-0.2, 1.6, 2.9), (0.0, 5.0, 2.95)))


# ======================= 12/12: imagination insert I4 (Jay surfs the Internet at his desk) =======================
# RDQ rdq/RDQ-spec-hwg7r2-i4-surf-internet-20261212.md: camera fixed behind his right shoulder, whole laptop screen visible.
# The web page is put on the screen later by code (scripts/i4_screen.py) -> the SCREEN log line gives the corner pixels.
I4_CAMS = {"a": (48, 1.42, 0.30, 36), "b": (55, 1.42, 0.28, 36), "c": (50, 1.60, 0.36, 38)}      # degrees off straight-behind, distance, height above screen centre, lens


def laptop(RX, cy, top, yaw=12):
    """open laptop on the desk, screen toward +Y (the user), turned `yaw` deg toward the camera; returns parts and the screen centre / axes / size"""
    grey = mat("lapgrey", (0.62, 0.65, 0.70), 0.35); dark = mat("lapdark", (0.07, 0.08, 0.10), 0.45); keym = mat("lapkey", (0.16, 0.17, 0.20), 0.5)
    W, D, TILT = 0.445, 0.28, math.radians(16); parts = []
    parts.append(box((RX, cy, top + 0.009), (W, D, 0.018), grey, "lapbase"))
    parts.append(box((RX, cy - 0.035, top + 0.0183), (W - 0.04, 0.15, 0.001), dark, "lapwell"))
    for r_ in range(4):
        for c_ in range(12):
            parts.append(box((RX - 0.185 + c_ * 0.0336, cy - 0.09 + r_ * 0.0365, top + 0.0205), (0.028, 0.030, 0.004), keym, "key"))
    parts.append(box((RX, cy + 0.090, top + 0.0185), (0.12, 0.07, 0.001), mat("lappad", (0.52, 0.55, 0.60), 0.3), "pad"))
    n = Vector((0, math.cos(TILT), math.sin(TILT))); upv = Vector((0, -math.sin(TILT), math.cos(TILT))); xv = Vector((-1, 0, 0))
    hinge = Vector((RX, cy - D / 2 + 0.006, top + 0.020)); LH = 0.295
    lid = box((0, 0, 0), (W, LH, 0.010), grey, "laplid"); bz = box((0, 0, 0), (W - 0.004, LH - 0.004, 0.001), dark, "lapbezel")
    SW, SH = 0.420, 0.2625
    scm = mat("i4screen", (0.93, 0.96, 1.0), 0.6, emit=0.9); ss = box((0, 0, 0), (SW, SH, 0.0006), scm, "lapscreen")
    for o in (lid, bz, ss):
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    set_frame(lid, hinge + upv * (LH / 2) - n * 0.005, xv, n); set_frame(bz, hinge + upv * (LH / 2) + n * 0.0005, xv, n)
    C = hinge + upv * (0.018 + SH / 2) + n * 0.0014; set_frame(ss, C, xv, n)
    piv = Matrix.Translation((RX, cy, 0)) @ Matrix.Rotation(math.radians(yaw), 4, "Z") @ Matrix.Translation((-RX, -cy, 0)); bpy.context.view_layer.update()
    for o in parts + [lid, bz, ss]: o.matrix_world = piv @ o.matrix_world
    C = piv @ C; R3 = piv.to_3x3(); xv, upv, n = R3 @ xv, R3 @ upv, R3 @ n; bpy.context.view_layer.update()
    chk = []                                             # unit cube + scale, the form inside_count() expects
    for o in (lid,): q = empty("lidbox"); q.matrix_world = o.matrix_world @ Matrix.Diagonal((W, LH, 0.010, 1)); chk.append(q)
    return parts + chk, ss, C, xv, upv, n, SW, SH


def mouse_hand(r, sd, M, top):
    """computer mouse on the desk at M; palm rests on its back, fingers drape over the buttons (no skin inside the shell)"""
    fw, lf, up = axes(r); s = 1 if sd == "Left" else -1
    A_, B_, H_ = 0.031, 0.055, 0.027
    d = (fw * 0.95 - lf * (0.18 * s)).normalized(); side = up.cross(d).normalized()
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, radius=1.0, location=(0, 0, 0)); m = bpy.context.object; m.name = "mouse"
    bm_ = bmesh.new(); bm_.from_mesh(m.data); bmesh.ops.delete(bm_, geom=[v for v in bm_.verts if v.co.z < -0.001], context="VERTS"); bm_.to_mesh(m.data); bm_.free()
    m.scale = (A_, B_, H_); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    m.data.materials.append(mat("mouse", (0.95, 0.96, 0.98), 0.3)); bpy.ops.object.shade_smooth()
    r.curl(sd, 17, thumb=8); lift = -0.010; f0 = None; hd = r.cdir(d - up * 0.22)
    P = Vector((M[0], M[1], top))
    for k in range(40):
        want = P + up * (H_ + 0.010 + lift)                  # where the palm centre must be
        r.reach(sd, want - d * 0.06, (0.75 * s, 0.45, -0.45)); r.aim(f"{sd}Hand", hd, r.cdir(-up))
        c, nrm, y = r.palm(sd); r.reach(sd, r.j(f"{sd}Hand") + (want - c), (0.75 * s, 0.45, -0.45)); r.aim(f"{sd}Hand", hd, r.cdir(-up))
        c, nrm, y = r.palm(sd); V, G, _ = skin(r); H = [v for v, g in zip(V, G) if g.startswith(f"{sd}Hand") or g == f"{sd}ForeArm"]
        O = Vector((c.x, c.y, top)) + d * 0.030 + side * (-0.008 * s)
        f0 = min((((v - O).dot(side) / A_) ** 2 + ((v - O).dot(d) / B_) ** 2 + ((v.z - top) / H_) ** 2) ** 0.5 for v in H if v.z > top - 0.05)
        low = min(v.z for v in H) - top
        if f0 >= 1.0 and low >= 0.001: break
        lift += 0.002
    Mx = Matrix((side, d, up)).transposed().to_4x4(); Mx.translation = O + up * 0.0005; m.matrix_world = Mx
    log("BOOK mouse %s lift %.3f shell ratio %.2f (>=1 = outside) lowest skin above desk %.3f fingertips %s" % (r.name, lift, f0, low, " ".join("%.3f" % (r.j(f"{sd}Hand{f}3", True).z - top) for f in ("Index", "Middle", "Ring", "Pinky"))))
    return m


def jay_room():
    """Jay sits at his desk facing -Y; the desk stands against the -Y wall, the camera is behind him. Furniture fitted to his measured body (as nina_room)"""
    RX = ROOM_X(); daylight(True)
    jay = Rig("jay_rigged.glb", H_KID, (RX, 0.0, 0), 0, "jay"); sit_legs(jay, 0.0)
    front_y = max(jay.j("LeftLeg").y, jay.j("RightLeg").y) + 0.10
    V, G, _ = skin(jay); hz = jay.j("Hips").z; hx = jay.j("Hips").x
    body = [(v, g) for v, g in zip(V, G) if not (g.startswith(("Left", "Right")) and ("Arm" in g or "Hand" in g))]
    reach_back = max(v.y for v, g in body if hz - 0.02 < v.z < hz + 0.55 and abs(v.x - hx) < 0.35)
    back_y = max(jay.j("Hips").y + 0.13, reach_back - 0.0325 + 0.008); seat_z = seat_bottom(jay, front_y, back_y)
    wood = mat("chairwood", (0.80, 0.62, 0.42), 0.6); parts = [box((RX, (front_y + back_y) / 2, seat_z - 0.02), (0.44, back_y - front_y, 0.04), wood, "chairseat")]
    for x in (-0.19, 0.19):
        for y in (front_y + 0.03, back_y - 0.03): parts.append(box((RX + x, y, (seat_z - 0.04) / 2), (0.035, 0.035, seat_z - 0.04), wood, "chairleg"))
        parts.append(box((RX + x, back_y + 0.045, seat_z + 0.20), (0.035, 0.022, 0.44), wood, "chairpost"))
    parts.append(box((RX, back_y + 0.045, seat_z + 0.32), (0.42, 0.030, 0.12), wood, "chairback"))
    log("CHAIR through:", *inside_count(jay, parts, 0.004))
    thigh_top = max(v.z for v, g in body if g in ("LeftUpLeg", "RightUpLeg")); top = max(thigh_top + 0.12, seat_z + 0.24)
    legs = ("LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg", "LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase")
    belly = min(v.y for v, g in body if seat_z < v.z < top + 0.15 and abs(v.x - hx) < 0.25 and g not in legs)
    near = belly - 0.06; far = near - 0.60; DX0, DX1 = RX - 0.62, RX + 0.72
    dm = mat("desk", (0.92, 0.86, 0.74), 0.45); legm = mat("deskleg", (0.55, 0.42, 0.30), 0.5)
    desk = [box(((DX0 + DX1) / 2, (near + far) / 2, top - 0.015), (DX1 - DX0, near - far, 0.03), dm, "desktop")]
    for x in (DX0 + 0.04, DX1 - 0.04):
        for y in (near - 0.03, far + 0.03): desk.append(box((x, y, (top - 0.03) / 2), (0.04, 0.04, top - 0.03), legm, "deskleg"))
    log("DESK top %.3f thigh %.3f near %.3f belly %.3f through:" % (top, thigh_top, near, belly), *inside_count(jay, desk, 0.004))
    # room: -Y wall behind the desk, +X side wall behind Jay's head (seen from the camera), open toward +Y
    wy = far - 0.04; sx = RX + 1.95; wall_m = mat("wall_j", (0.70, 0.84, 0.93), 0.8); wall2 = mat("wall_j2", (0.80, 0.90, 0.96), 0.8)
    floor_m = tile_mat("woodfloor", (0.72, 0.52, 0.34), (0.66, 0.47, 0.30), 1.2, (0.55, 0.40, 0.26)); D_ = 4.0
    box((RX, wy + D_ / 2, -0.004), (4.2, D_, 0.008), floor_m, "floor"); box((RX, wy + D_ / 2, 2.65), (4.4, D_, 0.1), wall2, "ceiling")
    box((RX, wy - 0.05, 1.3), (4.4, 0.1, 2.6), wall_m, "wall_f")
    for x in (sx + 0.05, RX - 2.05): box((x, wy + D_ / 2, 1.3), (0.1, D_, 2.6), wall2, "wall_s")
    wx, wz, ww, wh = RX + 1.12, top + 0.22, 0.80, 0.85        # window beside the desk
    box((wx, wy + 0.010, wz + wh / 2), (ww, 0.01, wh), mat("sky_j", (0.35, 0.66, 0.98), 0.5, emit=0.45), "sky"); frame = mat("frame", (0.97, 0.96, 0.93), 0.5)
    for dz in (0, wh): box((wx, wy + 0.025, wz + dz), (ww + 0.08, 0.05, 0.05), frame, "wframe")
    for dx in (-ww / 2, 0, ww / 2): box((wx + dx, wy + 0.025, wz + wh / 2), (0.05, 0.04, wh - 0.002), frame, "wframe")
    for dx, dz in ((-0.25, 0.55), (0.2, 0.72)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.08, location=(wx + dx * ww, wy + 0.018, wz + dz * wh)); o = bpy.context.object
        o.scale = (1.6, 0.06, 0.6); o.data.materials.append(mat("cloud", (1, 1, 1), 0.5, emit=0.8))
    px_, pz_, q_ = RX + 0.06, top + 0.50, 0.78           # picture poster (planet and stars, no text) on the wall between window and laptop, fully in frame
    box((px_, wy + 0.004, pz_), (0.52 * q_, 0.008, 0.40 * q_), mat("pframe", (0.97, 0.97, 0.95), 0.6), "poster"); box((px_, wy + 0.010, pz_), (0.47 * q_, 0.006, 0.35 * q_), mat("pnight", (0.10, 0.16, 0.42), 0.7), "poster")
    for dx, dz, rr, cc in ((0.02, -0.01, 0.085, (0.98, 0.62, 0.22)), (-0.16, 0.09, 0.035, (0.45, 0.80, 0.95)), (0.18, 0.11, 0.012, (1, 0.95, 0.6)), (-0.08, -0.12, 0.012, (1, 0.95, 0.6)), (-0.19, -0.07, 0.014, (1, 0.95, 0.6)), (0.19, -0.11, 0.010, (1, 0.95, 0.6)), (-0.05, 0.13, 0.010, (1, 0.95, 0.6))):
        cyl((px_ + dx * q_, wy + 0.014, pz_ + dz * q_), rr * q_, 0.004, mat("pdot", cc, 0.6), "pdot", rot=(math.radians(90), 0, 0), v=40)
    box((px_ + 0.02 * q_, wy + 0.018, pz_ - 0.01 * q_), (0.26 * q_, 0.003, 0.018 * q_), mat("pring", (0.98, 0.88, 0.62), 0.6), "pring", rot=(0, math.radians(-18), 0))
    shelf_m = mat("shelf", (0.70, 0.52, 0.36), 0.6); yc = -0.12          # bookshelf on the side wall
    for z in (0.02, 0.42, 0.82, 1.22): box((sx - 0.15, yc, z), (0.28, 0.80, 0.03), shelf_m, "shelf")
    for s_ in (-1, 1): box((sx - 0.15, yc + s_ * 0.40, 0.62), (0.29, 0.03, 1.23), shelf_m, "shelfside")
    cols = [(0.85, 0.25, 0.25), (0.25, 0.55, 0.85), (0.95, 0.75, 0.20), (0.35, 0.70, 0.40), (0.70, 0.40, 0.80)]
    for zi, z in enumerate((0.04, 0.44, 0.84)):
        y = yc - 0.34
        for k in range(6 + zi % 2):
            bw = 0.05 + (k % 3) * 0.015; bh = 0.24 + (k * 7 % 5) * 0.022
            box((sx - 0.16, y + bw / 2, z + 0.015 + bh / 2), (0.20, bw, bh), mat(f"jbk{zi}{k}", cols[(k + zi * 2) % 5], 0.6), "shelfbook"); y += bw + 0.01
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.11, location=(sx - 0.16, yc + 0.05, 1.235 + 0.11)); bpy.ops.object.shade_smooth()
    bpy.context.object.data.materials.append(mat("jball", (0.95, 0.45, 0.15), 0.6))
    lx, ly = RX + 0.56, far + 0.12; lm = mat("jlamp", (0.95, 0.75, 0.20), 0.4)
    cyl((lx, ly, top + 0.01), 0.065, 0.02, lm, "lamp"); cyl((lx, ly, top + 0.19), 0.011, 0.36, lm, "lamp")
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.09, radius2=0.035, depth=0.11, location=(lx - 0.05, ly + 0.03, top + 0.38), rotation=(math.radians(20), math.radians(20), 0))
    bpy.context.object.data.materials.append(lm)
    area((RX, (far + back_y) / 2, 2.5), (RX, (far + back_y) / 2, 0), 2.5, 26, (1.0, 0.97, 0.92), "ceil")
    area((RX - 1.2, 1.3, 1.7), (RX, -0.2, 0.9), 1.5, 7, (1.0, 0.96, 0.90), "fill")
    log("ROOM jay seat %.3f desk %.3f wall %.2f" % (seat_z, top, wy))
    return jay, parts + desk, seat_z, top, near, far


def scene_i4(ph):
    from bpy_extras.object_utils import world_to_camera_view
    jay, parts, seat_z, top, near, far = jay_room(); RX = ROOM_X(); fw, lf, up = axes(jay)
    lap, scr, C, xv, upv, n, SW, SH = laptop(RX + 0.02, near - 0.27, top)
    mouse_hand(jay, "Right", (RX - 0.34, near - 0.17), top)
    dummy = empty("handrect", (RX + 0.02, near - 0.11, top)); bpy.context.view_layer.update(); hand_on(jay, "Left", dummy, top, 0.80, 0.18)
    safe_lean(jay, "Neck", fwd=5); safe_lean(jay, "Head", fwd=4)
    log("BOOK i4 laptop through:", *inside_count(jay, lap, 0.002)); log("DESK i4 through:", *inside_count(jay, parts, 0.004))
    th, dist, dz, lens = I4_CAMS[ph]; t = math.radians(th); hc = head_c(jay)
    cam_loc = C + Vector((-math.sin(t), math.cos(t), 0)) * dist + up * dz; look = hc.lerp(C, 0.54) - up * 0.05
    mh = jay.j("RightHand")
    finish(f"i4{ph}", [jay], tuple(cam_loc), tuple(look), lens, (tuple(mh + Vector((-0.45, 0.10, 0.35))), tuple(mh + fw * 0.06)))
    cam.location = cam_loc; cam.rotation_euler = (look - cam_loc).to_track_quat("-Z", "Y").to_euler(); cd.lens = lens; bpy.context.view_layer.update()
    px = []
    for sx_, sy_ in ((-1, 1), (1, 1), (1, -1), (-1, -1)):      # TL TR BR BL as Jay reads it
        q = world_to_camera_view(sc, cam, C + xv * (sx_ * SW / 2) + upv * (sy_ * SH / 2)); px.append("%.2f,%.2f" % (q.x * 1920, (1 - q.y) * 1080))
    dg = bpy.context.evaluated_depsgraph_get(); hid = 0
    for i in range(21):
        for k in range(13):
            P = C + xv * ((i / 20 - 0.5) * SW) + upv * ((k / 12 - 0.5) * SH) + n * 0.002; d_ = cam_loc - P
            hid += bool(sc.ray_cast(dg, P, d_.normalized(), distance=d_.length)[0])
    log(f"ROOM SCREEN i4{ph} TL TR BR BL", *px, "hidden", hid, "/ 273")


def scene_check():
    jay = Rig("jay_rigged.glb", H_KID, (-1.0, 0.0, 0), 0, "jay"); relaxed(jay); jay.ground()
    zibo = Rig("zibo_rigged.glb", H_ZIBO, (0.0, -0.2, 0), 0, "zibo"); zibo_relaxed(zibo); zibo.ground()
    nina = Rig("nina_rigged.glb", H_KID * 0.98, (1.0, 0.0, 0), 0, "nina"); relaxed(nina); nina.ground()
    no_metal()
    shoot("check_overview", (0.0, -14.0, 3.0), (0.0, 8.0, 3.2), 24, 0)
    shoot("check_lineup", (0.0, -4.2, 1.0), (0.0, 0.0, 0.78), 40, 0)
    shoot("check_ship", (-5.5, -2.5, 1.6), (-5.5, 4.5, 1.0), 35, 0)
    shoot("check_park", (SEAT_X, SEAT_Y - 7.0, 1.6), (SEAT_X, SEAT_Y, 0.8), 32, 0)


# 12/11: one blender run renders every shot in SHOTS; the town is built once, each shot's characters/props are removed afterwards
def run_shot(shot):
    if shot == "check": scene_check()
    elif shot.startswith("s10"): scene_s10(shot[-1])
    elif shot.startswith("s17"): scene_s17(shot[-1])
    elif shot[:3] in ("s01", "s02", "s21", "s03", "s04", "s05", "s06", "s07", "s08", "s09", "s11", "s12", "s13", "s14", "s15", "s16"): globals()["scene_" + shot[:3]](shot[-1])
    elif shot[:2] in ("i1", "i2", "i3", "i4"): globals()["scene_" + shot[:2]](shot[-1])
    else: raise SystemExit("unknown shot " + shot)


BASE = set(bpy.data.objects)
for shot in SHOTS:
    run_shot(shot)
    for o in [o for o in bpy.data.objects if o not in BASE]: bpy.data.objects.remove(o, do_unlink=True)
    reset_ship_sky(); daylight(True)      # I2 / I3 are night shots
    bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    log("SHOTDONE", shot)
