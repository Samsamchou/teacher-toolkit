# There is / There are grammar film (HWG5 U04) - Blender on Colab only, ASCII only.
# Spec: rdq/RDQ-spec-hwg5-u04-there-is-are-grammar-film-20261202.md ; lines: grammar-film/script.json ; cues: grammar-film/make_words.py
#   K1 (S2 pilot, 5.5 s) "Look! There are five koalas." Ken + friend stand under two pale eucalyptus trees in the day;
#      2 koalas climb one trunk, 3 the other (stop-motion A/B swaps like australia_safari AU1); Ken looks up and points up
#      with his far (left) arm, the camera tilts up to show all five; the last 1 s everything holds still.
#   K2 (still for the "are" grammar board): the same trees and koalas, no people, koalas at their end positions.
# Ken = grammar-film/models/ken_felt.glb (raw mesh faces +x, but after the glTF import he already faces -Y: no extra turn; check 1 12/03).
# Friend = world-routines traveler_boy (mouth pictures = kenya-film boy_*.jpg, uploaded as friend_*).
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector, Matrix, Quaternion
import engine as E
import hands as H

ARGS = sys.argv[sys.argv.index("--") + 1:]
PROPS, FONTS, SHOT = ARGS[0], ARGS[1], ARGS[2][:2]
DUR = {"K1": 5.5, "K2": 5.5, "O1": 7.0, "B1": 7.0, "L1": 5.5, "L2": 5.5, "E1": 4.5}
E.init(PROPS, FONTS, DUR[SHOT]); T = DUR[SHOT]
E.FSTOP = 30.0
FLOOR, HOLD = 0.012, 1.0
CUES = json.load(open(PROPS + "/cues.json"))
HT = {"ken": 0.0742, "friend": 0.0742}
GLB = {"ken": "ken_felt", "friend": "traveler_boy"}
G_PT = {"Thumb": (0, 0, 0), "Index": (0, 0, 0), "Middle": (85, 90, 60), "Ring": (85, 90, 60), "Pinky": (85, 90, 60)}
ease, sin = E.ease, math.sin
# koalas: real koala about half a 10-year-old's height -> smaller than in AU1 (0.064 there, next to no people)
KA, KB = 0.045, 0.0315                       # pose A (reach) / pose B (pulled up, 0.70 x A)
TRUNK_R = 0.008
GAP_A, GAP_B = TRUNK_R + 0.0085, TRUNK_R + 0.0042
TREES = [(0.040, -0.060), (0.125, -0.040)]                # check 1: trees far behind -> koalas tiny
#           tree, start z, start time
KOALAS = [(0, 0.020, 0.0), (0, 0.090, 0.45), (1, 0.012, 0.2), (1, 0.070, 0.65), (1, 0.118, 0.35)]


# ---------- world ----------
def ground():
    E.box((0, 0.1, -0.02), (3.6, 1.9, 0.04), E.wood(), "desk")
    E.box((0, 0.95, 0.5), (4.4, 0.02, 1.6), E.mat("sky", (0.46, 0.66, 0.90), 0.9), "sky")
    E.board((0, 0.06), (2.4, 0.80), E.felt("grass", (0.40, 0.52, 0.22)), "yard", thick=FLOOR)
    for k in range(-15, 16):
        E.ball((k * 0.075, 0.43, FLOOR + 0.010), 0.07, E.felt("hill", (0.30, 0.44, 0.24)), "hill").scale = (1.0, 0.5, 0.55 + 0.2 * ((k * 7) % 3) / 3)
    for x, y, s in ((-0.32, 0.20, 0.012), (0.30, 0.22, 0.013), (-0.16, 0.26, 0.011), (0.42, 0.10, 0.012), (-0.45, 0.12, 0.012)):
        E.ball((x, y, FLOOR + s * 0.4), s, E.felt("bush", (0.30, 0.44, 0.20)), "bush").scale = (1.0, 0.8, 0.6)
    for i in range(40):
        x = -0.9 + (i * 0.618 % 1.0) * 1.8; y = -0.16 + (i * 0.377 % 1.0) * 0.42
        if -0.12 < x < 0.24 and -0.24 < y < 0.10: continue                 # keep the people and the trunks clear
        for k in range(5):
            a = k * 1.26
            E.cyl((x + 0.004 * math.cos(a), y + 0.004 * sin(a), FLOOR + 0.004), 0.0008, 0.008, E.felt("tuft", (0.36, 0.50, 0.18)), verts=6, name="tuft")


