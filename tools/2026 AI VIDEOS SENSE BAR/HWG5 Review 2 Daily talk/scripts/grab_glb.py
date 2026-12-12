"""Tripo 匯出：從 Downloads 找最新、完整的 GLB（Chrome 會留下 <uuid>.tmp），複製成 models/raw/<name>.glb 並印出內容。
用法：python scripts/grab_glb.py <name>"""
import json, shutil, struct, sys, time
from pathlib import Path
D = Path.home() / "Downloads"; out = Path(__file__).resolve().parents[1] / "models/raw" / (sys.argv[1] + ".glb")
for _ in range(60):
    c = sorted((p for p in D.iterdir() if p.suffix in (".tmp", ".glb", ".crdownload") and time.time() - p.stat().st_mtime < 60 * float(sys.argv[2] if len(sys.argv) > 2 else 4)), key=lambda p: -p.stat().st_mtime)
    for p in c:
        h = p.open("rb").read(12)
        if h[:4] == b"glTF" and struct.unpack("<I", h[8:12])[0] == p.stat().st_size:
            shutil.copyfile(p, out); b = out.read_bytes(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n])
            tri = sum(j["accessors"][q["indices"]]["count"] // 3 for m in j["meshes"] for q in m["primitives"]); a = j["accessors"][j["meshes"][0]["primitives"][0]["attributes"]["POSITION"]]
            print(out.name, p.name, f"{len(b) / 1e6:.1f} MB", "tri", tri, "joints", [len(s["joints"]) for s in j.get("skins", [])], "size", [round(x - y, 3) for x, y in zip(a["max"], a["min"])]); sys.exit()
    time.sleep(3)
sys.exit("no complete GLB found")
