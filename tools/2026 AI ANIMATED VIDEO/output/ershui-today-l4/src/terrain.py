r"""terrain.py — 真實地形立體地圖（Blender 5.2，RunPod GPU；本機不開 Blender）。
資料：props/terrain.npz、props/terrain_meta.json（prep_terrain.py 產生；內政部 20 m DEM＋Copernicus GLO-30，40 m 格）。
1 單位＝1 公里，高度誇張 3 倍；北＝+y。
鏡頭：T1 二水上空起飛、T2 拉遠到集集攔河堰（八堡圳水線長出來）、T3 光化村、T4 飛向八卦台地南緣（淺山）、T5 龍仔頭山（示意範圍）。
每次渲染把地點在畫面上的位置寫進 <out>/poi_<shot>.json（給 2D 引擎疊中文標籤）。
用法：blender -b --factory-startup --python terrain.py -- <props> <out> <shots> <samples> <scale%>
  shots：T1、T2…＝整段逐格 JPG；T1_150＝只出那一格 PNG。
"""
import bpy, bmesh, math, os, sys, json, random
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:]
PROPS, OUT, SHOTS, SAMPLES, SCALE = argv[0], argv[1], argv[2].split(","), int(argv[3]), int(argv[4])
FRAMES = {"T1": 300, "T2": 150, "T3": 120, "T4": 240, "T5": 200, "TU": 150, "TK": 150}
EX = 3.0
random.seed(5)
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; col = sc.collection
bpy.context.preferences.edit.keyframe_new_interpolation_type = "BEZIER"

T = np.load(os.path.join(PROPS, "terrain.npz")); META = json.load(open(os.path.join(PROPS, "terrain_meta.json"), encoding="utf-8"))
dem, bed, main = T["dem"], T["bed"], T["main"]; bedsoft, wsoft = T["bedsoft"], T["wsoft"]; NY, NX = dem.shape; RES = META["res"] / 1000.0
Z0 = float(dem.min())
def gx2x(gx): return (gx - NX / 2) * RES
def gy2y(gy): return (NY / 2 - gy) * RES
def hz(gx, gy):
    x, y = int(np.clip(gx, 0, NX - 1)), int(np.clip(gy, 0, NY - 1)); return (float(dem[y, x]) - Z0) / 1000 * EX


