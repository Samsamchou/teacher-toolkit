r"""sandbox2.py — 三個故事詳解版的新沙盤鏡頭（Blender 5.2，RunPod GPU；本機不開 Blender）。
畫風沿用 sandbox.py（程式建模、桌上沙盤）。每個鏡頭是一個獨立小沙盤，放在不同的 x 位置，各自一台鏡頭，時間軸都從第 1 格開始。
  S2 竹籠引水（傳說）：竹籠裝石頭一個個排進溪裡 → 水轉彎流進圳
  S3 分水門：閘門升起 → 水分成一圳、二圳
  S4 提水遠近：遠的人走好久、近的人一下就到 → 水圳邊冒出第一棟房子
  S6 分水圳：施厝圳的水經分水圳流到十五庄圳，分水圳發亮
  S7 紅外線相機：相機綁在樹上，紅色感應範圍，動物走過時閃光
  S8 小西氏石櫟：樹苗長高、結果實
用法：blender -b --factory-startup --python sandbox2.py -- <props> <out> <shots> <samples> <scale%>
  shots：S2、S3…＝整段逐格 JPG（格數見 FRAMES）；S2_150＝只出那一格檢查圖 PNG。
"""
import bpy, bmesh, math, os, sys, random
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, SHOTS, SAMPLES, SCALE = argv[1], argv[2].split(","), int(argv[3]), int(argv[4])
FRAMES = {"S2": 300, "S3": 240, "S4": 270, "S6": 240, "S7": 210, "S8": 240}
random.seed(11)
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; col = sc.collection
bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"   # 走路、水流等速


def mat(name, rgb, rough=.8, emit=0.0, alpha=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*rgb, 1); p.inputs["Roughness"].default_value = rough
    if emit: p.inputs["Emission Color"].default_value = (*rgb, 1); p.inputs["Emission Strength"].default_value = emit
    if alpha < 1: p.inputs["Alpha"].default_value = alpha
    return m


def key_input(m, name, f, val):
    p = m.node_tree.nodes["Principled BSDF"]; p.inputs[name].default_value = val
    p.inputs[name].keyframe_insert("default_value", frame=f)


def obj_from_bm(name, bm, m, loc=(0, 0, 0), smooth=False):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for poly in me.polygons: poly.use_smooth = smooth
    o = bpy.data.objects.new(name, me); o.location = loc; col.objects.link(o)
    if m: o.data.materials.append(m)
    return o


def box(name, cx, cy, z0, sx, sy, sz, m):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co.x *= sx; v.co.y *= sy; v.co.z = (v.co.z + .5) * sz
    return obj_from_bm(name, bm, m, (cx, cy, z0))


def ball(name, x, y, z, r, m, sub=1, sx=1, sy=1, sz=1):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts: v.co.x *= sx; v.co.y *= sy; v.co.z *= sz
    return obj_from_bm(name, bm, m, (x, y, z), smooth=sub > 1)


