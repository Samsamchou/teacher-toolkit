"""kieclip2d.py — KIE 片段 → 播放器用的動作片段（C:/tmp/xmas-2d/clips/<頁>.mp4），規格卡 rdq/RDQ-spec-christmas-2d-readtwice-20261203.md
  python -X utf8 -I kieclip2d.py L03 ../h3/2d/L03/kie_720p_1.mp4 [--trim 0.4] [--wind]
步驟：①剪掉開頭偏亮的那幾格（KIE 首幀模式頭 0.3 秒會從首幀亮度慢慢變暗，12/03 第 3 句量到首幀 200.6 → 0.4 秒後 183）
      ②顏色對回本頁扁平首幀（每個色版 y＝a·x＋b，用剪完那一格和 first.png 比；動到的地方兩次排除）
      ③寬對齊 1920、上下置中裁成 16:9 → lanczos 放大 → 輕銳化 → 24 fps
      ④前面補 0.5 秒（剪完那一格停住）：播放器頭像 0.5 秒時畫面不動，配音一開始 KIE 動作才開始
      ⑤--wind：量風什麼時候到（畫面上方 22% 的樹頂每格變化，第一次超過開頭 0.5 秒的 4 倍）→ 播放器物件飛走的時間
輸出 C:/tmp/xmas-2d/clips/<頁>.mp4 ＋ h3/2d/<頁>/clip.json（來源、剪掉幾秒、顏色係數、片段長度、風到的片段秒數）
"""
import argparse, json, pathlib, subprocess
import numpy as np
from PIL import Image
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent
CLIPS = pathlib.Path('C:/tmp/xmas-2d/clips'); CLIPS.mkdir(parents=True, exist_ok=True)
ap = argparse.ArgumentParser(); ap.add_argument('page'); ap.add_argument('mp4')
ap.add_argument('--trim', type=float, default=0.4); ap.add_argument('--hold', type=float, default=0.5); ap.add_argument('--wind', action='store_true')
a = ap.parse_args()
src = pathlib.Path(a.mp4).resolve(); first = ROOT / 'h3' / '2d' / a.page / 'first.png'


def probe(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True)
    return map(int, r.stdout.strip().split(',')[:2])


def frames_rgb(p, vf, w, h, ss=None, n=None):
    cmd = ['ffmpeg', '-v', 'error', '-nostdin'] + (['-ss', f'{ss:.3f}'] if ss is not None else []) + ['-i', str(p), '-vf', vf] + (['-frames:v', str(n)] if n else []) + ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    r = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, h, w, 3)


W, H = probe(src); Hc = int(round(W * 9 / 16 / 2)) * 2; y0 = (H - Hc) // 2
crop = f'crop={W}:{Hc}:0:{y0}'
# ② 顏色對回首幀 / colour match to the flat first frame
k = frames_rgb(src, crop, W, Hc, ss=a.trim, n=1)[0].astype(np.float32)
f = np.asarray(Image.open(first).convert('RGB').resize((W, Hc), Image.LANCZOS), np.float32)
mask = np.ones(k.shape[:2], bool); coef = []
for _ in range(3):
    coef = []
    for c in range(3):
        x, y = k[..., c][mask], f[..., c][mask]; A = np.vstack([x, np.ones_like(x)]).T
        coef.append([float(v) for v in np.linalg.lstsq(A, y, rcond=None)[0]])
    fit = np.dstack([k[..., c] * coef[c][0] + coef[c][1] for c in range(3)])
    err = np.abs(fit - f).mean(axis=2); mask = err < max(12.0, np.percentile(err, 90))
print(f'顏色係數（y＝a·x＋b）：R {coef[0][0]:.3f}/{coef[0][1]:+.1f}、G {coef[1][0]:.3f}/{coef[1][1]:+.1f}、B {coef[2][0]:.3f}/{coef[2][1]:+.1f}；'
      f'剪完那格平均亮度 {k.mean():.1f} → 對色後 {np.clip(fit, 0, 255).mean():.1f}（首幀 {f.mean():.1f}），差 {np.abs(np.clip(fit, 0, 255) - f).mean():.2f}')