# ---------- 地面網格＋頂點色 ----------
gyy, gxx = np.gradient(dem, META["res"]); slope = np.degrees(np.arctan(np.hypot(gxx, gyy)))
rng = np.random.default_rng(3)
patch = rng.random(((NY + 7) // 6 + 1, (NX + 9) // 8 + 1))[np.arange(NY)[:, None] // 6, np.arange(NX)[None, :] // 8]   # 田塊（約 240×320 m）
fine = rng.random((NY, NX))
col_rgb = np.zeros((NY, NX, 3), np.float32)
field = np.stack([0.42 + 0.18 * patch, 0.62 + 0.12 * patch, 0.20 + 0.06 * patch], -1)            # 稻田：黃綠～綠
forest = np.stack([0.10 + 0.05 * fine, 0.30 + 0.08 * fine, 0.10 + 0.04 * fine], -1)              # 樹林
plateau = np.stack([0.30 + 0.10 * patch, 0.50 + 0.10 * patch, 0.18 + 0.05 * patch], -1)          # 台地上的茶園旱田
flat = (slope < 3.0) | ((dem < 130) & (slope < 9.0))   # 12/20：平地的路堤、鐵路堤不要變成暗綠樹林
col_rgb[:] = forest
col_rgb[flat & (dem < 160)] = field[flat & (dem < 160)]
col_rgb[flat & (dem >= 160)] = plateau[flat & (dem >= 160)]
gravel = np.stack([0.62 + 0.06 * fine, 0.60 + 0.06 * fine, 0.55 + 0.05 * fine], -1)   # 河床礫石（邊緣柔和混合）
col_rgb = col_rgb * (1 - bedsoft[..., None]) + gravel * bedsoft[..., None]
wcol = np.array([0.12, 0.45, 0.90], np.float32)                                          # 濁水溪主流：直接畫進地面顏色
col_rgb = col_rgb * (1 - wsoft[..., None]) + wcol * wsoft[..., None]

xs = gx2x(np.arange(NX)); ys = gy2y(np.arange(NY)); Z = (dem - Z0) / 1000 * EX
XX, YY = np.meshgrid(xs, ys); V = np.stack([XX, YY, Z], -1).reshape(-1, 3).astype(np.float32)
jj, ii = np.meshgrid(np.arange(NY - 1), np.arange(NX - 1), indexing="ij"); a = (jj * NX + ii).ravel()
Fc = np.stack([a, a + 1, a + NX + 1, a + NX], -1)
me = bpy.data.meshes.new("terrain"); me.from_pydata(V.tolist(), [], Fc.tolist()); me.update()
ca = me.color_attributes.new("c", "FLOAT_COLOR", "POINT")
flatc = np.concatenate([col_rgb.reshape(-1, 3), np.ones((NY * NX, 1), np.float32)], 1)
ca.data.foreach_set("color", flatc.ravel())
wa = me.color_attributes.new("w", "FLOAT_COLOR", "POINT")     # 12/20 詳解版：濁水溪發亮用（TK）
wfl = np.repeat(wsoft.reshape(-1, 1).astype(np.float32), 4, 1); wfl[:, 3] = 1; wa.data.foreach_set("color", wfl.ravel())
for p in me.polygons: p.use_smooth = True
terr = bpy.data.objects.new("terrain", me); col.objects.link(terr)
mt = bpy.data.materials.new("terrain"); mt.use_nodes = True; nt = mt.node_tree
attr = nt.nodes.new("ShaderNodeAttribute"); attr.attribute_name = "c"
bsdf = nt.nodes["Principled BSDF"]; nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"]); bsdf.inputs["Roughness"].default_value = .9
terr.data.materials.append(mt)
wat = nt.nodes.new("ShaderNodeAttribute"); wat.attribute_name = "w"
GLOWV = nt.nodes.new("ShaderNodeValue"); GLOWV.outputs[0].default_value = 0.0
mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
nt.links.new(wat.outputs["Fac"], mul.inputs[0]); nt.links.new(GLOWV.outputs[0], mul.inputs[1]); nt.links.new(mul.outputs[0], bsdf.inputs["Emission Strength"])
bsdf.inputs["Emission Color"].default_value = (0.35, 0.85, 1.0, 1)
# 底座側邊（像一塊立體地圖模型）
side = bpy.data.materials.new("side"); side.use_nodes = True; side.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.45, 0.30, 0.18, 1)
bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
for v in bm.verts: v.co.x *= NX * RES; v.co.y *= NY * RES; v.co.z = (v.co.z - .5) * .4 - .002
o = bpy.data.objects.new("base", bpy.data.meshes.new("base")); bm.to_mesh(o.data); bm.free(); o.data.materials.append(side); col.objects.link(o)

# ---------- 濁水溪主流（藍色水線，略高於河床） ----------
wm = bpy.data.materials.new("water"); wm.use_nodes = True; p = wm.node_tree.nodes["Principled BSDF"]
p.inputs["Base Color"].default_value = (0.12, 0.45, 0.90, 1); p.inputs["Roughness"].default_value = .1
p.inputs["Emission Color"].default_value = (0.12, 0.45, 0.90, 1); p.inputs["Emission Strength"].default_value = .4
wmask = main.copy()   # Blender 內建 python 沒有 scipy → 用 numpy 膨脹一格
wmask[1:] |= main[:-1]; wmask[:-1] |= main[1:]; wmask[:, 1:] |= main[:, :-1]; wmask[:, :-1] |= main[:, 1:]
bm = bmesh.new()
for j, i in []:   # 12/20：方塊水面會呈鋸齒 → 改畫進地面顏色
    x0, y0 = gx2x(i) - RES / 2, gy2y(j) + RES / 2; z = (float(dem[j, i]) - Z0) / 1000 * EX + .006
    v = [bm.verts.new((x0, y0, z)), bm.verts.new((x0 + RES, y0, z)), bm.verts.new((x0 + RES, y0 - RES, z)), bm.verts.new((x0, y0 - RES, z))]
    bm.faces.new(v)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
river = bpy.data.objects.new("river", bpy.data.meshes.new("river")); bm.to_mesh(river.data); bm.free(); river.data.materials.append(wm); col.objects.link(river)

# ---------- 八堡圳（示意水線，集集攔河堰 → 北岸 → 林先生廟 → 二水 → 往西的田） ----------
P = META["pois"]
# 12/20：改用 OSM 真實線段（北岸聯絡渠道 → 八堡圳 → 八堡一圳／二圳），相近端點（< 40 格）接起來補 OSM 缺的段
CG = META["canals"]; canal_objs = {}
def bridged(segs):
    segs = [list(s) for s in segs]; out = list(segs)
    for a in range(len(segs)):
        for b in range(a + 1, len(segs)):
            best = min(((math.dist(p, q), p, q) for p in (segs[a][0], segs[a][-1]) for q in (segs[b][0], segs[b][-1])), key=lambda t: t[0])
            if 0.5 < best[0] < 40: out.append([best[1], best[2]])
    return out
for gname, gsegs in CG.items():
    cu = bpy.data.curves.new("canal_" + gname, "CURVE"); cu.dimensions = "3D"
    for s in bridged(gsegs):
        sp = cu.splines.new("POLY"); sp.points.add(len(s) - 1)
        for k, (gx, gy) in enumerate(s): sp.points[k].co = (gx2x(gx), gy2y(gy), hz(gx, gy) + .02, 1)
    cu.bevel_depth = .02 if gname in ("北岸聯絡渠道", "八堡圳") else .015; cu.bevel_resolution = 3; cu.use_fill_caps = True
    cm = bpy.data.materials.new("canal_" + gname); cm.use_nodes = True; p = cm.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (0.25, 0.85, 1.0, 1); p.inputs["Emission Color"].default_value = (0.25, 0.85, 1.0, 1); p.inputs["Emission Strength"].default_value = 2.0
    o = bpy.data.objects.new("canal_" + gname, cu); o.visible_shadow = False; col.objects.link(o); cu.materials.append(cm); canal_objs[gname] = o
print("CANALS", {k: len(v) for k, v in CG.items()}, flush=True)

# ---------- 二水市街小房子（示意，光化村一帶平地） ----------
hm = [bpy.data.materials.new(f"h{i}") for i in range(3)]
for m, c in zip(hm, ((0.92, 0.90, 0.84), (0.85, 0.45, 0.32), (0.80, 0.80, 0.82))): m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*c, 1)
cx, cy = P["二水車站"][:2]; houses = []
for k in range(140):
    a = random.uniform(0, 2 * math.pi); r = abs(random.gauss(0, 9))
    gx, gy = cx + math.cos(a) * r * 1.4, cy + math.sin(a) * r * .8
    if bed[int(gy), int(gx)] or slope[int(gy), int(gx)] > 4: continue
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    s = random.uniform(.028, .045)
    for v in bm.verts: v.co.x *= s; v.co.y *= s * .8; v.co.z = (v.co.z + .5) * s * random.uniform(.8, 1.6)
    o = bpy.data.objects.new(f"house{k}", bpy.data.meshes.new(f"house{k}")); bm.to_mesh(o.data); bm.free()
    o.location = (gx2x(gx), gy2y(gy), hz(gx, gy)); o.rotation_euler.z = random.uniform(-.2, .2); o.data.materials.append(hm[k % 3]); col.objects.link(o); houses.append(o)