def cyl(name, x, y, z, r, h, m, seg=12, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
    o = obj_from_bm(name, bm, m, (x, y, z)); o.rotation_euler = rot; return o


def pop(o, f, s=1.0, over=1.12):
    """f 格之前看不到，之後彈出來。"""
    o.scale = (0.001,) * 3; o.keyframe_insert("scale", frame=1); o.keyframe_insert("scale", frame=max(1, f))
    o.scale = (s * over,) * 3; o.keyframe_insert("scale", frame=f + 5)
    o.scale = (s,) * 3; o.keyframe_insert("scale", frame=f + 9)


SOIL = (0.34, 0.22, 0.12); WET = (0.20, 0.30, 0.40); GREEN = (0.16, 0.55, 0.12); GOLD = (0.86, 0.62, 0.12)
M_board = mat("board", (0.45, 0.28, 0.14), .6); M_ground = mat("ground", (0.55, 0.66, 0.36))
M_gravel = mat("gravel", (0.50, 0.48, 0.43), .95); M_water = mat("water", (0.10, 0.42, 0.85), .08, .25)
M_bed = mat("bed", (0.30, 0.22, 0.14)); M_concrete = mat("concrete", (0.78, 0.78, 0.74), .7)
M_tree = mat("tree", (0.12, 0.36, 0.11)); M_tree2 = mat("tree2", (0.20, 0.46, 0.16)); M_trunk = mat("trunk", (0.35, 0.22, 0.12))
M_bamboo = mat("bamboo", (0.72, 0.62, 0.34), .6); M_rock = mat("rock", (0.56, 0.55, 0.52), .9)
M_soil = mat("soilplot", SOIL, .9); M_rice = mat("rice", GREEN, .7)
M_skin = mat("skin", (0.86, 0.66, 0.50)); M_cloth = mat("cloth", (0.22, 0.32, 0.55)); M_cloth2 = mat("cloth2", (0.55, 0.30, 0.20))
M_hat = mat("hat", (0.80, 0.70, 0.45)); M_wood = mat("wood", (0.48, 0.32, 0.18)); M_metal = mat("metal", (0.35, 0.36, 0.38), .4)
M_wall = mat("wall", (0.92, 0.90, 0.84)); M_roof = mat("roof", (0.55, 0.20, 0.14), .7)
M_sign = mat("sign", (0.93, 0.88, 0.74), .7)


def base(ox, w=12, d=8):
    box(f"board{ox}", ox, 0, -0.62, w + .6, d + .6, 0.6, M_board); box(f"ground{ox}", ox, 0, -0.03, w, d, 0.025, M_ground)


CW = 0.38


def canal_bed(pts, name, wdt=CW):
    for i in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; L = math.hypot(x1 - x0, y1 - y0)
        ang = math.atan2(y1 - y0, x1 - x0)
        for part, (dy, ww, hh, m) in enumerate(((0, wdt, 0.01, M_bed), (wdt / 2 + .05, .1, .09, M_concrete), (-wdt / 2 - .05, .1, .09, M_concrete))):
            o = box(f"{name}c{i}_{part}", 0, 0, 0.0, L + wdt, ww, hh, m)
            o.location = (cx - math.sin(ang) * dy, cy + math.cos(ang) * dy, 0); o.rotation_euler.z = ang


def water_path(pts, f_start, name, speed=0.12, wdt=CW):
    dist = 0.0; objs = []
    for i in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]; L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / .22))
        ang = math.atan2(y1 - y0, x1 - x0)
        for k in range(n):
            a = (k + .5) / n
            o = box(f"{name}w{i}_{k}", 0, 0, 0.0, L / n + .03, wdt - .04, 0.06, M_water)
            o.location = (x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, 0); o.rotation_euler.z = ang
            fa = f_start + int((dist + L * k / n) / speed)
            o.scale = (1, 1, 0.001); o.keyframe_insert("scale", frame=1); o.keyframe_insert("scale", frame=max(1, fa))
            o.scale = (1, 1, 1); o.keyframe_insert("scale", frame=fa + 4); objs.append(o)
        dist += L
    return f_start + int(dist / speed)


def trees(ox, region, n, zf=lambda x, y: 0, big=1.0):
    (x0, x1), (y0, y1) = region
    for i in range(n):
        x, y = ox + random.uniform(x0, x1), random.uniform(y0, y1); z = zf(x, y)   # 12/20 修：要加 ox，不然樹都種到 S2
        h = random.uniform(.5, .9) * big
        cyl(f"tk{ox}_{i}", x, y, z + h / 2, .06 * big, h, M_trunk, 6)
        ball(f"cn{ox}_{i}", x, y, z + h + .25 * big, random.uniform(.3, .45) * big, random.choice((M_tree, M_tree2)), 1)


def plots(ox, cols, rows, gold=False, grow=None):
    out = []
    for ci, (x0, x1) in enumerate(cols):
        for ri, (y0, y1) in enumerate(rows):
            box(f"plot{ox}{ci}{ri}", ox + (x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, .03, M_soil)
            bm = bmesh.new(); nx, ny = 7, 5
            for a in range(nx):
                for b in range(ny):
                    cx = x0 + (a + .5) * (x1 - x0) / nx - (x0 + x1) / 2; cy = y0 + (b + .5) * (y1 - y0) / ny - (y0 + y1) / 2
                    r = bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=.07, radius2=.015, depth=.32)
                    for v in r["verts"]: v.co += Vector((cx, cy, .16))
            out.append(obj_from_bm(f"rice{ox}{ci}{ri}", bm, M_rice, (ox + (x0 + x1) / 2, (y0 + y1) / 2, .03)))
    return out


