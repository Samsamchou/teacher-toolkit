# Kenya There is / There are film - all shots (Blender on Colab only, ASCII only). Spec: rdq/RDQ-spec-kenya-there-is-are-film-20261129.md
#   A0-A3 opening | Z1-Z3 zebras | R1-R3 rhinos | L1-L3 lion | M1-M3 monkey | E1 ending (sunset)
#   x1 = the speaker + the animals, x2 = the speaker closer with a gesture, x3 = animals only (story 3 s, repeat round 4.2 s).
# Lip sync: mouth pictures (Codex, pasted back by kenya-film/face_proj.py); cues from kenya-film/make_words.py (cues.json).
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import engine as E
import animals as A
import gallop as G
import hands as H

ARGS = sys.argv[sys.argv.index("--") + 1:]
PROPS, FONTS, SHOT = ARGS[0], ARGS[1], ARGS[2][:2]
DUR = {"A0": 5.6, "A1": 3.2, "A2": 2.25, "A3": 4.75, "Z1": 4.0, "Z2": 2.25, "Z3": 4.25, "R1": 3.5, "R2": 2.5, "R3": 4.25,
       "L1": 3.0, "L2": 2.5, "L3": 4.25, "M1": 3.0, "M2": 2.5, "M3": 4.25, "E1": 10.0}
E.init(PROPS, FONTS, DUR[SHOT]); T = DUR[SHOT]
E.FSTOP = 30.0
FLOOR, ROAD_T = 0.012, 0.003
CUES = json.load(open(PROPS + "/cues.json"))
HT = {"girl": 0.0742, "boy": 0.0742, "amani": 0.0680}
GLB = {"girl": "traveler_girl", "boy": "traveler_boy", "amani": "amani_school"}
SUNSET = SHOT == "E1"
G_POINT = {"Thumb": (25, 25, 15), "Index": (0, 0, 0), "Middle": (70, 80, 50), "Ring": (75, 80, 50), "Pinky": (75, 80, 50)}
G_PT = {"girl": G_POINT, "boy": dict(G_POINT, Thumb=(0, 0, 0), Middle=(85, 90, 60), Ring=(85, 90, 60), Pinky=(85, 90, 60)),
        "amani": {"Thumb": (30, 45, 30), "Index": (0, 0, 0), "Middle": (85, 95, 70), "Ring": (88, 95, 70), "Pinky": (90, 95, 70)}}
G_HALF = {"Index": (34, 40, 24), "Middle": (36, 42, 26), "Ring": (38, 44, 28), "Pinky": (40, 46, 30)}
ease, sin = E.ease, math.sin


# ---------- world ----------
def ground():
    E.box((0, 0.1, -0.02), (3.6, 1.9, 0.04), E.wood(), "desk")
    sky = (1.0, 0.48, 0.20) if SUNSET else (0.46, 0.66, 0.90)
    E.box((0, 0.95, 0.5), (4.4, 0.02, 1.6), E.mat("sky", sky, 0.9), "sky")
    E.board((0, 0.06), (2.4, 0.80), E.felt("savanna", (0.56, 0.45, 0.20)), "yard", thick=FLOOR)
    for k in range(-15, 16):
        E.ball((k * 0.075, 0.43, FLOOR + 0.010), 0.07, E.felt("hill", (0.42, 0.46, 0.24)), "hill").scale = (1.0, 0.5, 0.55 + 0.2 * ((k * 7) % 3) / 3)
    if SHOT[0] in "AE":                                                  # Nairobi is right next to the park: towers behind the hills
        m = E.felt("city", (0.50, 0.56, 0.64)) if not SUNSET else E.felt("city", (0.34, 0.22, 0.24))
        for i, (w, h) in enumerate(((0.022, 0.10), (0.030, 0.14), (0.018, 0.08), (0.026, 0.17), (0.020, 0.12), (0.034, 0.09), (0.022, 0.15), (0.028, 0.11))):
            E.box((-0.02 + i * 0.052, 0.56, 0.02 + h / 2), (w, w, h), m, "tower", bevel=0.001)


def lights():
    E.lights(lamp=0.30)
    bpy.ops.object.light_add(type="AREA", location=(0.2, -0.30, 0.50)); s = bpy.context.object
    s.data.energy = 1.5 if not SUNSET else 1.9; s.data.color = (1.0, 0.93, 0.80) if not SUNSET else (1.0, 0.66, 0.38)
    s.data.size = 0.7; s.rotation_euler = (math.radians(30), math.radians(18), 0)
    bpy.ops.object.light_add(type="AREA", location=(0.0, 0.05, 0.75)); d = bpy.context.object
    d.data.energy = 1.0; d.data.color = (1.0, 0.95, 0.86) if not SUNSET else (1.0, 0.70, 0.45); d.data.size = 1.6