def lights():
    E.lights(lamp=0.30)
    bpy.ops.object.light_add(type="AREA", location=(0.2, -0.30, 0.50)); s = bpy.context.object
    s.data.energy = 1.5; s.data.color = (1.0, 0.93, 0.80); s.data.size = 0.7; s.rotation_euler = (math.radians(30), math.radians(18), 0)
    bpy.ops.object.light_add(type="AREA", location=(0.0, 0.05, 0.75)); d = bpy.context.object
    d.data.energy = 1.0; d.data.color = (1.0, 0.95, 0.86); d.data.size = 1.6


def objs_of(root):
    return [root] + list(root.children_recursive)


def vis_keys(root, keys):
    for o in objs_of(root):
        o.hide_render = not keys[0][1]; o.keyframe_insert("hide_render", frame=-1)
        for t, on in keys:
            o.hide_render = not on; o.keyframe_insert("hide_render", frame=E.f(t))


def loc_keys(root, keys):
    for t, p in keys:
        root.location = p; root.keyframe_insert("location", frame=E.f(t))
    E.constant(root)


def gum_trees():
    bark = E.felt("gum_bark", (0.72, 0.70, 0.64)); leaves = E.felt("gum_leaves", (0.30, 0.44, 0.34))
    for tx, ty in TREES:
        E.cyl((tx, ty, FLOOR + 0.13), TRUNK_R, 0.26, bark, verts=16, name="gum_trunk")
        for dx, dz, rr in ((0.0, 0.27, 0.055), (0.045, 0.25, 0.038), (-0.04, 0.255, 0.038)):
            E.ball((tx + dx, ty + 0.01, FLOOR + dz), rr, leaves, "gum_crown").scale = (1.0, 0.7, 0.6)


def koalas():
    """Stop-motion climbing (models face -x, hugging the +x side of the trunk): A (reach) <-> B (pulled up) every 0.5 s,
    the body rises KA - KB at each A -> B swap; all hold still for the last HOLD s. Returns the koala tops at the end."""
    tops = []
    for i, (ti, z0, t0) in enumerate(KOALAS):
        tx, ty = TREES[ti]; xa, xb = tx + GAP_A, tx + GAP_B
        a = E.place(f"{PROPS}/australia_koala_a.glb", KA, (xa, ty, FLOOR + z0)); a.name = "koala%d_a" % (i + 1)
        b = E.place(f"{PROPS}/australia_koala_b.glb", KB, (xb, ty, FLOOR + z0)); b.name = "koala%d_b" % (i + 1)
        va, vb, la, lb = [(0.0, True)], [(0.0, False)], [(0.0, (xa, ty, FLOOR + z0))], []
        z, t, k = FLOOR + z0, t0, 0
        while t + 1.0 <= T - HOLD + 1e-6:
            zb = z + (KA - KB)
            va.append((t + 0.5, False)); vb.append((t + 0.5, True)); lb.append((t + 0.5, (xb, ty, zb)))
            z = zb
            va.append((t + 1.0, True)); vb.append((t + 1.0, False)); la.append((t + 1.0, (xa, ty, z)))
            t += 1.0; k += 1
        if not lb: lb.append((0.0, (xb, ty, z)))
        vis_keys(a, va); vis_keys(b, vb); loc_keys(a, la); loc_keys(b, lb)
        tops.append(Vector((xa, ty, z + KA * 0.6)))
        print("DESK KOALA %d tree %d start z %.3f end z %.3f top %.3f steps %d" % (i + 1, ti + 1, FLOOR + z0, z, z + KA, k), flush=True)
    return tops


# ---------- people ----------
def local_dir(loc, face, target, z0):
    v = Vector(target) - Vector((loc[0], loc[1], z0)); a = -math.radians(face)
    return Vector((v.x * math.cos(a) - v.y * sin(a), v.x * sin(a) + v.y * math.cos(a), v.z)).normalized()


def mixd(a, b, u):
    return {k: tuple(Vector(a[k]).normalized().lerp(Vector(b[k]).normalized(), u)) for k in a}