def person(name, x, y, m_cloth, yoke=False):
    """小人（約 0.55 高）：身體、頭、斗笠；yoke=True 肩上扁擔掛兩個水桶。全部掛在一個空物件下方便移動。"""
    root = bpy.data.objects.new(name, None); col.objects.link(root); root.location = (x, y, 0)
    parts = [cyl(name + "lg1", -.04, 0, .1, .025, .2, m_cloth, 6), cyl(name + "lg2", .04, 0, .1, .025, .2, m_cloth, 6),
             cyl(name + "bd", 0, 0, .3, .07, .22, m_cloth, 8), ball(name + "hd", 0, 0, .47, .065, M_skin, 2),
             obj_from_bm(name + "hat", _cone(.13, .05), M_hat, (0, 0, .53))]
    if yoke:
        parts += [cyl(name + "pole", 0, 0, .4, .012, .62, M_wood, 6, (0, math.pi / 2, 0))]
        for s in (-1, 1):
            parts += [cyl(name + f"rope{s}", s * .29, 0, .3, .004, .2, M_wood, 4), cyl(name + f"bk{s}", s * .29, 0, .16, .055, .1, M_wood, 10)]
    for p in parts: p.parent = root
    root.scale = (1.8,) * 3   # 12/20：原尺寸在畫面裡太小
    return root


def _cone(r, h):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=r, radius2=0.005, depth=h); return bm


# ================= S2 竹籠引水（ox=0） =================
O2 = 0.0; base(O2)
box("s2bed", O2, -1.6, 0.0, 12, 3.2, 0.02, M_gravel)
s2river = box("s2river", O2, -1.9, 0.0, 12, 1.5, 0.05, M_water)
for i in range(40):
    x, y = random.uniform(-5.8, 5.8), random.uniform(-3.1, -0.2)
    if -2.7 < y < -1.1: continue
    ball(f"s2rk{i}", O2 + x, y, .04, random.uniform(.06, .14), M_rock)
# 圳道：取水口在溪的北岸（x=-2），往北再往東
S2_CANAL = [(-2.0, -1.05), (-2.0, 1.2), (5.6, 1.2)]
canal_bed([(O2 + x, y) for x, y in S2_CANAL], "s2")
box("s2gateL", O2 - 2.42, -0.9, 0, .22, .3, .42, M_concrete); box("s2gateR", O2 - 1.58, -0.9, 0, .22, .3, .42, M_concrete)
plots(O2, [(-1.2, 0.8), (1.0, 3.0), (3.2, 5.2)], [(1.6, 3.4)])
trees(O2, ((-5.8, -3.0), (1.6, 3.7)), 14)
# 竹籠：一個個掉進溪裡，斜斜排成一道，從南岸伸向取水口下游，把水擠向取水口
cages = []
for i in range(6):
    t = i / 5; cx = O2 + 1.6 - t * 3.0; cy = -2.75 + t * 1.45
    root = bpy.data.objects.new(f"cage{i}", None); col.objects.link(root)
    c = cyl(f"cagec{i}", 0, 0, 0, .2, 1.05, M_bamboo, 10, (0, math.pi / 2, 0))
    wf = c.modifiers.new("wf", "WIREFRAME"); wf.thickness = .022; wf.use_replace = True
    c.parent = root
    for k in range(9):
        r = ball(f"cagest{i}_{k}", random.uniform(-.42, .42), random.uniform(-.1, .1), random.uniform(-.1, .1), random.uniform(.07, .1), M_rock)
        r.parent = root
    root.rotation_euler.z = math.radians(-26)
    f = 20 + i * 18
    root.location = (cx, cy, 2.2); root.keyframe_insert("location", frame=1); root.keyframe_insert("location", frame=f)
    root.location = (cx, cy, .18); root.keyframe_insert("location", frame=f + 10)
    cages.append(root)
F2_WATER = 20 + 6 * 18 + 14
water_path([(O2 + x, y) for x, y in [(-2.0, -1.6)] + S2_CANAL], F2_WATER, "s2", speed=.09)
print("SCENE S2 cages done at", 20 + 5 * 18 + 10, "water from", F2_WATER, flush=True)