def acacia(x, y, h):
    E.cyl((x, y, FLOOR + h * 0.4), 0.0025, h * 0.8, E.felt("trunk", (0.38, 0.28, 0.20)), verts=10, name="trunk")
    for dx, dz, r in ((0, 0.85, 1.0), (0.22, 0.74, 0.55), (-0.2, 0.78, 0.5)):
        top = E.cyl((x + dx * h, y, FLOOR + h * dz), 1.0, h * 0.10, E.felt("acacia", (0.30, 0.42, 0.18)), verts=24, name="crown")
        top.scale = (h * 0.5 * r, h * 0.40 * r, 1.0)


def bush(x, y, s):
    E.ball((x, y, FLOOR + s * 0.4), s, E.felt("bush", (0.42, 0.48, 0.22)), "bush").scale = (1.0, 0.8, 0.6)


def tuft(x, y):
    for k in range(5):
        a = k * 1.26
        E.cyl((x + 0.004 * math.cos(a), y + 0.004 * sin(a), FLOOR + 0.004), 0.0008, 0.008, E.felt("tuft", (0.46, 0.50, 0.18)), verts=6, name="tuft")


def scenery(clear=None):
    for x, y, h in ((-0.62, 0.30, 0.13), (-0.30, 0.34, 0.11), (0.10, 0.36, 0.12), (0.46, 0.31, 0.14), (0.80, 0.34, 0.12), (-0.95, 0.33, 0.12)): acacia(x, y, h)
    for x, y, s in ((-0.40, 0.22, 0.012), (0.22, 0.27, 0.010), (0.55, 0.22, 0.013), (-0.05, 0.28, 0.011), (-0.75, 0.2, 0.012)): bush(x, y, s)
    for i in range(44):
        x = -1.1 + (i * 0.618 % 1.0) * 2.2; y = -0.16 + (i * 0.377 % 1.0) * 0.46
        if clear is None or not clear(x, y): tuft(x, y)


def jeep(loc, rot_z, size=0.17):
    return E.place(f"{PROPS}/kenya_jeep.glb", size, (loc[0], loc[1], FLOOR + ROAD_T), rot_z=rot_z, axis="long")


def road(y, w=0.10):
    E.box((0.0, y, FLOOR + ROAD_T / 2), (2.4, w, ROAD_T), E.felt("road", (0.62, 0.40, 0.26)), "road", bevel=0)
    E.GROUNDS.append((-1.2, 1.2, y - w / 2, y + w / 2, FLOOR + ROAD_T))


# ---------- people ----------
def local_dir(loc, face, target, z0):
    v = Vector(target) - Vector((loc[0], loc[1], z0)); a = -math.radians(face)
    return Vector((v.x * math.cos(a) - v.y * sin(a), v.x * sin(a) + v.y * math.cos(a), v.z)).normalized()


def mixd(a, b, u):
    return {k: tuple(Vector(a[k]).normalized().lerp(Vector(b[k]).normalized(), u)) for k in a}


REST = {"RightArm": (-0.34, 0.02, -1), "RightForeArm": (-0.18, -0.35, -1), "LeftArm": (0.34, 0.02, -1), "LeftForeArm": (0.18, -0.35, -1)}
SWAY = lambda t: {"RightArm": (-0.36, -0.06 + 0.05 * sin(t * 2.1), -1), "RightForeArm": (-0.10, -0.50, -0.85), "LeftArm": (0.36, -0.06 - 0.05 * sin(t * 2.1), -1), "LeftForeArm": (0.10, -0.50, -0.85)}
OPEN = {"RightArm": (-0.85, -0.30, 0.02), "RightForeArm": (-0.75, -0.40, 0.55), "LeftArm": (0.85, -0.30, 0.02), "LeftForeArm": (0.75, -0.40, 0.55)}
PRAY = {"RightArm": (-0.34, -0.62, -0.70), "RightForeArm": (0.62, -0.50, 0.42), "LeftArm": (0.34, -0.62, -0.70), "LeftForeArm": (-0.62, -0.50, 0.42)}
CUP = {"RightArm": (-0.30, -0.58, -0.76), "RightForeArm": (0.30, -0.80, 0.30), "LeftArm": (0.30, -0.58, -0.76), "LeftForeArm": (-0.30, -0.80, 0.30)}


def wave(t, side="Right"):
    s = -1 if side == "Right" else 1; o = "Left" if side == "Right" else "Right"; k = sin(t * 8.0)
    return {side + "Arm": (s * 0.80, -0.18, 0.18), side + "ForeArm": (s * (0.35 + 0.28 * k), -0.20, 1.0), o + "Arm": (-s * 0.36, -0.04, -1), o + "ForeArm": (-s * 0.10, -0.45, -0.9)}


def point_arm(d, side="Left"):
    o = "Right" if side == "Left" else "Left"; s = -1 if o == "Right" else 1
    return {side + "Arm": tuple(d), side + "ForeArm": tuple(d), o + "Arm": (s * 0.40, -0.10, -1), o + "ForeArm": (-s * 0.25, -0.75, -0.45)}