# ---------- 龍仔頭山示意範圍（半透明綠圈，約 94 公頃＝半徑約 550 m） ----------
rm = bpy.data.materials.new("ring"); rm.use_nodes = True; p = rm.node_tree.nodes["Principled BSDF"]
p.inputs["Base Color"].default_value = (1.0, 0.85, 0.2, 1); p.inputs["Emission Color"].default_value = (1.0, 0.85, 0.2, 1); p.inputs["Emission Strength"].default_value = 1.5
rx, ry = P["龍仔頭山（示意）"][:2]
bm = bmesh.new(); N = 64
for k in range(N):
    a0, a1 = 2 * math.pi * k / N, 2 * math.pi * (k + 1) / N; pts = []
    for a in (a0, a1):
        for rr in (.53, .57):
            gx_, gy_ = rx + math.cos(a) * rr / RES, ry - math.sin(a) * rr / RES
            pts.append(bm.verts.new((gx2x(gx_), gy2y(gy_), hz(gx_, gy_) + .03)))
    bm.faces.new((pts[0], pts[1], pts[3], pts[2]))
ring = bpy.data.objects.new("ring", bpy.data.meshes.new("ring")); bm.to_mesh(ring.data); bm.free(); ring.data.materials.append(rm); col.objects.link(ring)

