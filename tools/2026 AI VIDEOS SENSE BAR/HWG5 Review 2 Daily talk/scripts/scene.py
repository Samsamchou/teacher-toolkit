# HWG5 Review 2 Daily talk <Where Are the Animals?> - Blender still frames on RunPod. ASCII only.
# base.py = the HWG7 scene.py up to its render loop (town, ship, Rig class, poses, checks); runpod_run.py cuts it out when it uploads.
# blender -b --factory-startup --python scene.py -- <props_dir> <out_dir> <shots,comma> <samples> <scale%>
# shots: chk (line-up + sets), s01a, s02a s02b ... s16a s16b, s17a
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(HERE, "base.py")).read(), "base.py", "exec"))
import random

SMX, SMY = -42.0, 7.0            # supermarket: door centre x, shop-front y
LBX, LBY = 42.0, 6.0             # library: centre x, front y
SIGN = (8.0, -0.4)               # Blue Street sign at the corner of the park
H_MON, H_LION, H_HORSE, H_KOALA = 0.79, {"lion_stand": 0.95, "lion_sit": 1.02, "lion_lie": 0.715}, 1.50, 0.43
YAW = {"lion_stand": 0, "lion_sit": 0, "lion_lie": 0, "horse": 0, "koala": 0}      # deg to add so every animal faces -Y at rot 0


# ======================= animals =======================
class Animal:
    """static Tripo animal; works with clearance() (name, objs) and never gets grounded by toes"""
    air = True

    def __init__(s, glb, loc, rot_deg, name=None, height=None):
        s.name = name or glb; s.objs = import_glb(f"{PROPS}/{glb}.glb")
        h = height or (H_LION.get(glb) or {"horse": H_HORSE, "koala": H_KOALA}[glb])
        s.root = fit(s.objs, h, (*loc, 0) if len(loc) == 2 else loc, rot_deg + YAW[glb], name=s.name)

    def bvh(s):
        V, _, P = skin(s); return BVHTree.FromPolygons(V, P)


def kid(n, at, rot):
    r = Rig(f"{n}_rigged.glb", {"jay": H_KID, "nina": H_KID * 0.98, "zibo": H_ZIBO}[n], (*at, 0), rot, n)
    (zibo_relaxed if n == "zibo" else relaxed)(r); return r


def toward(at, a, b, f):
    """between facing point a (f = 0) and facing point b (f = 1)"""
    return mixang(face(at, a), face(at, b), f)


def floor_skin(r):
    V, _, _ = skin(r); r.root.location.z -= min(v.z for v in V); bpy.context.view_layer.update(); r.air = True


