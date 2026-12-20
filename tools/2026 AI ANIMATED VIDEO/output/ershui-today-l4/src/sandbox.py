r"""sandbox.py — 第4節 3D 沙盤（Blender 5.2，RunPod GPU Cycles；本機不開 Blender）。
全部程式建模（不用 Tripo）：桌上沙盤，後面低矮八卦山、前面濁水溪、八堡圳從溪邊取水口流進田裡、聚落在水圳旁長出來。
鏡頭 A（第 15–16 句，約 10.7 秒）：溪水流進水圳 → 分到田裡 → 田從黃土色變綠、再變金黃。
鏡頭 B（第 19 句，約 7.4 秒）：水圳旁一棟棟房子冒出來，越來越多，變成村莊。
用法（機器上）：blender -b --factory-startup --python sandbox.py -- <props(不用)> <out> <shots> <samples> <scale%>
  shots：A、B＝整段逐格（JPG）；A1,A140,B222＝只出那幾格檢查圖（PNG）。
"""
import bpy, bmesh, math, os, sys, random
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, SHOTS, SAMPLES, SCALE = argv[1], argv[2].split(","), int(argv[3]), int(argv[4])
FA, FB = int(os.environ.get("FA", "321")), int(os.environ.get("FB", "222"))   # 兩段格數（30 fps）
B0 = 1000                                                                    # 鏡頭 B 從第 1001 格開始
random.seed(7)

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene
col = sc.collection


# ---------- 材質 ----------
def mat(name, rgb, rough=.8, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*rgb, 1); p.inputs["Roughness"].default_value = rough
    if emit:
        p.inputs["Emission Color"].default_value = (*rgb, 1); p.inputs["Emission Strength"].default_value = emit
    return m


def key_color(m, f, rgb):
    p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Base Color"].keyframe_insert("default_value", frame=f)


def obj_from_bm(name, bm, m, loc=(0, 0, 0)):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for poly in me.polygons: poly.use_smooth = False
    o = bpy.data.objects.new(name, me); o.location = loc; col.objects.link(o)
    o.data.materials.append(m); return o


def box(name, cx, cy, z0, sx, sy, sz, m, origin_base=False):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co.x *= sx; v.co.y *= sy; v.co.z = (v.co.z + .5) * sz
    o = obj_from_bm(name, bm, m, (cx, cy, z0)); return o


SOIL = (0.34, 0.22, 0.12); WET = (0.20, 0.30, 0.40); GREEN = (0.16, 0.55, 0.12); GOLD = (0.86, 0.62, 0.12)
M_board = mat("board", (0.45, 0.28, 0.14), .6)
M_ground = mat("ground", (0.55, 0.66, 0.36))
M_ridge = mat("ridge", (0.50, 0.58, 0.32))
M_gravel = mat("gravel", (0.50, 0.48, 0.43), .95)
M_water = mat("water", (0.10, 0.42, 0.85), .08, .25)
M_bed = mat("bed", (0.30, 0.22, 0.14))
M_concrete = mat("concrete", (0.78, 0.78, 0.74), .7)
M_hill = mat("hill", (0.16, 0.42, 0.14))
M_tree = mat("tree", (0.12, 0.36, 0.11))
M_trunk = mat("trunk", (0.35, 0.22, 0.12))

# ---------- 沙盤底座 ----------
box("board", 0, 0, -0.62, 23, 14, 0.6, M_board)          # 12/20：板子頂面和地面同高 → 共面變全黑，板子降 2 mm
box("ground", 0, 0, -0.03, 22.4, 13.4, 0.025, M_ground)

# 濁水溪（前面）：礫石河床＋兩條水道
box("riverbed", 0, -5.0, 0.0, 22.4, 2.6, 0.02, M_gravel)
for k, (yy, w) in enumerate(((-4.6, 0.55), (-5.6, 0.42))):
    bm = bmesh.new()
    xs = [x * 0.5 for x in range(-22, 23)]
    for i in range(len(xs) - 1):
        x0, x1 = xs[i], xs[i + 1]; y0 = yy + 0.18 * math.sin(x0 * .5 + k); y1 = yy + 0.18 * math.sin(x1 * .5 + k)
        vs = [bm.verts.new((x0, y0 - w / 2, 0.035)), bm.verts.new((x1, y1 - w / 2, 0.035)), bm.verts.new((x1, y1 + w / 2, 0.035)), bm.verts.new((x0, y0 + w / 2, 0.035))]
        bm.faces.new(vs)
    obj_from_bm(f"river{k}", bm, M_water)
# 石頭點綴
for i in range(70):
    x = random.uniform(-11, 11); y = random.uniform(-6.2, -3.9)
    if abs(y + 4.6) < .35 or abs(y + 5.6) < .3: continue
    s = random.uniform(.06, .16)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=s)
    obj_from_bm(f"rock{i}", bm, M_concrete, (x, y, s * .4))

