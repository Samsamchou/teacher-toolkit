"""Contact sheet of Blender start/end frames for Flow frames mode.
usage: python scripts/frames_sheet.py <out.jpg> S11 "line" S12 "line" ...
rows = shots; left = start frame (sXXa.jpg), right = end frame (sXXb.jpg)
English lines in Comic Relief, headers in msjhbd (teacher rules)."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
REL = ROOT.parent / "films/poe-the-goat/fonts/ComicRelief-Bold.ttf"
ZH = "C:/Windows/Fonts/msjhbd.ttc"
out, args = sys.argv[1], sys.argv[2:]
shots = list(zip(args[0::2], args[1::2]))
W, H, LBL, TXT, HD, PAD = 800, 450, 150, 64, 70, 14
f_hd, f_sh, f_tx = ImageFont.truetype(ZH, 40), ImageFont.truetype(REL, 44), ImageFont.truetype(REL, 34)
sheet = Image.new("RGB", (LBL + 2 * W + 3 * PAD, HD + len(shots) * (H + TXT + PAD)), (250, 248, 242))
d = ImageDraw.Draw(sheet)
for i, t in enumerate(("開始畫面", "結束畫面")):
    x = LBL + PAD + i * (W + PAD); d.text((x + W // 2, HD // 2), t, font=f_hd, fill=(40, 40, 40), anchor="mm")
for r, (sid, line) in enumerate(shots):
    y = HD + r * (H + TXT + PAD)
    d.text((LBL // 2, y + H // 2), sid, font=f_sh, fill=(30, 60, 140), anchor="mm")
    for c, ab in enumerate("ab"):
        im = Image.open(ROOT / f"renders/blender/{sid.lower()}{ab}.jpg").convert("RGB").resize((W, H), Image.LANCZOS)
        sheet.paste(im, (LBL + PAD + c * (W + PAD), y))
    d.text((LBL + PAD + W + PAD // 2, y + H + TXT // 2), line, font=f_tx, fill=(20, 20, 20), anchor="mm")
sheet.save(out, quality=88)
print(out, sheet.size)