def banana(r, sd):
    """a banana lying across the palm, held by curled fingers"""
    c, n, y = r.palm(sd); ax = n.cross(y).normalized(); H = H_MON; R0, L = 0.021 * H, 0.23 * H
    cu = bpy.data.curves.new("banana", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = R0; cu.bevel_resolution = 4; sp = cu.splines.new("BEZIER"); sp.bezier_points.add(2)
    c = c + n * (R0 * 1.35)
    for p, t, rr in zip(sp.bezier_points, (-0.5, 0.0, 0.5), (0.35, 1.0, 0.35)):
        p.co = c + ax * (t * L) + y * (0.20 * L * (1 - 4 * t * t)); p.radius = rr; p.handle_left_type = p.handle_right_type = "AUTO"
    cu.use_fill_caps = True; o = bpy.data.objects.new("banana", cu); sc.collection.objects.link(o)
    cu.materials.append(mat("bananam", (1.0, 0.66, 0.03), 0.5)); return o


def hand_hits(m, sds=("Left", "Right")):
    """hand + forearm vertices inside his own head / torso (the shoulders always sit under the big head, so leave them out)"""
    V, G, P = skin(m); H = [v for v, g in zip(V, G) if any(g.startswith((f"{s_}Hand", f"{s_}ForeArm")) for s_ in sds)]; out = []
    for keep in (HEADG, TORSOG):
        out.append(n_inside(H, BVHTree.FromPolygons(V, [p for p in P if sum(G[i] in keep for i in p) * 2 > len(p)]), depth=0.008))
    return out


def monkey(i, at, rot, pose="stand", sd="Right"):
    """pose: stand / eat / up (holds a banana high) / sit / siteat / run / wave"""
    m = Rig("monkey_rigged.glb", H_MON * (1 + 0.03 * ((i * 2) % 3 - 1)), (*at, 0), rot, f"monkey{i}"); sx = {"Left": 1, "Right": -1}; ot = "Left" if sd == "Right" else "Right"
    for s_ in ("Left", "Right"):
        m.aim(f"{s_}Arm", (0.42 * sx[s_], -0.10, -0.90)); m.aim(f"{s_}ForeArm", (0.30 * sx[s_], -0.35, -0.89)); m.curl(s_, 10, thumb=5)
    if pose.startswith("sit"):
        for s_ in ("Left", "Right"):
            m.aim(f"{s_}UpLeg", (0.30 * sx[s_], -0.93, -0.12)); m.aim(f"{s_}Leg", (0.12 * sx[s_], -0.98, -0.16)); m.aim(f"{s_}Foot", (0.15 * sx[s_], -0.40, 0.90))
            m.aim(f"{s_}Arm", (0.50 * sx[s_], -0.25, -0.83)); m.aim(f"{s_}ForeArm", (0.10 * sx[s_], -0.75, -0.62))
    if pose == "run": run_pose(m, "Left" if i % 2 else "Right")
    if pose == "wave":
        m.aim(f"{sd}Arm", (0.88 * sx[sd], -0.18, 0.30)); m.aim(f"{sd}ForeArm", (0.62 * sx[sd], -0.18, 0.76)); m.aim(f"{sd}Hand", (0.35 * sx[sd], -0.15, 0.92), (0, -1, 0)); m.curl(sd, 5, thumb=3)
    if pose == "up":
        m.aim(f"{sd}Arm", (0.88 * sx[sd], -0.22, 0.25)); m.aim(f"{sd}ForeArm", (0.60 * sx[sd], -0.35, 0.72)); m.curl(sd, 48, thumb=25)
    if pose == "run":                                                        # arms well away from the round tummy
        lead = "Left" if i % 2 else "Right"; back = "Right" if lead == "Left" else "Left"
        for k in range(8):
            e = 0.35 + 0.08 * k
            m.aim(f"{back}Arm", (e * sx[back], -0.50, -0.70)); m.aim(f"{back}ForeArm", (e * 0.6 * sx[back], -0.85, 0.40)); m.aim(f"{lead}Arm", (e * sx[lead], 0.50, -0.70)); m.aim(f"{lead}ForeArm", (e * sx[lead], 0.10, -0.90))
            if sum(hand_hits(m)) == 0: break
    if pose.endswith("eat"):                                                 # short arms: hold the banana upright in front of the mouth, as far as the arm really reaches
        fw, lf, up = axes(m); hc = m.j("Head"); V, G, _ = skin(m)
        hv = [v for v, g in zip(V, G) if g in HEADG]; zlo, zhi = min(v.z for v in hv), max(v.z for v in hv); mz = zlo + (zhi - zlo) * 0.20
        front = max((v - hc).dot(fw) for v in hv if abs(v.z - mz) < 0.04 and abs((v - hc).dot(lf)) < 0.05); mouth = Vector((hc.x, hc.y, mz)) + fw * front
        S = m.j(f"{sd}Arm"); R_ = ((m.j(f"{sd}ForeArm") - S).length + (m.j(f"{sd}Hand") - m.j(f"{sd}ForeArm")).length) * 0.94
        for k in range(12):
            T = mouth + fw * (0.03 + 0.012 * k) + lf * (sx[sd] * (0.07 + 0.004 * k)) - up * 0.10; d = T - S
            if d.length > R_: T = S + d.normalized() * R_
            e = m.reach(sd, T, (0.9 * sx[sd], 0.0, -0.6)); m.aim(f"{sd}Hand", m.cdir((-lf * sx[sd] * 0.75 + fw * 0.35 + up * 0.55).normalized()), m.cdir((-fw * 0.8 - lf * sx[sd] * 0.4).normalized())); hh = hand_hits(m, (sd,))
            if sum(hh) == 0: break
        m.curl(sd, 42, thumb=22); bpy.context.view_layer.update(); c = m.palm(sd)[0]
        log(f"REACH {m.name} eat miss {e:.3f} hits {hh} step {k} palm-mouth {(c - mouth).length:.3f}")
    else: log(f"REACH {m.name} {pose} hits {hand_hits(m)}")
    (floor_skin if pose.startswith("sit") else Rig.ground)(m); m.air = True
    if pose == "up" or pose.endswith("eat"): banana(m, sd)                   # only after he is on the floor, or it floats where his hand used to be
    return m


# ======================= sets (built once) =======================
def supermarket():
    cx, y = SMX, SMY; rnd = random.Random(5)
    box((cx, 4, 0.0), (30, 26, 0.02), pave, "sm_plaza")
    wall = mat("smwall", (0.93, 0.90, 0.84), 0.7); green = mat("smgreen", (0.07, 0.42, 0.24), 0.5); white = mat("smwhite", (0.96, 0.96, 0.94), 0.5); frame_ = mat("smframe", (0.22, 0.24, 0.26), 0.4)
    W, H, D = 16.0, 5.0, 9.0; gz = 2.75                                 # glass up to gz
    box((cx, y + D, H / 2), (W, 0.3, H), wall, "sm_back"); box((cx, y + D / 2, H), (W + 0.4, D + 0.4, 0.3), white, "sm_roof")
    for s in (-1, 1): box((cx + s * W / 2, y + D / 2, H / 2), (0.3, D, H), wall, "sm_side")
    box((cx, y + D / 2, 0.02), (W, D, 0.04), mat("smfloor", (0.86, 0.85, 0.82), 0.35), "sm_floor")
    box((cx, y, (gz + H) / 2), (W + 0.3, 0.35, H - gz), wall, "sm_lintel"); box((cx, y - 0.24, 3.80), (9.0, 0.16, 0.95), green, "sm_board")
    label("SUPERMARKET", 0.85, (1, 1, 1), (cx, y - 0.335, 3.80), (1, 0, 0), (0, -1, 0), "smsign")
    for i in range(-8, 9):                                              # posts and low wall, leaving the door free
        x = cx + i
        if abs(i) in (8, 5, 2): box((x, y, gz / 2), (0.14, 0.16, gz), frame_, "sm_post")
    for s in (-1, 1): box((cx + s * 5.0, y, 0.22), (6.0, 0.2, 0.44), wall, "sm_low")
    pane = bpy.data.materials.new("smglass"); pane.use_nodes = True; pb_ = pane.node_tree.nodes["Principled BSDF"]
    pb_.inputs["Base Color"].default_value = (0.90, 0.97, 1.0, 1); pb_.inputs["Roughness"].default_value = 0.02; pb_.inputs["Transmission Weight"].default_value = 1.0; pb_.inputs["IOR"].default_value = 1.03
    for s in (-1, 1):
        box((cx + s * 5.0, y, 1.6), (5.9, 0.02, 2.3), pane, "sm_pane"); box((cx + s * 0.98, y + 0.06, 1.35), (1.80, 0.02, 2.6), pane, "sm_door")
        box((cx + s * 0.10, y + 0.03, 1.35), (0.07, 0.08, 2.6), frame_, "sm_doorframe"); box((cx + s * 0.22, y - 0.03, 1.15), (0.03, 0.05, 0.5), white, "sm_handle")
    aw = [mat("aw1", (0.90, 0.25, 0.20), 0.7), white]                   # striped awning over the windows
    for i in range(32): box((cx - W / 2 + 0.25 + i * 0.5, y - 0.75, 2.93), (0.5, 1.45, 0.05), aw[i % 2], "sm_awning", (math.radians(14), 0, 0))
    cols = [(0.90, 0.30, 0.25), (0.98, 0.75, 0.15), (0.25, 0.60, 0.35), (0.20, 0.45, 0.80), (0.95, 0.55, 0.70), (0.95, 0.95, 0.90), (0.55, 0.35, 0.70)]
    cm = [mat(f"pk{i}", c, 0.5) for i, c in enumerate(cols)]; rack = mat("smrack", (0.80, 0.80, 0.80), 0.5)
    for row, yy in enumerate((y + 3.2, y + 5.6, y + D - 0.5)):          # shelves with bright packets
        for sx_ in (-5.3, 0.0 if row == 2 else None, 5.3):
            if sx_ is None: continue
            for lv in range(4):
                z = 0.35 + lv * 0.52; box((cx + sx_, yy, z), (4.4, 0.5, 0.04), rack, "sm_shelf"); x = -2.1
                while x < 2.0:
                    w_, h_ = rnd.uniform(.16, .34), rnd.uniform(.22, .42); box((cx + sx_ + x + w_ / 2, yy - 0.05, z + 0.02 + h_ / 2), (w_ * .92, 0.30, h_), rnd.choice(cm), "sm_pk"); x += w_ + 0.02
    for s in (-5, 0, 5): area((cx + s, y + 3.5, 4.6), (cx + s, y + 4, 0), 3.0, 60, (1.0, 0.97, 0.90), "sm_light")
    wood = mat("crate", (0.66, 0.46, 0.26), 0.8)                        # fruit crates on both sides of the door
    fruit = [((0.98, 0.55, 0.10), "ball"), ((0.85, 0.15, 0.12), "ball"), ((1.0, 0.66, 0.03), "ban"), ((0.45, 0.72, 0.20), "ball")]
    fm = [mat(f"fruit{i}", f[0], 0.4) for i, f in enumerate(fruit)]
    for s in (-1, 1):
        for k in range(3):
            x, yc = cx + s * (3.6 + k * 1.05), y - 0.75; i = (k + (0 if s < 0 else 2)) % 4
            box((x, yc, 0.30), (0.95, 0.65, 0.60), wood, "crate"); box((x, yc, 0.62), (0.85, 0.55, 0.06), mat("crin", (0.40, 0.28, 0.16), 0.9), "cratein")
            for a in range(5):
                for b in range(3):
                    p = (x - 0.34 + a * 0.17, yc - 0.18 + b * 0.18, 0.70 + rnd.uniform(0, .03))
                    if fruit[i][1] == "ball":
                        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.085, location=p); o = bpy.context.object; o.data.materials.append(fm[i]); bpy.ops.object.shade_smooth()
                    else:
                        bpy.ops.mesh.primitive_torus_add(major_radius=0.11, minor_radius=0.024, location=p, rotation=(0.5, rnd.uniform(-.2, .2), rnd.uniform(0, 3))); o = bpy.context.object; o.data.materials.append(fm[i]); bpy.ops.object.shade_smooth()
    for x, yy in ((cx - 11, 8), (cx + 11, 8), (cx - 12, 1), (cx + 12, 1)): place("tree", 5.4, (x, yy, 0), x * 7 % 360, by="z")


