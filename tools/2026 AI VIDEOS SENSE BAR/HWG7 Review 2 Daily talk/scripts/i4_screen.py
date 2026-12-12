r"""i4_screen.py：I4（Jay 上網看海豚）的筆電螢幕，全部用程式畫，不給 AI 畫字。
  python scripts/i4_screen.py still <底圖> <輸出圖> [捲動比例 0-1]     疊一張靜止畫面
  python scripts/i4_screen.py page                                   只輸出網頁長圖 work/i4_page.png
網頁：搜尋列「dolphins」（Comic Relief，唯一的文字）＋海豚圖片與影片卡，沒有真實網站名稱或標誌。
CORNERS 是 Blender 算出的螢幕四角（1920×1080，Jay 看到的左上、右上、右下、左下），在 work/run_i4_*.log 的 SCREEN 行。
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
FONT = ROOT.parent / "films" / "poe-the-goat" / "fonts" / "ComicRelief-Bold.ttf"
W, H, HEAD = 1280, 800, 190          # 螢幕畫布（16:10）、固定的搜尋列高度
CORNERS = [(1117.83, 336.10), (1548.92, 385.08), (1458.90, 773.19), (1048.17, 645.21)]


def cover(p, w, h):
    im = Image.open(p).convert("RGB"); k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def card(pg, name, x, y, w, h, play=False):
    m = Image.new("L", (w * 2, h * 2), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w * 2 - 1, h * 2 - 1), 48, fill=255); m = m.resize((w, h), Image.LANCZOS)
    pg.paste(cover(ROOT / "i4" / "img" / f"{name}.png", w, h), (x, y), m)
    if play:
        ov = Image.new("RGBA", (w * 2, h * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(ov); cx, cy, r = w, h - 10, 110
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(20, 24, 40, 190)); d.polygon([(cx - 36, cy - 58), (cx - 36, cy + 58), (cx + 64, cy)], fill="white")
        by = h * 2 - 56; d.rounded_rectangle((50, by, w * 2 - 50, by + 18), 9, fill=(255, 255, 255, 170)); d.rounded_rectangle((50, by, 50 + (w * 2 - 100) * 0.35, by + 18), 9, fill=(235, 60, 60, 255))
        ov = ov.resize((w, h), Image.LANCZOS); pg.paste(ov, (x, y), ov)


def page():
    """整頁內容（不含搜尋列），比螢幕長，給捲動用"""
    pg = Image.new("RGB", (W, 1560), (250, 251, 253))
    card(pg, "d1", 40, 24, 780, 440); card(pg, "d3", 850, 24, 390, 440)
    card(pg, "d2", 40, 494, 590, 400, play=True); card(pg, "d4", 660, 494, 580, 400)
    card(pg, "d4", 40, 924, 390, 300, play=True); card(pg, "d1", 460, 924, 780, 300); card(pg, "d3", 40, 1254, 590, 290); card(pg, "d2", 660, 1254, 580, 290)
    return pg


def header():
    s = 2; hd = Image.new("RGB", (W * s, HEAD * s), (226, 233, 244)); d = ImageDraw.Draw(hd)
    d.rounded_rectangle((40 * s, 22 * s, 1240 * s, 168 * s), 73 * s, fill="white", outline=(66, 120, 220), width=7 * s)
    d.text((100 * s, 88 * s), "dolphins", font=ImageFont.truetype(str(FONT), 118 * s), fill=(25, 35, 60), anchor="lm")
    cx, cy, r = 1150 * s, 88 * s, 34 * s; d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(66, 120, 220), width=13 * s)
    d.line((cx + r * 0.72, cy + r * 0.72, cx + r * 1.55, cy + r * 1.55), fill=(66, 120, 220), width=15 * s)
    return hd.resize((W, HEAD), Image.LANCZOS)


def view(pg, hd, t):
    """捲動比例 t 時螢幕上看到的畫面"""
    y = round((pg.height - (H - HEAD)) * t); im = Image.new("RGB", (W, H)); im.paste(pg.crop((0, y, W, y + H - HEAD)), (0, HEAD)); im.paste(hd, (0, 0))
    d = ImageDraw.Draw(im); bar = (H - HEAD) * (H - HEAD) / pg.height; by = HEAD + 6 + (H - HEAD - 12 - bar) * t      # 捲軸
    d.rounded_rectangle((W - 22, by, W - 8, by + bar), 7, fill=(150, 160, 180)); return im


def coeffs(dst, src):
    A, b = [], []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; b += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(b, float))


def grow(corners, px):
    """四角沿對角線往外推 px 像素，蓋住原本白螢幕的抗鋸齒邊"""
    cx = sum(c[0] for c in corners) / 4; cy = sum(c[1] for c in corners) / 4; out = []
    for x, y in corners:
        d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5; out.append((x + (x - cx) / d * px, y + (y - cy) / d * px))
    return out


def overlay(base, scr, corners, ss=3):
    """把 scr 貼到 base 的四角（corners 用 base 的像素座標），3 倍取樣再縮小 → 邊緣平滑"""
    xs, ys = [c[0] for c in corners], [c[1] for c in corners]; x0, y0 = int(min(xs)) - 4, int(min(ys)) - 4; w, h = int(max(xs)) + 5 - x0, int(max(ys)) + 5 - y0
    dst = [((x - x0) * ss, (y - y0) * ss) for x, y in corners]; src = [(0, 0), (scr.width, 0), (scr.width, scr.height), (0, scr.height)]
    k = coeffs(dst, src); wp = scr.transform((w * ss, h * ss), Image.PERSPECTIVE, tuple(k), Image.BICUBIC).resize((w, h), Image.BOX)
    m = Image.new("L", (w * ss, h * ss), 0); ImageDraw.Draw(m).polygon(dst, fill=255); m = m.resize((w, h), Image.BOX)
    out = base.copy(); out.paste(wp, (x0, y0), m); return out


if __name__ == "__main__":
    if sys.argv[1] == "page":
        a = page(); h_ = header(); a.save(ROOT / "work" / "i4_page.png"); view(a, h_, 0.0).save(ROOT / "work" / "i4_view0.png"); view(a, h_, 0.5).save(ROOT / "work" / "i4_view5.png")
    elif sys.argv[1] == "still":
        b = Image.open(sys.argv[2]).convert("RGB"); k = b.width / 1920; t = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0
        overlay(b, view(page(), header(), t), [(x * k, y * k) for x, y in grow(CORNERS, 3)]).save(sys.argv[3], quality=95)