def person(who, loc, face, fn, lines=(), blinks=(), z=None, extra=None):
    """fn(t) -> (arms, twists, {side: grip}). lines = [(cue key, start s)]. Mouth pictures follow the cues; every 2 frames."""
    ch = E.Char(GLB[who], loc if z is None else (loc[0], loc[1], z), face, height=HT[who])
    for fr in E.frames():
        t = fr / E.FPS; arms, twist, grips = fn(t)
        ch.pose(t, arms, twist=twist)
        for side, g in grips.items():
            H.curl_hinge(ch, side, g)
            for n, b in ch.pb.items():
                if "Hand" in n: b.location = (0, 0, 0); b.scale = (1, 1, 1)
            H.key_hand(ch, side, fr)
    ch.finish(); mouth_rig(ch, who, lines, blinks); return ch


def mouth_rig(ch, who, lines, blinks):
    m = ch.meshes[0].data.materials[0]; nt = m.node_tree
    bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); link = bs.inputs["Base Color"].links[0]
    src = link.from_socket; base = link.from_node
    while base.type != "TEX_IMAGE": base = base.inputs[0].links[0].from_node
    vec = base.inputs["Vector"].links[0].from_socket if base.inputs["Vector"].links else None
    prev = src; fac = {}
    for v in ("half", "open", "oh", "blink"):
        im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load("%s/%s_%s.jpg" % (PROPS, who, v))
        if vec: nt.links.new(vec, im.inputs["Vector"])
        mx = nt.nodes.new("ShaderNodeMixRGB"); mx.inputs[0].default_value = 0.0
        nt.links.new(prev, mx.inputs[1]); nt.links.new(im.outputs["Color"], mx.inputs[2]); prev = mx.outputs[0]; fac[v] = mx.inputs[0]
    if who == "amani":                                                   # a little darker and less orange (teacher saw: too orange in the Tripo view)
        hs = nt.nodes.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = 0.88; hs.inputs["Value"].default_value = 0.80
        nt.links.new(prev, hs.inputs["Color"]); prev = hs.outputs[0]
    nt.links.new(prev, bs.inputs["Base Color"])
    nrm = next(n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image and "normal" in n.image.name)
    cs = nrm.image.colorspace_settings.name; nrm.image = bpy.data.images.load("%s/%s_normal.jpg" % (PROPS, who)); nrm.image.colorspace_settings.name = cs
    cnt = {}
    for fr in E.frames():
        t = fr / E.FPS + 0.02; cur = "base"
        for key, t0 in lines:
            for c, v in CUES[key]:
                if t >= t0 + c: cur = v
        if cur == "base" and any(b <= fr / E.FPS < b + 0.15 for b in blinks): cur = "blink"
        cnt[cur] = cnt.get(cur, 0) + 1
        for v, s in fac.items(): s.default_value = 1.0 if v == cur else 0.0; s.keyframe_insert("default_value", frame=fr)
    E.constant(nt); print("DESK MOUTH %s %s %s meshes %d" % (SHOT, who, cnt, len(ch.meshes)), flush=True)


def nod(t, spans, a=-4.0):
    return a * max(0.0, sin(t * 9.0)) if any(x <= t <= y for x, y in spans) else 0.0


def cam(lens, c0, a0, c1=None, a1=None, t0=0.0, t1=None, focus=None, fill=0.4):
    c, a, fo = E.camera("cam", lens, 8); bpy.data.objects["cam_faceFill"].data.energy = fill
    c1, a1, t1 = c1 or c0, a1 or a0, t1 or T
    E.key_cam(c, a, fo, lambda t: (E.vlerp(c0, c1, ease((t - t0) / (t1 - t0))), E.vlerp(a0, a1, ease((t - t0) / (t1 - t0))),
                                   Vector(focus) if focus else E.vlerp(a0, a1, ease((t - t0) / (t1 - t0)))))


# the "speaker + animals" layout (pilot): speaker front left, animals in the middle / right
SP, SPF = (-0.080, -0.195), 30
def two_shot_cam(t0=1.0, t1=2.2):
    cam(34, (-0.045, -0.322, 0.078), (-0.063, -0.195, 0.064), (0.008, -0.445, 0.098), (0.020, 0.0, 0.044), t0=t0, t1=t1, focus=(SP[0], SP[1], 0.07))


def close_cam():                                                         # x2: speaker waist up, animals soft behind
    cam(50, (-0.040, -0.350, 0.080), (-0.050, -0.15, 0.0640), (-0.030, -0.350, 0.080), (-0.050, -0.15, 0.0640), focus=(-0.06, -0.15, 0.07), fill=0.45)


SC = (-0.060, -0.150)


