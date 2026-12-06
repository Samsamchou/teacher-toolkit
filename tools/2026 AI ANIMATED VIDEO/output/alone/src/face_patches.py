"""face_patches.py — 把 Codex 改出來的表情圖對齊到底圖，只切出「眼睛（含眉毛）」和「嘴巴」兩小塊透明貼片。
  1. 對齊：模型重畫的圖位置、大小會跑掉一點 → 試幾個縮放比例＋相位相關找平移，取最吻合的。
  2. 調色：貼片邊緣一圈的平均顏色拉到和底圖一樣，貼回去才沒有色塊。
  3. 羽化：邊緣漸層透明。
輸出 characters/faces/patch/<代號>-<表情>-eyes.png、-mouth.png（512×512）＋檢查圖 <代號>-sheet.jpg（底圖＋每個表情貼回去的樣子）。
用法: python -I src/face_patches.py [代號 ...]
"""
import pathlib, sys
import numpy as np
from PIL import Image, ImageFilter
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(__file__).resolve().parents[1]
faces = root / 'characters' / 'faces'; out = faces / 'patch'; out.mkdir(exist_ok=True)
N = 1024
# 區塊（佔整張圖的比例 x0,y0,x1,y1；y 由上往下）。可以在 BOX 裡替個別角色覆寫。
BOX = {'eyes': (.14, .40, .86, .73), 'mouth': (.30, .745, .70, .93)}
# 每個角色的臉在底圖裡位置不同，看底圖量出來（自動用差異找框試過，會被頭髮、衣領的細微差異帶偏，不準）
BOX_BY = {('B1T', 'eyes'): (.18, .44, .82, .69), ('B1T', 'mouth'): (.30, .70, .70, .87), ('B2T', 'eyes'): (.18, .47, .82, .71), ('B2T', 'mouth'): (.30, .74, .70, .90),
          ('B3T', 'eyes'): (.25, .40, .68, .55), ('B3T', 'mouth'): (.36, .575, .58, .68), ('B4T', 'eyes'): (.14, .46, .86, .67), ('B4T', 'mouth'): (.28, .74, .72, .89),
          ('B5T', 'eyes'): (.22, .47, .78, .68), ('B5T', 'mouth'): (.34, .69, .62, .81), ('N1T', 'eyes'): (.18, .52, .82, .73), ('N1T', 'mouth'): (.30, .77, .70, .92),
          ('N2T', 'eyes'): (.18, .46, .80, .67), ('N2T', 'mouth'): (.30, .73, .68, .88), ('N3T', 'eyes'): (.18, .49, .82, .69), ('N3T', 'mouth'): (.30, .74, .70, .89),
          ('ALTT', 'eyes'): (.20, .42, .64, .59), ('ALTT', 'mouth'): (.25, .575, .59, .75),
          ('KPT', 'eyes'): (.14, .50, .86, .745), ('KPT', 'mouth'): (.30, .76, .70, .95),
          ('AT', 'eyes'): (.08, .42, .78, .66), ('AT', 'mouth'): (.24, .655, .60, .84),
          ('MPT', 'eyes'): (.14, .44, .86, .67), ('MPT', 'mouth'): (.30, .69, .70, .93),
          ('C1T', 'eyes'): (.14, .34, .86, .62), ('C1T', 'mouth'): (.30, .615, .70, .84),
          ('C2T', 'eyes'): (.14, .29, .86, .65), ('C2T', 'mouth'): (.28, .655, .72, .88),
          ('TT', 'eyes'): (.18, .40, .82, .68), ('TT', 'mouth'): (.30, .69, .70, .92),
          ('MOT', 'eyes'): (.16, .37, .84, .68), ('MOT', 'mouth'): (.30, .70, .70, .93),
          ('GT', 'eyes'): (.18, .42, .82, .70), ('GT', 'mouth'): (.30, .71, .70, .92)}
EXPRS = ['blink', 'happy', 'sad', 'singA', 'singO', 'calm']
PARTS = {'blink': ['eyes'], 'happy': ['eyes', 'mouth'], 'sad': ['eyes', 'mouth'], 'singA': ['mouth'], 'singO': ['mouth'], 'calm': ['mouth']}

def gray(im, n=256): return np.asarray(im.convert('L').resize((n, n), Image.LANCZOS), dtype=np.float32)