def library():
    box((LBX, 4, 0.0), (30, 26, 0.02), pave, "lb_plaza")
    r, o = place("bld_library", 20.0, (LBX, 0, 0), 0); mn, mx = bbox(o); r.location.y += LBY - mn.y; bpy.context.view_layer.update(); mn, mx = bbox(o)
    log("ROOM library x %.1f..%.1f y %.1f..%.1f h %.1f" % (mn.x, mx.x, mn.y, mx.y, mx.z))
    stone = mat("lbstone", (0.80, 0.77, 0.70), 0.8); blue = mat("lbblue", (0.12, 0.25, 0.50), 0.5)
    bx = LBX + 0.25; box((bx, LBY - 1.0, 0.35), (2.7, 0.5, 0.7), stone, "lb_base"); box((bx, LBY - 1.0, 1.10), (2.6, 0.14, 0.8), blue, "lb_board")
    label("LIBRARY", 0.60, (1, 1, 1), (bx, LBY - 1.08, 1.10), (1, 0, 0), (0, -1, 0), "lbsign")
    for x, yy in ((LBX - 12, 5), (LBX + 12, 5), (LBX - 12, -2), (LBX + 12, -2)): place("tree", 5.4, (x, yy, 0), x * 7 % 360, by="z")


def blue_street():
    x, y = SIGN; pole = mat("pole", (0.75, 0.77, 0.80), 0.35); blue = mat("stblue", (0.05, 0.22, 0.75), 0.45); white = mat("stwhite", (0.97, 0.97, 0.97), 0.5)
    cyl((x, y, 1.15), 0.035, 2.3, pole, "st_pole"); cyl((x, y, 0.04), 0.16, 0.08, pole, "st_foot")
    box((x, y - 0.045, 1.92), (1.60, 0.035, 0.44), white, "st_rim"); box((x, y - 0.055, 1.92), (1.53, 0.035, 0.37), blue, "st_board")
    label("Blue Street", 0.27, (1, 1, 1), (x, y - 0.076, 1.92), (1, 0, 0), (0, -1, 0), "stsign")


supermarket(); library(); blue_street(); no_metal()
for x_ in (SMX, LBX): area((x_ - 2.5, -7.0, 6.5), (x_, 4.0, 0.8), 7.0, 750, (1.0, 0.96, 0.90), "front_fill")      # both fronts face away from the sun


# ======================= extra poses =======================
SXS = (("Left", 1), ("Right", -1))


def one_finger(r, sd="Right"):
    s = 1 if sd == "Left" else -1
    r.aim(f"{sd}Arm", (0.62 * s, -0.38, -0.40)); r.aim(f"{sd}ForeArm", (0.30 * s, -0.40, 0.86)); r.aim(f"{sd}Hand", (0.08 * s, -0.12, 0.99), (0, -1, 0))
    r.curl(sd, 78, fingers=("Middle", "Ring", "Pinky"), thumb=10); r.curl(sd, 2, fingers=("Index",))
    for i in (2, 3): r.aim(f"{sd}HandThumb{i}", (0.80 * s, -0.45, 0.25))          # thumb folded across the palm, or it looks like "two"


def v_sign(r, sd="Right"):
    s = 1 if sd == "Left" else -1
    r.aim(f"{sd}Arm", (0.66 * s, -0.35, -0.25)); r.aim(f"{sd}ForeArm", (0.34 * s, -0.36, 0.87)); r.aim(f"{sd}Hand", (0.10 * s, -0.10, 0.99), (0, -1, 0))
    r.curl(sd, 80, fingers=("Ring", "Pinky"), thumb=40)
    for f, k in (("Index", -1), ("Middle", 1)): r.turn(f"{sd}Hand{f}1", (0, 1, 0), 9 * k * s)


def thumbs_up(r, sd="Right"):
    """fist beside the chest, thumb straight up, away from the body so it reads"""
    s = 1 if sd == "Left" else -1
    r.aim(f"{sd}Arm", (0.66 * s, -0.38, -0.50)); r.aim(f"{sd}ForeArm", (0.34 * s, -0.78, 0.52)); r.aim(f"{sd}Hand", (0.12 * s, -0.97, 0.18), (-s, 0, 0)); r.curl(sd, 80)
    for i in (1, 2, 3):                                        # thumb bones straight up
        if r.PB.get(f"{sd}HandThumb{i}"): r.aim(f"{sd}HandThumb{i}", (0.10 * s, -0.12, 0.98))


def palms_down(r, up=0.0):
    for sd, s in SXS:
        r.aim(f"{sd}Arm", (0.34 * s, -0.48, -0.80)); r.aim(f"{sd}ForeArm", (0.16 * s, -0.95, up)); r.aim(f"{sd}Hand", (0.10 * s, -0.98, 0.08), (0, 0, -1)); r.curl(sd, 4, thumb=3)


def no_no(r):
    """both open palms to the front at chest height"""
    for sd, s in SXS:
        r.aim(f"{sd}Arm", (0.42 * s, -0.42, -0.72)); r.aim(f"{sd}ForeArm", (0.16 * s, -0.62, 0.72)); r.aim(f"{sd}Hand", (0.10 * s, -0.10, 0.99), (0, -1, 0)); r.curl(sd, 4, thumb=3)


def polite(r, sd="Right"):
    """small open hand at chest height: Excuse me"""
    s = 1 if sd == "Left" else -1
    r.aim(f"{sd}Arm", (0.46 * s, -0.36, -0.81)); r.aim(f"{sd}ForeArm", (0.22 * s, -0.55, 0.80)); r.aim(f"{sd}Hand", (0.10 * s, -0.12, 0.98), (0, -1, 0)); r.curl(sd, 5, thumb=4)


def both_up(z):
    for sd, s in SXS: z.aim(f"{sd}Arm", (0.82 * s, -0.12, 0.42)); z.aim(f"{sd}ForeArm", (0.50 * s, -0.20, 0.84)); z.curl(sd, 6, thumb=4)


