"""kiesheet.py — KIE 片段抽格總表（§12.9：每秒抽 4 格，每格標秒數），檢查手、穿透、道具、文字、鏡頭有沒有動。
  python -X utf8 -I kiesheet.py ../h3/2d/L09/kie_480p_1.mp4 --out ../h3/2d/L09/sheet_480p_1.jpg [--fps 4] [--cols 6]
"""
import argparse, io, subprocess
from PIL import Image, ImageDraw, ImageFont
ap = argparse.ArgumentParser(); ap.add_argument('mp4'); ap.add_argument('--out', required=True); ap.add_argument('--fps', type=float, default=4); ap.add_argument('--cols', type=int, default=6); ap.add_argument('--w', type=int, default=480)
a = ap.parse_args()
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a.mp4], capture_output=True, text=True).stdout)
r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', a.mp4, '-vf', f'fps={a.fps},scale={a.w}:-2', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True, check=True).stdout
ims, i = [], 0
while True:   # PNG 串流切開 / split the PNG stream
    j = r.find(b'IEND', i)
    if j < 0: break
    ims.append(Image.open(io.BytesIO(r[i:j + 8])).convert('RGB')); i = j + 8
h = ims[0].height; rows = (len(ims) + a.cols - 1) // a.cols
sheet = Image.new('RGB', (a.w * a.cols, h * rows), 'white'); g = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 22)
except OSError: font = ImageFont.load_default()
for k, im in enumerate(ims):
    x, y = (k % a.cols) * a.w, (k // a.cols) * h; sheet.paste(im, (x, y))
    g.rectangle([x, y, x + 74, y + 28], fill='black'); g.text((x + 5, y + 3), f'{k / a.fps:.2f}', fill='white', font=font)
sheet.save(a.out, quality=88); print(a.out, len(ims), 'frames', f'{dur:.2f}s', ims[0].size)