# 八卦山（後面，低矮圓頂）＋樹
for i, (x, y, sx, sy, sz) in enumerate(((-8, 5.6, 4.2, 1.6, 1.3), (-2.5, 5.9, 4.6, 1.5, 1.6), (3.5, 5.7, 4.0, 1.6, 1.2), (8.5, 5.9, 3.6, 1.4, 1.45))):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1)
    for v in bm.verts: v.co.x *= sx; v.co.y *= sy; v.co.z *= sz
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.01], context="VERTS")
    obj_from_bm(f"hill{i}", bm, M_hill, (x, y, 0))
for i in range(160):
    x = random.uniform(-10.8, 10.8); y = random.uniform(4.4, 6.6)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=random.uniform(.22, .38))
    # 放在山坡表面附近
    z = 0
    for (hx, hy, sx, sy, sz) in ((-8, 5.6, 4.2, 1.6, 1.3), (-2.5, 5.9, 4.6, 1.5, 1.6), (3.5, 5.7, 4.0, 1.6, 1.2), (8.5, 5.9, 3.6, 1.4, 1.45)):
        d = ((x - hx) / sx) ** 2 + ((y - hy) / sy) ** 2
        if d < 1: z = max(z, sz * math.sqrt(1 - d))
    obj_from_bm(f"tree{i}", bm, M_tree, (x, y, z + .12))

# ---------- 田（5 欄 × 3 列） ----------
COLS = [(-3 + i * 2.45, -1 + i * 2.45) for i in range(5)]
ROWS = [(-1.9, -0.4), (-0.05, 1.45), (1.8, 3.3)]
plots = []
for ci, (x0, x1) in enumerate(COLS):
    for ri, (y0, y1) in enumerate(ROWS):
        m_soil = mat(f"soil{ci}{ri}", SOIL, .9); m_rice = mat(f"rice{ci}{ri}", GREEN, .7)
        p = box(f"plot{ci}{ri}", (x0 + x1) / 2, (y0 + y1) / 2, 0.0, x1 - x0, y1 - y0, 0.03, m_soil)
        # 稻子：一排排小錐（合成一個物件，用 z 縮放長高）
        bm = bmesh.new()
        nx, ny = 9, 6
        for a in range(nx):
            for b in range(ny):
                cx = x0 + (a + .5) * (x1 - x0) / nx - (x0 + x1) / 2; cy = y0 + (b + .5) * (y1 - y0) / ny - (y0 + y1) / 2
                r = bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=.07, radius2=.015, depth=.32)
                for v in r["verts"]: v.co += Vector((cx, cy, .16))
        rice = obj_from_bm(f"rice{ci}{ri}", bm, m_rice, ((x0 + x1) / 2, (y0 + y1) / 2, 0.03))
        plots.append(dict(ci=ci, ri=ri, soil=m_soil, rice=rice, m_rice=m_rice, cx=(x0 + x1) / 2, cy=(y0 + y1) / 2))

# ---------- 八堡圳：溪邊取水口 → 沿田前面往東 → 兩條支渠往北 ----------
CW = 0.38
MAIN = [(-8.0, -4.35), (-8.0, -2.5), (9.6, -2.5)]
BR = [[(-0.775, -2.5), (-0.775, 3.55)], [(4.125, -2.5), (4.125, 3.55)]]


def canal_bed(pts, name):
    for i in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; L = math.hypot(x1 - x0, y1 - y0) + CW
        horiz = abs(x1 - x0) > abs(y1 - y0)
        box(f"{name}bed{i}", cx, cy, 0.0, L if horiz else CW, CW if horiz else L, 0.01, M_bed)
        # 水泥邊
        for s in (-1, 1):
            if horiz: box(f"{name}edge{i}{s}", cx, cy + s * (CW / 2 + .05), 0.0, L, .1, 0.09, M_concrete)
            else: box(f"{name}edge{i}{s}", cx + s * (CW / 2 + .05), cy, 0.0, .1, L, 0.09, M_concrete)


canal_bed(MAIN, "main"); [canal_bed(b, f"br{k}") for k, b in enumerate(BR)]
# 取水口閘門
box("gate", -8.0, -4.05, 0.0, 0.9, 0.25, 0.45, M_concrete)

WATER_SPEED = 0.18   # 每格前進距離（單位）
segs = []


