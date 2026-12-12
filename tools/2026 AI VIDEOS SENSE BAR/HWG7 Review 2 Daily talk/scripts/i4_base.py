r"""i4_base.py：I4 底圖修臉頰（模型貼圖的灰白塊：保留明暗、換成周圍膚色）→ renders/blender/i4b_fix.jpg。螢幕仍是白的，給 Muse 用。"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = Path(__file__).resolve().parents[1]; im = Image.open(R / "renders/blender/i4b.jpg").convert("RGB"); a = np.asarray(im).astype(float)
ref = np.median(a[424:446, 664:684].reshape(-1, 3), axis=0); print("skin ref", ref)
m = Image.new("L", im.size, 0); ImageDraw.Draw(m).polygon([(528, 470), (545, 440), (575, 432), (606, 400), (640, 396), (656, 408), (664, 430), (672, 450), (668, 480), (655, 505), (650, 530), (640, 556), (590, 556), (535, 548), (516, 520)], fill=255)
m = np.asarray(m.filter(ImageFilter.GaussianBlur(7))).astype(float) / 255
mx, mn = a.max(2), a.min(2); sat = (mx - mn) / np.maximum(mx, 1); w = np.clip((0.47 - sat) / 0.14, 0, 1) * (mx > 90)      # 只動灰白（低彩度）的地方，頭髮不動
w = np.asarray(Image.fromarray((w * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(6))).astype(float) / 255 * m
Y = a @ [0.299, 0.587, 0.114]; Yr = ref @ np.array([0.299, 0.587, 0.114]); Yn = Yr + (Y - Yr) * 0.45; new = ref[None, None] * (Yn / Yr)[..., None]
o = a * (1 - w[..., None]) + np.clip(new, 0, 255) * w[..., None]
Image.fromarray(o.clip(0, 255).astype("uint8")).save(R / "renders/blender/i4b_fix.jpg", quality=96)