def shrug(z):
    """Zibo asks: both arms out, palms up"""
    for sd, s in SXS: z.aim(f"{sd}Arm", (0.90 * s, -0.28, -0.12)); z.aim(f"{sd}ForeArm", (0.74 * s, -0.45, 0.42)); z.aim(f"{sd}Hand", (0.80 * s, -0.40, 0.30), (0, -0.2, 1)); z.curl(sd, 8, thumb=4)


def hold_hands(n, z, sd_n, sd_z):
    """Nina (sd_n, hanging down) holds Zibo's raised hand. Zibo steps closer until both palms meet."""
    s = 1 if sd_z == "Left" else -1; sn = 1 if sd_n == "Left" else -1
    z.aim(f"{sd_z}Arm", (0.74 * s, -0.12, 0.66)); z.aim(f"{sd_z}ForeArm", (0.64 * s, -0.15, 0.75)); z.aim(f"{sd_z}Hand", (0.55 * s, -0.1, 0.82), (0.6 * s, -0.55, -0.3)); z.curl(sd_z, 20, thumb=8)
    S = n.j(f"{sd_n}Arm"); R_ = ((n.j(f"{sd_n}ForeArm") - S).length + (n.j(f"{sd_n}Hand") - n.j(f"{sd_n}ForeArm")).length) * 0.97
    for k in range(40):
        bpy.context.view_layer.update(); c, nn, y = z.palm(sd_z); T = c + nn * 0.030 + Vector((0, 0, 0.105)); d = T - S
        if d.length <= R_ or math.hypot(z.root.location.x - n.root.location.x, z.root.location.y - n.root.location.y) < 0.44: break
        g = (S - c); g.z = 0; z.root.location += g.normalized() * 0.015
    e = n.reach(sd_n, T, (0.4 * sn, 0.6, -0.3)); n.aim(f"{sd_n}Hand", n.cdir((c + nn * 0.02 - n.j(f"{sd_n}Hand")).normalized()), n.cdir(-nn)); n.curl(sd_n, 22, thumb=12); bpy.context.view_layer.update()
    Vz, _, Pz = skin(z); Vn, Gn, _ = skin(n); B = BVHTree.FromPolygons(Vz, Pz); hv = [v for v, g in zip(Vn, Gn) if g.startswith(f"{sd_n}Hand")]
    log(f"REACH hands miss {e:.3f} hit {n_inside(hv, B, depth=0.006)} step {k} gap {min(B.find_nearest(v)[3] for v in hv):.3f} palms {(n.palm(sd_n)[0] - c).length:.3f}")


def pet(r, sd, animal, spot):
    """open hand resting on the animal's skin near world point `spot`"""
    s = 1 if sd == "Left" else -1; B = animal.bvh(); S = r.j(f"{sd}Arm"); R_ = ((r.j(f"{sd}ForeArm") - S).length + (r.j(f"{sd}Hand") - r.j(f"{sd}ForeArm")).length) * 0.93
    for _ in range(60):                                        # step closer until the arm reaches
        S = r.j(f"{sd}Arm"); d = (spot - S).normalized(); hit, nrm, _i, dist = B.ray_cast(S, d)
        if hit is None or dist <= R_ + 0.03: break
        g = Vector((d.x, d.y, 0)).normalized(); r.root.location += g * 0.015; bpy.context.view_layer.update()
    if hit is None: raise SystemExit("Error pet: no hit")
    if nrm.dot(d) > 0: nrm = -nrm
    fd = Vector((0, 0, 1)) - nrm * nrm.z; fd = (fd.normalized() * 0.75 + (d - nrm * d.dot(nrm)).normalized() * 0.45).normalized(); fd = (fd - nrm * fd.dot(nrm)).normalized()
    for k in range(22):
        W_ = hit + nrm * (0.026 + 0.006 * k) - fd * 0.075; e = r.reach(sd, W_, (0.5 * s, 0.2, -0.8)); r.aim(f"{sd}Hand", r.cdir(fd), r.cdir(-nrm)); V, G, _ = skin(r)
        h = n_inside([v for v, g in zip(V, G) if g.startswith(f"{sd}Hand") or g.startswith(f"{sd}ForeArm")], B, depth=0.008)
        if h == 0: break
    gap = min((B.find_nearest(v)[3] for v, g in zip(V, G) if g.startswith(f"{sd}Hand")), default=9); log(f"REACH pet dist {dist:.2f} miss {e:.3f} hit {h} gap {gap:.3f} step {k}")


def hug_koala(n, name="koala"):
    """koala sits on Nina's forearms, back against her chest, face to the front"""
    fw, lf, up = axes(n); V, G, P = skin(n); hip = n.j("Hips"); zb = hip.z - 0.04
    body = BVHTree.FromPolygons(V, [p for p in P if sum(G[i] in TORSOG for i in p) * 2 > len(p)])
    k = Animal("koala", (hip.x, hip.y, zb), math.degrees(n.root.rotation_euler.z), name)
    for i in range(60):                                        # push forward until the koala's back only touches her hoodie
        c = hip + fw * (0.06 + 0.008 * i); mn, mx = bbox(k.objs); k.root.location.x += c.x - (mn.x + mx.x) / 2; k.root.location.y += c.y - (mn.y + mx.y) / 2; bpy.context.view_layer.update()
        Vk, _, Pk = skin(k); B = BVHTree.FromPolygons(Vk, Pk); h = n_inside(Vk[::3], body, depth=0.012)
        if h == 0: break
    log(f"REACH koala body step {i} hit {h}"); mn, mx = bbox(k.objs); cc = (mn + mx) / 2
    for sd, s in SXS:
        for j in range(30):                                    # both hands hold his hips from the sides (palms only: the big ears always brush her sleeves)
            T = Vector((cc.x, cc.y, zb + 0.11)) + lf * (s * (0.09 + 0.005 * j)) - fw * 0.07; e = n.reach(sd, T, (0.9 * s, 0.5, -0.3))
            n.aim(f"{sd}Hand", n.cdir((fw * 0.95 - lf * (0.12 * s) - up * 0.15).normalized()), n.cdir(-lf * s + up * 0.2)); Vn, Gn, _ = skin(n)
            hv = [v for v, g in zip(Vn, Gn) if g.startswith(f"{sd}Hand")]; h = n_inside(hv, B, depth=0.006)
            if h == 0: break
        log("REACH koala gap %.3f" % min(B.find_nearest(v)[3] for v in hv))
        n.curl(sd, 12, thumb=4); log(f"REACH koala {sd} miss {e:.3f} hit {h} step {j}")
    return k


# ======================= shots =======================
CAM = {}


def end(name, rigs, cu=None):
    cam_, look, lens = CAM[name[:3]]; finish(name, rigs, cam_, look, lens, cu)


CAM["s01"] = ((-4.9, -6.4, 1.55), (-5.0, 2.2, 1.05), 29)