REST = {"RightArm": (-0.34, 0.02, -1), "RightForeArm": (-0.18, -0.35, -1), "LeftArm": (0.34, 0.02, -1), "LeftForeArm": (0.18, -0.35, -1)}
SWAY = lambda t: {"RightArm": (-0.36, -0.06 + 0.05 * sin(t * 2.1), -1), "RightForeArm": (-0.10, -0.50, -0.85), "LeftArm": (0.36, -0.06 - 0.05 * sin(t * 2.1), -1), "LeftForeArm": (0.10, -0.50, -0.85)}


def point_arm(d, side="Left"):
    o = "Right" if side == "Left" else "Left"; s = -1 if o == "Right" else 1
    return {side + "Arm": tuple(d), side + "ForeArm": tuple(d), o + "Arm": (s * 0.40, -0.10, -1), o + "ForeArm": (-s * 0.25, -0.75, -0.45)}


def nod(t, spans, a=-4.0):
    return a * max(0.0, sin(t * 9.0)) if any(x <= t <= y for x, y in spans) else 0.0


def person(who, loc, face, fn, lines=(), blinks=(), post=None):
    ch = E.Char(GLB[who], loc, face, height=HT[who])
    for fr in E.frames():
        t = fr / E.FPS; arms, twist, grips = fn(t)
        ch.pose(t, arms, twist=twist)
        for side, g in grips.items():
            H.curl_hinge(ch, side, g)
            for n, b in ch.pb.items():
                if "Hand" in n: b.location = (0, 0, 0); b.scale = (1, 1, 1)
            H.key_hand(ch, side, fr)
        if post: bpy.context.view_layer.update(); post(ch, t, fr)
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
    nt.links.new(prev, bs.inputs["Base Color"])
    nrm = next((n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image and "normal" in n.image.name.lower()), None)
    if nrm:
        cs = nrm.image.colorspace_settings.name; nrm.image = bpy.data.images.load("%s/%s_normal.jpg" % (PROPS, who)); nrm.image.colorspace_settings.name = cs
    else: print("DESK MOUTH %s no normal map node found" % who, flush=True)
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


def cam(lens, c0, a0, c1=None, a1=None, t0=0.0, t1=None, focus=None, fill=0.4):
    c, a, fo = E.camera("cam", lens, 8); bpy.data.objects["cam_faceFill"].data.energy = fill
    c1, a1, t1 = c1 or c0, a1 or a0, t1 or T
    E.key_cam(c, a, fo, lambda t: (E.vlerp(c0, c1, ease((t - t0) / (t1 - t0))), E.vlerp(a0, a1, ease((t - t0) / (t1 - t0))),
                                   Vector(focus) if focus else E.vlerp(a0, a1, ease((t - t0) / (t1 - t0)))))


# ---------- props ----------
R_BALL = 0.0028                                                          # toy baseball (a real one would be 0.0020 next to 0.074 kids: too small to read)


def ball_obj():
    b = E.ball((0, 0, -1), R_BALL, E.felt("baseball", (0.95, 0.94, 0.90)), "baseball")
    bpy.ops.mesh.primitive_torus_add(major_radius=R_BALL * 0.98, minor_radius=R_BALL * 0.07, major_segments=32, minor_segments=6)
    st = bpy.context.object; st.data.materials.append(E.mat("stitch", (0.80, 0.10, 0.10), 0.6)); st.parent = b; st.rotation_euler = (math.radians(70), 0, 0)
    b.rotation_mode = "XYZ"; return b


def palm(ch, side, out=1.0):
    """palm centre + palm normal (world). Right hand: n = (index1 - pinky1) x (middle1 - hand) points out of the palm; left: minus."""
    mw = ch.arm.matrix_world; pb = ch.pb; g = lambda n: mw @ pb[side + n].head
    h, m1, i1, p1 = g("Hand"), g("HandMiddle1"), g("HandIndex1"), g("HandPinky1")
    n = (i1 - p1).cross(m1 - h).normalized() * (1 if side == "Right" else -1)
    return h + (m1 - h) * 0.80 + n * R_BALL * out, n


def key_ball(b, fr, p, rot=None):
    b.location = p; b.keyframe_insert("location", frame=fr)
    if rot is not None: b.rotation_euler = rot; b.keyframe_insert("rotation_euler", frame=fr)