lut = ':'.join(f"{ch}='clip(val*{coef[i][0]:.5f}{coef[i][1]:+.3f},0,255)'" for i, ch in enumerate('rgb'))
out = CLIPS / f'{a.page}.mp4'
vf = f'{crop},format=rgb24,lutrgb={lut},scale=1920:1080:flags=lanczos,unsharp=5:5:0.5:5:5:0.0,fps=24,tpad=start_duration={a.hold}:start_mode=clone,format=yuv420p'
subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-ss', f'{a.trim:.3f}', '-i', str(src), '-vf', vf, '-an', '-c:v', 'libx264', '-crf', '12', '-preset', 'slow', str(out)], check=True)
n = int(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', str(out)],
                       capture_output=True, text=True, check=True).stdout.strip().split(',')[0])
info = dict(src=str(src.relative_to(ROOT)).replace('\\', '/'), trim=a.trim, hold=a.hold, color=coef, len=round(n / 24, 4), frames=n)
# KIE 輸出比首幀稍微放大（12/03 第 3、9 句都是 ×1.02、中心不動）：量出縮放和中心，程式疊的物件（build2d.py 的 sprites）跟著挪
# KIE output is slightly zoomed vs the first frame (×1.02 on L03/L09): measure it so code-drawn props can follow
kg, fg = k.mean(axis=2), f.mean(axis=2); sw, sh = 480, 270
kg = np.asarray(Image.fromarray(kg.astype(np.uint8)).resize((sw, sh), Image.BILINEAR), np.float32); Fg = Image.fromarray(fg.astype(np.uint8)); best = None
for s in np.arange(0.97, 1.10, 0.005):
    for cx in np.arange(0.44, 0.565, 0.02):
        for cy in np.arange(0.44, 0.565, 0.02):
            cw, ch = W / s, Hc / s; x0, y0 = cx * W - cw / 2, cy * Hc - ch / 2
            if x0 < -1 or y0 < -1 or x0 + cw > W + 1 or y0 + ch > Hc + 1: continue
            q = np.asarray(Fg.crop((x0, y0, x0 + cw, y0 + ch)).resize((sw, sh), Image.BILINEAR), np.float32); A_, B_ = q - q.mean(), kg - kg.mean()
            c = float((A_ * B_).sum() / np.sqrt((A_ * A_).sum() * (B_ * B_).sum()))
            if best is None or c > best[0]: best = (c, s, cx, cy)
info['zoom'] = dict(s=round(float(best[1]), 3), cx=round(float(best[2]) * 1920, 1), cy=round(float(best[3]) * 1080, 1), corr=round(best[0], 4))
print(f"KIE 相對首幀：縮放 ×{best[1]:.3f}、中心 ({best[2] * 1920:.0f}, {best[3] * 1080:.0f})、相關 {best[0]:.3f}")
# ⑤ 風什麼時候到 / when the wind arrives
if a.wind:
    r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', str(out), '-vf', 'crop=1920:240:0:0,scale=240:30', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
    g = np.frombuffer(r, np.uint8).reshape(-1, 30, 240).astype(np.float32); d = np.abs(np.diff(g, axis=0)).mean(axis=(1, 2))
    base = max(0.3, float(np.median(d[int(a.hold * 24) + 1:int((a.hold + 0.5) * 24)])))
    hit = [i for i in range(int(a.hold * 24) + 1, len(d)) if d[i] > 4 * base]
    info['wind'] = round((hit[0] + 1) / 24, 3) if hit else None
    print(f'樹頂每格變化：開頭基準 {base:.2f}；第一次超過 4 倍在片段 {info["wind"]} 秒（原片 {info["wind"] - a.hold + a.trim:.2f} 秒）' if hit else '沒量到風')
(ROOT / 'h3' / '2d' / a.page / 'clip.json').write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding='utf-8')
# 檢查：片段第一格和首幀比 / check the first frame against first.png
o = frames_rgb(out, 'scale=480:270', 480, 270, n=1)[0].astype(np.float32); ff = np.asarray(Image.open(first).convert('RGB').resize((480, 270), Image.LANCZOS), np.float32)
print(f'{out}：{n} 格（{n / 24:.2f} 秒）；第一格和首幀平均差 {np.abs(o - ff).mean():.2f}、亮度 {o.mean():.1f}／{ff.mean():.1f}')