def speak1(who, key, at, aim, tl=0.5, beat=None, side="Left", look=True, aim_z=None):
    """first sentence: points at the animals, looks at them, then talks to the viewers."""
    e = at + CUES[key][-1][0]; z0 = FLOOR + HT[who] * 0.56

    def fn(t):
        d = local_dir(SP, SPF, aim(t), z0); d.y = min(d.y, 0.12); d.z = max(d.z, 0.10 if aim_z is None else aim_z)
        if beat and beat[0] < t < beat[1]: d.z += 0.08 * max(0.0, sin((t - beat[0]) * 7.5))
        d.normalize(); u = ease((t - tl) / 0.35)
        lk = (ease((t - tl) / 0.3) - ease((t - tl - 0.75) / 0.3)) if look else 0.0
        return mixd(REST, point_arm(d, side), u), {"Head": (0, -8 + 34 * lk, 3 + nod(t, [(at, e)])), "Spine1": (0, 4 * u, 0)}, ({side: G_PT[who]} if t > tl + 0.1 else {})
    return person(who, SP, SPF, fn, [(key, at)], [tl + 0.35, T - 0.35])


# ---------- animals ----------
def zebras(center0, t1, y, V):
    path = A.Path([(1.15, y), (-1.15, y)]); out = []
    for i in range(6):
        col, row = i % 3, i // 3; h = 0.050 * (1.0, 0.95, 0.98, 0.96, 1.0, 0.93)[i]
        z = A.Animal("kenya_zebra_walk", h, label="zebra%d" % (i + 1)); bpy.context.view_layer.update(); k = z.root.matrix_world.to_scale().x
        x = center0 + (col - 1) * 0.092 + (row - 0.5) * 0.046 + (0.004, -0.003, 0.002, -0.004, 0.003, 0.0)[i]
        G.apply(z, path, 0.0, t1, G.STRIDE * k / V, start_d=1.15 - x, side=(0.036 if row == 0 else -0.032), phase=(i * 0.618) % 1.0, E=E)
        out.append(z)
    return out


POND = (0.085, 0.035)
def rhinos():
    """Four black rhinos around a waterhole, heads down to the water; each lifts its head once, at a different time."""
    px, py = POND
    for rx, ry, z, m in ((0.120, 0.084, 0.0004, E.felt("mud", (0.36, 0.25, 0.14))),):
        o = E.cyl((px, py, FLOOR + z), 1.0, 0.0010, m, verts=48, name="mud"); o.scale = (rx, ry, 1)
    w = E.mat("water", (0.10, 0.30, 0.42), 0.06); o = E.cyl((px, py, FLOOR + 0.0010), 1.0, 0.0010, w, verts=48, name="water"); o.scale = (0.108, 0.072, 1)
    #      x off, y off, heading, height, head-up time
    R = [(-0.103, 0.006, (1, 0.02), 0.052, 2.9), (0.102, -0.004, (-1, 0.05), 0.050, 1.6), (-0.044, 0.076, (0.35, -1), 0.049, 4.4), (0.046, 0.078, (-0.32, -1), 0.047, 0.6)]
    out = []; rip = E.mat("ripple", (0.55, 0.72, 0.80), 0.2)
    for i, (dx, dy, hd, h, up) in enumerate(R):
        r = A.Animal("kenya_rhino_walk", h, fwd_fix=None, label="rhino%d" % (i + 1), clip_speed_h=0.44)
        r.cycle("walk"); hv = Vector((hd[0], hd[1], 0)).normalized()
        r.ch.at(0, loc=(px + dx, py + dy), face_deg=A.heading_deg((hv.x, hv.y)) + r.facing_fix())
        root = r.root; z = root.rotation_euler.z; pt = math.radians(-6.5)      # front feet in the shallow water: the whole body leans down to drink
        root.rotation_euler = (0, pt, z); root.keyframe_insert("rotation_euler", frame=0)
        root.location.z += 0.034 * math.sin(pt) * (h / 0.05); root.keyframe_insert("location", frame=0)
        print("DESK RHINO %d fwd_local %s" % (i + 1, [round(v, 2) for v in r.fwd_local]), flush=True)
        # small steps between the poses would slide: they stand still; only the head/neck moves
        r.graze(-1.5, up, down_deg=80.0); r.graze(up + 0.35, T + 1.5, down_deg=80.0)
        for tr in r.arm.animation_data.nla_tracks: tr.mute = False
        r.finish(); out.append(r)
        E.sc.frame_set(E.f(max(0.0, up - 1.0))); bpy.context.view_layer.update()
        heads = sorted([b.name for b in r.arm.data.bones if "Head_" in b.name], key=str); tip = r.arm.matrix_world @ r.arm.pose.bones[heads[-1]].tail
        mz = Vector((tip.x, tip.y, 0)) + hv * 0.010
        print("DESK RHINO %d head bone tip %.4f %.4f %.4f muzzle guess %.4f %.4f" % (i + 1, tip.x, tip.y, tip.z, mz.x, mz.y), flush=True)
        for k in range(2):                                               # ripple rings where it drinks
            bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.035, major_segments=40, minor_segments=6, location=(mz.x, mz.y, FLOOR + 0.0016))
            q = bpy.context.object; q.data.materials.append(rip); q.name = "ripple"
            for fr in E.frames():
                t = fr / E.FPS; ph = ((t + k * 0.6 + i * 0.3) / 1.2) % 1.0; on = not (up < t < up + 0.8); s = (0.004 + 0.014 * ph) if on and ph < 0.92 else 0.0001
                q.scale = (s, s, s * 0.35); q.keyframe_insert("scale", frame=fr)
            E.constant(q)
    return out


