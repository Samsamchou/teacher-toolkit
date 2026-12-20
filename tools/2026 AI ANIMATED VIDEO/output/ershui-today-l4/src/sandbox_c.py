r"""sandbox_c.py — 三個故事詳解版：沙盤＋Tripo 3D 角色鏡頭（Blender 5.2，RunPod GPU；本機不開 Blender）。
沿用 sandbox2.py 的建模工具（exec 它 S2 之前的部分），畫風一致。每個鏡頭一個獨立小沙盤、各自一台鏡頭。
  S1 泥沙進田：濁水溪（混濁）→ 入水口 → 泥沙顆粒流進田、沉下去，田土從淺變深（變肥沃）
  C1 故事開頭：男孩、女孩站在沙盤田邊，女孩舉手發問
  C2 男孩想：右手托下巴、頭微歪（2D 引擎疊想像泡泡）
  C3 濁水米：兩人站在金黃稻田前的田埂，獼猴在旁邊揮手
props/：C1_boy_rigged.glb、C2_girl_rigged.glb、C3_macaque_rigged.glb（Tripo H3.1＋Mixamo 骨架）
用法：blender -b --factory-startup --python sandbox_c.py -- <props> <out> <shots> <samples> <scale%>
  shots：S1、C1…＝整段逐格 JPG；C2_40＝只出那一格 PNG（檢查圖）。log 印 FEET（腳底到地面距離）。
"""
import bpy, math, os, sys
from mathutils import Vector, Matrix

_here = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index("--python") + 1]))
_src = open(os.path.join(_here, "sandbox2.py"), encoding="utf-8").read()
exec(_src[:_src.index("# ================= S2")])          # mat/box/ball/cyl/pop/base/canal_bed/water_path/trees/plots/材質
PROPS = argv[0]
FRAMES = {"S1": 120, "C1": 180, "C2": 150, "C3": 210}
GROUND = -0.005          # base() 的地面頂部


# ---------- Tripo 角色 ----------
class Rig:
    def __init__(self, fname, loc, scale=1.0):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(PROPS, fname))
        new = [o for o in bpy.data.objects if o not in before]
        self.arm = next(o for o in new if o.type == "ARMATURE")
        for o in new:            # 12/20：匯入會多一顆骨頭顯示用 Icosphere（沒有父物件）
            if o.type == "MESH" and o.parent is None: o.hide_render = True; o.hide_viewport = True
        self.meshes = [o for o in new if o.type == "MESH" and o.parent == self.arm]
        self.arm.scale = (scale,) * 3; self.arm.location = (loc[0], loc[1], 0); bpy.context.view_layer.update()
        lo = self.bbox()[0]; self.arm.location.z = GROUND - lo.z; bpy.context.view_layer.update()
        self.PB = {b.name.split(":")[-1]: b for b in self.arm.pose.bones}
        for pb in self.arm.pose.bones: pb.rotation_mode = "QUATERNION"
        self.SL = 1 if self.ht("LeftHand")[0].x > self.arm.location.x else -1     # 左手在 +x（面向 -y）
        self.used = {"LeftArm", "LeftForeArm", "LeftHand", "RightArm", "RightForeArm", "RightHand", "Head"}; self.name = fname   # 每個姿勢都把這 7 根打關鍵影格（不然後來才用到的骨頭會從第 1 格就歪）
        print("FEET", fname, "ground", GROUND, "lowest", round(self.bbox()[0].z, 4), flush=True)

    def bbox(self):
        dg = bpy.context.evaluated_depsgraph_get(); lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
        for m in self.meshes:
            e = m.evaluated_get(dg); me = e.to_mesh()
            for v in me.vertices:
                w = e.matrix_world @ v.co; lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
            e.to_mesh_clear()
        return lo, hi

    def ht(self, nm):
        pb = self.PB[nm]; return self.arm.matrix_world @ pb.head, self.arm.matrix_world @ pb.tail

    def aim(self, nm, target):
        pb = self.PB[nm]; bpy.context.view_layer.update()
        h, t = self.ht(nm); q = (t - h).normalized().rotation_difference(Vector(target).normalized())
        hw = pb.head.copy(); A = self.arm.matrix_world.to_3x3().normalized()
        Rm = (A.inverted() @ q.to_matrix() @ A).to_4x4()
        pb.matrix = Matrix.Translation(hw) @ Rm @ Matrix.Translation(-hw) @ pb.matrix

    def rest(self):
        for pb in self.arm.pose.bones: pb.matrix_basis = Matrix()
        bpy.context.view_layer.update()

    def pose(self, f, aims):
        """f 格的姿勢：先回 T-pose，再依序（父→子）把骨頭轉到世界方向；所有用過的骨頭都打關鍵影格。"""
        self.rest()
        for nm, tg in aims: self.aim(nm, tg)
        bpy.context.view_layer.update()
        for nm in self.used: self.PB[nm].keyframe_insert("rotation_quaternion", frame=f)

    def down(self):
        s = self.SL
        return [("LeftArm", (s * .22, 0, -1)), ("LeftForeArm", (s * .12, -.08, -1)), ("LeftHand", (s * .08, -.1, -1)),
                ("RightArm", (-s * .22, 0, -1)), ("RightForeArm", (-s * .12, -.08, -1)), ("RightHand", (-s * .08, -.1, -1))]

    def keep_left_down(self):
        s = self.SL
        return [("LeftArm", (s * .22, 0, -1)), ("LeftForeArm", (s * .12, -.08, -1)), ("LeftHand", (s * .08, -.1, -1))]


