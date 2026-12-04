"""sample2d_check.py — 2D 朗讀版成片檢查：關鍵時刻總表＋停格表＋響度。
  python -X utf8 -I sample2d_check.py L01:../renders/2d-samples/L01-readtwice-sample-v1-1080p.mp4 [...] --sheet ../renders/2d-samples/check-sheet.jpg
總表每頁一列：頭像、第一次播放中段、Your turn、第二次播放開頭、第二次播放中段、最後一格。
停格表：每 0.25 秒抽一格（上 2/3 畫面、縮小），和前一格差很小的連續段落超過 1 秒就列出來（停格時雪、光點有在動就不會被列）。
"""
import argparse, json, pathlib, subprocess, sys, re, io
import numpy as np
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[1]
LEAD, GAP, YT, SLOW = 0.5, 0.4, 0.8, 1.5

def grab(mp4, t, w=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-ss', f'{t:.3f}', '-i', str(mp4), '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True, check=True)
    im = Image.open(io.BytesIO(r.stdout)).convert('RGB'); return im.resize((w, w * 9 // 16)) if w else im

def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])

ap = argparse.ArgumentParser(); ap.add_argument('items', nargs='+'); ap.add_argument('--sheet', required=True)
a = ap.parse_args()
man = {m['id']: m for m in json.load(open(ROOT / 'audio' / 'lines' / 'manifest.json', encoding='utf-8'))}
rows = []
for it in a.items:
    pid, mp4 = it.split(':', 1); d = man[pid]['dur']
    p1 = LEAD; yt = p1 + d + GAP; p2 = yt + YT; end = p2 + d * SLOW
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4], capture_output=True, text=True).stdout)
    ts = [0.3, p1 + d * 0.5, yt + 0.4, p2 + 0.3, p2 + d * 0.75, min(end, dur) - 0.1]
    rows.append([grab(mp4, t, 480) for t in ts])
    # 停格 / freezes
    prev, run, runs, t = None, 0.0, [], 0.0
    while t < dur - 0.05:
        im = np.asarray(grab(mp4, t, 240).crop((0, 0, 240, 90)), dtype=np.float32)
        if prev is not None:
            diff = np.abs(im - prev).mean()
            if diff < 0.6: run += 0.25
            else:
                if run >= 1.0: runs.append((round(t - run, 2), round(run, 2)))
                run = 0.0
        prev = im; t += 0.25
    if run >= 1.0: runs.append((round(t - run, 2), round(run, 2)))
    print(f"{pid}: 片長 {dur:.2f}s（頁面 {end:.2f}s）｜響度 {lufs(mp4):.1f} LUFS｜停格超過 1 秒：{runs if runs else '無'}")
W = 480; H = 270
sheet = Image.new('RGB', (W * 6, H * len(rows)), 'white')
for r, row in enumerate(rows):
    for c, im in enumerate(row): sheet.paste(im, (c * W, r * H))
sheet.save(a.sheet, quality=90); print(a.sheet)
