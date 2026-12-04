"""sprites2d.py — 把頁面上的某幾個物件切成透明圖片（播放器在 KIE 畫面上用程式疊、讓它們動）。
做法：read2d.html …&only=<名字>&oi=<第幾個> 只留那一個物件、背景洋紅 → 洋紅變透明 → 裁到外框；記下在 1080p 畫面上的位置。
檢查：把切好的圖照前後順序疊回「藏起物件的首幀」（…&hide=<名字>），和原本完整的畫面比（差越小越好）。
  python -X utf8 -I sprites2d.py L03 np-thing 4 --still 0.5 --names gift,sock,star,cane --order 2,0,1,3
輸出 h3/2d/<頁>/sprites/<name>.png、sprites.json（x、y、w、h、z 順序）、check.jpg
第 3 句（12/03）：信裡的北極，被風吹走的禮物、襪子、星星、拐杖糖（§12.9：KIE 不寫物品名稱，東西由程式疊）。
"""
import argparse, json, pathlib, subprocess, sys
import numpy as np
from PIL import Image
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent
ap = argparse.ArgumentParser(); ap.add_argument('page'); ap.add_argument('name'); ap.add_argument('n', type=int)
ap.add_argument('--still', type=float, default=0.5); ap.add_argument('--names', required=True); ap.add_argument('--order', required=True, help='由後往前的畫的順序 / back-to-front order')
a = ap.parse_args()
od = ROOT / 'h3' / '2d' / a.page / 'sprites'; od.mkdir(parents=True, exist_ok=True); tmp = pathlib.Path('C:/tmp/xmas-2d') / a.page; tmp.mkdir(parents=True, exist_ok=True)
names = a.names.split(','); order = [int(x) for x in a.order.split(',')]; assert len(names) == a.n
def render(query, out):
    subprocess.run([sys.executable, '-X', 'utf8', '-I', str(HERE / 'render.py'), 'read2d.html', '--query', query, '--still', str(a.still), '--out', str(out)], check=True, cwd=HERE, capture_output=True)
    return np.asarray(Image.open(out).convert('RGB'), np.float32)
full = render(f'page={a.page}&bare=1', tmp / 'sp_full.png'); empty = render(f'page={a.page}&bare=1&hide={a.name}', tmp / 'sp_empty.png')
info = []
for k in range(a.n):
    # 洋紅、綠色背景各渲一次，相減算真正的透明度（difference matting）：C1−C2＝(1−α)(B1−B2)。
    # 12/03 只用洋紅一張時，描邊和洋紅混成一圈紫邊（去色、收 1 px 都去不乾淨）。/ two keys → exact alpha; single-key left a purple ink fringe
    B1, B2 = np.array([255, 0, 255], np.float32), np.array([0, 255, 0], np.float32)
    im = render(f'page={a.page}&bare=1&only={a.name}&oi={k}&key=ff00ff', tmp / f'sp_{k}_m.png')
    im2 = render(f'page={a.page}&bare=1&only={a.name}&oi={k}&key=00ff00', tmp / f'sp_{k}_g.png')
    al = np.clip(1 - ((im - im2) * (B1 - B2)).sum(axis=2) / ((B1 - B2) ** 2).sum(), 0, 1)
    al[al < 0.02] = 0
    col = ((im - (1 - al[..., None]) * B1) + (im2 - (1 - al[..., None]) * B2)) / 2 / np.maximum(al[..., None], 1e-3)
    ys, xs = np.where(al > 0.02); x0, x1, y0, y1 = max(0, xs.min() - 2), min(1920, xs.max() + 3), max(0, ys.min() - 2), min(1080, ys.max() + 3)
    rgba = np.dstack([np.clip(col, 0, 255), al * 255])[y0:y1, x0:x1].astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(od / f'{names[k]}.png')
    info.append(dict(name=names[k], src=f'{a.page}_{names[k]}.png', x=int(x0), y=int(y0), w=int(x1 - x0), h=int(y1 - y0), z=order.index(k)))
info.sort(key=lambda s: s['z'])
(od.parent / 'sprites.json').write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding='utf-8')
# 疊回去檢查 / composite back and compare
comp = Image.fromarray(empty.astype(np.uint8)).convert('RGBA')
for s in info: comp.alpha_composite(Image.open(od / f"{s['name']}.png"), (s['x'], s['y']))
comp = np.asarray(comp.convert('RGB'), np.float32)
x0 = min(s['x'] for s in info); x1 = max(s['x'] + s['w'] for s in info); y0 = min(s['y'] for s in info); y1 = max(s['y'] + s['h'] for s in info)
diff = np.abs(comp - full)[y0:y1, x0:x1].mean(axis=2)
print(f'物件範圍 x {x0}–{x1}、y {y0}–{y1}；疊回去和完整畫面差：平均 {diff.mean():.2f}、差超過 40 的像素 {(diff > 40).mean() * 100:.2f}%')
for s in info: print(' ', s)
strip = np.concatenate([full[y0 - 20:y1 + 20, x0 - 20:x1 + 20], comp[y0 - 20:y1 + 20, x0 - 20:x1 + 20], np.repeat(np.clip(np.abs(comp - full).max(axis=2) * 3, 0, 255)[y0 - 20:y1 + 20, x0 - 20:x1 + 20, None], 3, 2)], axis=1)
Image.fromarray(strip.astype(np.uint8)).save(od.parent / 'sprites_check.jpg', quality=90); print(od.parent / 'sprites_check.jpg')
