"""grab_fbx.py — 等 Downloads 裡出現新的 Mixamo FBX（*.fbx 或 Chrome 沒改名的 *.tmp，開頭是 Kaydara FBX Binary），存成 models/anim/<名>.fbx。
只收執行這支程式之後才出現／更新的檔案。用法: python -I src/grab_fbx.py <名> [最多等幾秒，預設 90]
"""
import pathlib, shutil, sys, time
dl = pathlib.Path.home() / 'Downloads'
out = pathlib.Path(__file__).resolve().parents[1] / 'models' / 'anim'; out.mkdir(parents=True, exist_ok=True)
name = sys.argv[1]; wait = float(sys.argv[2]) if len(sys.argv) > 2 else 90
t0 = time.time() - 40   # 允許剛按下載前幾十秒就開始寫的檔
while time.time() - t0 < wait + 40:
    for f in sorted(list(dl.glob('*.fbx')) + list(dl.glob('*.tmp')), key=lambda p: p.stat().st_mtime, reverse=True):
        st = f.stat()
        if st.st_mtime < t0: break
        try: head = f.open('rb').read(18)
        except OSError: continue
        if head != b'Kaydara FBX Binary': continue
        time.sleep(2)
        if f.stat().st_size != st.st_size: continue   # 還在寫
        shutil.copy(f, out / f'{name}.fbx'); print(name, '<-', f.name, st.st_size); sys.exit(0)
    time.sleep(2)
sys.exit(f'{name}: no new FBX in Downloads')
