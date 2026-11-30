# Kenya There is / There are film (11/29 spec) - zebra pilot. Blender on Colab only. ASCII only.
#   KZ1 (4.3 s) the girl traveller points: "Look! There are six zebras." Six zebras gallop in from the right.
#   KZ2 (2.2 s) closer on her: "They're running." (she swings her arms like a runner), the herd passes behind her.
#   KZ3 (3.0 s) the camera runs along with the six zebras (count them).
# Lip sync: mouth pictures (Codex, pasted back into the base colour by kenya-film/face_proj.py) switched every 2 frames.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import engine as E
import animals as A
import gallop as G
import hands as H

ARGS = sys.argv[sys.argv.index("--") + 1:]
PROPS, FONTS, SHOT = ARGS[0], ARGS[1], ARGS[2]
DUR = {"KZ1": 4.1, "KZ2": 2.2, "KZ3": 3.0}
CAMSUB = SHOT[3:]; SHOT = SHOT[:3]
E.init(PROPS, FONTS, DUR[SHOT]); T = DUR[SHOT]
E.FSTOP = 30.0
FLOOR, ZEBRA_H, GIRL = 0.012, 0.050, 0.0742
V = 0.125                                                             # herd speed (m/s)
LINE = {"KZ1": 0.60, "KZ2": 0.35}                                     # where the mp3 starts in the shot
# mouth cues: seconds from the start of the mp3 (edge-tts word boundaries of the same voice), then the picture
CUE = {"KZ1": [(0.10, "half"), (0.18, "oh"), (0.42, "half"), (0.56, "base"),
               (1.67, "half"), (1.78, "open"), (1.90, "open"), (2.03, "half"), (2.30, "base"), (2.39, "half"), (2.50, "open"), (2.60, "half"),
               (2.67, "base"), (2.75, "half"), (2.84, "open"), (3.00, "half"), (3.14, "base")],
       "KZ2": [(0.10, "half"), (0.18, "open"), (0.30, "half"), (0.39, "oh"), (0.48, "open"), (0.60, "half"), (0.66, "base"), (0.74, "half"), (0.95, "base")]}
BLINK = {"KZ1": [1.45, 3.9], "KZ2": [0.05, 1.75]}
G_POINT = {"Thumb": (25, 25, 15), "Index": (0, 0, 0), "Middle": (70, 80, 50), "Ring": (75, 80, 50), "Pinky": (75, 80, 50)}
G_FIST = {"Thumb": (20, 25, 15), "Index": (62, 70, 40), "Middle": (64, 72, 42), "Ring": (66, 72, 42), "Pinky": (66, 72, 42)}


def ground():
    E.box((0, 0.1, -0.02), (3.6, 1.9, 0.04), E.wood(), "desk")
    E.box((0, 0.95, 0.5), (4.4, 0.02, 1.6), E.mat("sky", (0.46, 0.66, 0.90), 0.9), "sky")
    E.board((0, 0.06), (2.4, 0.80), E.felt("savanna", (0.56, 0.45, 0.20)), "yard", thick=FLOOR)
    for k in range(-15, 16):
        E.ball((k * 0.075, 0.43, FLOOR + 0.010), 0.07, E.felt("hill", (0.42, 0.46, 0.24)), "hill").scale = (1.0, 0.5, 0.55 + 0.2 * ((k * 7) % 3) / 3)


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
        E.cyl((x + 0.004 * math.cos(a), y + 0.004 * math.sin(a), FLOOR + 0.004), 0.0008, 0.008, E.felt("tuft", (0.46, 0.50, 0.18)), verts=6, name="tuft")


def herd(center0, t1, y=0.10):
    """Six zebras, two rows of three, running towards -x. center0 = herd centre x at t 0."""
    path = A.Path([(1.15, y), (-1.15, y)]); out = []
    for i in range(6):
        col, row = i % 3, i // 3
        h = ZEBRA_H * (1.0, 0.95, 0.98, 0.96, 1.0, 0.93)[i]
        z = A.Animal("kenya_zebra_walk", h, label="zebra%d" % (i + 1))
        bpy.context.view_layer.update()                                 # check 1: without it the scale read 1.0 and the herd stood still
        k = z.root.matrix_world.to_scale().x
        x = center0 + (col - 1) * 0.092 + (row - 0.5) * 0.046 + (0.004, -0.003, 0.002, -0.004, 0.003, 0.0)[i]
        G.apply(z, path, 0.0, t1, G.STRIDE * k / V, start_d=1.15 - x, side=0.0 + (0.036 if row == 0 else -0.032),
                phase=(i * 0.618) % 1.0, E=E)
        out.append(z)
    return out