def lion_scene(LION):
    tx, ty, h = LION[0] + 0.05, LION[1] + 0.06, 0.17
    E.cyl((tx, ty, FLOOR + h * 0.4), 0.0045, h * 0.8, E.felt("trunk", (0.38, 0.28, 0.20)), verts=12, name="trunk")
    for dx, dz, r in ((0, 0.85, 1.0), (0.22, 0.74, 0.55), (-0.2, 0.78, 0.5)):
        top = E.cyl((tx + dx * h, ty, FLOOR + h * dz), 1.0, h * 0.10, E.felt("crown", (0.28, 0.42, 0.20)), verts=24, name="crown")
        top.scale = (h * 0.5 * r, h * 0.40 * r, 1.0)
    r = E.place(f"{PROPS}/kf_lion_sleep.glb", 0.115, (LION[0], LION[1], FLOOR), rot_z=math.radians(-14), axis="long")
    s0 = r.scale.x
    for fr in E.frames():                                                # slow breathing
        q = sin(2 * math.pi * fr / E.FPS / 3.2); r.scale = (s0, s0 * (1 + 0.014 * q), s0 * (1 + 0.022 * q)); r.keyframe_insert("scale", frame=fr)
    E.constant(r); return r


G_BALL = {"Thumb": (25, 30, 20), "Index": (45, 50, 35), "Middle": (48, 52, 36), "Ring": (50, 54, 38), "Pinky": (52, 56, 40)}
LEG0 = {"LeftUpLeg": (0.06, 0, -1), "LeftLeg": (0.06, 0, -1), "RightUpLeg": (-0.06, 0, -1), "RightLeg": (-0.06, 0, -1)}
OPEN = {"RightArm": (-0.85, -0.30, 0.02), "RightForeArm": (-0.75, -0.40, 0.55), "LeftArm": (0.85, -0.30, 0.02), "LeftForeArm": (0.75, -0.40, 0.55)}


def wave(t, side="Right"):
    s = -1 if side == "Right" else 1; o = "Left" if side == "Right" else "Right"; k = sin(t * 8.0)
    return {side + "Arm": (s * 0.80, -0.18, 0.18), side + "ForeArm": (s * (0.35 + 0.28 * k), -0.20, 1.0), o + "Arm": (-s * 0.36, -0.04, -1), o + "ForeArm": (-s * 0.10, -0.45, -0.9)}


def win(t, a, b, r=0.3):                                                 # 0 -> 1 at a, 1 -> 0 at b
    return ease((t - a) / r) * (1 - ease((t - b) / r))


# ---------- shots ----------
ground(); lights(); gum_trees()
tops = koalas() if SHOT[0] == "K" else []
KEN, KEN_F = (-0.075, -0.170), 28
FRIEND, FRIEND_F = (-0.005, -0.150), 12
people = []
if SHOT == "K1":
    key, at = "S2_0_ken", 0.6; e = at + CUES[key][-1][0]
    aim_pt = (tops[0] + tops[4]) / 2                                     # between the two trees, up where the koalas are
    z0 = FLOOR + HT["ken"] * 0.80

    def ken(t):
        d = local_dir(KEN, KEN_F, aim_pt, z0); d.y = min(d.y, 0.10); d.x = max(d.x, 0.35)   # far arm, out to his left: never across the face
        d.z += 0.06 * max(0.0, sin((t - 1.6) * 7.5)) if 1.6 < t < 2.8 else 0.0
        d.normalize(); u = ease((t - 0.45) / 0.35)
        up = ease((t - 0.35) / 0.4)                                      # looks up at the koalas while he talks
        return mixd(REST, point_arm(d, "Left"), u), {"Head": (0, 14 * up, 3 + 16 * up + nod(t, [(at, e)])), "Spine1": (0, 4 * u, 0)}, ({"Left": G_PT} if t > 0.55 else {})

    def friend(t):
        up = ease((t - 1.4) / 0.5)                                       # looks where Ken points
        return SWAY(t), {"Head": (0, 10 * up, 2 + 18 * up)}, {}
    people.append(person("ken", KEN, KEN_F, ken, [(key, at)], [0.15, 4.6]))
    people.append(person("friend", FRIEND, FRIEND_F, friend, (), [1.1, 3.9]))
    c_end, a_end = Vector((0.025, -0.585, 0.121)), Vector((0.030, -0.10, 0.113))   # check 2-3: too wide, then feet cut
    cam(40, (-0.035, -0.400, 0.080), (-0.010, -0.10, 0.065), c_end, a_end, t0=1.3, t1=3.1, focus=(0.06, -0.06, 0.10))
