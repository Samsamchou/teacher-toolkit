"""python scripts/montage.py <out.jpg> <cols> <width> name1 name2 ...  （renders/blender/<name>.jpg 拼成一張檢查圖）"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parents[1] / "renders/blender"; out, c, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); N = [n for n in sys.argv[4:] if (R / f"{n}.jpg").exists()]
h = w * 9 // 16; S = Image.new("RGB", (w * c, h * -(-len(N) // c)))
for k, n in enumerate(N):
    i = Image.open(R / f"{n}.jpg").convert("RGB").resize((w, h)); ImageDraw.Draw(i).text((6, 6), n, fill=(255, 0, 0)); S.paste(i, ((k % c) * w, (k // c) * h))
S.save(out, quality=90)
