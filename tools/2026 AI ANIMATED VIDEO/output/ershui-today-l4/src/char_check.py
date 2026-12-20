r"""char_check.py — Tripo 人物模型檢查圖（Blender 5.2，RunPod GPU；本機不開 Blender）。
用法：blender -b --factory-startup --python char_check.py -- <props> <out> <shots> <samples> <scale%>
props/C1_boy_rigged.glb（或環境變數 CHAR 指定檔名）
shots：FRONT、BACK、SIDE（T-pose 全身＋地板）、HANDL、HANDR（手背面）、HANDL2、HANDR2（掌心面）、DOWN（雙手放下）、WAVE（右手揮手）
規則：特寫不開景深；log 印 BONES、TRIS、FLOOR（腳底到地板距離）、GPU 裝置。
"""
import bpy, math, os, sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:]
PROPS, OUT, SHOTS, SAMPLES, SCALE = argv[0], argv[1], argv[2].split(","), int(argv[3]), int(argv[4])
CHAR = os.environ.get("CHAR", "C1_boy_rigged.glb")
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; col = sc.collection
bpy.ops.import_scene.gltf(filepath=os.path.join(PROPS, CHAR))
arm = next(o for o in sc.objects if o.type == "ARMATURE")
for o in sc.objects:   # 12/20：glTF 匯入會多一顆骨頭顯示用的 Icosphere（沒有父物件）→ 不算進身體、不渲染
    if o.type == "MESH" and o.parent is None: o.hide_render = True; o.hide_viewport = True
meshes = [o for o in sc.objects if o.type == "MESH" and o.parent == arm]
bpy.context.view_layer.update()
tris = sum(sum(len(p.vertices) - 2 for p in m.data.polygons) for m in meshes)
print("BONES", len(arm.pose.bones), "TRIS", tris, flush=True)


def world_bbox():
    dg = bpy.context.evaluated_depsgraph_get(); lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
    for m in meshes:
        e = m.evaluated_get(dg); me = e.to_mesh()
        for v in me.vertices:
            w = e.matrix_world @ v.co; lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
        e.to_mesh_clear()
    return lo, hi


lo, hi = world_bbox(); H = hi.z - lo.z; C = (lo + hi) / 2
print("SCENE size", tuple(round(x, 3) for x in (hi - lo)), "lo", tuple(round(x, 3) for x in lo), "hi", tuple(round(x, 3) for x in hi), "arm", tuple(arm.location), tuple(arm.scale), flush=True)
for m in meshes: print("SCENE mesh", m.name, "parent", m.parent.name if m.parent else None, "loc", tuple(round(x, 3) for x in m.matrix_world.translation), flush=True)
# 地板（白灰，檢查有沒有浮起來）
bpy.ops.mesh.primitive_plane_add(size=H * 6, location=(C.x, C.y, lo.z)); floor = bpy.context.active_object
fm = bpy.data.materials.new("floor"); fm.use_nodes = True; fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.75, 0.75, 0.72, 1); floor.data.materials.append(fm)
print("FLOOR", "feet-to-floor 0.000 (地板放在最低頂點)", flush=True)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.82, 0.86, 0.92, 1)
w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 3.0; so = bpy.data.objects.new("sun", sun); col.objects.link(so)
so.rotation_euler = (math.radians(45), 0, math.radians(-25))

PB = {b.name.split(":")[-1]: b for b in arm.pose.bones}
for nm in ("LeftToe_End", "RightToe_End", "LeftFoot", "Hips", "HeadTop_End"):
    print("SCENE bone", nm, tuple(round(x, 3) for x in (arm.matrix_world @ PB[nm].head)), flush=True)


def head_tail(pb):
    return arm.matrix_world @ pb.head, arm.matrix_world @ pb.tail


def aim(name, target):
    """把骨頭（在世界空間）轉到指向 target 方向，子骨頭跟著走。"""
    pb = PB[name]; bpy.context.view_layer.update()
    h, t = head_tail(pb); d = (t - h).normalized(); q = d.rotation_difference(Vector(target).normalized())
    hw = pb.head.copy()   # armature 空間
    Rm = (arm.matrix_world.inverted().to_3x3() @ q.to_matrix() @ arm.matrix_world.to_3x3()).to_4x4()
    pb.matrix = Matrix.Translation(hw) @ Rm @ Matrix.Translation(-hw) @ pb.matrix
    bpy.context.view_layer.update()


