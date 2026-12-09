"""Code-drawn overlays for the two narrated opening shots (no AI text).
  S01 "Today is Sunday. It's hot."      -> calendar flip + Mon-Sun row (top left), thermometer + "hot 熱" card (top right)
  S02 "Ken and Allen visit Shuiling."   -> clock sweeping to 3:00 + "afternoon 下午" card (top left)
  python scripts/overlays.py sample   -> work/overlay_S01.jpg, work/overlay_S02.jpg
  python scripts/overlays.py render   -> work/S01_ov.mp4, work/S02_ov.mp4 (video only; the clip's own audio is used in assemble)
Calendar / week row come from day_weather.py (SF3 R1). Timing from work/word_times.json (the Flow clip's narration).
Nothing enters the bottom third (karaoke subtitles)."""
import json, math, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import day_weather as dw
from day_weather import ease, pop, shadowed, font, EN, ZH, INK, RED, WHITE, GOLD, W, H, FPS

FILM = Path(__file__).resolve().parents[1]
SEL = json.loads((FILM / "clips" / "selected.json").read_text(encoding="utf-8"))
WT = json.loads((FILM / "work" / "word_times.json").read_text(encoding="utf-8"))


def wt(shot, word):
    for w in WT[shot]:
        if w["w"].lower().strip(".,!?") == word.lower():
            return w["s"]
    raise SystemExit(f"{word} not in {shot}")


class S01(dw.Overlay):
    def __init__(self):
        self.c = dict(day="Sunday", day_zh="星期天")
        self.t_day, self.t_wx = wt("S01", "Sunday"), wt("S01", "hot")
        self.f_cal, self.f_day, self.f_lab = font(EN, 56), font(EN, 34), font(EN, 58)
        self.f_zh, self.f_wx = font(ZH, 44), font(EN, 54)

    def thermo(self, L, t):
        t0 = self.t_wx - 0.3
        if t < t0:
            return
        s = pop((t - t0) / 0.35)
        cx, top, bot = 1310, 40, 230
        rise = ease((t - t0 - 0.15) / 0.7)
        g = Image.new("RGBA", L.size, (0, 0, 0, 0))   # warm glow behind
        ImageDraw.Draw(g).ellipse((cx - 150, 0, cx + 150, 290), fill=(255, 170, 80, int(80 * rise)))
        L.alpha_composite(g.filter(ImageFilter.GaussianBlur(40)))

        def draw(d):
            tw, br = 34 * s, 50 * s
            by = bot
            d.rounded_rectangle((cx - tw, top, cx + tw, by), int(tw), fill=WHITE, outline=INK, width=6)
            d.ellipse((cx - br, by - br * 0.6, cx + br, by + br * 1.4), fill=(232, 58, 48, 255), outline=INK, width=6)
            lvl = by - (by - top - 26) * (0.25 + 0.7 * rise)
            d.rounded_rectangle((cx - tw + 12, lvl, cx + tw - 12, by + 10), 10, fill=(232, 58, 48, 255))
            for k in range(5):
                yy = top + 30 + k * 34
                d.line((cx + tw - 2, yy, cx + tw + 16, yy), fill=INK, width=4)
            # heat waves
            ph = (t * 2) % 1
            for k, ox in enumerate((-85, 85)):
                for j in range(3):
                    yy = 170 - j * 40 - ph * 30
                    d.arc((cx + ox - 18, yy - 18, cx + ox + 18, yy + 18), 270 if j % 2 else 90, 90 if j % 2 else 270,
                          fill=(240, 120, 30, int(220 * rise)), width=6)
            ca = ease((t - self.t_wx) / 0.3)
            if ca > 0:
                txt, zh = "hot", "熱"
                w1 = d.textlength(txt, font=self.f_wx); w2 = d.textlength(zh, font=self.f_zh)
                bw = w1 + w2 + 70
                bx, byy = cx - bw / 2, 318 + int((1 - ca) * 20)
                d.rounded_rectangle((bx, byy, bx + bw, byy + 88), 24, fill=WHITE, outline=INK, width=5)
                d.text((bx + 28, byy + 44), txt, font=self.f_wx, fill=(226, 72, 30, 255), anchor="lm")
                d.text((bx + 52 + w1, byy + 46), zh, font=self.f_zh, fill=INK, anchor="lm")
        shadowed(L, draw)

    def frame(self, t):
        L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        self.thermo(L, t); self.calendar(L, t); self.week(L, t)
        return L