# ---------- 燈光、天空、霧 ----------
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes["Background"]; bg.inputs["Color"].default_value = (0.60, 0.78, 0.98, 1); bg.inputs["Strength"].default_value = 0.7
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 3.0; sun.angle = math.radians(6); sun.color = (1.0, 0.96, 0.88)
so = bpy.data.objects.new("sun", sun); col.objects.link(so); so.rotation_euler = (math.radians(50), math.radians(10), math.radians(-30))


def camera(name, keys, lens=30):
    cd = bpy.data.cameras.new(name); cd.lens = lens; cd.clip_end = 200
    cam = bpy.data.objects.new(name, cd); col.objects.link(cam)
    tgt = bpy.data.objects.new(name + "_t", None); col.objects.link(tgt)
    c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    for f, loc, look in keys:
        cam.location = loc; cam.keyframe_insert("location", frame=f); tgt.location = look; tgt.keyframe_insert("location", frame=f)
    return cam


def W(name, dx=0, dy=0, dz=0):
    gx, gy = P[name][:2]; return (gx2x(gx) + dx, gy2y(gy) + dy, hz(gx, gy) + dz)


_egx, _egy = P["二水車站"][:2]; _col = int(_egx); _rows = np.where(main[:, _col])[0]
_rgy = float(_rows[_rows > _egy].mean()) if (_rows > _egy).any() else float(_rows.mean())   # 二水車站正南方的濁水溪
P["濁水溪"] = [float(_col), _rgy, float(dem[int(_rgy), _col])]
_y0, _y1, _x0, _x1 = max(0, int(_egy) - 200), max(1, int(_egy) - 40), max(0, int(_egx) - 60), min(NX, int(_egx) + 120)
_sub = dem[_y0:_y1, _x0:_x1]; _j, _i = np.unravel_index(np.argmax(_sub), _sub.shape)
P["八卦山"] = [float(_x0 + _i), float(_y0 + _j), float(_sub[_j, _i])]
print("POI extra", P["濁水溪"], P["八卦山"], flush=True)
ES = W("二水車站"); JJ = W("集集攔河堰"); RV = W("濁水溪"); LZ = W("龍仔頭山（示意）"); MIAO = W("林先生廟")
CAMS = {
    "T1": camera("t1", [(1, (ES[0] - .6, ES[1] - 2.6, ES[2] + .9), (ES[0] + .6, ES[1] + .4, ES[2] + .1)),
                        (150, (ES[0] + 1.0, ES[1] - 6.5, 3.6), (ES[0] + 2.5, ES[1] + .8, .3)),
                        (300, (ES[0] + 3.0, ES[1] - 11.0, 7.0), (ES[0] + 4.5, ES[1] + 1.5, .2))]),
    "T2": camera("t2", [(1, (ES[0] + 3.0, ES[1] - 11.0, 7.0), (ES[0] + 4.5, ES[1] + 1.5, .2)),
                        (150, ((ES[0] + JJ[0]) / 2, ES[1] - 13.0, 9.0), ((ES[0] + JJ[0]) / 2, ES[1] + 1.0, .2))]),
    "TU": camera("tu", [(1, (RV[0] - 3.0, RV[1] - 1.6, RV[2] + 1.1), (RV[0] + 3.0, RV[1] + .2, RV[2] + .2)),
                        (150, (RV[0] - 1.4, RV[1] - 1.2, RV[2] + 1.0), (RV[0] + 5.0, RV[1] + .4, RV[2] + .4))]),
    "TK": camera("tk", [(1, (ES[0] + 3.0, ES[1] - 11.0, 7.0), (ES[0] + 4.5, ES[1] + 1.5, .2)),
                        (150, (ES[0] + 2.8, ES[1] - 9.8, 6.2), (ES[0] + 4.3, ES[1] + 1.3, .2))]),
    "T3": camera("t3", [(1, (ES[0] + .6, ES[1] - 2.6, 1.6), (ES[0], ES[1] + .2, ES[2])), (120, (ES[0] - .2, ES[1] - 2.2, 1.3), (ES[0], ES[1] + .1, ES[2]))]),
    "T4": camera("t4", [(1, (MIAO[0] - 1.0, MIAO[1] - 6.0, 2.2), (MIAO[0], MIAO[1] + 2.0, .6)), (240, (MIAO[0] + .2, MIAO[1] - 3.6, 2.4), (MIAO[0] + .4, MIAO[1] + 3.5, 1.2))]),
    "T5": camera("t5", [(1, (LZ[0] - 1.5, LZ[1] - 3.6, LZ[2] + 1.8), (LZ[0], LZ[1], LZ[2])), (200, (LZ[0] + 1.5, LZ[1] - 3.4, LZ[2] + 1.6), (LZ[0], LZ[1], LZ[2]))]),
}
# 圳：T2 依序出現（北岸聯絡渠道 20 → 八堡圳 55 → 一圳／二圳 85）；用縮放 bevel 粗細從 0 長出
CANAL_IN = {"北岸聯絡渠道": 20, "八堡圳": 55, "八堡一圳": 85, "八堡二圳": 85}
BEV = {k: o.data.bevel_depth for k, o in canal_objs.items()}
# 環：只在 T5 亮
ring.hide_render = True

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
print("SCENE terrain", NX, NY, "houses", len(houses), flush=True)