def water_path(pts, f_start, name):
    """把水路切成 0.25 長的小段，依距離決定冒出來的格數。回傳終點到達格。"""
    dist = 0.0; f = f_start
    for i in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]; L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / .25))
        for k in range(n):
            a, b = k / n, (k + 1) / n
            sx, sy = x0 + (x1 - x0) * a, y0 + (y1 - y0) * a; ex_, ey = x0 + (x1 - x0) * b, y0 + (y1 - y0) * b
            horiz = abs(x1 - x0) > abs(y1 - y0); ln = L / n + .02
            o = box(f"{name}w{i}_{k}", (sx + ex_) / 2, (sy + ey) / 2, 0.0, ln if horiz else CW - .04, CW - .04 if horiz else ln, 0.06, M_water)
            fa = f_start + int((dist + L * a) / WATER_SPEED)
            o.scale = (1, 1, 0); o.keyframe_insert("scale", frame=max(1, fa - 1))
            o.scale = (1, 1, 1); o.keyframe_insert("scale", frame=fa + 3)
            segs.append(o)
        dist += L
    return f_start + int(dist / WATER_SPEED)


F_MAIN0 = 12
f_end_main = water_path(MAIN, F_MAIN0, "main")
# 支渠：主渠水到該 x 時開始
def arrive_main(x):
    d = 1.85 + (x - (-8.0)); return F_MAIN0 + int(d / WATER_SPEED)


br_end = []
for k, b in enumerate(BR):
    br_end.append(water_path(b, arrive_main(b[0][0]), f"br{k}"))

# 田：水到旁邊 → 變濕（WET），第 16 句開始稻子長高變綠，最後變金黃
F_GROW0 = int(os.environ.get("FGROW", "134"))
for p in plots:
    near = min(abs(p["cx"] - b[0][0]) for b in BR)
    f_wet = arrive_main(p["cx"] - 1) + int((p["cy"] + 2.5) / WATER_SPEED) + int(near * 3)
    f_wet = max(20, min(f_wet, F_GROW0 - 6))
    key_color(p["soil"], 1, SOIL); key_color(p["soil"], f_wet, SOIL); key_color(p["soil"], f_wet + 10, WET)
    g0 = F_GROW0 + int((p["ci"] + p["ri"]) * 4)
    p["rice"].scale = (0.001, 0.001, 0.001); p["rice"].keyframe_insert("scale", frame=1); p["rice"].keyframe_insert("scale", frame=g0)   # 長之前完全看不到（不留底座小點）
    p["rice"].scale = (1, 1, 1.0); p["rice"].keyframe_insert("scale", frame=g0 + 60)
    key_color(p["m_rice"], 1, GREEN); key_color(p["m_rice"], g0 + 70, GREEN); key_color(p["m_rice"], min(FA - 15, g0 + 140), GOLD)

# ---------- 聚落（鏡頭 B）：水圳旁一棟棟冒出來 ----------
WALLS = [(0.92, 0.90, 0.84), (0.95, 0.93, 0.88), (0.72, 0.36, 0.26), (0.86, 0.80, 0.68)]
ROOFS = [(0.55, 0.20, 0.14), (0.38, 0.38, 0.40), (0.62, 0.30, 0.18)]
MW = [mat(f"wall{i}", c, .8) for i, c in enumerate(WALLS)]; MR = [mat(f"roof{i}", c, .7) for i, c in enumerate(ROOFS)]
spots = []
for gx in range(14):
    for gy in range(13):
        x = -10.6 + gx * 0.52 + random.uniform(-.08, .08); y = -3.5 + gy * 0.55 + random.uniform(-.08, .08)
        if x > -4.4 or y > 3.6: continue
        if abs(x - (-8.0)) < 0.55 and y < -2.2: continue          # 南北向水圳
        if abs(y - (-2.5)) < 0.55: continue                         # 東西向主渠
        if y < -3.55: continue
        spots.append((x, y))
random.shuffle(spots)
def dcanal(p):
    x, y = p
    d1 = abs(x + 8.0) if y < -2.2 else 9; d2 = abs(y + 2.5) if x > -8.3 else 9
    return min(d1, d2, math.hypot(x + 8.0, y + 2.5))