def scene_s01(ph):
    # the ship has landed, every animal runs out of it, Zibo chases them with both arms up
    z = kid("zibo", (-5.4, 1.55), 4); both_up(z); rigs = [z]
    for i, (p, d) in enumerate((((-7.5, 0.9), (-1, -0.7)), ((-7.95, -0.45), (-1, -0.35)), ((-6.6, -1.0), (-0.45, -1)), ((-2.9, -0.9), (0.8, -0.8)), ((-1.9, 0.5), (1, -0.35)))):
        rigs.append(monkey(i + 1, p, face(p, (p[0] + d[0], p[1] + d[1])), "run"))
    rigs += [Animal("horse", (-2.6, 2.6), 62), Animal("lion_stand", (-4.6, -0.9), 12), Animal("koala", (-6.2, 0.5), -15)]
    end("s01" + ph, rigs)


CAM["s02"] = ((-1.75, -3.0, 1.15), (-1.75, 1.5, 0.76), 34)


def scene_s02(ph):
    c = CAM["s02"][0]; n = kid("nina", (-3.45, 1.9), toward((-3.45, 1.9), c, (-1, 1.4), 0.5))
    if ph == "a":
        jp, zp = (-1.5, 1.5), (-2.8, 1.2); j = kid("jay", jp, face(jp, (jp[0] + 5, jp[1] - 1.6))); run_pose(j, "Left"); dir_check([j], (1, -0.2))
        z = kid("zibo", zp, toward(zp, c, jp, 0.45)); zibo_relaxed(z, 0.25)
    else:
        jp, zp = (-0.5, 1.4), (-1.65, 1.1); j = kid("jay", jp, toward(jp, c, zp, 0.55)); safe_lean(j, "Head", fwd=8); z = kid("zibo", zp, toward(zp, c, jp, 0.42)); shrug(z); safe_lean(z, "Head", fwd=-5)
    end("s02" + ph, [j, z, n])


CAM["s03"] = ((-0.60, -2.1, 1.15), (-0.35, 1.4, 0.83), 33.5)


def scene_s03(ph):
    c = CAM["s03"][0]; jp, zp = (-0.45, 1.4), (-1.5, 1.3); j = kid("jay", jp, toward(jp, c, (4, 1), 0.12)); z = kid("zibo", zp, toward(zp, c, jp, 0.55))
    lx = 2.3 if ph == "a" else 4.1; l = Animal("lion_stand", (lx, 8.0), 78)                       # the lion walks off to the right, towards the library
    if ph == "b": point_at(j, "Left", j.j("LeftArm") + Vector((3, -0.9, 0.15))); safe_lean(j, "Head", twist=10)
    end("s03" + ph, [j, z, l])


CAM["s04"] = ((-2.7, -2.2, 1.05), (-2.75, 1.5, 0.72), 34)


def scene_s04(ph):
    c = CAM["s04"][0]; np_, zp = (-2.95, 1.5), (-2.28, 1.35); n = kid("nina", np_, toward(np_, c, zp, 0.12)); z = kid("zibo", zp, toward(zp, c, np_, 0.10)); hold_hands(n, z, "Left", "Right")
    if ph == "b": point_at(n, "Right", n.j("RightArm") + Vector((-3, -0.9, 0.12))); safe_lean(z, "Head", fwd=-4)
    end("s04" + ph, [n, z], (lambda c: ((c.x + 0.25, c.y - 1.5, c.z + 0.15), tuple(c)))(n.j("LeftHand")))


MK = ((-45.00, 3.0, "eat"), (-44.22, 3.1, "siteat"), (-43.44, 3.0, "up"), (-42.66, 3.1, "siteat"), (-41.92, 3.1, "eat"))
CAM["s05"] = ((-42.75, -2.45, 1.30), (-42.75, 3.0, 1.33), 30.5); CAM["s06"] = CAM["s05"]


def five(c, look=0.0):
    return [monkey(i + 1, (x, y), toward((x, y), c, (x + (3 if i % 2 else -3), y - 1), 0.12), p, "Right" if i % 2 else "Left") for i, (x, y, p) in enumerate(MK)]


NZ = ((-40.72, 2.35), (-41.36, 2.15))


def scene_s05(ph):
    c = CAM["s05"][0]; ms = five(c); np_, zp = NZ; mid = (-43.6, 2.6); n = kid("nina", np_, toward(np_, c, mid if ph == "a" else zp, 0.55))
    z = kid("zibo", zp, toward(zp, c, mid if ph == "a" else np_, 0.50))
    if ph == "b": z.aim("RightArm", (-0.92, -0.10, -0.05)); z.aim("RightForeArm", (-0.96, 0.10, 0.12)); z.aim("RightHand", (-0.96, 0.10, 0.1), (0, -0.2, 1)); safe_lean(z, "Head", fwd=-8); safe_lean(n, "Head", fwd=8)
    end("s05" + ph, [n, z] + ms, (lambda c: ((c.x + 0.1, c.y - 2.2, c.z + 0.25), tuple(c)))((ms[0].j("Spine2") + ms[1].j("Spine2")) / 2))


def scene_s06(ph):
    c = CAM["s06"][0]; ms = five(c); np_, zp = NZ; n = kid("nina", np_, toward(np_, c, (-46, 3), 0.30 if ph == "a" else 0.08)); z = kid("zibo", zp, toward(zp, c, np_, 0.45))
    if ph == "a": point_at(n, "Right", ms[0].j("Spine2"))
    else: wave(n, "Right", 0.80)
    end("s06" + ph, [n, z] + ms, (lambda c: ((c.x + -0.1, c.y - 1.7, c.z + 0.1), tuple(c)))(n.j("RightHand")))


CAM["s07"] = ((-42.55, 0.15, 1.20), (-42.50, 5.0, 0.92), 29)


def scene_s07(ph):
    c = CAM["s07"][0]; np_, zp = (-43.95, 3.75), (-44.75, 4.35); door = (-42.0, 5.2); n = kid("nina", np_, toward(np_, c, door, 0.42)); z = kid("zibo", zp, toward(zp, c, door, 0.5))
    P = ((-42.95, 5.5), (-42.45, 6.0), (-42.02, 5.2), (-41.50, 5.95), (-41.02, 5.4)) if ph == "a" else ((-43.55, 5.75), (-42.95, 6.05), (-41.15, 6.05), (-40.60, 5.65), (-39.90, 5.95))
    ms = [monkey(i + 1, p, toward(p, c, np_, 0.45), ("stand", "eat", "eat", "stand", "up")[i] if ph == "a" else ("stand", "wave", "stand", "up", "stand")[i], "Right" if i % 2 else "Left") for i, p in enumerate(P)]
    if ph == "a": polite(n, "Right")
    else: palm_up(n, "Left", n.cdir(Vector((1, 0.6, 0)))); safe_lean(n, "Spine1", fwd=6); safe_lean(n, "Head", fwd=6)
    end("s07" + ph, [n, z] + ms)


CAM["s08"] = ((41.95, -2.6, 1.20), (42.05, 2.4, 0.86), 32); CAM["s09"] = CAM["s08"]; JL, LL = (40.7, 1.0), (43.3, 2.6)


def scene_s08(ph):
    c = CAM["s08"][0]; l = Animal("lion_sit", LL, toward(LL, c, JL, 0.25)); j = kid("jay", JL, toward(JL, c, LL, 0.50 if ph == "a" else 0.18))
    if ph == "b": one_finger(j, "Right")
    end("s08" + ph, [j, l], (lambda c: ((c.x + 0.0, c.y - 1.4, c.z + 0.05), tuple(c)))(j.j("RightHand")))