LION = (0.085, 0.02) if SHOT != "L2" else (0.047, 0.135)
def lion():
    acacia(LION[0] + 0.045, LION[1] + 0.055, 0.15)
    r = E.place(f"{PROPS}/kf_lion_sleep.glb", 0.115, (LION[0], LION[1], FLOOR), rot_z=math.radians(-14), axis="long")
    s0 = r.scale.x
    for fr in E.frames():                                                # slow breathing
        b = sin(2 * math.pi * fr / E.FPS / 3.2); r.scale = (s0, s0 * (1 + 0.014 * b), s0 * (1 + 0.022 * b)); r.keyframe_insert("scale", frame=fr)
    E.constant(r); return r


TREE = (0.085, 0.03) if SHOT != "M2" else (0.040, 0.03)
BZ = 0.082 if SHOT != "M2" else 0.034
def monkey():
    """One baboon on a branch, banana in its hand; the forearm lifts it to the mouth (6 replacement models, kf_deform.py)."""
    bark = E.felt("trunk", (0.38, 0.28, 0.20)); tx, ty = TREE[0] + 0.062, TREE[1]
    E.cyl((tx, ty, FLOOR + 0.085), 0.0065, 0.17, bark, verts=14, name="trunk")
    for dx, dz, rr in ((0, 0.178, 1.0), (0.05, 0.160, 0.6), (-0.06, 0.168, 0.55)):
        c = E.cyl((tx + dx, ty + 0.015, FLOOR + dz), 1.0, 0.013, E.felt("acacia", (0.30, 0.42, 0.18)), verts=24, name="crown"); c.scale = (0.085 * rr, 0.06 * rr, 1)
    E.cyl((tx - 0.052, ty, FLOOR + BZ), 0.0046, 0.115, bark, rot=(0, math.radians(90), 0), verts=12, name="branch")
    HB = 0.078; px = TREE[0] + 0.004; roots = []
    for k in range(6):
        r = E.place(f"{PROPS}/kf_baboon_{k}.glb", HB, (px, ty - 0.004, FLOOR + BZ + 0.0046 - 0.34 * HB), rot_z=math.radians(-12)); roots.append(r)
    bpy.context.view_layer.update()
    meshes = [[o for o in [r] + list(r.children_recursive) if o.type == "MESH"] for r in roots]
    # hand centre per step in the model (gltf x, y, z -> blender x, -z, y); printed by kf_deform.py
    HAND = [(-0.145, 0.559, 0.142), (-0.153, 0.604, 0.122), (-0.150, 0.649, 0.102), (-0.138, 0.692, 0.082), (-0.117, 0.732, 0.062), (-0.088, 0.766, 0.042)]
    HW = [meshes[k][0].matrix_world @ Vector((x - 0.02, -z, y)) for k, (x, y, z) in enumerate(HAND)]
    MOUTH = meshes[5][0].matrix_world @ Vector((-0.172, -0.030, 0.822)); sc_ = HB
    ban = E.empty("banana"); yel = E.mat("bananaY", (0.95, 0.72, 0.08), 0.5); brn = E.mat("bananaB", (0.25, 0.16, 0.06), 0.6)
    parts = []; R0 = 0.11 * sc_                                          # an arc of balls, curved, about 0.2 of the model height long
    for i in range(13):
        a = math.radians(-52 + i * 104 / 12); q = E.ball((R0 * sin(a), 0, R0 * (1 - math.cos(a)) * 0.9), sc_ * (0.028 - 0.018 * abs(i - 6) / 6.0), yel if 0 < i < 12 else brn, "ban%d" % i); q.parent = ban; parts.append(q)
    def step(t):
        p = (t + 0.1) % 1.75
        if p < 0.25: return 2 + int(p / 0.25 * 3)
        if p < 0.85: return 5
        if p < 1.10: return 5 - int((p - 0.85) / 0.25 * 3)
        return 2
    for fr in E.frames():
        t = fr / E.FPS; k = max(2, min(5, step(t)))
        for i, ms in enumerate(meshes):
            for o in ms: o.hide_render = i != k; o.keyframe_insert("hide_render", frame=fr)
        d = (MOUTH - HW[5]).normalized(); ban.location = HW[k] + (MOUTH - d * 0.078 * sc_ - HW[5])
        ban.rotation_mode = "QUATERNION"; ban.rotation_quaternion = Vector((1, 0, 0)).rotation_difference(d if k >= 4 else (d * 0.5 + Vector((-0.5, 0, 0.4))).normalized())
        for q in (ban,): q.keyframe_insert("location", frame=fr); q.keyframe_insert("rotation_quaternion", frame=fr)
        chew = 0.0006 * max(0.0, sin(t * 11)) if k == 2 else 0.0         # chewing: the whole head cannot move alone, a tiny bob
        for r in roots: r.location.z = FLOOR + BZ + 0.0046 - 0.34 * HB + chew; r.keyframe_insert("location", frame=fr)
    for i, ms in enumerate(meshes):
        for o in ms: E.constant(o)
    E.constant(ban)
    for r in roots: E.constant(r)
    print("DESK MONKEY hand at mouth step %.4f %.4f %.4f mouth %.4f %.4f %.4f" % (*HW[5], *MOUTH), flush=True)