elif SHOT == "K2":                                                       # still: koalas only (render the last frame)
    a = Vector((0.135, -0.05, FLOOR + 0.140))                            # trees on the left 60 %: the grammar board goes on the right
    cam(50, a + Vector((0.0, -0.48, 0.0)), a, focus=a)

elif SHOT == "O1":                                                       # S0: Hi! I'm Ken. Let's play ball! / OK!
    K0, F0 = (-0.490, -0.150), (-0.405, -0.140)
    kk, fk = ("S0_0_ken", 0.5), ("S0_1_friend", 5.45)
    ball = ball_obj()
    SHOW = {"RightArm": (-0.40, -0.62, -0.30), "RightForeArm": (-0.12, -0.92, 0.42)}       # ball up in front of the chest, below the chin

    def ken(t):
        w = win(t, 0.45, 1.6); s = win(t, 2.9, 5.0, 0.35)
        arms = mixd(SWAY(t), wave(t, "Left"), w)
        arms = dict(arms, **{k: tuple(Vector(arms[k]).normalized().lerp(Vector(v).normalized(), s)) for k, v in SHOW.items()})
        yaw = 12 * ease((t - 5.2) / 0.3)                                 # then looks at his friend
        return arms, {"Head": (0, yaw, 3 + nod(t, [(0.6, 4.9)], -3.5))}, {"Right": G_BALL}

    def hold(ch, t, fr):
        p, n = palm(ch, "Right", 1.1); key_ball(ball, fr, p)

    def friend(t):
        ok = win(t, 5.3, 6.6, 0.25)
        arms = dict(SWAY(t)); arms["RightArm"] = tuple(Vector(arms["RightArm"]).lerp(Vector((-0.70, -0.40, 0.10)), ok))
        arms["RightForeArm"] = tuple(Vector(arms["RightForeArm"]).lerp(Vector((-0.30, -0.40, 0.85)), ok))
        return arms, {"Head": (0, -12 * (1 - ok), 2 + nod(t, [(5.45, 6.2)], -4))}, {}
    people.append(person("ken", K0, 14, ken, [kk], [2.2, 6.4], post=hold))
    people.append(person("friend", F0, -14, friend, [fk], [1.3, 3.6]))
    cam(40, (-0.447, -0.400, 0.076), (-0.447, -0.13, 0.056), (-0.447, -0.365, 0.073), (-0.447, -0.13, 0.056))