def setup(shot):
    sc.camera = CAMS[shot]; ring.hide_render = shot != "T5"
    if nt.animation_data: nt.animation_data_clear()
    GLOWV.outputs[0].default_value = 0.0
    if shot == "TK":       # 濁水溪整條慢慢發亮
        GLOWV.outputs[0].keyframe_insert("default_value", frame=10); GLOWV.outputs[0].default_value = 2.2; GLOWV.outputs[0].keyframe_insert("default_value", frame=45)
    for k, o in canal_objs.items():
        c_ = o.data
        if c_.animation_data: c_.animation_data_clear()
        if shot == "T2":
            c_.bevel_depth = 0.0; c_.keyframe_insert("bevel_depth", frame=CANAL_IN[k]); c_.bevel_depth = BEV[k]; c_.keyframe_insert("bevel_depth", frame=CANAL_IN[k] + 25)
        else:
            c_.bevel_depth = 0.0 if shot in ("T1", "TU", "TK") else BEV[k]


def poi_screen(shot, f):
    sc.frame_set(f); out = {}
    for k in P:
        co = world_to_camera_view(sc, sc.camera, Vector(W(k, dz=.03)))
        out[k] = [round(co.x, 4), round(1 - co.y, 4), round(co.z, 3)]
    return out


os.makedirs(OUT, exist_ok=True)
for s in SHOTS:
    sh, fn = (s.split("_") + [None])[:2]; setup(sh)
    if fn is None:
        sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 92; pj = {}
        for f in range(1, FRAMES[sh] + 1):
            pj[f] = poi_screen(sh, f); sc.render.filepath = os.path.join(OUT, f"{sh}_{f:04d}.jpg"); bpy.ops.render.render(write_still=True)
            if f % 30 == 0: print(f"FRAME {sh} {f}", flush=True)
        json.dump(pj, open(os.path.join(OUT, f"poi_{sh}.json"), "w", encoding="utf-8"), ensure_ascii=False)
    else:
        pj = poi_screen(sh, int(fn)); json.dump(pj, open(os.path.join(OUT, f"poi_{s}.json"), "w", encoding="utf-8"), ensure_ascii=False)
        sc.render.image_settings.file_format = "PNG"; sc.render.filepath = os.path.join(OUT, f"check_{s}.png"); bpy.ops.render.render(write_still=True)
    print(f"SHOTDONE {s}", flush=True)
