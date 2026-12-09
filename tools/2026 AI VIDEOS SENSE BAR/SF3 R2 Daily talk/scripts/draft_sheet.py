"""Draft review sheets for the teacher: 3 sentences per page, candidates A | B, sentence + Chinese + why-it-reads line.
  python scripts/draft_sheet.py  -> cards/drafts/review_1.jpg .. review_3.jpg"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import card_art as ca

CW, CH, TOP, GAP = 900, 675, 150, 40
W = 60 + 2 * CW + GAP + 60
fen, fzh, fs, fl = ImageFont.truetype(ca.EN, 64), ImageFont.truetype(ca.ZH, 40), ImageFont.truetype(ca.ZH, 30), ImageFont.truetype(ca.EN, 56)
rows = [ca.SENT[i:i + 3] for i in range(0, 9, 3)]
for p, group in enumerate(rows, 1):
    H = 40 + len(group) * (TOP + CH + 60)
    page = Image.new("RGB", (W, H), (245, 242, 235)); d = ImageDraw.Draw(page)
    y = 40
    for n, (key, en, zh, why) in enumerate(group, 1 + (p - 1) * 3):
        d.text((60, y), f"{n}. {en}", font=fen, fill=(40, 48, 70)); tw = d.textlength(f"{n}. {en}", font=fen)
        d.text((60 + tw + 30, y + 16), zh, font=fzh, fill=(90, 90, 100))
        for j, v in enumerate("AB"):
            x = 60 + j * (CW + GAP)
            d.text((x, y + 88), f"{v}：{why[j]}", font=fs, fill=(150, 60, 40))
            try:
                im = ca.card_image(key, v).resize((CW, CH))
                page.paste(im, (x, y + TOP))
            except FileNotFoundError:
                d.rectangle((x, y + TOP, x + CW, y + TOP + CH), outline=(200, 0, 0), width=4)
                d.text((x + 40, y + TOP + 40), "missing", font=fl, fill=(200, 0, 0))
            d.rounded_rectangle((x + CW - 84, y + TOP + 14, x + CW - 14, y + TOP + 84), 14, fill=(40, 48, 70))
            d.text((x + CW - 49, y + TOP + 49), v, font=fl, fill=(255, 255, 255), anchor="mm")
        y += TOP + CH + 60
    out = ca.FILM / "cards" / "drafts" / f"review_{p}.jpg"
    page.save(out, quality=88); print(out, page.size)