def finish_keys():
    """骨架動畫用平滑補間（姿勢之間不要等速硬轉）。"""
    for a in bpy.data.actions:
        for fc in getattr(a, "fcurves", []):
            for kp in fc.keyframe_points: kp.interpolation = "BEZIER"


M_gold = mat("gold", GOLD, .6); M_muddy = mat("muddy", (0.48, 0.40, 0.28), .2, .1)
M_sand = mat("sand", (0.70, 0.58, 0.40), .9); M_path = mat("path", (0.62, 0.52, 0.36), .95)

# ================= S1 泥沙進田（ox=0） =================
O1 = 0.0; base(O1)
box("s1bed", O1, -2.3, 0.0, 12, 2.6, 0.02, M_gravel)
box("s1river", O1, -2.4, 0.0, 12, 1.6, 0.05, M_muddy)
S1_IN = [(0.0, -1.55), (0.0, 0.2)]
canal_bed([(O1 + x, y) for x, y in S1_IN], "s1", .5)
water_path([(O1 + x, y) for x, y in S1_IN], 1, "s1", speed=20, wdt=.5)
for o in bpy.data.objects:
    if o.name.startswith("s1w"): o.data.materials.clear(); o.data.materials.append(M_muddy)
s1plot = box("s1plot", O1, 1.6, 0, 4.4, 2.6, .03, None)
s1soil = mat("s1soil", (0.62, 0.52, 0.38), .9); s1plot.data.materials.append(s1soil)
key_input(s1soil, "Base Color", 1, (0.62, 0.52, 0.38, 1)); key_input(s1soil, "Base Color", 40, (0.62, 0.52, 0.38, 1))
key_input(s1soil, "Base Color", 100, (0.20, 0.13, 0.07, 1))
trees(O1, ((-5.8, -3.2), (1.0, 3.7)), 9); trees(O1, ((3.2, 5.8), (1.0, 3.7)), 9)
for i in range(36):      # 泥沙顆粒：從溪裡順著入水口流進田，散開後沉進土裡
    k = i / 36; f0 = 6 + int(k * 60); lane = ((i * 7) % 5 - 2) * .07
    g = ball(f"s1grain{i}", O1 + lane, -2.4, .09, .045, M_sand, 1)
    tx, ty = O1 + ((i * 13) % 9 - 4) * .45, 0.7 + ((i * 5) % 7) * .28
    g.location = (O1 + lane, -2.4, .09); g.keyframe_insert("location", frame=1); g.keyframe_insert("location", frame=f0)
    g.location = (O1 + lane, 0.3, .09); g.keyframe_insert("location", frame=f0 + 22)
    g.location = (tx, ty, .06); g.keyframe_insert("location", frame=f0 + 34)
    g.location = (tx, ty, -.02); g.keyframe_insert("location", frame=f0 + 50)
