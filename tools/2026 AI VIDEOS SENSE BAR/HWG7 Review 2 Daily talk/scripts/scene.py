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
sc.render.image_settings.file_format = "PNG"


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
    sc.render.filepath = f"{OUT}/{name}.png"; bpy.ops.render.render(write_still=True); log("FRAME", name)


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
    jay.curl("Left", -8, thumb=-30)        # thumb tucks under the tablet edge; palm-up support: fingers stay flat (curling would push them up into the tablet)
    c, n, y = jay.palm("Left")
    # rest the tablet ON the palm skin: measure the highest left-hand skin vertex above the palm (no floating, no sinking)
    dg0 = bpy.context.evaluated_depsgraph_get(); top = 0.0
    for o in jay.objs:
        if o.type != "MESH": continue
        me = o.evaluated_get(dg0).to_mesh(); gi = {g_.index: g_.name.split(":")[-1] for g_ in o.vertex_groups}
        for v in me.vertices:
            vg = o.data.vertices[v.index].groups
            if not vg or not gi[max(vg, key=lambda g_: g_.weight).group].startswith("LeftHand") or "Thumb" in gi[max(vg, key=lambda g_: g_.weight).group]: continue
            q = o.matrix_world @ v.co - c
            if (q - n * q.dot(n)).length < 0.045: top = max(top, q.dot(n))    # palm pad only
        o.evaluated_get(dg0).to_mesh_clear()
    log("TABLET palm skin top %.3f" % top)
    tab = tablet_obj(); set_frame(tab, c + n * (top + 0.008) + y * 0.05, y.cross(n), n)
    tc_ = tab.matrix_world.translation; T3 = tab.matrix_world.to_3x3(); tz = (T3 @ Vector((0, 0, 1))).normalized()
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
    zibo = Rig("zibo_rigged.glb", H_ZIBO, (zx, zy, seat_z + 0.0), math.degrees(math.atan2(look.x, -look.y)), "zibo")
    zibo.lean("Spine", fwd=6 if phase == "a" else 16); zibo.lean("Spine1", fwd=4 if phase == "a" else 10)
    zibo_relaxed(zibo, 0.0 if phase == "a" else 0.25)
    # 12/10: Zibo's arm went into the backrest -> step him toward the seat front until nothing is inside the bench
    for k in range(7):
        zc = inside_count(zibo, parts, 0.004)
        if zc[0] == 0 or zibo.root.location.y - 0.02 < front_y + 0.06: break
        zibo.root.location.y -= 0.02; bpy.context.view_layer.update()
    log("BENCH zibo moved %.2f m forward" % (0.02 * k))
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


def scene_check():
    jay = Rig("jay_rigged.glb", H_KID, (-1.0, 0.0, 0), 0, "jay"); relaxed(jay); jay.ground()
    zibo = Rig("zibo_rigged.glb", H_ZIBO, (0.0, -0.2, 0), 0, "zibo"); zibo_relaxed(zibo); zibo.ground()
    nina = Rig("nina_rigged.glb", H_KID * 0.98, (1.0, 0.0, 0), 0, "nina"); relaxed(nina); nina.ground()
    no_metal()
    shoot("check_overview", (0.0, -14.0, 3.0), (0.0, 8.0, 3.2), 24, 0)
    shoot("check_lineup", (0.0, -4.2, 1.0), (0.0, 0.0, 0.78), 40, 0)
    shoot("check_ship", (-5.5, -2.5, 1.6), (-5.5, 4.5, 1.0), 35, 0)
    shoot("check_park", (SEAT_X, SEAT_Y - 7.0, 1.6), (SEAT_X, SEAT_Y, 0.8), 32, 0)


# each shot builds its own characters on top of the shared town; render one shot per blender run
shot = SHOTS[0]
if shot == "check": scene_check()
elif shot.startswith("s10"): scene_s10(shot[-1])
elif shot.startswith("s17"): scene_s17(shot[-1])
