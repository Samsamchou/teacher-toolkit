extends SceneTree
## 新 Ken（assets/models/ken_v2.glb，T-pose、無動畫）接動作：
## 把舊 Ken（ken_rigged.glb 內建 walk／jump／idle）用 retarget.gd 轉到新骨架，
## 存成 assets/models/ken_v2_anims.res（AnimationLibrary），並拍檢查圖到 tools/ken_v2_ref/anim_check/。
## 執行（要開視窗）：Godot --path . --resolution 1100x800 -s scripts/ken_v2_bake.gd
const Retarget := preload("res://scripts/retarget.gd")
## 服裝版：MODEL=res://assets/outfits/ken_conductor.glb OUT=res://assets/outfits/ken_conductor_anims.res
var OUT := "res://assets/models/ken_v2_anims.res"
var MODEL := "res://assets/models/ken_v2.glb"
const SHOTS := "res://tools/ken_v2_ref/anim_check"
var cam: Camera3D

func _initialize() -> void:
	_run()

func _find(n: Node, cls: String) -> Node:
	if n.is_class(cls):
		return n
	for c in n.get_children():
		var r := _find(c, cls)
		if r:
			return r
	return null

func _run() -> void:
	var env := WorldEnvironment.new()
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color(0.82, 0.85, 0.9)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color.WHITE
	e.ambient_light_energy = 0.9
	env.environment = e
	root.add_child(env)
	var l := DirectionalLight3D.new()
	l.rotation_degrees = Vector3(-35, 25, 0)
	root.add_child(l)
	cam = Camera3D.new()
	cam.fov = 30
	root.add_child(cam)
	cam.current = true

	if OS.get_environment("MODEL") != "":
		MODEL = OS.get_environment("MODEL")
		OUT = OS.get_environment("OUT")
	var tgt: Node3D = (load(MODEL) as PackedScene).instantiate()
	root.add_child(tgt)
	var tsk: Skeleton3D = _find(tgt, "Skeleton3D")
	var src: Node3D = (load("res://assets/models/ken_rigged.glb") as PackedScene).instantiate()
	src.position = Vector3(-1.2, 0, 0)
	root.add_child(src)
	await process_frame
	var rt := Retarget.new()
	rt.src_root = src
	rt.src_ap = _find(src, "AnimationPlayer")
	rt.src_sk = _find(src, "Skeleton3D")
	var skel_path := String(tgt.get_path_to(tsk))
	var lib := AnimationLibrary.new()
	for nm in ["idle", "walk", "jump"]:
		rt.anim_name = nm
		var n := rt.bind(tsk)
		var a := _bake(rt, tsk, skel_path, nm != "jump")
		lib.add_animation(nm, a)
		print(nm, " bones=", n, " len=", a.length, " tracks=", a.get_track_count(), " hip_ratio=", rt.hip_ratio)
	var err := ResourceSaver.save(lib, OUT, ResourceSaver.FLAG_COMPRESS)
	print("saved ", OUT, " err=", err)
	quit()

func _shot(pos: Vector3, tgt: Vector3, name: String) -> void:
	cam.look_at_from_position(pos, tgt)
	for i in 3:
		await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path(SHOTS) + "/" + name + ".png")

# ---- 新 Ken 專用修正（符合現實的姿勢）----
# 1. 手指不用舊 Ken 的手指軌（轉過來會變爪子）：固定成「往掌心自然微彎」。
# 2. 新 Ken 身體寬、手臂短：上臂往外張 ARM_OUT 度，手不壓進身體。
const ARM_OUT := 12.0
const CURL := [18.0, 24.0, 18.0]   # 三節手指往掌心彎的角度
const THUMB := [8.0, 10.0, 8.0]

func _finger_q(sk: Skeleton3D, side: String, f: String, k: int, deg: float) -> Quaternion:
	var bi := sk.find_bone("mixamorig_%sHand%s%d" % [side, f, k])
	var ci := sk.find_bone("mixamorig_%sHand%s%d" % [side, f, k + 1])
	var rest_g := sk.get_bone_global_rest(bi)
	var dir := (sk.get_bone_global_rest(ci).origin - rest_g.origin).normalized()
	# T-pose 掌心朝下：四指往下（掌心）彎；拇指往掌心側（向下偏前）收
	var toward := Vector3.DOWN if f != "Thumb" else (Vector3.DOWN + Vector3(0, 0, -0.2)).normalized()
	var axis_w := dir.cross(toward).normalized()
	var axis_l := (rest_g.basis.orthonormalized().inverse() * axis_w).normalized()
	return sk.get_bone_rest(bi).basis.get_rotation_quaternion() * Quaternion(axis_l, deg_to_rad(deg))

func _fix_pose(sk: Skeleton3D) -> void:
	for side in ["Left", "Right"]:
		for f in ["Index", "Middle", "Ring", "Pinky", "Thumb"]:
			for k in [1, 2, 3]:
				var deg: float = (THUMB if f == "Thumb" else CURL)[k - 1]
				sk.set_bone_pose_rotation(sk.find_bone("mixamorig_%sHand%s%d" % [side, f, k]), _finger_q(sk, side, f, k, deg))
		# 上臂往外張：繞模型前後軸（Z）轉，換到父骨頭（肩膀）的座標
		var ai := sk.find_bone("mixamorig_%sArm" % side)
		var pi := sk.get_bone_parent(ai)
		var pg := sk.get_bone_global_pose(pi).basis.orthonormalized()
		var sgn := 1.0 if side == "Left" else -1.0
		var axis_p := (pg.inverse() * Vector3(0, 0, 1)).normalized()
		sk.set_bone_pose_rotation(ai, Quaternion(axis_p, deg_to_rad(ARM_OUT * sgn)) * sk.get_bone_pose_rotation(ai))

func _bake(rt, sk: Skeleton3D, skel_path: String, loop: bool) -> Animation:
	var a := Animation.new()
	var L: float = rt.length()
	a.length = L
	a.loop_mode = Animation.LOOP_LINEAR if loop else Animation.LOOP_NONE
	var tr := {}
	for b in rt.order:
		var ti := a.add_track(Animation.TYPE_ROTATION_3D)
		a.track_set_path(ti, NodePath("%s:%s" % [skel_path, sk.get_bone_name(b)]))
		tr[b] = ti
	var hp := a.add_track(Animation.TYPE_POSITION_3D)
	a.track_set_path(hp, NodePath("%s:%s" % [skel_path, sk.get_bone_name(rt.hips_t)]))
	var n := int(ceil(L * 30.0))
	for f in n + 1:
		var t := minf(f / 30.0, L)
		rt.apply_at(t)
		_fix_pose(sk)
		for b in rt.order:
			a.rotation_track_insert_key(tr[b], t, sk.get_bone_pose_rotation(b))
		a.position_track_insert_key(hp, t, sk.get_bone_pose_position(rt.hips_t))
	return a