spots.sort(key=lambda p: dcanal(p) + random.uniform(0, .9))
spots = spots[:46]
houses = []
for i, (x, y) in enumerate(spots):
    w, d, h = random.uniform(.34, .44), random.uniform(.3, .4), random.uniform(.28, .5)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co.x *= w; v.co.y *= d; v.co.z = (v.co.z + .5) * h
    # 斜屋頂（三角柱）
    rh = .16; e = .04
    v = [bm.verts.new(c) for c in ((-w / 2 - e, -d / 2 - e, h), (w / 2 + e, -d / 2 - e, h), (w / 2 + e, d / 2 + e, h), (-w / 2 - e, d / 2 + e, h),
                                    (-w / 2 - e, 0, h + rh), (w / 2 + e, 0, h + rh))]
    roof = [bm.faces.new((v[0], v[1], v[5], v[4])), bm.faces.new((v[3], v[4], v[5], v[2])), bm.faces.new((v[0], v[4], v[3])), bm.faces.new((v[1], v[2], v[5]))]
    me = bpy.data.meshes.new(f"house{i}"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(f"house{i}", me); o.location = (x, y, 0); col.objects.link(o)
    o.data.materials.append(MW[i % len(MW)]); o.data.materials.append(MR[i % len(MR)])
    for poly in me.polygons: poly.material_index = 1 if poly.center.z > h + .001 or (poly.normal.z > .3 and poly.center.z > h) else 0
    o.rotation_euler.z = random.choice((0, math.pi / 2)) if dcanal((x, y)) > 1.2 else 0
    fb = B0 + 14 + int(i * (FB - 50) / len(spots))
    o.scale = (0, 0, 0); o.keyframe_insert("scale", frame=1); o.keyframe_insert("scale", frame=fb)
    o.scale = (1.15, 1.15, 1.15); o.keyframe_insert("scale", frame=fb + 5)
    o.scale = (1, 1, 1); o.keyframe_insert("scale", frame=fb + 9)
    houses.append(o)

# ---------- 燈光、天空 ----------
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
bgn = w.node_tree.nodes["Background"]; bgn.inputs["Color"].default_value = (0.62, 0.80, 0.98, 1); bgn.inputs["Strength"].default_value = 0.6
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 2.6; sun.angle = math.radians(8); sun.color = (1.0, 0.96, 0.88)
so = bpy.data.objects.new("sun", sun); col.objects.link(so); so.rotation_euler = (math.radians(48), math.radians(12), math.radians(-35))


# ---------- 鏡頭 ----------
def camera(name, keys):
    cd = bpy.data.cameras.new(name); cd.lens = 32
    cam = bpy.data.objects.new(name, cd); col.objects.link(cam)
    tgt = bpy.data.objects.new(name + "_t", None); col.objects.link(tgt)
    c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    for f, loc, look in keys:
        cam.location = loc; cam.keyframe_insert("location", frame=f)
        tgt.location = look; tgt.keyframe_insert("location", frame=f)
    return cam


camA = camera("camA", [(1, (-11.5, -12.5, 6.5), (-7.5, -3.6, 0)), (60, (-8.5, -11.5, 7.5), (-4.5, -2.6, 0)),
                       (130, (1.5, -12.5, 9.0), (2.5, 0.3, 0)), (FA, (3.0, -9.8, 7.2), (3.0, 0.8, 0))])
camB = camera("camB", [(B0 + 1, (-14.5, -9.0, 8.0), (-7.2, 0.2, 0)), (B0 + FB, (-12.0, -11.5, 6.6), (-6.8, -0.4, 0))])

# ---------- 渲染設定 ----------
sc.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for dev_type in ("OPTIX", "CUDA"):        # 12/20：get_devices() 在 5.2 抓不到 4090（三輪都用 CPU 算）→ 改 refresh_devices()，沒有 GPU 就停
    try:
        prefs.compute_device_type = dev_type; prefs.refresh_devices()
        if any(d.type == dev_type for d in prefs.devices): break
    except Exception as e: print("DEVERR", dev_type, e, flush=True)
for d in prefs.devices: d.use = d.type != "CPU"
if not any(d.use for d in prefs.devices) and not os.environ.get("CPU_OK"):
    print("Error: no GPU device", [(d.name, d.type) for d in prefs.devices], flush=True); sys.exit(3)
sc.cycles.device = "GPU"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.render.use_persistent_data = True
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080; sc.render.resolution_percentage = SCALE
sc.render.fps = 30
sc.view_settings.view_transform = "Standard"
print("DEVICES", [(d.name, d.type, d.use) for d in prefs.devices], flush=True)
print("WATER main end", f_end_main, "branches", br_end, "grow0", F_GROW0, flush=True)

os.makedirs(OUT, exist_ok=True)
for s in SHOTS:
    if s in ("A", "B"):
        sc.camera = camA if s == "A" else camB
        rng = range(1, FA + 1) if s == "A" else range(B0 + 1, B0 + FB + 1)
        sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 92
        for f in rng:
            sc.frame_set(f); fn = f if s == "A" else f - B0
            sc.render.filepath = os.path.join(OUT, f"{s}_{fn:04d}.jpg"); bpy.ops.render.render(write_still=True)
            if fn % 30 == 0: print(f"FRAME {s} {fn}", flush=True)
        print(f"SHOTDONE {s}", flush=True)
    else:
        sh, fn = s[0], int(s[1:])
        sc.camera = camA if sh == "A" else camB
        sc.frame_set(fn if sh == "A" else B0 + fn)
        sc.render.image_settings.file_format = "PNG"
        sc.render.filepath = os.path.join(OUT, f"check_{s}.png"); bpy.ops.render.render(write_still=True)
        print(f"SHOTDONE {s}", flush=True)