def scene_s09(ph):
    c = CAM["s09"][0]; l = Animal("lion_stand" if ph == "a" else "lion_lie", LL, toward(LL, c, JL, 0.45 if ph == "a" else 0.30)); j = kid("jay", JL, toward(JL, c, LL, 0.48)); palms_down(j, 0.30 if ph == "a" else -0.28)
    end("s09" + ph, [j, l])


CAM["s10"] = ((4.2, -4.9, 1.12), (4.2, -1.0, 0.74), 34)


def scene_s10(ph):
    c = CAM["s10"][0]; jp, zp, np_ = (3.15, -0.9), (4.2, -1.2), (5.25, -0.9); j = kid("jay", jp, toward(jp, c, zp, 0.45)); n = kid("nina", np_, toward(np_, c, zp, 0.45)); z = kid("zibo", zp, -24 if ph == "a" else 22); shrug(z)
    safe_lean(j, "Head", fwd=8); safe_lean(n, "Head", fwd=8)
    end("s10" + ph, [j, z, n])


CAM["s11"] = ((7.30, -4.9, 1.30), (7.35, -0.5, 1.06), 31)


def scene_s11(ph):
    c = CAM["s11"][0]; np_, zp = (6.75, -0.85), (5.85, -1.0); n = kid("nina", np_, toward(np_, c, zp if ph == "a" else SIGN, 0.35 if ph == "a" else 0.12)); z = kid("zibo", zp, toward(zp, c, np_, 0.50)); safe_lean(z, "Head", fwd=-8)
    if ph == "b": point_at(n, "Left", Vector((SIGN[0] - 0.45, SIGN[1] - 0.12, 1.72)))
    h = Animal("horse", (8.9 if ph == "a" else 10.9, 3.6), 80)                                      # the horse trots past, into the park
    end("s11" + ph, [n, z, h])


CAM["s12"] = ((11.35, -2.9, 1.20), (11.45, 1.6, 0.86), 31)


def scene_s12(ph):
    c = CAM["s12"][0]; h = Animal("horse", (13.0, 2.3), -22); jp, np_, zp = (12.05, 1.45), (10.75, 1.2), (9.95, 1.0); j = kid("jay", jp, toward(jp, c, (13.0, 2.0), 0.25 if ph == "b" else 0.6)); n = kid("nina", np_, toward(np_, c, zp, 0.35)); z = kid("zibo", zp, toward(zp, c, np_, 0.42))
    mn, mx = bbox(h.objs); pet(j, "Left", h, Vector((12.80, 1.95, 0.98)))
    if ph == "a": z.aim("LeftArm", (0.92, -0.2, 0.0)); z.aim("LeftForeArm", (0.94, -0.1, 0.2))
    else: thumbs_up(j, "Right"); palm_up(n, "Left", n.cdir(Vector((1, -0.2, 0))))
    end("s12" + ph, [j, n, z, h], (lambda c: ((c.x + -0.5, c.y - 1.7, c.z + 0.15), tuple(c)))((j.j("RightHand") + j.j("LeftHand")) / 2))


CAM["s13"] = ((10.95, -2.75, 1.15), (10.95, 1.3, 0.80), 32)


def scene_s13(ph):
    c = CAM["s13"][0]; np_ = (11.85, 0.95) if ph == "a" else (12.2, 1.2); zp = (10.85, 0.65); lp = (9.25, 2.3) if ph == "a" else (9.65, 2.0); area((11.2, -2.6, 2.6), (11.2, 1.3, 0.8), 2.5, 130, (1.0, 0.96, 0.90), "s13_fill"); l = Animal("lion_stand" if ph == "a" else "lion_sit", lp, toward(lp, c, np_, 0.40))
    n = kid("nina", np_, toward(np_, c, lp, 0.35)); z = kid("zibo", zp, toward(zp, c, np_, 0.40)); z.aim("RightArm", (-0.92, 0.0, 0.0)); z.aim("RightForeArm", (-0.94, 0.15, 0.15))
    if ph == "b": no_no(n); safe_lean(n, "Spine1", fwd=-6); safe_lean(n, "Head", twist=14)
    end("s13" + ph, [n, z, l])


CAM["s14"] = ((11.3, -2.6, 1.12), (11.3, 1.2, 0.85), 33)


def scene_s14(ph):
    c = CAM["s14"][0]; jp, np_, zp = (11.0, 1.1), (12.15, 1.2), (10.0, 0.95); n = kid("nina", np_, toward(np_, c, jp, 0.12)); k = hug_koala(n); j = kid("jay", jp, toward(jp, c, np_, 0.15 if ph == "a" else 0.30)); z = kid("zibo", zp, toward(zp, c, np_, 0.45))
    if ph == "b": palm_up(j, "Left", j.cdir(Vector((1, -0.1, 0)))); safe_lean(n, "Head", fwd=10, side=6)
    end("s14" + ph, [n, j, z, k], (lambda c: ((c.x + 0.5, c.y - 1.7, c.z + 0.05), tuple(c)))((n.j("RightHand") + n.j("LeftHand")) / 2))


CAM["s15"] = ((11.5, -5.2, 1.30), (11.5, 0.6, 0.86), 29)


def scene_s15(ph):
    c = CAM["s15"][0]; b = ph == "b"; n = kid("nina", (11.35, -0.9), 4); j = kid("jay", (12.5, 0.0), toward((12.5, 0), c, (11, 0), 0.15)); z = kid("zibo", (10.4, -0.5), toward((10.4, -0.5), c, (11, 0), 0.15))
    rigs = [n, j, z, Animal("horse", (13.5, 1.9), -14), Animal("lion_sit", (9.7, 1.5), 10), Animal("koala", (12.15, -1.2), -4)]
    P = ((8.75, 0.1), (9.45, -0.55), (13.2, -0.75), (14.05, -0.1), (12.0, 1.6)); kinds = ("wave", "stand", "wave", "stand", "wave") if b else ("stand",) * 5   # no bananas: a and b must hold the same props
    rigs += [monkey(i + 1, p, toward(p, c, (11.5, 0), 0.15), kinds[i], "Right" if p[0] < 11 else "Left") for i, p in enumerate(P)]
    if b: v_sign(n, "Right"); wave(j, "Right", 0.70); both_up(z)
    else: wave(n, "Right", 0.70)
    end("s15" + ph, rigs)


CAM["s16"] = ((-4.75, -5.0, 1.35), (-4.85, 2.0, 1.00), 28)