# ---------- shots ----------
ground(); lights()
zs = []
if SHOT[0] == "A":
    road(0.10, 0.16); scenery(lambda x, y: -0.05 < y < 0.2); jeep((0.10, 0.085), math.radians(62))
    for x in (-0.185, -0.085): E.cyl((x, 0.02, FLOOR + 0.030), 0.003, 0.060, E.felt("post", (0.36, 0.24, 0.14)), verts=10, name="post")
    E.box((-0.135, 0.018, FLOOR + 0.062), (0.145, 0.006, 0.036), E.felt("signwood", (0.50, 0.32, 0.17)), "sign", bevel=0.002)
    for s, z in (("Nairobi", 0.0705), ("National Park", 0.0545)):
        tx = E.text_obj(s, 0.0145 if s == "Nairobi" else 0.0125, E.mat("signInk", (0.95, 0.90, 0.75), 0.6)); tx.location = (-0.135, 0.0145, FLOOR + z); tx.rotation_euler = (math.radians(90), 0, 0)
    listen = lambda yaw: (lambda t: (SWAY(t), {"Head": (0, yaw, 2)}, {}))
    if SHOT == "A0":
        k, at = "S0_0_amani", 0.5

        def amani(t):
            w = ease((t - 0.25) / 0.3) * (1 - ease((t - 2.0) / 0.3)); o = ease((t - 2.15) / 0.35) * (1 - ease((t - 5.0) / 0.4))
            arms = mixd(mixd(REST, wave(t), w), OPEN, 0.85 * o)
            return arms, {"Head": (2 * sin(t * 2.0), 0, 2 + nod(t, [(0.6, 1.4), (2.2, 5.0)], -3.5))}, {}
        person("amani", (-0.030, -0.105), 4, amani, [(k, at)], [1.75, 5.25])
        person("girl", (0.062, -0.070), -22, listen(-14), (), [2.6, 4.4]); person("boy", (0.128, -0.055), -30, listen(-12), (), [1.2, 3.8])
        cam(36, (-0.028, -0.300, 0.078), (-0.032, -0.10, 0.058), (0.0, -0.385, 0.095), (0.000, -0.02, 0.055), t0=1.4, t1=3.2)
    elif SHOT in ("A1", "A2"):
        k, at = ("S0_1_girl", 0.3) if SHOT == "A1" else ("S0_2_boy", 0.3)

        def girl(t):
            if SHOT == "A2": return SWAY(t), {"Head": (0, 22, 3)}, {}
            u = ease((t - 0.15) / 0.3) * (1 - ease((t - 2.8) / 0.3)); s = 1 if t > 1.2 else 0.75
            return mixd(REST, OPEN, u * s), {"Head": (3 * sin(t * 2.2), 4 + 10 * sin(t * 1.6), 4 + nod(t, [(0.3, 2.9)])), "Spine1": (0, 3 * sin(t * 1.6), 0)}, {}

        def boy(t):
            if SHOT == "A1": return SWAY(t), {"Head": (0, -16 if t > 0.8 else 6, 3)}, {}
            u = ease((t - 0.1) / 0.3); d = (0.80, 0.08, 0.14 + 0.07 * max(0.0, sin((t - 0.4) * 7)))
            return mixd(REST, point_arm(d, "Left"), u), {"Head": (0, -4 + 8 * u, 3 + nod(t, [(0.3, 1.7)]))}, ({"Left": G_PT["boy"]} if t > 0.25 else {})
        person("girl", (-0.032, -0.115), 8, girl, [(k, at)] if SHOT == "A1" else (), [0.1, 2.95] if SHOT == "A1" else [1.0])
        person("boy", (0.040, -0.110), -4, boy, [(k, at)] if SHOT == "A2" else (), [1.9] if SHOT == "A1" else [0.05, 1.95])
        x = -0.010 if SHOT == "A1" else 0.022
        cam(44, (x, -0.330, 0.082), (x * 0.9, -0.10, 0.0590), (x, -0.315, 0.082), (x * 0.9, -0.10, 0.0600))
    else:
        k, at = "S0_3_amani", 0.35

        def amani(t):
            sw = sin((t - 0.4) * 1.9); u = ease((t - 0.2) / 0.3) * (1 - ease((t - 2.3) / 0.25)); c = ease((t - 2.45) / 0.3) * (1 - ease((t - 4.4) / 0.25))
            d = Vector((0.75, -0.45 + 0.30 * sw, 0.16)).normalized()
            cnt = {"RightArm": (-0.45, -0.45, -0.72), "RightForeArm": (-0.42, -0.35, 0.92 + 0.22 * max(0, sin(t * 8))), "LeftArm": (0.36, -0.05, -1), "LeftForeArm": (0.10, -0.45, -0.9)}
            g = {"Left": G_PT["amani"]} if 0.3 < t < 2.3 else ({"Right": G_PT["amani"]} if 2.5 < t < 4.5 else {})
            return mixd(mixd(REST, point_arm(d, "Left"), u), cnt, c), {"Head": (0, 14 * u * sw, 2 + nod(t, [(0.4, 1.8), (2.6, 4.3)], -3.5))}, g
        person("amani", (-0.045, -0.125), 6, amani, [(k, at)], [0.1, 2.15, 4.55])
        person("girl", (0.026, -0.070), -18, listen(-12), (), [1.4, 3.6]); person("boy", (0.080, -0.055), -24, listen(-12), (), [0.8, 3.0])
        cam(40, (-0.030, -0.330, 0.080), (-0.028, -0.12, 0.058), (-0.020, -0.320, 0.080), (-0.020, -0.12, 0.058))

