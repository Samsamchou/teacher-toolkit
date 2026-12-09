extends SceneTree
## 新 Ken 表情貼圖檢查：把 tools/ken_v2_ref/face/base_<名稱>.png 換到模型上，拍正面＋斜側面。
## Godot --path . --resolution 1100x800 -s scripts/ken_v2_face_check.gd
## 環境變數 GAME=1：改用遊戲裡的做法檢查（匯入後的疊圖 <FACE>joy.png 放在材質 detail 層），
##   MODEL／ANIMS／FACE（例 res://assets/outfits/ken_space_face_）／PREFIX（輸出檔名開頭）
const DIR := "res://tools/ken_v2_ref/face"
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
	var game := OS.get_environment("GAME") == "1"
	var model := OS.get_environment("MODEL") if OS.get_environment("MODEL") != "" else "res://assets/models/ken_v2.glb"
	var anims := OS.get_environment("ANIMS") if OS.get_environment("ANIMS") != "" else "res://assets/models/ken_v2_anims.res"
	var facep := OS.get_environment("FACE") if OS.get_environment("FACE") != "" else "res://assets/models/ken_v2_face_"
	var pre := OS.get_environment("PREFIX") if OS.get_environment("PREFIX") != "" else "chk"
	var tgt: Node3D = (load(model) as PackedScene).instantiate()
	root.add_child(tgt)
	var ap := AnimationPlayer.new()
	tgt.add_child(ap)
	ap.add_animation_library("", load(anims))
	ap.play("idle")
	ap.seek(1.0, true)
	ap.pause()
	var mi: MeshInstance3D = _find(tgt, "MeshInstance3D")
	var mat: StandardMaterial3D = mi.mesh.surface_get_material(0).duplicate()
	mi.set_surface_override_material(0, mat)
	var base_tex := mat.albedo_texture
	for nm in ["normal", "joy", "ouch"]:
		if game:
			mat.detail_enabled = true
			mat.detail_blend_mode = BaseMaterial3D.BLEND_MODE_MIX
			mat.detail_uv_layer = BaseMaterial3D.DETAIL_UV_1
			if nm == "normal":
				var blank := Image.create(4, 4, false, Image.FORMAT_RGBA8)
				blank.fill(Color(0, 0, 0, 0))
				mat.detail_albedo = ImageTexture.create_from_image(blank)
			else:
				mat.detail_albedo = load(facep + nm + ".png")
		elif nm == "normal":
			mat.albedo_texture = base_tex
		else:
			var img := Image.load_from_file(ProjectSettings.globalize_path(DIR + "/base_%s.png" % nm))
			img.generate_mipmaps()
			mat.albedo_texture = ImageTexture.create_from_image(img)
		await _shot(Vector3(0, 0.8, 1.25), Vector3(0, 0.76, 0), "%s_%s_front" % [pre, nm])
		await _shot(Vector3(0.8, 0.85, 0.95), Vector3(0, 0.76, 0), "%s_%s_34" % [pre, nm])
		await _shot(Vector3(-1.2, 0.8, 0.25), Vector3(0, 0.76, 0), "%s_%s_side" % [pre, nm])
	quit()
func _shot(pos: Vector3, tgt: Vector3, name: String) -> void:
	cam.look_at_from_position(pos, tgt)
	for i in 3:
		await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path(DIR) + "/" + name + ".png")
