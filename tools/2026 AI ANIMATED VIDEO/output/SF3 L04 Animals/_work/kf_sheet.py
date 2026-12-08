"""Keyframe sheet: python kf_sheet.py <animal> name1 name2 ... -> ../qa/<animal>_keyframes.jpg"""
import sys, pathlib
from PIL import Image, ImageDraw, ImageFont
ROOT = pathlib.Path(__file__).resolve().parent.parent
F = "C:/Users/User/AppData/Local/Microsoft/Windows/Fonts/ComicRelief-Bold.ttf"
a, seq = sys.argv[1], sys.argv[2:]
tw, th = 1000, 563
rows = (len(seq) + 1) // 2
sheet = Image.new("RGB", (2 * tw, rows * (th + 50)), "white"); d = ImageDraw.Draw(sheet); f = ImageFont.truetype(F, 36)
for i, n in enumerate(seq):
    x, y = (i % 2) * tw, (i // 2) * (th + 50)
    d.text((x + 8, y + 4), f"{i}  {n}", font=f, fill=(220, 60, 20))
    sheet.paste(Image.open(ROOT / "assets" / "gen" / f"{n}.png").convert("RGB").resize((tw, th)), (x, y + 50))
sheet.save(ROOT / "qa" / f"{a}_keyframes.jpg", quality=88)
print("ok")