elif SHOT == "Z1":
    scenery(lambda x, y: -0.04 < y < 0.16); V = 0.112; zs = zebras(0.458, T, 0.05, V)
    speak1("girl", "S1_0_girl", 0.60, lambda t: (max(0.0, min(0.30, 0.458 - V * t)), 0.05, FLOOR + 0.03), beat=(2.6, 3.7)); two_shot_cam()
elif SHOT == "Z2":
    scenery(lambda x, y: 0.02 < y < 0.18); zs = zebras(0.16, T, 0.10, 0.125)

    def girl(t):
        k = sin(2 * math.pi * t / 0.667); run = ease((t - 0.15) / 0.25) * (1 - ease((t - 1.8) / 0.3)); r = {}
        for side, s, q in (("Right", -1, k), ("Left", 1, -k)):
            r[side + "Arm"] = (s * 0.38, -0.55 * q + 0.10, -0.85); r[side + "ForeArm"] = (s * -0.02, -0.95, 0.10 + 0.35 * q)
        return mixd(REST, r, run), {"Head": (3 * k * run, -6, 2), "Spine1": (0, 5 * k * run, 0)}, ({"Left": G_HALF, "Right": G_HALF} if run > 0.5 else {})
    person("girl", SC, 14, girl, [("S1_1_girl", 0.35)], [0.05, 1.85]); close_cam()
elif SHOT == "Z3":
    scenery(lambda x, y: 0.02 < y < 0.18); V = 0.125; zs = zebras(0.26, T, 0.10, V)
    c, a, fo = E.camera("cam", 35, 8)
    def track(t):
        al = Vector((0.26 - V * t - 0.008, 0.10, FLOOR + 0.024)); return al + Vector((-0.06 + 0.025 * t, -0.34, 0.085)), al, al
    E.key_cam(c, a, fo, track)

elif SHOT[0] == "R":
    scenery(lambda x, y: -0.14 < y < 0.20 and -0.15 < x < 0.30); rhinos()
    if SHOT == "R1":
        speak1("boy", "S2_0_boy", 0.60, lambda t: (POND[0], POND[1], FLOOR + 0.035), beat=(1.2, 2.6)); two_shot_cam(0.8, 1.9)
    elif SHOT == "R2":
        def boy(t):
            u = ease((t - 0.2) / 0.35) * (1 - ease((t - 2.1) / 0.3)); k = 0.25 * max(0, sin(t * 4.5)); c = dict(CUP)
            c["RightForeArm"] = (0.30, -0.80, 0.30 + k); c["LeftForeArm"] = (-0.30, -0.80, 0.30 + k)
            return mixd(REST, c, u), {"Head": (0, -6, 2 - 8 * k * u + nod(t, [(0.4, 1.8)], -3))}, ({"Left": G_HALF, "Right": G_HALF} if u > 0.5 else {})
        person("boy", SC, 14, boy, [("S2_1_boy", 0.35)], [0.05, 2.05]); close_cam()
    else:
        aim = Vector((POND[0], POND[1] + 0.015, FLOOR + 0.020)); cam(34, aim + Vector((-0.02, -0.315, 0.092)), aim, aim + Vector((0.02, -0.295, 0.086)), aim)