# ---------- lip sync ----------
def mouth_rig(ch, name, shot):
    """base -> mix(half) -> mix(open) -> mix(oh) -> mix(blink): one image node each, factors switched with CONSTANT keys."""
    m = ch.meshes[0].data.materials[0]; nt = m.node_tree
    bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); link = bs.inputs["Base Color"].links[0]
    src = link.from_socket; base = link.from_node
    while base.type != "TEX_IMAGE": base = base.inputs[0].links[0].from_node
    vec = base.inputs["Vector"].links[0].from_socket if base.inputs["Vector"].links else None
    prev = src; fac = {}
    for v in ("half", "open", "oh", "blink"):
        im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load("%s/%s_%s.jpg" % (PROPS, name, v))
        if vec: nt.links.new(vec, im.inputs["Vector"])
        mx = nt.nodes.new("ShaderNodeMixRGB"); mx.inputs[0].default_value = 0.0
        nt.links.new(prev, mx.inputs[1]); nt.links.new(im.outputs["Color"], mx.inputs[2]); prev = mx.outputs[0]; fac[v] = mx.inputs[0]
    nt.links.new(prev, bs.inputs["Base Color"])
    nrm = next(n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image and "normal" in n.image.name)     # engraved eyes / smile line showed through
    cs = nrm.image.colorspace_settings.name; nrm.image = bpy.data.images.load("%s/%s_normal.jpg" % (PROPS, name)); nrm.image.colorspace_settings.name = cs
    count = {}
    for fr in E.frames():
        t = fr / E.FPS - LINE[shot] + 0.02; cur = "base"
        for c, v in CUE[shot]:
            if t >= c: cur = v
        if any(b <= fr / E.FPS < b + 0.15 for b in BLINK[shot]): cur = "blink" if cur == "base" else cur
        count[cur] = count.get(cur, 0) + 1
        for v, s in fac.items():
            s.default_value = 1.0 if v == cur else 0.0; s.keyframe_insert("default_value", frame=fr)
    E.constant(nt)
    print("DESK MOUTH %s base_image %s frames %s" % (shot, base.image.name, count), flush=True)


def local_dir(loc, face, target, z0):
    v = Vector(target) - Vector((loc[0], loc[1], z0)); a = -math.radians(face)
    return Vector((v.x * math.cos(a) - v.y * math.sin(a), v.x * math.sin(a) + v.y * math.cos(a), v.z)).normalized()


def reset_hand_loc(ch):
    for n, b in ch.pb.items():
        if "Hand" in n: b.location = (0, 0, 0); b.scale = (1, 1, 1)


def girl_take(loc, face, fn):
    ch = E.Char("traveler_girl", loc, face, height=GIRL)
    for fr in E.frames():
        t = fr / E.FPS; arms, twist, grips = fn(t)
        ch.pose(t, arms, twist=twist)
        for side, g in grips.items():
            H.curl_hinge(ch, side, g); reset_hand_loc(ch); H.key_hand(ch, side, fr)
    ch.finish(); mouth_rig(ch, "girl", SHOT); return ch


def mixd(a, b, u):
    return {k: tuple(Vector(a[k]).normalized().lerp(Vector(b[k]).normalized(), u)) for k in a}


REST = {"RightArm": (-0.34, 0.02, -1), "RightForeArm": (-0.18, -0.35, -1), "LeftArm": (0.34, 0.02, -1), "LeftForeArm": (0.18, -0.35, -1)}

ground()
E.lights(lamp=0.30)
bpy.ops.object.light_add(type="AREA", location=(0.2, -0.30, 0.50)); sun = bpy.context.object
sun.data.energy = 1.5; sun.data.color = (1.0, 0.93, 0.80); sun.data.size = 0.7; sun.rotation_euler = (math.radians(30), math.radians(18), 0)
bpy.ops.object.light_add(type="AREA", location=(0.0, 0.05, 0.75)); dl = bpy.context.object      # wide daylight for the long board
dl.data.energy = 1.0; dl.data.color = (1.0, 0.95, 0.86); dl.data.size = 1.6
for x, y, h in ((-0.62, 0.30, 0.13), (-0.30, 0.34, 0.11), (0.10, 0.36, 0.12), (0.46, 0.31, 0.14), (0.80, 0.34, 0.12), (-0.95, 0.33, 0.12)): acacia(x, y, h)
for x, y, s in ((-0.40, 0.22, 0.012), (0.22, 0.25, 0.010), (0.55, 0.22, 0.013), (-0.05, 0.27, 0.011), (-0.75, 0.2, 0.012)): bush(x, y, s)
for i in range(40):
    x = -1.1 + (i * 0.618 % 1.0) * 2.2; y = -0.16 + (i * 0.377 % 1.0) * 0.46
    if not -0.02 < y < 0.15: tuft(x, y)

