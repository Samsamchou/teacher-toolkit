"""grab_glb.py — 把 Chrome 剛下載的 Tripo GLB（常停在 Downloads/*.tmp）收進 tripo/glb/<名稱>.glb，並印出面數核對。
Collect the GLB Chrome just downloaded from Tripo (often left as Downloads/*.tmp) into tripo/glb/<name>.glb.
  python -I engine/grab_glb.py --mark        先記下現在最新的檔案 / remember the newest file first
  python -I engine/grab_glb.py <名稱>        按完 Export 後執行：等新檔出現再複製 / run after Export
一次只抓一個；抓完用面數和 Tripo 頁面上的 Faces 對一下。
"""
import json, pathlib, shutil, struct, sys, time
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(__file__).resolve().parents[1]; dl = pathlib.Path.home() / 'Downloads'; mark = root / 'tripo' / '.grab_mark'
def newest():
    fs = [f for f in dl.iterdir() if f.suffix.lower() in ('.tmp', '.glb') and f.stat().st_size > 100000]
    return max(fs, key=lambda f: f.stat().st_mtime) if fs else None
if sys.argv[1] == '--mark':
    f = newest(); mark.write_text(json.dumps({'name': f.name if f else '', 'mtime': f.stat().st_mtime if f else 0})); print('mark', f.name if f else None); sys.exit()
m = json.loads(mark.read_text()); name = sys.argv[1]
for _ in range(60):
    f = newest()
    if f and (f.name != m['name'] or f.stat().st_mtime > m['mtime'] + 1):
        s1 = f.stat().st_size; time.sleep(1.5)
        if f.stat().st_size == s1 and f.read_bytes()[:4] == b'glTF': break
    time.sleep(1)
else: print('沒有新檔 / no new file'); sys.exit(1)
out = root / 'tripo' / 'glb' / f'{name}.glb'; shutil.copyfile(f, out)
b = out.read_bytes(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); tris = 0
for me in g['meshes']:
    for p in me['primitives']: tris += (g['accessors'][p['indices']]['count'] if 'indices' in p else g['accessors'][p['attributes']['POSITION']]['count']) // 3
mark.write_text(json.dumps({'name': f.name, 'mtime': f.stat().st_mtime}))
print(f'{name}: tris={tris} {out.stat().st_size / 1e6:.1f} MB skins={len(g.get("skins", []))} ← {f.name}')
