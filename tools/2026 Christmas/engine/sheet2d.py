"""sheet2d.py — 動作片段平均抽 16 格，拼成 4×4 檢查圖（每格標片段秒數和場景秒數）
  python -X utf8 -I sheet2d.py C:/tmp/xmas-2d/clips/L04.mp4 OUT.jpg [--t0 0.8] [--hold 0.5]
12/04 從子代理的 sheet16.py 改寫：舊版用 -ss 跳到片尾附近會取不到畫面（片長比最後一格長一點），L08、L19 報錯。
改成先數格數、用 select 一次解出 16 格（rawvideo），不會再取不到。
Frame-count based sampling (select filter, rawvideo) instead of -ss near the end, which returned no frame.
場景秒數＝t0 − hold ＋ 片段秒數（片段前面補了 hold 秒停格）。
"""
import argparse, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
ap = argparse.ArgumentParser(); ap.add_argument('mp4'); ap.add_argument('out')
ap.add_argument('--t0', type=float, default=None); ap.add_argument('--hold', type=float, default=0.5); ap.add_argument('--tile', type=int, default=640)
a = ap.parse_args()
n = int(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', a.mp4],
                       capture_output=True, text=True, check=True).stdout.strip().split(',')[0])
fr = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', a.mp4], capture_output=True, text=True, check=True).stdout.strip()
num, _, den = fr.split(',')[0].partition('/'); fps = float(num) / float(den or 1)   # ffprobe 會輸出「24/1,」/ ffprobe prints '24/1,'
idx = sorted({min(n - 1, int((i + 0.5) / 16 * n)) for i in range(16)})
W = a.tile; H = W * 9 // 16
sel = '+'.join(f'eq(n\\,{k})' for k in idx)
r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', a.mp4, '-vf', f"select='{sel}',scale={W}:{H}", '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                   capture_output=True, check=True).stdout
ims = np.frombuffer(r, np.uint8).reshape(-1, H, W, 3)
assert len(ims) == len(idx), f'解出 {len(ims)} 格，要 {len(idx)} 格'
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', max(16, W // 24))
sheet = Image.new('RGB', (W * 4, H * 4), 'white')
for j, (k, arr) in enumerate(zip(idx, ims)):
    im = Image.fromarray(arr); d = ImageDraw.Draw(im); t = k / fps
    lab = f'{t:.2f}s' + (f'  scene {a.t0 - a.hold + t:.2f}' if a.t0 is not None else '')
    d.rectangle([0, 0, W // 2 + 40, H // 9], fill='black'); d.text((6, 3), lab, font=font, fill='yellow')
    sheet.paste(im, ((j % 4) * W, (j // 4) * H))
sheet.save(a.out, quality=90); print(a.out, f'{n} 格 {n / fps:.2f} 秒')
