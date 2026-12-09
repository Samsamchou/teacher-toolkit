extends SceneTree
## 把 assets/outfits/ 的每套服裝打成獨立的 pck（遊戲解鎖後才下載）。先跑過 --import。
## Godot --headless --path . -s scripts/build_outfit_pck.gd -- <輸出資料夾>
## 內容：.glb.import／貼圖 .import（重新指到 .godot/imported 的檔）＋那些匯入後的檔＋動作 .res
const OUTFITS := {"conductor": "ken_conductor_v2.pck", "space": "ken_space_v2.pck"}
func _initialize() -> void:
	var out_dir := OS.get_cmdline_user_args()[0]
	DirAccess.make_dir_recursive_absolute(out_dir)
	for id in OUTFITS:
		var pk := PCKPacker.new()
		var path := out_dir.path_join(OUTFITS[id])
		pk.pck_start(path)
		var n := 0
		for f in DirAccess.get_files_at("res://assets/outfits"):
			if not f.begins_with("ken_%s" % id):
				continue
			var rp := "res://assets/outfits/" + f
			if f.ends_with(".import"):
				var cf := ConfigFile.new()
				cf.load(rp)
				var dest := String(cf.get_value("remap", "path", ""))
				if dest == "":
					continue
				# 匯出格式的 .import 只留 [remap]
				var tmp := "user://_imp_%d.import" % n
				var w := FileAccess.open(tmp, FileAccess.WRITE)
				w.store_string("[remap]\n\nimporter=\"%s\"\ntype=\"%s\"\npath=\"%s\"\n" % [cf.get_value("remap", "importer", ""), cf.get_value("remap", "type", ""), dest])
				w.close()
				pk.add_file(rp, tmp)
				pk.add_file(dest, dest)
				n += 2
			elif f.ends_with(".res"):
				pk.add_file(rp, rp)
				n += 1
		pk.flush()
		print("PCK ", path, " files=", n, " bytes=", FileAccess.get_file_as_bytes(path).size())
	quit()