def rest():
    for pb in arm.pose.bones: pb.matrix_basis = Matrix()
    bpy.context.view_layer.update()


SIDE_L = 1 if head_tail(PB["LeftHand"])[0].x > C.x else -1   # 左手在 +x 還是 -x
FRONT_Y = -1   # glTF 匯入後人物面向 -y


def camera(loc, look, lens=50):
    cd = bpy.data.cameras.new("c"); cd.lens = lens; cd.dof.use_dof = False
    cam = bpy.data.objects.new("c", cd); col.objects.link(cam); cam.location = loc
    d = Vector(look) - Vector(loc); cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); sc.camera = cam
    return cam


sc.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for dev_type in ((os.environ["DEV"],) if os.environ.get("DEV") else ("OPTIX", "CUDA")):   # 12/20：有的主機 OptiX 核心載不進來 → DEV=CUDA（仍是 GPU）
    try:
        prefs.compute_device_type = dev_type; prefs.refresh_devices()
        if any(d.type == dev_type for d in prefs.devices): break
    except Exception as e: print("DEVERR", dev_type, e, flush=True)
for d in prefs.devices: d.use = d.type != "CPU"
if not any(d.use for d in prefs.devices):
    print("Error: no GPU device", flush=True); sys.exit(3)
sc.cycles.device = "GPU"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080; sc.render.resolution_percentage = SCALE
sc.view_settings.view_transform = "Standard"
print("DEVICES", [(d.name, d.type, d.use) for d in prefs.devices], flush=True)

os.makedirs(OUT, exist_ok=True)
for s in SHOTS:
    rest()
    if s == "DOWN":
        for side, nm in ((SIDE_L, "Left"), (-SIDE_L, "Right")):
            aim(nm + "Arm", (side * 0.22, 0.0, -1)); aim(nm + "ForeArm", (side * 0.12, -0.08, -1))
    if s in ("WAVE", "WAVEC"):
        aim("LeftArm", (SIDE_L * 0.22, 0, -1)); aim("LeftForeArm", (SIDE_L * 0.12, -0.08, -1))
        aim("RightArm", (-SIDE_L * 0.85, -0.1, 0.45)); aim("RightForeArm", (-SIDE_L * 0.15, -0.15, 1)); aim("RightHand", (-SIDE_L * 0.05, -0.1, 1))
    bpy.context.view_layer.update()
    if s in ("FRONT", "DOWN", "WAVE"): camera((C.x, C.y - H * 3.3, lo.z + H * 0.6), (C.x, C.y, lo.z + H * 0.48))
    elif s == "WAVEC": camera((C.x, C.y - H * 0.75, lo.z + H * 0.85), (C.x, C.y, lo.z + H * 0.8))     # 揮手上半身特寫
    elif s == "BACK": camera((C.x, C.y + H * 3.3, lo.z + H * 0.6), (C.x, C.y, lo.z + H * 0.48))
    elif s == "SIDE": camera((C.x + H * 3.3, C.y, lo.z + H * 0.6), (C.x, C.y, lo.z + H * 0.48))
    elif s == "FEET": camera((C.x + H * 0.35, C.y - H * 0.55, lo.z + H * 0.12), (C.x, C.y, lo.z + H * 0.05))   # 腳和地板接觸
    elif s.startswith("HAND"):
        nm = "Left" if s.startswith("HANDL") else "Right"; h, _ = head_tail(PB[nm + "Hand"]); _, t = head_tail(PB[nm + "HandMiddle4"])
        mid = (h + t) / 2; r = (t - h).length * 2.2
        if s.endswith("2"): camera((mid.x, mid.y - r * 0.3, mid.z - r * 1.6), tuple(mid), 60)    # 從下方看掌心
        else: camera((mid.x, mid.y - r * 1.4, mid.z + r * 0.9), tuple(mid), 60)                  # 前上方看手背
    sc.render.filepath = os.path.join(OUT, f"check_{CHAR.split('_')[0]}_{s}.png"); bpy.ops.render.render(write_still=True)
    print(f"SHOTDONE {s}", flush=True)
