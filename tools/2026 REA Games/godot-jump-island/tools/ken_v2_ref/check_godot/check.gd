extends SceneTree
var cam: Camera3D
var skel: Skeleton3D
func _initialize():
	var doc := GLTFDocument.new(); var st := GLTFState.new()
	doc.append_from_file("res://ken_v2_rigged.glb", st)
	var n := doc.generate_scene(st)
	root.add_child(n)
	skel = n.find_children("*", "Skeleton3D", true, false)[0]
	print("bones: ", skel.get_bone_name(0), " ", skel.find_bone("mixamorig_LeftHand"))
	var env := WorldEnvironment.new(); var e := Environment.new()
	e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.82,0.85,0.9)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color.WHITE; e.ambient_light_energy = 0.8
	env.environment = e; root.add_child(env)
	var l := DirectionalLight3D.new(); l.rotation_degrees = Vector3(-35, 25, 0); root.add_child(l)
	cam = Camera3D.new(); cam.fov = 30; root.add_child(cam); cam.current = true
	_run()
func _shot(pos: Vector3, tgt: Vector3, name: String):
	cam.look_at_from_position(pos, tgt)
	for i in 4: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png("res://" + name + ".png")
func _bone_pos(b: String) -> Vector3:
	return skel.global_transform * skel.get_bone_global_pose(skel.find_bone(b)).origin
func _run():
	await _shot(Vector3(0,0.5,2.6), Vector3(0,0.5,0), "a_front_rest")
	await _shot(Vector3(2.0,0.5,1.6), Vector3(0,0.5,0), "b_side_rest")
	# bend: arms down 60 deg, elbows 40, fingers curl 50, knees
	for side in ["Left","Right"]:
		var s := 1.0 if side == "Left" else -1.0
		for f in ["Index","Middle","Ring","Pinky"]:
			for k in [1,2,3]:
				var bi := skel.find_bone("mixamorig_%sHand%s%d" % [side, f, k])
				skel.set_bone_pose_rotation(bi, skel.get_bone_pose_rotation(bi) * Quaternion(Vector3(1,0,0), deg_to_rad(50)))
	await _shot(_bone_pos("mixamorig_LeftHand") + Vector3(0.05,0.25,0.45), _bone_pos("mixamorig_LeftHand"), "c_lefthand_curl")
	await _shot(_bone_pos("mixamorig_RightHand") + Vector3(-0.05,0.25,0.45), _bone_pos("mixamorig_RightHand"), "d_righthand_curl")
	for side in ["Left","Right"]:
		var s := 1.0 if side == "Left" else -1.0
		var a := skel.find_bone("mixamorig_%sArm" % side)
		skel.set_bone_pose_rotation(a, skel.get_bone_pose_rotation(a) * Quaternion(Vector3(0,0,1), deg_to_rad(-60*s)))
		var fa := skel.find_bone("mixamorig_%sForeArm" % side)
		skel.set_bone_pose_rotation(fa, skel.get_bone_pose_rotation(fa) * Quaternion(Vector3(0,0,1), deg_to_rad(-40*s)))
	var ul := skel.find_bone("mixamorig_LeftUpLeg")
	skel.set_bone_pose_rotation(ul, skel.get_bone_pose_rotation(ul) * Quaternion(Vector3(1,0,0), deg_to_rad(-50)))
	var ll := skel.find_bone("mixamorig_LeftLeg")
	skel.set_bone_pose_rotation(ll, skel.get_bone_pose_rotation(ll) * Quaternion(Vector3(1,0,0), deg_to_rad(60)))
	await _shot(Vector3(1.2,0.6,2.3), Vector3(0,0.5,0), "e_posed")
	await _shot(Vector3(0,1.0,1.1), Vector3(0,0.78,0), "f_face")
	quit()