elif SHOT == "B1":                                                       # S1: throw, the friend misses, the ball rolls FAR away; Look! The ball is over there.
    # 12/03 teacher (rdq/RDQ-spec-hwg5-u04-grammar-film-b1-ball-20261203.md): v1 rolled the ball out of the picture ->
    # the ball goes over the friend's raised hands, lands behind him and rolls deep into the picture, stops by a bush, and stays
    # in the picture; Ken throws with the NEAR (right) arm, body a little turned away (110), so the arm can be seen;
    # camera higher and looking down so the depth reads.
    TH, KB0, KB1 = 125, 110, 98                                          # throw heading; Ken's body while throwing / while pointing
    dv = Vector((sin(math.radians(TH)), -math.cos(math.radians(TH)), 0.0))
    K0 = (-0.550, -0.170)
    F0 = tuple((Vector(K0 + (0.0,)) + dv * 0.13).xy)                     # the friend stands in the throw line, facing Ken
    pl = Vector(K0 + (FLOOR + R_BALL,)) + dv * 0.22                      # landing point (behind the friend)
    p_end = Vector(K0 + (FLOOR + R_BALL,)) + dv * 0.40                   # stops here, by the landmark bush
    bush = p_end + dv * 0.016 + Vector((-dv.y, dv.x, 0.0)) * 0.006
    E.ball((bush.x, bush.y, FLOOR + 0.012 * 0.4), 0.012, E.felt("bush", (0.30, 0.44, 0.20)), "bush_landmark").scale = (1.0, 0.8, 0.6)
    for o in [o for o in bpy.data.objects if o.name.startswith("tuft")]:  # no grass tufts on the ball's path (the ball must not pass through them)
        q = Vector((o.location.x, o.location.y, 0.0)) - Vector(K0 + (0.0,)); s = max(0.0, min(0.42, q.dot(dv)))
        if (q - dv * s).length < 0.010: bpy.data.objects.remove(o, do_unlink=True)
    key, at = "S1_0_ken", 2.9
    ball = ball_obj()
    HOLD = {"RightArm": (-0.35, -0.55, -0.75), "RightForeArm": (-0.05, -0.95, 0.30), "LeftArm": (0.35, -0.20, -1), "LeftForeArm": (0.15, -0.50, -0.85)}
    WIND = {"RightArm": (-0.25, 0.85, 0.45), "RightForeArm": (-0.05, 0.60, 0.80), "LeftArm": (0.45, -0.85, 0.10), "LeftForeArm": (0.30, -0.90, 0.05)}   # hand cocked BEHIND the head
    REL = {"RightArm": (-0.45, -0.75, 0.30), "RightForeArm": (-0.15, -0.85, 0.40), "LeftArm": (0.60, 0.10, -0.50), "LeftForeArm": (0.50, 0.30, -0.60)}
    FOL = {"RightArm": (-0.05, -0.75, -0.65), "RightForeArm": (0.35, -0.60, -0.70), "LeftArm": (0.50, 0.20, -0.80), "LeftForeArm": (0.40, 0.20, -0.85)}
    STEP = {"LeftUpLeg": (0.06, -0.38, -1), "LeftLeg": (0.06, -0.10, -1), "RightUpLeg": (-0.06, 0.16, -1), "RightLeg": (-0.06, 0.20, -1)}   # opposite foot
    TR, TL, TS = 0.85, 1.55, 3.2                                         # release, landing, stop
    kface = lambda t: KB0 + (KB1 - KB0) * ease((t - 1.9) / 0.6)
    st = {}

    def ken(t):
        if t < 0.30: arms = HOLD
        elif t < 0.70: arms = mixd(HOLD, WIND, ease((t - 0.30) / 0.40))
        elif t < 0.88: arms = mixd(WIND, REL, ease((t - 0.70) / 0.18))
        elif t < 1.30: arms = mixd(REL, FOL, ease((t - 0.88) / 0.42))
        elif t < 2.00: arms = mixd(FOL, REST, ease((t - 1.30) / 0.50))
        else:
            d = local_dir(K0, kface(t), (p_end.x, p_end.y, FLOOR + 0.02), FLOOR + HT["ken"] * 0.8); d.z = max(d.z, -0.12); d.normalize()
            arms = mixd(REST, point_arm(d, "Right"), ease((t - 2.0) / 0.35))
        stp = win(t, 0.50, 1.55, 0.25)
        arms = dict(arms, **mixd(LEG0, STEP, stp))
        look = ease((t - 1.6) / 0.6)                                     # follows the ball down the field
        tw = {"Spine1": (0, -14 * win(t, 0.4, 0.75, 0.2) + 16 * win(t, 0.78, 1.3, 0.15), 0),
              "Head": (0, 10 + 2 * look, 2 - 6 * look + nod(t, [(at, at + CUES[key][-1][0])]))}
        g = {"Right": G_BALL} if t < TR else ({"Right": G_PT} if t > 2.1 else {})
        return arms, tw, g

    def ken_post(ch, t, fr):
        ch.at(t, loc=K0, face_deg=kface(t), hop=-0.0016 * win(t, 0.50, 1.55, 0.25))
        if t < TR:
            p, n = palm(ch, "Right", 1.1); key_ball(ball, fr, p, (0, 0, 0)); st["p0"] = p.copy()
        else:
            p0 = st["p0"]
            if t <= TL:
                u = (t - TR) / (TL - TR); p = p0.lerp(pl, u); p.z += 4 * 0.065 * u * (1 - u)     # a lob just over the friend's raised hands
            elif t <= TS:
                u = (t - TL) / (TS - TL); v = 1 - (1 - u) ** 2                # rolls away and slows down
                p = pl.lerp(p_end, v); p.z += 0.008 * max(0.0, sin(u * math.pi * 3.0)) * (1 - u) ** 2   # two small bounces
            else: p = p_end.copy()
            gone = Vector((p.x - p0.x, p.y - p0.y, 0.0)).length
            rot = Quaternion(Vector((0, 0, 1)).cross(dv).normalized(), gone / R_BALL).to_euler("XYZ")   # rolls round the axis across its path
            key_ball(ball, fr, p, rot)

    def friend(t):
        up = win(t, 0.95, 1.55, 0.2)
        reach = {"RightArm": (-0.62, -0.18, 0.78), "RightForeArm": (-0.40, -0.15, 0.92), "LeftArm": (0.70, 0.10, 0.70), "LeftForeArm": (0.45, 0.05, 0.89)}   # V; the camera-side (left) hand out + a bit back (check v2: it was by the face)
        look = ease((t - 2.0) / 0.5)
        return mixd(SWAY(t), reach, up), {"Head": (0, 0, 2 + 16 * up - 7 * look)}, {}

    def friend_post(ch, t, fr):
        turn = ease((t - 1.65) / 0.7)                                    # turns round (via the camera side) to look at the ball far behind him; opens 15 deg to the camera while he reaches
        ch.at(t, loc=F0, face_deg=(TH - 180) + 15 * win(t, 0.8, 1.6, 0.2) * (1 - turn) + 180 * turn, hop=0.007 * max(0.0, sin(math.pi * (t - 1.05) / 0.4)) if 1.05 < t < 1.45 else 0.0)
    people.append(person("ken", K0, KB0, ken, [(key, at)], [0.1, 1.9, 6.2], post=ken_post))
    people.append(person("friend", F0, TH - 180, friend, (), [0.6, 4.4], post=friend_post))
    print("DESK B1 friend %.3f %.3f landing %.3f %.3f end %.3f %.3f bush %.3f %.3f" % (F0[0], F0[1], pl.x, pl.y, p_end.x, p_end.y, bush.x, bush.y), flush=True)
    cam(36, (-0.440, -0.550, 0.150), (-0.415, -0.060, 0.030), focus=(F0[0], F0[1], FLOOR + 0.04))   # 12/03 v2: higher, looking down