# ================= S3 分水門（ox=40） =================
O3 = 40.0; base(O3)
S3_IN = [(0.0, -3.8), (0.0, -1.0)]
S3_L = [(0.0, -0.6), (-3.2, 1.2), (-3.2, 3.6)]; S3_R = [(0.0, -0.6), (3.2, 1.2), (3.2, 3.6)]
canal_bed([(O3 + x, y) for x, y in S3_IN], "s3in", .5)
canal_bed([(O3 + x, y) for x, y in S3_L], "s3l"); canal_bed([(O3 + x, y) for x, y in S3_R], "s3r")
box("s3gatehouse", O3, -0.75, 0, 1.6, .5, .55, M_concrete)
gates = []
for s in (-1, 1):
    g = box(f"s3gate{s}", O3 + s * .32, -0.48, .05, .42, .08, .42, M_metal)
    g.keyframe_insert("location", frame=40); g.location.z = .5; g.keyframe_insert("location", frame=70); gates.append(g)
water_path([(O3 + x, y) for x, y in S3_IN], 1, "s3in", speed=5, wdt=.5)
fl = water_path([(O3 + x, y) for x, y in S3_L], 72, "s3l"); fr = water_path([(O3 + x, y) for x, y in S3_R], 72, "s3r")
plots(O3, [(-5.6, -3.7), (-2.7, -0.8)], [(1.2, 3.6)]); plots(O3, [(0.8, 2.7), (3.7, 5.6)], [(1.2, 3.6)])
for s, nm in ((-1, "L"), (1, "R")):
    post = cyl(f"s3post{nm}", O3 + s * 1.6, 0.2, .3, .03, .6, M_wood, 6); sg = box(f"s3sign{nm}", O3 + s * 1.6, 0.18, .5, .7, .05, .32, M_sign)
trees(O3, ((-5.8, 5.8), (-3.8, -2.6)), 10)
print("SCENE S3 gates up 70, water ends", fl, fr, flush=True)

# ================= S4 提水遠近（ox=80） =================
O4 = 80.0; base(O4)
S4_CANAL = [(-5.8, -1.0), (5.8, -1.0)]
canal_bed([(O4 + x, y) for x, y in S4_CANAL], "s4"); water_path([(O4 + x, y) for x, y in S4_CANAL], 1, "s4", speed=20)
plots(O4, [(-5.4, -3.4), (-3.0, -1.0), (1.0, 3.0), (3.4, 5.4)], [(-3.6, -1.7)])
# 遠的家（後面右上）與近的提水點
farhouse = box("s4far", O4 + 4.2, 3.0, 0, .6, .5, .45, M_wall); box("s4farroof", O4 + 4.2, 3.0, .45, .7, .6, .12, M_roof)
near = person("s4near", O4 - 2.4, -0.55, M_cloth, True); far = person("s4farp", O4 + 4.2, 2.6, M_cloth2, True)
# 近的人：在水邊和 1 公尺外來回 3 趟；遠的人：從遠的家走到水邊（走好久，只走一趟）
for f, y in ((1, -0.55), (30, 0.6), (60, -0.55), (90, 0.6), (120, -0.55), (150, 0.6)):
    near.location = (O4 - 2.4, y, 0); near.keyframe_insert("location", frame=f)
far.location = (O4 + 4.2, 2.6, 0); far.keyframe_insert("location", frame=1)
far.location = (O4 + 3.6, -0.55, 0); far.keyframe_insert("location", frame=180)
for o, fr_ in ((near, 150), (far, 180)):     # 走路時上下小跳步
    for f in range(1, fr_, 8):
        o.location.z = 0.0; o.keyframe_insert("location", index=2, frame=f); o.location.z = .03; o.keyframe_insert("location", index=2, frame=f + 4)
first = box("s4first", O4 - 1.6, 0.25, 0, .6, .5, .45, M_wall); pop(first, 205)
fr4 = box("s4firstroof", O4 - 1.6, 0.25, .45, .7, .6, .12, M_roof); pop(fr4, 207)
trees(O4, ((-5.8, 5.8), (2.0, 3.8)), 12)
print("SCENE S4 near trips end 150, far arrives 180, house 205", flush=True)