elif SHOT[0] == "L":
    scenery(lambda x, y: -0.14 < y < 0.16 and -0.12 < x < 0.26); lion()
    if SHOT == "L1":
        speak1("amani", "S3_0_amani", 0.75, lambda t: (LION[0], LION[1], FLOOR + 0.02), beat=(1.2, 2.4), aim_z=-0.02); two_shot_cam(0.7, 1.7)
    elif SHOT == "L2":
        def amani(t):
            u = ease((t - 0.15) / 0.35) * (1 - ease((t - 2.15) / 0.3))
            return mixd(REST, PRAY, u), {"Head": (16 * u, -4, -2 * u + nod(t, [(0.4, 1.6)], -2))}, {}
        person("amani", SC, 14, amani, [("S3_1_amani", 0.35)], [0.0, 1.72, 1.84, 1.96, 2.08, 2.2]); close_cam()
    else:
        aim = Vector((LION[0] + 0.005, LION[1], FLOOR + 0.018)); cam(45, aim + Vector((0.03, -0.27, 0.075)), aim, aim + Vector((0.01, -0.225, 0.062)), aim)
elif SHOT[0] == "M":
    scenery(lambda x, y: -0.14 < y < 0.16 and -0.12 < x < 0.26); monkey()
    if SHOT == "M1":
        speak1("amani", "S4_0_amani", 0.75, lambda t: (TREE[0], TREE[1], FLOOR + 0.115), beat=(1.2, 2.3), aim_z=0.42)
        cam(34, (-0.045, -0.322, 0.078), (-0.063, -0.195, 0.064), (0.008, -0.445, 0.105), (0.020, 0.0, 0.070), t0=0.7, t1=1.7, focus=(SP[0], SP[1], 0.07))
    elif SHOT == "M2":
        def amani(t):
            u = ease((t - 0.2) / 0.3) * (1 - ease((t - 2.15) / 0.3)); k = 0.5 + 0.5 * sin(t * 5.0)
            r = {"RightArm": (-0.42, -0.52, -0.74), "RightForeArm": (0.10, -0.72, 0.38 + 0.22 * k), "LeftArm": (0.36, -0.10, -1), "LeftForeArm": (0.0, -0.55, -0.8)}
            return mixd(REST, r, u), {"Head": (0, -4, 2 - 3 * k * u)}, ({"Right": G_HALF} if u > 0.4 else {})
        person("amani", SC, 14, amani, [("S4_1_amani", 0.35)], [0.05, 2.15]); close_cam()
    else:
        aim = Vector((TREE[0] + 0.012, TREE[1], FLOOR + BZ + 0.028)); cam(48, aim + Vector((-0.02, -0.30, 0.012)), aim, aim + Vector((0.0, -0.255, 0.010)), aim)
else:                                                                    # E1: sunset, goodbye
    road(0.10, 0.16); scenery(lambda x, y: -0.12 < y < 0.2); jeep((0.02, 0.085), math.radians(90))
    E.ball((-0.22, 0.93, 0.20), 0.085, E.emission("sun", (1.0, 0.42, 0.06), 1.1), "sun")
    LN = {"girl": [("S6_0_girl", 0.5)], "boy": [("S6_1_boy", 2.1)], "amani": [("S6_2_amani", 6.8)]}

    def act(who, yaw0, on, off, ph, side):
        def fn(t):
            o = ease((t - 0.35) / 0.3) * (1 - ease((t - 1.8) / 0.3)) if who == "girl" else 0.0
            u = ease((t - on) / 0.3) * (1 - ease((t - off) / 0.3)); s = [(a, a + CUES[k][-1][0]) for k, a in LN[who]]
            turn = 0.0 if any(a <= t <= b for a, b in s) else yaw0
            return mixd(mixd(SWAY(t), OPEN, 0.8 * o), wave(t + ph, side), u), {"Head": (2 * sin(t * 2 + ph), turn, 2 + nod(t, s, -3.5))}, {}
        return fn
    person("girl", (-0.072, -0.105), 12, act("girl", 10, 2.6, 9.7, 0.0, "Right"), LN["girl"], [1.9, 4.4, 8.2])
    person("boy", (0.072, -0.105), -12, act("boy", -10, 2.1, 9.7, 0.5, "Left"), LN["boy"], [0.8, 6.6, 9.0])
    person("amani", (0.0, -0.118), 0, act("amani", 0, 6.6, 9.7, 0.2, "Right"), LN["amani"], [1.2, 3.6, 5.8, 9.3])
    cam(40, (0.0, -0.355, 0.084), (0.0, -0.10, 0.0590), (0.0, -0.40, 0.100), (0.0, -0.06, 0.064), t0=5.5, t1=9.5)

if zs:
    from bpy_extras.object_utils import world_to_camera_view as w2c
    for t in [x * 0.5 for x in range(int(T * 2) + 1)]:
        E.sc.frame_set(E.f(t)); bpy.context.view_layer.update(); n = 0
        for z in zs:
            p = w2c(E.sc, E.sc.camera, z.root.matrix_world.translation + Vector((0, 0, 0.02))); n += int(0.04 < p.x < 0.96 and 0.02 < p.y < 0.98)
        print("DESK VIS %s t %.1f zebras in the picture %d" % (SHOT, t, n), flush=True)
E.sc.frame_set(0)
E.run(ARGS[3:])