elif SHOT in ("L1", "L2"):                                               # S3: Be quiet. There is one lion.
    LION = (0.640, 0.000)
    lion_scene(LION)
    ball = ball_obj(); key_ball(ball, 0, Vector((LION[0] - 0.072, LION[1] - 0.040, FLOOR + R_BALL)))
    if SHOT == "L1":
        K0, F0 = (0.475, -0.180), (0.420, -0.150)
        key, at = "S3_0_ken", 0.7

        def ken(t):
            u = win(t, 0.35, 4.7, 0.35); k = max(0.0, sin((t - 0.35) * 6.0))
            pat = {"RightArm": (-0.55, -0.55, -0.45), "RightForeArm": (-0.40, -0.85, -0.18 + 0.20 * k)}   # palm down towards the friend, pats twice
            arms = dict(SWAY(t)); arms.update({k_: tuple(Vector(arms[k_]).normalized().lerp(Vector(v).normalized(), u)) for k_, v in pat.items()})
            return arms, {"Head": (0, -10 * u, 2 + nod(t, [(at, at + CUES[key][-1][0])], -2.5)), "Spine1": (0, -6 * u, 0)}, {}

        def friend(t):
            stop = ease((t - 0.5) / 0.4)
            return mixd(SWAY(t), {"RightArm": (-0.30, -0.58, -0.76), "RightForeArm": (0.30, -0.80, 0.30), "LeftArm": (0.30, -0.58, -0.76), "LeftForeArm": (-0.30, -0.80, 0.30)}, stop), \
                {"Head": (0, 25, 2 - 6 * stop)}, {}
        people.append(person("ken", K0, 18, ken, [(key, at)], [0.2, 4.8]))
        people.append(person("friend", F0, 30, friend, (), [1.5, 4.0]))
        cam(36, (0.515, -0.460, 0.077), (0.540, -0.08, 0.046), (0.520, -0.430, 0.074), (0.545, -0.08, 0.046), focus=(0.48, -0.14, 0.05))   # check 12/03: friend cut
    else:                                                                # still for the "is" board: lion on the left 60 %
        a = Vector((LION[0] + 0.045, LION[1], FLOOR + 0.050)); cam(45, a + Vector((0.0, -0.36, 0.06)), a, focus=Vector((LION[0], LION[1], FLOOR + 0.02)))