def scene_s16(ph):
    c = CAM["s16"][0]; zp, jp, np_ = (-5.5, 1.0), (-3.3, 0.1), (-2.3, 0.4); z = kid("zibo", zp, toward(zp, c, jp, 0.40)); j = kid("jay", jp, toward(jp, c, zp, 0.42)); n = kid("nina", np_, toward(np_, c, zp, 0.42))
    rigs = [z, j, n, Animal("horse", (-9.1, 2.6), 18), Animal("lion_sit", (-7.6, 1.2), 12), Animal("koala", (-6.4, 0.5), 8)]
    P = ((-8.15, 0.75), (-6.75, -0.15), (-4.72, 1.75), (-4.05, 1.10), (-1.25, 1.05)); kinds = ("stand", "wave", "wave", "wave", "stand") if ph == "b" else ("stand",) * 5   # no bananas
    rigs += [monkey(i + 1, p, toward(p, c, jp, 0.35), kinds[i], "Left" if p[0] < -5 else "Right") for i, p in enumerate(P)]
    if ph == "b": wave(j, "Right", 0.80); wave(n, "Left", 0.80); zwave(z, "Right")
    end("s16" + ph, rigs)


def scene_s17(ph):
    """the ship lifts off in daylight, Zibo waves inside the dome, Jay and Nina wave (same set-up as HWG7 S21, other light and angle)"""
    global finish, sunset
    f0, s0 = finish, sunset; sunset = lambda: None
    finish = lambda name, rigs, cam_, look, lens, cu=None: f0("s17" + ph, rigs, (0.35, -1.45, 1.50), (0.05, 5.0, 2.45), 25, cu)
    try: scene_s21(ph)
    finally: finish, sunset = f0, s0


# ======================= v2 (12/13): the arrival - hatch opens, the animals run out; "Oh no! My animals!" =======================
DOOR = (SHIP_POS.x, 0.97, 0.37, 0.34)        # round door on the ship's front: centre x, centre z, half width, half height (measured on s01a)