# ================= S6 分水圳（ox=120） =================
O6 = 120.0; base(O6)
S6_A = [(-3.0, -3.8), (-3.0, 3.8)]; S6_B = [(3.0, -3.8), (3.0, 3.8)]; S6_X = [(-2.6, -1.4), (2.6, 1.4)]
canal_bed([(O6 + x, y) for x, y in S6_A], "s6a"); canal_bed([(O6 + x, y) for x, y in S6_B], "s6b"); canal_bed([(O6 + x, y) for x, y in S6_X], "s6x")
water_path([(O6 + x, y) for x, y in S6_A], 1, "s6a", speed=20)
fx = water_path([(O6 + x, y) for x, y in S6_X], 40, "s6x", speed=.08)
water_path([(O6 + 3.0, 1.4), (O6 + 3.0, 3.8)], fx, "s6b1", speed=.08); water_path([(O6 + 3.0, 1.4), (O6 + 3.0, -3.8)], fx, "s6b2", speed=.08)
glow = mat("glow", (0.35, 0.80, 1.0), .2, 0.0)
gx = box("s6glow", O6, 0, .065, 6.2, .3, .01, glow); gx.rotation_euler.z = math.atan2(2.8, 5.2)
key_input(glow, "Emission Strength", 1, 0.0); key_input(glow, "Alpha", 1, 0.0)
key_input(glow, "Emission Strength", 150, 0.0); key_input(glow, "Emission Strength", 175, 3.0)
glow.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (0.35, 0.80, 1.0, 1)
key_input(glow, "Alpha", 150, 0.0); key_input(glow, "Alpha", 175, 0.85)
post = cyl("s6post", O6 + .3, -.9, .35, .03, .7, M_wood, 6); box("s6sign", O6 + .3, -.92, .6, .9, .05, .36, M_sign)
plots(O6, [(-5.6, -3.6)], [(-3.6, -1.6), (-1.2, 0.8), (1.2, 3.2)]); plots(O6, [(3.6, 5.6)], [(-3.6, -1.6), (-1.2, 0.8), (1.2, 3.2)])
for i, (x, y) in enumerate(((-1.6, 1.8), (-1.0, 2.4), (-0.4, 2.0), (0.9, -2.2), (1.5, -1.8))):
    box(f"s6h{i}", O6 + x, y, 0, .45, .4, .38, M_wall); box(f"s6hr{i}", O6 + x, y, .38, .52, .46, .1, M_roof)
print("SCENE S6 branch water from 40 to", fx, "glow 150-175", flush=True)

# ================= S7 紅外線相機（ox=160） =================
O7 = 160.0; base(O7)
box("s7path", O7, -0.4, 0, 12, 1.0, .02, mat("path", (0.62, 0.52, 0.36), .95))
trees(O7, ((-5.8, 5.8), (0.6, 3.8)), 26, big=1.6); trees(O7, ((-5.8, -3.4), (-3.8, -1.4)), 5, big=1.4); trees(O7, ((3.8, 5.8), (-3.8, -1.4)), 5, big=1.4)
host = cyl("s7host", O7 + 0.8, 0.9, .9, .16, 1.8, M_trunk, 10); ball("s7hostc", O7 + 0.8, 0.9, 2.0, .7, M_tree, 1)
camb = box("s7cam", O7 + 0.8, 0.70, .55, .2, .12, .28, mat("camo", (0.30, 0.34, 0.22), .6))
cyl("s7strap", O7 + 0.8, 0.9, .69, .175, .04, mat("strap", (0.10, 0.10, 0.10)), 16)
lens = cyl("s7lens", O7 + 0.8, 0.635, .74, .04, .02, mat("lens", (0.05, 0.05, 0.08), .1), 12, (math.pi / 2, 0, 0))
ledm = mat("led", (1.0, 0.15, 0.1), .3, 0.0); led = ball("s7led", O7 + 0.86, 0.635, .63, .018, ledm)
# 紅色感應範圍（半透明扇形錐）
cone_m = mat("cone", (1.0, 0.2, 0.15), .5, 0.4, alpha=0.10)
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=24, radius1=0.02, radius2=0.8, depth=2.6)
cone = obj_from_bm("s7cone", bm, cone_m, (O7 + 0.8, -0.65, .45)); cone.rotation_euler = (math.radians(90), 0, 0)   # 尖端在相機、開口朝步道
# 動物（示意：灰褐色、身上深色斑點、尾巴長）從左走到右
an = bpy.data.objects.new("s7animal", None); col.objects.link(an)
fur = mat("fur", (0.55, 0.45, 0.32)); spot = mat("spot", (0.18, 0.14, 0.10))
pts = [ball("an_body", 0, 0, .2, .2, fur, 2, 1.7, .75, .75), ball("an_head", .36, 0, .28, .1, fur, 2),
       obj_from_bm("an_ear1", _cone(.035, .07), fur, (.38, .05, .38)), obj_from_bm("an_ear2", _cone(.035, .07), fur, (.38, -.05, .38)),
       cyl("an_tail", -.48, 0, .24, .025, .36, fur, 6, (0, math.radians(70), 0))]