print("SCENE S1 grains 6-116, soil darkens 40-100", flush=True)

# ================= C1 開頭：女孩舉手（ox=40） =================
O_1 = 40.0; base(O_1)
canal_bed([(O_1 - 5.8, 0.7), (O_1 + 5.8, 0.7)], "c1"); water_path([(O_1 - 5.8, 0.7), (O_1 + 5.8, 0.7)], 1, "c1", speed=20)
plots(O_1, [(-5.4, -3.2), (-2.8, -0.6), (0.6, 2.8), (3.2, 5.4)], [(1.3, 3.2)])
trees(O_1, ((-5.8, 5.8), (3.4, 3.9)), 10)
box("c1path", O_1, -1.0, 0.0, 12, 1.2, .012, M_path)
GROUND_C1 = GROUND
boy1 = Rig("C1_boy_rigged.glb", (O_1 - .38, -1.0)); girl1 = Rig("C2_girl_rigged.glb", (O_1 + .38, -1.0))
for f in (1, 180): boy1.pose(f, boy1.down())
s = girl1.SL
girl1.pose(1, girl1.down()); girl1.pose(24, girl1.down())
girl1.pose(34, girl1.keep_left_down() + [("RightArm", (-s * .9, -.35, .15)), ("RightForeArm", (-s * .5, -.4, .75)), ("RightHand", (-s * .3, -.3, .9))])
UP = girl1.keep_left_down() + [("RightArm", (-s * .3, -.12, 1)), ("RightForeArm", (-s * .08, -.12, 1)), ("RightHand", (-s * .03, -.1, 1))]
girl1.pose(44, UP); girl1.pose(180, UP)

# ================= C2 男孩想（ox=80） =================
O_2 = 80.0; base(O_2)
box("c2bed", O_2, 2.6, 0.0, 12, 2.0, 0.02, M_gravel); box("c2river", O_2, 2.7, 0.0, 12, 1.2, 0.05, M_muddy)
plots(O_2, [(-5.4, -3.2), (-2.8, -0.6), (0.6, 2.8), (3.2, 5.4)], [(0.0, 1.4)])
box("c2path", O_2, -0.8, 0.0, 12, 1.2, .012, M_path)
boy2 = Rig("C1_boy_rigged.glb", (O_2, -0.7)); s = boy2.SL
boy2.pose(1, boy2.down()); boy2.pose(14, boy2.down())
boy2.pose(24, boy2.keep_left_down() + [("RightArm", (-s * .35, -.5, -.6)), ("RightForeArm", (-s * .05, -.85, .3)), ("RightHand", (s * .05, -.8, .5))])
CHIN = boy2.keep_left_down() + [("RightArm", (-s * .22, -.38, -1)), ("RightForeArm", (s * .32, -.42, .86)), ("RightHand", (s * .12, -.15, 1)),
                                ("Head", (-s * .14, -.02, 1))]
boy2.pose(34, CHIN); boy2.pose(150, CHIN)