def ship_tree():
    V, P = [], []
    for o in so:
        if o.type != "MESH": continue
        M = o.matrix_world; b = len(V)
        V += [M @ v.co for v in o.data.vertices]; P += [[b + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(V, P)


def open_hatch():
    """the round door is open: a dark hole laid on the hull (follows its curve) + the door folded down as a ramp to the ground.
    returns ramp_z(y): height of the ramp's top surface at y (None off the ramp)"""
    bpy.context.view_layer.update(); B = ship_tree(); cx, cz, rx, rz = DOOR

    def hy(x, z):
        h = B.ray_cast(Vector((x, SHIP_POS.y - 4, z)), Vector((0, 1, 0)), 8); return h[0].y if h[0] else None
    log("SHIP hatch profile z:y", " ".join("%.2f:%s" % (z, ("%.3f" % hy(cx, z)) if hy(cx, z) else "-") for z in [0.40 + 0.05 * k for k in range(22)]))
    log("SHIP hatch width x:y", " ".join("%.2f:%s" % (x, ("%.3f" % hy(x, cz)) if hy(x, cz) else "-") for x in [cx - 0.6 + 0.1 * k for k in range(13)]))

    def disc(name, t0, t1, m, off):
        NA, NR = 64, 12; verts, faces = [], []
        for i in range(NR + 1):
            t = t0 + (t1 - t0) * i / NR
            for a in range(NA):
                g = 2 * math.pi * a / NA; x = cx + rx * t * math.cos(g); z = cz + rz * t * math.sin(g); y = hy(x, z)
                verts.append((x, (y if y is not None else SHIP_POS.y - 1.45) - off, z))
        for i in range(NR):
            for a in range(NA): faces.append((i * NA + a, i * NA + (a + 1) % NA, (i + 1) * NA + (a + 1) % NA, (i + 1) * NA + a))
        me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m); return o
    hole = mat("hatch_dark", (0.008, 0.014, 0.018), 1.0); hb_ = hole.node_tree.nodes["Principled BSDF"]
    if "Specular IOR Level" in hb_.inputs: hb_.inputs["Specular IOR Level"].default_value = 0.0     # 12/13 t1: the hole mirrored the sky (looked like glass)
    disc("hatch_hole", 0.002, 0.90, hole, 0.025)                                                    # 6 mm let the old door seam poke through
    disc("hatch_lip", 0.90, 1.0, mat("hatch_lip", (0.22, 0.25, 0.26), 0.5), 0.022)
    zb = cz - rz * 0.90; yb = hy(cx, zb) - 0.02; ye = yb - 0.80; L = math.hypot(yb - ye, zb); ang = math.atan2(zb, yb - ye); w = 2 * rx * 0.86; T = 0.05
    green = mat("ramp_g", (0.36, 0.60, 0.47), 0.5); silver = mat("ramp_s", (0.72, 0.74, 0.76), 0.35); dark = mat("ramp_d", (0.20, 0.30, 0.26), 0.6)
    nrm = Vector((0, -math.sin(ang), math.cos(ang)))          # up out of the ramp's top
    mid = Vector((cx, (yb + ye) / 2, zb / 2)) - nrm * (T / 2)
    box(tuple(mid), (w, L, T), green, "ramp", (ang, 0, 0))
    for s in (-1, 1): box(tuple(mid + Vector((s * w / 2, 0, 0)) + nrm * 0.02), (0.04, L, T + 0.04), silver, "ramp_rail", (ang, 0, 0))
    for t in (0.2, 0.4, 0.6, 0.8): box((cx, ye + (yb - ye) * t + nrm.y * 0.006, zb * t + nrm.z * 0.006), (w * 0.84, 0.035, 0.012), dark, "ramp_step", (ang, 0, 0))
    cyl((cx, yb, zb), 0.035, w + 0.02, silver, "ramp_hinge", (0, math.pi / 2, 0))
    log(f"SHIP ramp top ({cx:.2f},{yb:.3f},{zb:.3f}) foot y {ye:.3f} slope {math.degrees(ang):.1f} deg width {w:.2f}")
    return lambda y: zb * (y - ye) / (yb - ye) if ye <= y <= yb else None


def on_ramp(r, rz_):
    """stand a (grounded) rig on the sloping ramp: the lowest toe touches the ramp surface"""
    bpy.context.view_layer.update()
    toes = [r.j(f"{sd}ToeBase") for sd in ("Left", "Right")]; lift = max((rz_(t.y) or 0.0) - (t.z - r.rest_toe) for t in toes)
    r.root.location.z += max(0.0, lift) + 0.01; r.air = True; bpy.context.view_layer.update()


def startled(r):
    """kid jumps back: both hands up in front of the chest, palms out, leaning back; arms open until nothing touches head / body"""
    for k in range(6):                       # 12/13 t1: hands at chin height touched the hair/cap (13-16 hits) -> lower and wider each step
        e = 0.07 * k
        for sd, s in SXS:
            r.aim(f"{sd}Arm", ((0.50 + e) * s, -0.30, -0.81)); r.aim(f"{sd}ForeArm", ((0.30 + e) * s, -0.62, 0.72 - 0.05 * k))
            r.aim(f"{sd}Hand", ((0.15 + e) * s, -0.30, 0.94), (0, -1, 0)); r.curl(sd, 6, thumb=4)
        hh = own_hits(r); log(f"REACH {r.name} startled step {k} head {hh[0]} torso {hh[1]}")
        if sum(hh) == 0: break
    safe_lean(r, "Spine1", fwd=-5); safe_lean(r, "Neck", fwd=-4); safe_lean(r, "Head", fwd=-6)


def hands_on_head(z, look=None):
    """Zibo (egg body = head, short arms): "Oh no!" - both open hands up beside his face, palms toward it.
    12/13 t1/t2: his short arms cannot reach the top or the sides of the egg (miss 0.3, arms sink in) -> same pose both sides, opened until clear"""
    for k in range(8):
        e = 0.05 * k
        for sd, s in SXS:
            z.aim(f"{sd}Arm", ((0.80 + e) * s, -0.28, 0.32)); z.aim(f"{sd}ForeArm", ((0.12 + e) * s, -0.38, 0.92))
            z.aim(f"{sd}Hand", ((0.02 + e * 0.5) * s, -0.25, 0.97), (-s, -0.25, 0)); z.curl(sd, 10, thumb=5)
        hh = own_hits(z); log(f"REACH zibo oh-no step {k} head-hits {hh[0]}")
        if hh[0] == 0: break
    if look: safe_lean(z, "Head", twist=look)


CAM["o01"] = ((-4.6, -6.2, 1.50), (-4.9, 2.0, 1.00), 29)


def scene_o01(ph):
    # the hatch drops open and the animals pour out; Zibo, Jay and Nina jump back (Muse start frame)
    c = CAM["o01"][0]; rz_ = open_hatch(); door = (DOOR[0], SHIP_POS.y - 1.6)
    z = kid("zibo", (-4.35, 2.0), toward((-4.35, 2.0), c, door, 0.25)); both_up(z); safe_lean(z, "Head", fwd=-6)
    j = kid("jay", (-3.35, 1.45), toward((-3.35, 1.45), c, door, 0.6)); startled(j)
    n = kid("nina", (-2.55, 1.95), toward((-2.55, 1.95), c, door, 0.6)); startled(n)
    rigs = [z, j, n]; ms = []
    # take1/2: a monkey standing in front of the doorway made Muse keep pulling new monkeys out of it -> doorway and ramp empty
    for i, (p, d) in enumerate((((-5.85, 1.70), (-0.45, -1)), ((-5.25, 1.80), (-0.55, -1)), ((-6.55, 1.0), (-1, -0.55)), ((-7.55, 0.25), (-1, -0.3)), ((-5.05, 0.35), (-0.35, -1)))):
        m = monkey(i + 1, p, face(p, (p[0] + d[0], p[1] + d[1])), "run"); dir_check([m], d); ms.append(m)
    rigs += ms + [Animal("lion_stand", (-6.1, -0.55), face((-6.1, -0.55), (-7.6, -3.5))), Animal("horse", (-8.6, 1.9), face((-8.6, 1.9), (-11.6, 1.0))),
                  Animal("koala", (-6.45, 2.0), face((-6.45, 2.0), (-7.4, 0.5)))]
    end("o01" + ph, rigs, ((-5.0, -0.6, 1.0), (-5.45, 2.8, 0.7)))


CAM["o02"] = ((-4.25, -0.75, 0.95), (-4.40, 2.20, 0.75), 30)


def scene_o02(ph):
    # "Oh no! My animals!" Zibo, hands on his head, watches the last animals run off to the left (a = still in frame, b = gone)
    c = CAM["o02"][0]; open_hatch(); zp = (-4.5, 1.7)
    z = kid("zibo", zp, toward(zp, c, (-9.0, 0.5), 0.30)); hands_on_head(z, look=12 if ph == "b" else 6)
    j = kid("jay", (-3.55, 2.05), toward((-3.55, 2.05), c, (-8.0, 0.8), 0.55)); n = kid("nina", (-2.95, 2.55), toward((-2.95, 2.55), c, (-8.0, 0.8), 0.6))
    rigs = [z, j, n]
    if ph == "a":
        startled(j); startled(n)
        for i, p in ((3, (-5.45, 1.85)),):                              # t3: nearer ones filled the left edge
            m = monkey(i, p, face(p, (p[0] - 1, p[1] - 0.4)), "run"); dir_check([m], (-1, -0.4)); rigs.append(m)
        rigs.append(Animal("koala", (-5.95, 2.5), face((-5.95, 2.5), (-7.5, 1.8))))
    else:
        point_at(j, "Right", j.j("RightArm") + Vector((-3.0, -1.2, 0.0))); relaxed(n, 0.05); safe_lean(n, "Head", twist=-10)
    end("o02" + ph, rigs, (lambda h: ((h.x + 0.1, h.y - 1.3, h.z + 0.05), tuple(h)))(head_c(z)))


def scene_chk(ph):
    """line-up of every animal and monkey pose, then the three sets"""
    j = kid("jay", (-3.2, 0), 0); rigs = [j] + [Animal(g_, (x, 0), 0) for g_, x in (("lion_stand", -2.1), ("lion_sit", -1.0), ("lion_lie", 0.1), ("horse", 1.5), ("koala", 2.6)) if os.path.exists(f"{PROPS}/{g_}.glb")]
    for r in rigs: log("ROOM size", r.name, *["%.2f" % v for v in (bbox(r.objs)[1] - bbox(r.objs)[0])])
    shoot("chk_animals", (0, -6.5, 1.3), (0, 0, 0.75), 34, 0)
    ms = [monkey(i + 1, (-2.4 + i * 0.8, -2.0), 0, p) for i, p in enumerate(("stand", "eat", "up", "siteat", "sit", "run", "wave"))]; clearance(ms)
    shoot("chk_monkeys", (0, -5.8, 0.75), (0, -2.0, 0.42), 30, 0)
    if os.environ.get("CHK") == "m":
        for m_, n_ in ((ms[1], "eat"), (ms[2], "up"), (ms[3], "siteat"), (ms[5], "run")):
            c = m_.j("Spine2"); shoot("chk_m_" + n_, (c.x + 0.45, c.y - 1.7, c.z + 0.15), (c.x, c.y, c.z + 0.05), 48, 0)
        return
    shoot("chk_market", (SMX, -5.5, 1.6), (SMX, 7, 2.0), 24, 0); shoot("chk_library", (LBX, -8.5, 1.6), (LBX, 6, 3.2), 24, 0); shoot("chk_sign", (7.6, -4.6, 1.4), (7.8, -0.4, 1.3), 30, 0)


SIGNOBJ = [o for o in bpy.data.objects if o.name.startswith("st_") or o.name.startswith("stsign")]; log("ROOM sign objects", [o.name for o in SIGNOBJ])
BASE = set(bpy.data.objects); ERR = []
for shot in SHOTS:
    for o in SIGNOBJ: o.hide_render = shot[:3] in ("s10", "s12", "s13", "s14", "s15")
    try: globals()["scene_" + shot[:3]](shot[3:] or "a")
    except (Exception, SystemExit) as e:
        import traceback; ERR.append(shot); log("Error", shot, repr(e)); log(traceback.format_exc())
    for o in [o for o in bpy.data.objects if o not in BASE]: bpy.data.objects.remove(o, do_unlink=True)
    reset_ship_sky(); daylight(True)
    bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    log("SHOTDONE", shot)
if ERR: log("Error shots:", ",".join(ERR))
