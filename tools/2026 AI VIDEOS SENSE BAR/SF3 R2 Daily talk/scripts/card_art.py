"""Shared bits for the sentence cards: sentence list, Chinese meanings, the 3:00 clock badge (same look as the S02 opening)."""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FILM = Path(__file__).resolve().parents[1]
EN = str(FILM / "fonts" / "ComicRelief-Regular.ttf")
ZH = "C:/Windows/Fonts/msjhbd.ttc"
INK, RED, WHITE, GOLD = (40, 48, 70, 255), (226, 72, 62, 255), (255, 255, 255, 255), (250, 196, 60, 255)

SENT = [  # key, English, Chinese, why it reads (A, B)
 ("good_job", "Good job.", "做得好。", ("沙包進了籃子，Ken 對 Allen 比讚。", "沙包進了籃子，兩人擊掌。")),
 ("try_again", "Try again.", "再試一次。", ("沙包掉在籃子前，圳寶再遞一個給 Allen。", "沒進的沙包在地上，Allen 拿新沙包再瞄準。")),
 ("welcome", "Welcome.", "歡迎。", ("水鈴在門口張開雙手迎接客人。", "水鈴打開門，手掌請客人進屋。")),
 ("tea_time", "It's tea time.", "下午茶時間到了。", ("水鈴倒茶，桌上有茶杯和餅乾。", "水鈴展示擺好的茶桌。")),
 ("help_yourself", "Please help yourself.", "請自己拿（別客氣）。", ("水鈴遞出餅乾盤，Ken 自己拿一塊。", "水鈴手掌指向餅乾盤，大家自己拿。")),
 ("good_afternoon", "Good afternoon.", "午安。", ("下午陽光＋3 點時鐘，Ken 和水鈴揮手打招呼。", "房子在午後陽光下，大家互相揮手＋3 點時鐘。")),
 ("hurry_up", "Hurry up.", "快一點。", ("Allen 大力揮手催，Ken 在後面快跑。", "Allen 揮手又指手腕，Ken 趕快跑過來。")),
 ("come_here", "Come here.", "過來這裡。", ("圳寶掌心向上勾手指（英美手勢）。", "圳寶掌心向下招手（台灣常見手勢）。")),
 ("lets_play", "Let's play.", "我們來玩吧。", ("圳寶舉起沙包，大家興奮跳起來。", "大家一起跑向籃子去玩。")),
]


def clock_badge(im, frac=0.13, pad=0.03):
    """Static 3:00 clock (gold ring, red minute hand on 12) in the upper-left corner of a picture."""
    W, H = im.size
    r = int(H * frac); cx = cy = int(H * pad) + r + 10
    L = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse((cx - r - 6, cy - r + 2, cx + r + 14, cy + r + 18), fill=(0, 0, 0, 90))
    d.ellipse((cx - r - 9, cy - r - 9, cx + r + 9, cy + r + 9), fill=GOLD, outline=INK, width=max(3, r // 20))
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=WHITE, outline=INK, width=max(2, r // 30))
    fn = ImageFont.truetype(EN, int(r * 0.32))
    for k in range(12):
        a = math.radians(k * 30 - 90); r1 = r * (0.8 if k % 3 == 0 else 0.86)
        d.line((cx + math.cos(a) * r1, cy + math.sin(a) * r1, cx + math.cos(a) * r * 0.93, cy + math.sin(a) * r * 0.93), fill=INK, width=max(2, r // (25 if k % 3 == 0 else 40)))
    for k, n in ((0, "12"), (3, "3"), (6, "6"), (9, "9")):
        a = math.radians(k * 30 - 90)
        d.text((cx + math.cos(a) * r * 0.62, cy + math.sin(a) * r * 0.62), n, font=fn, fill=INK, anchor="mm")
    d.line((cx, cy, cx + r * 0.48, cy), fill=INK, width=max(4, r // 9))       # hour hand on 3
    d.line((cx, cy, cx, cy - r * 0.72), fill=RED, width=max(3, r // 14))       # minute hand on 12
    d.ellipse((cx - r // 10, cy - r // 10, cx + r // 10, cy + r // 10), fill=INK)
    out = im.convert("RGBA"); out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(r // 8))); out.alpha_composite(L)
    return out.convert("RGB")


def card_image(key, v):
    im = Image.open(FILM / "cards" / "drafts" / f"{key}_{v}.png").convert("RGB")
    return clock_badge(im) if key == "good_afternoon" else im