# ================= C3 濁水米：金黃稻田＋獼猴揮手（ox=120） =================
O_3 = 120.0; base(O_3)
gold_plots = plots(O_3, [(-5.4, -3.0), (-2.6, -0.4), (0.4, 2.6), (3.0, 5.4)], [(-0.3, 1.6), (2.0, 3.8)])
for o in gold_plots: o.data.materials.clear(); o.data.materials.append(M_gold)
box("c3ridge", O_3, -1.0, 0.0, 12, 1.1, .012, M_path)
trees(O_3, ((-5.8, 5.8), (3.85, 3.95)), 8)
boy3 = Rig("C1_boy_rigged.glb", (O_3 - .55, -1.05)); girl3 = Rig("C2_girl_rigged.glb", (O_3 + .05, -1.05))
mac = Rig("C3_macaque_rigged.glb", (O_3 + .75, -1.0), scale=.62)
for r in (boy3, girl3):
    for f in (1, 210): r.pose(f, r.down())
s = mac.SL
mac.pose(1, mac.down()); mac.pose(16, mac.down())
for k, f in enumerate(range(28, 211, 11)):
    fa = (-s * .32, -.22, 1) if k % 2 == 0 else (s * .12, -.22, 1)
    mac.pose(f, mac.keep_left_down() + [("RightArm", (-s * .75, -.25, .6)), ("RightForeArm", fa), ("RightHand", fa)])
finish_keys()
print("SCENE C1 girl hand up 24-44; C2 chin 14-34; C3 macaque waves from 28", flush=True)

# ---------- 燈光、天空（同 sandbox2） ----------
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
bgn = w.node_tree.nodes["Background"]; bgn.inputs["Color"].default_value = (0.62, 0.80, 0.98, 1); bgn.inputs["Strength"].default_value = 0.6
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 2.6; sun.angle = math.radians(8); sun.color = (1.0, 0.96, 0.88)
so = bpy.data.objects.new("sun", sun); col.objects.link(so); so.rotation_euler = (math.radians(48), math.radians(12), math.radians(-35))


def camera(name, keys, lens=32):
    cd = bpy.data.cameras.new(name); cd.lens = lens; cd.dof.use_dof = False
    cam = bpy.data.objects.new(name, cd); col.objects.link(cam)
    tgt = bpy.data.objects.new(name + "_t", None); col.objects.link(tgt)
    c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    for f, loc, look in keys:
        cam.location = loc; cam.keyframe_insert("location", frame=f); tgt.location = look; tgt.keyframe_insert("location", frame=f)
    return cam


CAMS = {
    "S1": camera("cs1", [(1, (O1 + 2.6, -6.2, 3.4), (O1, -0.6, 0)), (120, (O1 + 1.6, -5.2, 3.6), (O1, 0.4, 0))]),
    "C1": camera("cc1", [(1, (O_1 + .7, -4.4, 1.15), (O_1, -0.9, .5)), (180, (O_1 + .45, -3.7, 1.0), (O_1, -0.9, .5))], 40),
    "C2": camera("cc2", [(1, (O_2 + .55, -2.55, .82), (O_2, -0.7, .62)), (150, (O_2 + .4, -2.25, .8), (O_2, -0.7, .63))], 40),
    "C3": camera("cc3", [(1, (O_3 + 1.6, -5.0, 1.7), (O_3 + .1, -0.6, .4)), (210, (O_3 + .9, -4.3, 1.45), (O_3 + .1, -0.7, .42))], 36),
}

sc.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for dev_type in ((os.environ["DEV"],) if os.environ.get("DEV") else ("OPTIX", "CUDA")):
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
for s_ in SHOTS:
    if "_" not in s_:
        sc.camera = CAMS[s_]; sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 92
        for f in range(1, FRAMES[s_] + 1):
            sc.frame_set(f); sc.render.filepath = os.path.join(OUT, f"{s_}_{f:04d}.jpg"); bpy.ops.render.render(write_still=True)
            if f % 30 == 0: print(f"FRAME {s_} {f}", flush=True)
    else:
        sh, fn = s_.split("_"); sc.camera = CAMS[sh]; sc.frame_set(int(fn))
        sc.render.image_settings.file_format = "PNG"
        sc.render.filepath = os.path.join(OUT, f"check_{s_}.png"); bpy.ops.render.render(write_still=True)
    print(f"SHOTDONE {s_}", flush=True)