for k in range(4): pts.append(cyl(f"an_leg{k}", (.18 if k < 2 else -.18), (.07 if k % 2 else -.07), .07, .025, .14, fur, 6))
for k in range(10): pts.append(ball(f"an_sp{k}", random.uniform(-.25, .25), random.choice((-1, 1)) * .14, random.uniform(.18, .3), .03, spot, 1, 1, .4, 1))
for p in pts: p.parent = an
an.location = (O7 - 5.0, -0.4, 0); an.keyframe_insert("location", frame=1)
an.location = (O7 + 5.0, -0.4, 0); an.keyframe_insert("location", frame=200)
for fc in an.animation_data.action.fcurves if an.animation_data and hasattr(an.animation_data.action, "fcurves") else []:
    for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
F7_IN = int(1 + (5.0 + 0.8 - 0.32 - 0.36) / 10 * 199)   # 頭進入感應範圍（步道上錐半徑約 0.32）
key_input(ledm, "Emission Strength", 1, 0.0); key_input(ledm, "Emission Strength", F7_IN, 0.0); key_input(ledm, "Emission Strength", F7_IN + 2, 30.0)
key_input(ledm, "Emission Strength", F7_IN + 40, 30.0); key_input(ledm, "Emission Strength", F7_IN + 44, 0.0)
flash = bpy.data.lights.new("flash", "POINT"); flash.color = (0.9, 0.95, 1.0); fo = bpy.data.objects.new("flash", flash); col.objects.link(fo)
fo.location = (O7 + 0.8, 0.5, .75); flash.energy = 0; flash.keyframe_insert("energy", frame=F7_IN + 3)
flash.energy = 60; flash.keyframe_insert("energy", frame=F7_IN + 5); flash.energy = 0; flash.keyframe_insert("energy", frame=F7_IN + 9)
print("SCENE S7 animal enters cone at", F7_IN, flush=True)

# ================= S8 小西氏石櫟樹苗（ox=200） =================
O8 = 200.0; base(O8, 8, 6)
ball("s8mound", O8, 0, 0, 1.1, M_soil, 2, 1, 1, .18)
trees(O8, ((-3.8, 3.8), (1.8, 2.8)), 8, big=1.3)
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=.06, radius2=.04, depth=1.0)
for v in bm.verts: v.co.z += .5          # 原點在根部，往上長
stem = obj_from_bm("s8stem", bm, M_trunk, (O8, 0, .16))
stem.scale = (1, 1, .05); stem.keyframe_insert("scale", frame=1); stem.keyframe_insert("scale", frame=20)
stem.scale = (1, 1, 1.2); stem.keyframe_insert("scale", frame=150)
crowns = []
for k, (dx, dy, dz, r) in enumerate(((0, 0, 1.25, .45), (.3, .1, 1.05, .32), (-.28, -.05, 1.1, .34), (.05, -.3, 1.0, .3), (0, .3, 1.45, .3))):
    c = ball(f"s8crown{k}", O8 + dx, dy, .18 + dz, r, M_tree2, 2)
    c.scale = (.001,) * 3; c.keyframe_insert("scale", frame=1); c.keyframe_insert("scale", frame=40 + k * 10)
    c.scale = (1, 1, 1); c.keyframe_insert("scale", frame=150 + k * 6); crowns.append(c)
acorn = mat("acorn", (0.45, 0.28, 0.12), .5)
for k in range(14):
    a = random.uniform(0, 2 * math.pi); r = random.uniform(.3, .5); z = random.uniform(.95, 1.55)
    o = ball(f"s8fruit{k}", O8 + math.cos(a) * r, math.sin(a) * r, .18 + z, .05, acorn, 2, 1, 1, 1.3)
    pop(o, 175 + k * 3)
