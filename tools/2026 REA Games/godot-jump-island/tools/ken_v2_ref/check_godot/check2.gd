extends SceneTree
var cam: Camera3D
var skel: Skeleton3D
func _initialize():
	var doc := GLTFDocument.new(); var st := GLTFState.new()
	doc.append_from_file("res://ken_v2_rigged.glb", st)
	var n := doc.generate_scene(st)
	root.add_child(n)
	skel = n.find_children("*", "Skeleton3D", true, false)[0]
	var env := WorldEnvironment.new(); var e := Environment.new()
	e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.82,0.85,0.9)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color.WHITE; e.ambient_light_energy = 0.9
	env.environment = e; root.add_child(env)
	var l := DirectionalLight3D.new(); l.rotation_degrees = Vector3(-35, 25, 0); root.add_child(l)
	cam = Camera3D.new(); cam.fov = 30; root.add_child(cam); cam.current = true
	_run()
func _shot(pos: Vector3, tgt: Vector3, name: String):
	cam.look_at_from_position(pos, tgt)
	for i in 4: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png("res://" + name + ".png")
func _gp(b: String) -> Vector3:
	return skel.global_transform * skel.get_bone_global_pose(skel.find_bone(b)).origin
# 往掌心彎：T 字站姿掌心朝下，所以讓手指方向轉向 -Y
func _curl(side: String, deg: float):
	for f in ["Index","Middle","Ring","Pinky"]:
		for k in [1,2,3]:
			var bi := skel.find_bone("mixamorig_%sHand%s%d" % [side, f, k])
			var ci := skel.find_bone("mixamorig_%sHand%s%d" % [side, f, k+1])
			var rest_g := skel.get_bone_global_rest(bi)
			var dir := (skel.get_bone_global_rest(ci).origin - rest_g.origin).normalized()
			var axis_w := dir.cross(Vector3.DOWN).normalized()
			var axis_l := (rest_g.basis.orthonormalized().inverse() * axis_w).normalized()
			skel.set_bone_pose_rotation(bi, skel.get_bone_rest(bi).basis.get_rotation_quaternion() * Quaternion(axis_l, deg_to_rad(deg)))
func _run():
	for d in [0.0, 35.0, 75.0]:
		_curl("Left", d); _curl("Right", d)
		var lh := _gp("mixamorig_LeftHandMiddle1"); var rh := _gp("mixamorig_RightHandMiddle1")
		await _shot(lh + Vector3(0.10, 0.02, 0.42), lh, "g_left_front_%d" % int(d))
		await _shot(lh + Vector3(0.38, -0.12, 0.05), lh, "h_left_tip_%d" % int(d))
		await _shot(rh + Vector3(-0.10, 0.02, 0.42), rh, "i_right_front_%d" % int(d))
	quit()