if SHOT == "KZ1":
    zs = herd(0.47, T, 0.04)
    LOC, FACE = (-0.095, -0.170), 30
    shoulder = FLOOR + GIRL * 0.56

    def girl(t):
        cx = max(-0.10, 0.47 - V * t)
        d = local_dir(LOC, FACE, (min(cx, 0.30), 0.04, FLOOR + 0.03), shoulder); d.y = min(d.y, 0.12); d.z = max(d.z, 0.10); d.normalize()
        beat = 0.07 * max(0.0, math.sin((t - 2.6) * 7.0)) if 2.6 < t < 3.8 else 0.0       # the pointing arm bounces on "six zebras"
        d = Vector((d.x, d.y, d.z + beat)).normalized()
        point = {"LeftArm": tuple(d), "LeftForeArm": tuple(d), "RightArm": (-0.40, -0.10, -1), "RightForeArm": (0.25, -0.75, -0.45)}
        u = E.ease((t - 0.35) / 0.35)
        arms = mixd(REST, point, u)
        look = E.ease((t - 1.15) / 0.3) - E.ease((t - 2.0) / 0.3)                          # looks at the zebras between the sentences
        nod = -4 * max(0.0, math.sin((t - 0.6) * 9.0)) if 0.6 < t < 1.1 or 2.2 < t < 3.8 else 0.0
        return arms, {"Head": (0, -10 + 38 * look, 3 + nod), "Spine1": (0, 4 * u, 0)}, ({"Left": G_POINT} if t > 0.45 else {})
    girl_take(LOC, FACE, girl)
    c0, a0 = Vector((-0.060, -0.300, 0.078)), Vector((-0.078, -0.17, 0.064))
    c1, a1 = Vector((0.008, -0.450, 0.100)), Vector((0.016, 0.0, 0.043))
    c, a, fo = E.camera("cam", 34, 8)
    bpy.data.objects['cam_faceFill'].data.energy = 0.35                # close camera: 1.6 W would burn the face
    E.key_cam(c, a, fo, lambda t: (E.vlerp(c0, c1, E.ease((t - 1.0) / 1.2)), E.vlerp(a0, a1, E.ease((t - 1.0) / 1.2)), Vector((LOC[0], LOC[1], 0.07))))

elif SHOT == "KZ2":
    zs = herd(0.16, T)
    LOC, FACE = (-0.060, -0.150), 14

    def girl(t):
        k = math.sin(2 * math.pi * t / 0.667)                                              # runner's arms: bent elbows, opposite swing
        run = E.ease((t - 0.15) / 0.25) * (1 - E.ease((t - 1.75) / 0.3))
        r = {}
        for side, s, q in (("Right", -1, k), ("Left", 1, -k)):
            r[side + "Arm"] = (s * 0.38, -0.55 * q + 0.10, -0.85)
            r[side + "ForeArm"] = (s * -0.02, -0.95, 0.10 + 0.35 * q)
        arms = mixd(REST, r, run)
        return arms, {"Head": (3 * k * run, -6, 2), "Spine1": (0, 5 * k * run, 0)}, ({"Left": G_FIST, "Right": G_FIST} if run > 0.5 else {})
    girl_take(LOC, FACE, girl)
    c0, a0 = Vector((-0.040, -0.360, 0.082)), Vector((-0.050, -0.15, 0.0635))
    c, a, fo = E.camera("cam", 55, 8)
    bpy.data.objects['cam_faceFill'].data.energy = 0.45
    E.key_cam(c, a, fo, lambda t: (c0 + Vector((0.006 * t, 0, 0)), a0, Vector((LOC[0], LOC[1], 0.07))))

else:
    zs = herd(0.20, T)
    c, a, fo = E.camera("cam", 35, 8)

    def track(t):
        x = 0.20 - V * t
        al = Vector((x - 0.008, 0.10, FLOOR + 0.024))
        return al + Vector((-0.06 + 0.03 * t, -0.34, 0.085)), al, al
    E.key_cam(c, a, fo, track)

for z in zs[:2]:                                                        # planted hoofs must not slide: the report uses the hoof bones
    z.feet = [n for n in (b.name for b in z.arm.data.bones) if n.split(":")[-1] in {q[-1] for q in G.LEGS.values()}]
A.report(zs[:2], 0.5, min(T, 2.0))
from bpy_extras.object_utils import world_to_camera_view as w2c
for t in [x * 0.5 for x in range(int(T * 2) + 1)]:
    E.sc.frame_set(E.f(t)); bpy.context.view_layer.update(); n = 0
    for z in zs:
        p = w2c(E.sc, E.sc.camera, z.root.matrix_world.translation + Vector((0, 0, 0.02))); n += int(0.04 < p.x < 0.96 and 0.02 < p.y < 0.98)
    print("DESK VIS %s t %.1f zebras in the picture %d" % (SHOT, t, n), flush=True)
E.sc.frame_set(0)
E.run(ARGS[3:])