print("SCENE S8 grow 20-150, fruits 175-214", flush=True)

# ---------- 燈光、天空 ----------
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
bgn = w.node_tree.nodes["Background"]; bgn.inputs["Color"].default_value = (0.62, 0.80, 0.98, 1); bgn.inputs["Strength"].default_value = 0.6
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 2.6; sun.angle = math.radians(8); sun.color = (1.0, 0.96, 0.88)
so = bpy.data.objects.new("sun", sun); col.objects.link(so); so.rotation_euler = (math.radians(48), math.radians(12), math.radians(-35))


def camera(name, keys, lens=32):
    cd = bpy.data.cameras.new(name); cd.lens = lens
    cam = bpy.data.objects.new(name, cd); col.objects.link(cam)
    tgt = bpy.data.objects.new(name + "_t", None); col.objects.link(tgt)
    c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    for f, loc, look in keys:
        cam.location = loc; cam.keyframe_insert("location", frame=f); tgt.location = look; tgt.keyframe_insert("location", frame=f)
    return cam


CAMS = {
    "S2": camera("c2", [(1, (O2 + 4.5, -8.5, 4.2), (O2 + 0.0, -1.6, 0)), (140, (O2 + 3.0, -7.2, 3.6), (O2 - 0.8, -1.4, 0)), (300, (O2 + 2.0, -7.5, 5.0), (O2 + 0.6, 0.2, 0))]),
    "S3": camera("c3", [(1, (O3 + 2.5, -7.8, 4.6), (O3, -0.6, 0)), (240, (O3 + 1.0, -6.8, 5.6), (O3, 0.8, 0))]),
    "S4": camera("c4", [(1, (O4 + 2.6, -6.4, 3.6), (O4 + 0.8, 0.6, 0.3)), (270, (O4 + 0.6, -5.6, 3.2), (O4 - 0.8, 0.0, 0.3))]),
    "S6": camera("c6", [(1, (O6 + 2.0, -8.8, 6.5), (O6, 0.0, 0)), (240, (O6 + 0.8, -7.4, 6.0), (O6, 0.2, 0))]),
    "S7": camera("c7", [(1, (O7 + 1.5, -5.2, 1.6), (O7 + 0.2, 0.0, .5)), (210, (O7 + 2.4, -4.6, 1.5), (O7 + 0.8, 0.2, .55))], 28),
    "S8": camera("c8", [(1, (O8 + 2.2, -4.6, 1.6), (O8, 0, .5)), (240, (O8 + 1.6, -4.0, 2.0), (O8, 0, .9))]),
}

sc.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for dev_type in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = dev_type; prefs.refresh_devices()
        if any(d.type == dev_type for d in prefs.devices): break
    except Exception as e: print("DEVERR", dev_type, e, flush=True)
for d in prefs.devices: d.use = d.type != "CPU"
if not any(d.use for d in prefs.devices):
    print("Error: no GPU device", [(d.name, d.type) for d in prefs.devices], flush=True); sys.exit(3)
sc.cycles.device = "GPU"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4
sc.render.use_persistent_data = True
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080; sc.render.resolution_percentage = SCALE; sc.render.fps = 30
sc.view_settings.view_transform = "Standard"
print("DEVICES", [(d.name, d.type, d.use) for d in prefs.devices], flush=True)

os.makedirs(OUT, exist_ok=True)
for s in SHOTS:
    if "_" not in s:
        sc.camera = CAMS[s]; sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 92
        for f in range(1, FRAMES[s] + 1):
            sc.frame_set(f); sc.render.filepath = os.path.join(OUT, f"{s}_{f:04d}.jpg"); bpy.ops.render.render(write_still=True)
            if f % 30 == 0: print(f"FRAME {s} {f}", flush=True)
    else:
        sh, fn = s.split("_"); sc.camera = CAMS[sh]; sc.frame_set(int(fn))
        sc.render.image_settings.file_format = "PNG"
        sc.render.filepath = os.path.join(OUT, f"check_{s}.png"); bpy.ops.render.render(write_still=True)
    print(f"SHOTDONE {s}", flush=True)