class S02:
    def __init__(self):
        self.t0 = 0.3
        self.f_n, self.f_lab, self.f_zh, self.f_t = font(EN, 40), font(EN, 58), font(ZH, 44), font(EN, 50)

    def frame(self, t):
        L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        if t < self.t0:
            return L
        s = pop((t - self.t0) / 0.35)
        cx, cy, r = 190, 185, 125 * s
        sw = ease((t - self.t0 - 0.3) / 1.0)          # hands sweep to 3:00
        mm = (1 - sw) * -360 + 0                       # minute hand: one full turn back to 12
        hh = 30 + sw * 60                              # hour hand: 1 o'clock -> 3 o'clock

        def hand(d, deg, ln, wd, col):
            a = math.radians(deg - 90)
            d.line((cx, cy, cx + math.cos(a) * ln, cy + math.sin(a) * ln), fill=col, width=wd)

        def draw(d):
            d.ellipse((cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill=(250, 196, 60, 255), outline=INK, width=6)
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=WHITE, outline=INK, width=4)
            for k in range(12):
                a = math.radians(k * 30 - 90)
                r1 = r * (0.8 if k % 3 == 0 else 0.86)
                d.line((cx + math.cos(a) * r1, cy + math.sin(a) * r1, cx + math.cos(a) * r * 0.93, cy + math.sin(a) * r * 0.93), fill=INK, width=5 if k % 3 == 0 else 3)
            for k, n in ((0, "12"), (3, "3"), (6, "6"), (9, "9")):
                a = math.radians(k * 30 - 90)
                d.text((cx + math.cos(a) * r * 0.62, cy + math.sin(a) * r * 0.62), n, font=self.f_n, fill=INK, anchor="mm")
            hand(d, hh, r * 0.48, 14, INK)
            hand(d, mm, r * 0.72, 9, RED)
            d.ellipse((cx - 12, cy - 12, cx + 12, cy + 12), fill=INK)
            ca = ease((t - self.t0 - 1.3) / 0.3)
            if ca > 0:
                bx, by = 350, 92 + int((1 - ca) * 20)
                tm = "3:00 p.m."
                w0 = d.textlength(tm, font=self.f_t)
                d.rounded_rectangle((bx, by, bx + w0 + 56, by + 76), 22, fill=GOLD, outline=INK, width=5)
                d.text((bx + 28, by + 38), tm, font=self.f_t, fill=INK, anchor="lm")
                by2 = by + 92
                w1 = d.textlength("afternoon", font=self.f_lab); w2 = d.textlength("下午", font=self.f_zh)
                d.rounded_rectangle((bx, by2, bx + w1 + w2 + 80, by2 + 84), 24, fill=WHITE, outline=INK, width=5)
                d.text((bx + 28, by2 + 42), "afternoon", font=self.f_lab, fill=RED, anchor="lm")
                d.text((bx + 52 + w1, by2 + 44), "下午", font=self.f_zh, fill=INK, anchor="lm")
        shadowed(L, draw)
        return L


OV = {"S01": S01, "S02": S02}


def clip(shot):
    return FILM / "clips" / shot / SEL[shot]


def render(shot):
    ov, src = OV[shot](), clip(shot)
    out = FILM / "work" / f"{shot}_ov.mp4"
    dec = subprocess.Popen(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(src), "-vf", f"fps={FPS},scale={W}:{H}:flags=lanczos",
                            "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                            "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", str(out)], stdin=subprocess.PIPE)
    i = 0
    while True:
        raw = dec.stdout.read(W * H * 3)
        if len(raw) < W * H * 3:
            break
        im = Image.frombytes("RGB", (W, H), raw).convert("RGBA")
        im.alpha_composite(ov.frame(i / FPS)); i += 1
        enc.stdin.write(im.convert("RGB").tobytes())
    enc.stdin.close(); enc.wait(); dec.wait()
    print(out, i, "frames")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "sample"
    for shot in ("S01", "S02"):
        if cmd == "sample":
            tt = 4.8 if shot == "S01" else 3.6
            f = FILM / "work" / "_src.png"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(tt), "-i", str(clip(shot)), "-frames:v", "1",
                            "-vf", f"scale={W}:{H}", str(f)], check=True)
            im = Image.open(f).convert("RGBA"); im.alpha_composite(OV[shot]().frame(tt))
            ImageDraw.Draw(im).line((0, H * 2 / 3, W, H * 2 / 3), fill=(255, 0, 0, 160), width=3)
            im.convert("RGB").save(FILM / "work" / f"overlay_{shot}.jpg", quality=88)
        else:
            render(shot)
