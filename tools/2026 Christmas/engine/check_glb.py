"""check_glb.py — 列出 tripo/glb/*.glb 的三角面數、頂點數、大小、高度（用來和 Tripo 頁面上的 Faces 數字核對）。
用法: python -I engine/check_glb.py [名稱 ...]
"""
import json, pathlib, struct, sys
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(__file__).resolve().parents[1]
names = sys.argv[1:]
for f in sorted((root / 'tripo' / 'glb').glob('*.glb')):
    if names and f.stem not in names: continue
    b = f.read_bytes()
    assert b[:4] == b'glTF', f
    n = struct.unpack('<I', b[12:16])[0]
    g = json.loads(b[20:20 + n])
    tris = verts = 0; lo = [1e9] * 3; hi = [-1e9] * 3
    for m in g['meshes']:
        for p in m['primitives']:
            pos = g['accessors'][p['attributes']['POSITION']]
            verts += pos['count']
            lo = [min(a, c) for a, c in zip(lo, pos.get('min', lo))]; hi = [max(a, c) for a, c in zip(hi, pos.get('max', hi))]
            tris += (g['accessors'][p['indices']]['count'] if 'indices' in p else pos['count']) // 3
    size = [round(h - l, 3) for l, h in zip(lo, hi)]
    print(f'{f.stem:10s} tris={tris:6d} verts={verts:6d} {f.stat().st_size / 1e6:5.1f} MB  size(xyz)={size}  skins={len(g.get("skins", []))}')
