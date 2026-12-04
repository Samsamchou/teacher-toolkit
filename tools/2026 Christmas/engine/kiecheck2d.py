"""kiecheck2d.py — 2D 朗讀版 KIE 片段檢查（12/03 第 9 句首幀模式起用）：
  ①鏡頭有沒有動（背景兩塊做相位相關，量每格位移）②和扁平首幀差幾 px ③孩子的腳和字幕上緣（1080p y 776 → 換算到片段解析度）畫紅線
  ④手部放大圖、整個孩子放大圖 ⑤開頭每格亮度（首幀模式開頭偏亮，決定剪幾秒）
  python -X utf8 -I kiecheck2d.py ../h3/2d/L09/kie_720p_1.mp4 --first ../h3/2d/L09/first.png --out ../h3/2d/L09/check_720p_1
輸出 <out>_feet.jpg、<out>_hands.jpg、<out>_kids.jpg。裁切框以 864 寬（480p）為準，其他解析度等比例換算。
"""
import argparse, io, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser(); ap.add_argument('mp4'); ap.add_argument('--first', required=True); ap.add_argument('--out', required=True)
ap.add_argument('--subtop', type=float, default=776, help='1080p 字幕框上緣 / subtitle top at 1080p')
ap.add_argument('--fps', type=float, default=8)
a = ap.parse_args()

# 原始像素串流（12/03 第 3 句第 2 次：PNG 串流照 'IEND' 切格，壓縮資料裡剛好有同樣位元組 → 某格被切斷，改用 rawvideo）
# raw RGB stream: splitting a PNG stream on b'IEND' broke when the bytes appeared inside compressed data
W, H = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', a.mp4],
                               capture_output=True, text=True, check=True).stdout.strip().split(',')[:2])
r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', a.mp4, '-vf', f'fps={a.fps}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
ims = [Image.frombytes('RGB', (W, H), r[o:o + W * H * 3]) for o in range(0, len(r) - W * H * 3 + 1, W * H * 3)]
k = W / 864
SUBY = (a.subtop + (H * 1920 / W - 1080) / 2) * W / 1920   # 寬對齊、上下置中裁切 / width-fit, centre crop
print(f'{a.mp4}: {W}x{H}, {len(ims)} 格（{a.fps} fps）；字幕上緣換算 y≈{SUBY:.1f}')

def shift(p, q):
    p = p - p.mean(); q = q - q.mean(); R = np.fft.fft2(p) * np.conj(np.fft.fft2(q)); R /= np.abs(R) + 1e-9
    m = np.fft.ifft2(R).real; y, x = np.unravel_index(m.argmax(), m.shape)
    if y > p.shape[0] / 2: y -= p.shape[0]
    if x > p.shape[1] / 2: x -= p.shape[1]
    return int(x), int(y)
g = lambda im, box: np.asarray(im.convert('L').crop(box), dtype=np.float32)
B = lambda x0, y0, x1, y1: tuple(round(v * k) for v in (x0, y0, x1, y1))
boxes = {'左牆上方': B(0, 0, 200, 120), '右上樹': B(864 - 260, 0, 864, 140)}
for name, box in boxes.items():
    s = [shift(g(ims[0], box), g(im, box)) for im in ims]
    print(f'鏡頭 {name}：最大位移 x {max(abs(x) for x, y in s)} px、y {max(abs(y) for x, y in s)} px')
ff = Image.open(a.first).convert('RGB').resize((W, round(1080 * W / 1920)))
ffc = Image.new('RGB', (W, H)); ffc.paste(ff, (0, (H - ff.height) // 2))
for name, box in boxes.items():
    print(f'和首幀比 {name}：{shift(g(ffc, box), g(ims[min(2, len(ims) - 1)], box))} px')

font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 20)
# 腳和字幕線：下半部總表 / lower-half sheet with the subtitle line
top = round(150 * k); sel = list(range(0, len(ims), 2)); cw, ch = W, H - top
sheet = Image.new('RGB', (cw * 4, ch * ((len(sel) + 3) // 4)), 'white'); d = ImageDraw.Draw(sheet)
for n, i in enumerate(sel):
    x, y = (n % 4) * cw, (n // 4) * ch
    sheet.paste(ims[i].crop((0, top, W, H)), (x, y))
    d.line([(x, y + SUBY - top), (x + cw, y + SUBY - top)], fill=(255, 0, 0), width=max(2, round(2 * k)))
    d.rectangle([x, y, x + 60, y + 24], fill='black'); d.text((x + 4, y + 2), f'{i / a.fps:.2f}', fill='white', font=font)
sheet.resize((sheet.width * 864 // (2 * W), sheet.height * 864 // (2 * W))).save(a.out + '_feet.jpg', quality=88)

def zoom(box, size, sel, cols, path):
    z = Image.new('RGB', (size[0] * cols, size[1] * ((len(sel) + cols - 1) // cols)), 'white'); d = ImageDraw.Draw(z)
    for n, i in enumerate(sel):
        i = min(i, len(ims) - 1); x, y = (n % cols) * size[0], (n // cols) * size[1]
        z.paste(ims[i].crop(box).resize(size, Image.LANCZOS), (x, y))
        d.rectangle([x, y, x + 64, y + 26], fill='black'); d.text((x + 4, y + 2), f'{i / a.fps:.2f}', fill='white', font=font)
    z.save(path, quality=88)
f8 = lambda t: round(t * a.fps)
zoom(B(250, 60, 630, 320), (760, 520), [f8(t) for t in (2.0, 2.75, 3.25, 3.75, 4.25, 4.75, 5.25, 5.9)], 4, a.out + '_hands.jpg')
zoom(B(60, 130, 510, 400), (900, 540), [f8(t) for t in (0, 1.5, 3.0, 4.0, 5.0, 5.9)], 3, a.out + '_kids.jpg')

# 開頭亮度 / opening brightness
r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', a.mp4, '-vf', 'scale=216:124', '-frames:v', '24', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
fr = np.frombuffer(r, np.uint8).reshape(-1, 124, 216).astype(float)
fb = np.asarray(Image.open(a.first).convert('L').resize((216, 122)), float)
print('亮度：首幀', round(float(fb.mean()), 1), '｜片段前 24 格', [round(float(x.mean()), 1) for x in fr])
print(a.out + '_feet.jpg', a.out + '_hands.jpg', a.out + '_kids.jpg')
