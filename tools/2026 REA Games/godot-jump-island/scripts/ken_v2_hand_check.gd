extends SceneTree
## 人物特寫檢查（T-pose 全身＋臉＋雙手手指往掌心彎 0°／35°／75°）。
## MODEL=res://... PREFIX=名稱  Godot --path . --resolution 1100x800 -s scripts/ken_v2_hand_check.gd
## 手指彎曲軸用骨頭幾何算（T-pose 掌心朝下 → 往下彎），符合真實手的彎法。
const SHOTS := "res://tools/ken_v2_ref/anim_check"
var cam: Camera3D
var sk: Skeleton3D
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
func _curl(side: String, deg: float) -> void:
	for f in ["Index", "Middle", "Ring", "Pinky"]:
		for k in [1, 2, 3]:
			var bi := sk.find_bone("mixamorig_%sHand%s%d" % [side, f, k])
			var ci := sk.find_bone("mixamorig_%sHand%s%d" % [side, f, k + 1])
			var rest_g := sk.get_bone_global_rest(bi)
			var dir := (sk.get_bone_global_rest(ci).origin - rest_g.origin).normalized()
			var axis_w := dir.cross(Vector3.DOWN).normalized()
			var axis_l := (rest_g.basis.orthonormalized().inverse() * axis_w).normalized()
			sk.set_bone_pose_rotation(bi, sk.get_bone_rest(bi).basis.get_rotation_quaternion() * Quaternion(axis_l, deg_to_rad(deg)))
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
	var model := OS.get_environment("MODEL")
	var pre := OS.get_environment("PREFIX")
	var tgt: Node3D = (load(model) as PackedScene).instantiate()
	root.add_child(tgt)
	sk = _find(tgt, "Skeleton3D")
	await _shot(Vector3(0, 0.5, 2.6), Vector3(0, 0.5, 0), pre + "_tpose_front")
	await _shot(Vector3(0, 0.5, -2.6), Vector3(0, 0.5, 0), pre + "_tpose_back")
	await _shot(Vector3(2.6, 0.5, 0), Vector3(0, 0.5, 0), pre + "_tpose_side")
	await _shot(Vector3(0, 0.8, 1.1), Vector3(0, 0.78, 0), pre + "_face")
	for side in ["Left", "Right"]:
		var h := sk.global_transform * sk.get_bone_global_rest(sk.find_bone("mixamorig_%sHandMiddle1" % side)).origin
		var sgn := 1.0 if side == "Left" else -1.0
		for deg in [0, 35, 75]:
			_curl(side, deg)
			await _shot(h + Vector3(0, 0.05, 0.42), h, "%s_hand_%s_%d_front" % [pre, side, deg])
			await _shot(h + Vector3(0.42 * sgn, 0.05, 0.02), h, "%s_hand_%s_%d_tip" % [pre, side, deg])
		_curl(side, 0)
	quit()
func _shot(pos: Vector3, tgt: Vector3, name: String) -> void:
	cam.look_at_from_position(pos, tgt)
	for i in 3:
		await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path(SHOTS) + "/" + name + ".png")
