extends SceneTree
## 新 Ken 動作檢查圖：每個動作抽 4 格，正面＋側面近拍。
## Godot --path . --resolution 1100x800 -s scripts/ken_v2_anim_check.gd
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
	var model := OS.get_environment("MODEL") if OS.get_environment("MODEL") != "" else "res://assets/models/ken_v2.glb"
	var anims := OS.get_environment("ANIMS") if OS.get_environment("ANIMS") != "" else "res://assets/models/ken_v2_anims.res"
	var pre := OS.get_environment("PREFIX") if OS.get_environment("PREFIX") != "" else "v2"
	var tgt: Node3D = (load(model) as PackedScene).instantiate()
	root.add_child(tgt)
	var ap := AnimationPlayer.new()
	tgt.add_child(ap)
	ap.add_animation_library("", load(anims))
	var only := OS.get_environment("ONLY")
	for nm in ["idle", "walk", "jump"]:
		if only != "" and only != nm:
			continue
		var L := ap.get_animation(nm).length
		for k in 4:
			ap.play(nm)
			ap.seek(L * (0.1 + 0.25 * k), true)
			ap.pause()
			await _shot(Vector3(0, 0.55, 2.3), Vector3(0, 0.5, 0), "%s_%s_%d_front" % [pre, nm, k])
			await _shot(Vector3(2.3, 0.55, 0), Vector3(0, 0.5, 0), "%s_%s_%d_side" % [pre, nm, k])
	quit()
func _shot(pos: Vector3, tgt: Vector3, name: String) -> void:
	cam.look_at_from_position(pos, tgt)
	for i in 3:
		await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path(SHOTS) + "/" + name + ".png")