elif SHOT == "E1":                                                       # S11: the friend holds the ball on his open palm; both wave
    K0, F0 = (-0.490, -0.150), (-0.405, -0.140)
    key, at = "S11_0_ken", 0.5
    ball = ball_obj()

    def ken(t):
        w = win(t, 0.35, 4.3)
        return mixd(SWAY(t), wave(t, "Right"), w), {"Head": (0, 0, 3 + nod(t, [(at, at + CUES[key][-1][0])], -3.5))}, {}

    def friend(t):
        w = win(t, 0.9, 4.3)
        arms = mixd(SWAY(t), wave(t + 0.4, "Left"), w)
        arms["RightArm"], arms["RightForeArm"] = (-0.32, -0.55, -0.77), (-0.10, -0.97, 0.12)          # palm up in front, at the waist
        return arms, {"Head": (0, 0, 2), "RightHand": (0, 180, 0)}, {}

    def hold(ch, t, fr):
        p, n = palm(ch, "Right", 1.05)
        if n.z < 0.3:                                                    # check 12/03: palm faced down (n.z -0.86) -> roll the hand 180 deg
            pb = ch.pb["RightHand"]; pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion((0, 1, 0), math.pi)
            pb.keyframe_insert("rotation_quaternion", frame=fr); bpy.context.view_layer.update(); p, n = palm(ch, "Right", 1.05)
        if fr in (0, 48): print("DESK BALL friend palm normal %.2f %.2f %.2f (z > 0.6 = palm up)" % tuple(n), flush=True)
        key_ball(ball, fr, p)
    people.append(person("ken", K0, 10, ken, [(key, at)], [3.6]))
    people.append(person("friend", F0, -10, friend, (), [0.4, 3.0], post=hold))
    cam(40, (-0.447, -0.385, 0.075), (-0.447, -0.13, 0.056))

from bpy_extras.object_utils import world_to_camera_view as w2c
for t in (0.0, 1.0, 2.0, 3.0, 4.0, T - 0.1):
    E.sc.frame_set(E.f(t)); bpy.context.view_layer.update()
    vis = [p for p in tops if 0.03 < w2c(E.sc, E.sc.camera, p).x < 0.97 and 0.03 < w2c(E.sc, E.sc.camera, p).y < 0.97]
    msg = "DESK VIS %s t %.1f koalas in the picture %d" % (SHOT, t, len(vis))
    for ch in people:                                                    # hand must not cover the face: compare screen positions
        pb = ch.pb; mw = ch.arm.matrix_world
        hd = w2c(E.sc, E.sc.camera, mw @ pb["Head"].head); hl = w2c(E.sc, E.sc.camera, mw @ pb["LeftHand"].head); hr = w2c(E.sc, E.sc.camera, mw @ pb["RightHand"].head)
        msg += " | %s head (%.2f %.2f) Lhand (%.2f %.2f) Rhand (%.2f %.2f)" % (ch.name, hd.x, hd.y, hl.x, hl.y, hr.x, hr.y)
    print(msg, flush=True)
for fr in E.frames():                                                    # hand in front of a face? (rule: hands never cover faces)
    E.sc.frame_set(fr); bpy.context.view_layer.update()
    for ch in people:
        mw = ch.arm.matrix_world; hd = w2c(E.sc, E.sc.camera, mw @ ((ch.pb["Head"].head + ch.pb["Head"].tail) / 2))
        for side in ("Left", "Right"):
            h = w2c(E.sc, E.sc.camera, mw @ ch.pb[side + "Hand"].head)
            if math.hypot((h.x - hd.x) * 16 / 9, h.y - hd.y) < 0.030 and h.z < hd.z: print("DESK FACE %s %s hand over the face at t %.2f" % (ch.name, side, fr / E.FPS), flush=True)
if SHOT == "B1":                                                         # the ball must stay in the picture (teacher 12/03)
    bo = bpy.data.objects["baseball"]; out = []
    for fr in E.frames():
        E.sc.frame_set(fr); bpy.context.view_layer.update(); v = w2c(E.sc, E.sc.camera, bo.matrix_world.translation)
        if not (0.02 < v.x < 0.98 and 0.02 < v.y < 0.98): out.append(round(fr / E.FPS, 2))
    print("DESK BALL out of the picture at", out if out else "never", flush=True)
    E.sc.frame_set(E.frames()[-1]); bpy.context.view_layer.update(); v = w2c(E.sc, E.sc.camera, bo.matrix_world.translation)
    r = w2c(E.sc, E.sc.camera, bo.matrix_world.translation + Vector((0, 0, R_BALL)))
    print("DESK BALLXY %.4f %.4f r %.4f" % (v.x, 1 - v.y, abs(r.y - v.y)), flush=True)
E.sc.frame_set(0)
E.run(ARGS[3:])