def align(base, im):
    """回傳對齊後的圖（和 base 同大小）與（縮放, dx, dy, 分數）"""
    g0 = gray(base); g0 = g0 - g0.mean(); F0 = np.fft.fft2(g0); best = None
    for s in np.arange(.92, 1.081, .01):
        m = int(round(N * s)); t = im.resize((m, m), Image.LANCZOS)
        cv = Image.new('RGB', (N, N), 'white'); cv.paste(t, ((N - m) // 2, (N - m) // 2))
        g = gray(cv); g = g - g.mean(); R = F0 * np.conj(np.fft.fft2(g)); R /= np.abs(R) + 1e-6
        c = np.fft.ifft2(R).real; i = np.unravel_index(np.argmax(c), c.shape); sc = c[i]
        dy, dx = [(v if v < 128 else v - 256) for v in i]
        if best is None or sc > best[0]: best = (sc, s, dx * N / 256, dy * N / 256, cv)
    sc, s, dx, dy, cv = best
    res = Image.new('RGB', (N, N), 'white'); res.paste(cv, (int(round(dx)), int(round(dy))))
    return res, (round(float(s), 2), round(dx), round(dy), round(float(sc), 3))

def mask(box, feather=.035):
    x0, y0, x1, y1 = [int(v * N) for v in box]; m = Image.new('L', (N, N), 0); f = int(feather * N)
    m.paste(255, (x0 + f, y0 + f, x1 - f, y1 - f)); return m.filter(ImageFilter.GaussianBlur(f * .55))

def patch(base, al, box):
    m = mask(box); ma = np.asarray(m, dtype=np.float32) / 255
    a, b = np.asarray(al, dtype=np.float32), np.asarray(base, dtype=np.float32)
    ring = (ma > .05) & (ma < .6)                                            # 邊緣一圈：兩張圖的顏色差
    a = np.clip(a + (b[ring].mean(0) - a[ring].mean(0)), 0, 255)
    rgba = np.dstack([a, ma * 255]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')

FIXED = {'KT', 'LT', 'MT'}   # 這三個用固定框（11/28 已驗收）；其他角色臉在畫面裡的位置不一樣，改成自動找


def diffbox(base, ims, thr=28):
    """幾張表情圖和底圖差異最大的區域（比例 x0,y0,x1,y1）"""
    g0 = np.asarray(base.convert('L').filter(ImageFilter.GaussianBlur(4)), dtype=np.float32); d = np.zeros_like(g0)
    for im in ims: d = np.maximum(d, np.abs(np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(4)), dtype=np.float32) - g0))
    ys, xs = np.where(d > thr)
    if len(xs) < 50: return None
    return (np.percentile(xs, 1) / N, np.percentile(ys, 1) / N, np.percentile(xs, 99) / N, np.percentile(ys, 99) / N)


def autoboxes(c, base):
    """眼睛框＝閉眼圖的差異區往上多留眉毛；嘴巴框＝唱 ah／oo／大笑在眼睛以下的差異區。兩框不重疊。"""
    ld = lambda e: Image.open(faces / f'{c}-{e}.png').convert('RGB').resize((N, N), Image.LANCZOS)
    e = diffbox(base, [ld('blink')]); m = diffbox(base, [ld('singA'), ld('singO')])
    eh = e[3] - e[1]; eyes = [e[0] - .07, e[1] - eh * 1.1 - .03, e[2] + .07, e[3] + .05]
    mouth = [m[0] - .07, m[1] - .045, m[2] + .07, m[3] + .06]
    mid = (e[3] + m[1]) / 2; eyes[3] = min(eyes[3], mid + .012); mouth[1] = max(mouth[1], mid - .012)
    cl = lambda b: tuple(float(min(.99, max(.01, v))) for v in b)
    return {'eyes': cl(eyes), 'mouth': cl(mouth)}


for c in (sys.argv[1:] or ['KT', 'LT', 'MT']):
    base = Image.open(faces / f'{c}-base.png').convert('RGB').resize((N, N))
    tiles = [base]
    for e in EXPRS:
        f = faces / f'{c}-{e}.png'
        if not f.exists(): print(c, e, 'missing'); continue
        al, info = align(base, Image.open(f).convert('RGB').resize((N, N), Image.LANCZOS))
        comp = base.copy()
        for part in PARTS[e]:
            p = patch(base, al, BOX_BY.get((c, part), BOX[part])); comp.paste(p, (0, 0), p)
            p.resize((512, 512), Image.LANCZOS).save(out / f'{c}-{e}-{part}.png')
        tiles.append(comp); print(c, e, 'scale,dx,dy,score =', info)
    sheet = Image.new('RGB', (512 * len(tiles), 512), 'white')
    for i, t in enumerate(tiles): sheet.paste(t.resize((512, 512), Image.LANCZOS), (i * 512, 0))
    sheet.save(out / f'{c}-sheet.jpg', quality=90)
