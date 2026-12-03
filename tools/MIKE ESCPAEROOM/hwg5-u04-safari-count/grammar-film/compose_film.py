"""There is / There are grammar film (HWG5 U04), whole film -> out/there_is_are_grammar_{sub,listen}[_720].mp4 + out/timeline.json
python grammar-film/compose_film.py [--check]   (--check: only writes out/check/*.jpg, one picture per board step, no video)
Frames: newest complete 1920-wide tabletop/qa/<run>/tout/<shot> (story shots O1 B1 K1 L1 E1, stills K2 L2);
quiz clips = the finished Safari Count frames (JP2, IN2, KE2, JV2 runs below), played without their own voices.
Boards are drawn here (both versions); spoken lines are ASS subtitles (subtitle version only; raised 56 px: MarginV 174).
Listening version keeps the boards, "Your turn!" and the countdowns, and drops the subtitles / repeat sentences."""
import json, math, shutil, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
G = Path(__file__).resolve().parent; sys.path.insert(0, str(G.parent / "tabletop" / "src"))
import safari_compose as C
QA = G.parent / "tabletop" / "qa"; OUT = G / "out"; OUT.mkdir(exist_ok=True); A = G / "audio"
W = json.loads((A / "words.json").read_text(encoding="utf-8")); CUES = json.loads((A / "cues.json").read_text(encoding="utf-8"))
FPS, SR = 12, 48000
FB = str(C.FONTDIR / "ComicRelief-Bold.ttf"); FZ = "C:/Windows/Fonts/msjhbd.ttc"
INK, RED_, CREAM, GOLDC = (60, 34, 14), (226, 40, 40), (255, 248, 230), (255, 214, 60)
CHECK = "--check" in sys.argv
ANYW = "--anyw" in sys.argv                                              # layout check before the final renders: any size, any length
QUIZ_RUNS = {"JP2": "1125-160153", "IN2": "1125-212912", "KE2": "1125-192927", "JV2": "1127-194242"}   # = the published Safari clips
KPOS = json.loads((G / "koala_pos.json").read_text())
LPOS = (680, 690)                                                        # the lion centre in the L2 still (badge "1" goes 170 px above), checked 12/03
_fc = {}


def FONT(s, z=False):
    k = (max(8, int(s)), z)
    if k not in _fc: _fc[k] = ImageFont.truetype(FZ if z else FB, k[0])
    return _fc[k]


def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def pop(u): u = max(0.0, min(1.0, u)); return 1.15 * ease(u / 0.7) if u < 0.7 else 1.15 - 0.15 * ease((u - 0.7) / 0.3)
def dur(key): return W[key][-1][2]
def wt(key, i): return W[key][i][1]                                    # start of word i inside its line


_fr = {}
def frames(shot, n=None):
    if shot in _fr: return _fr[shot]
    runs = [QA / QUIZ_RUNS[shot]] if shot in QUIZ_RUNS else sorted(QA.iterdir(), reverse=True)
    for d in runs:
        p = d / "tout" / shot
        if not p.is_dir(): continue
        fs = sorted(p.glob("f*.png"))
        if fs and (n is None or len(fs) >= n or ANYW) and (Image.open(fs[0]).size[0] == 1920 or ANYW):
            _fr[shot] = fs if n is None else fs[:n]; return _fr[shot]
    raise SystemExit("no full render for " + shot)


_im = {}
def img(p):
    if p not in _im: _im[p] = Image.open(p).convert("RGB").resize((1920, 1080))
    return _im[p]


def blurred(p, r=14, b=0.62):
    k = ("blur", p, r, b)
    if k not in _im: _im[k] = ImageEnhance.Brightness(img(p).filter(ImageFilter.GaussianBlur(r))).enhance(b)
    return _im[k]


def ctext(d, x, y, parts, size, anchor_y="m"):
    """parts = [(text, colour, zh)] drawn in one line centred on x; returns [(x0, x1)] per part."""
    ws = [d.textlength(t, font=FONT(size * (0.82 if z else 1), z)) for t, _, z in parts]; x0 = x - sum(ws) / 2; out = []
    for (t, c, z), w in zip(parts, ws):
        d.text((x0, y), t, font=FONT(size * (0.82 if z else 1), z), fill=c, anchor="l" + anchor_y, stroke_width=0); out.append((x0, x0 + w)); x0 += w
    return out


def fit(d, parts, size, maxw):
    while sum(d.textlength(t, font=FONT(size * (0.82 if z else 1), z)) for t, _, z in parts) > maxw and size > 30: size -= 4
    return size


def badge(d, x, y, txt, s):
    if s <= 0: return
    r = int(52 * s); d.ellipse((x - r, y - r, x + r, y + r), fill=GOLDC + (235,), outline=INK, width=max(1, int(6 * s)))
    d.text((x, y + 2), txt, font=FONT(70 * s), fill=INK, anchor="mm")


def panel(d, box, u=1.0):
    if u > 0: d.rounded_rectangle(box, 36, fill=CREAM + (int(238 * u),), outline=INK + (int(255 * u),), width=6)


def arrow(d, a, b, below, k):
    """red curved arrow from point a round under the line (y = below) up to point b; k = 0..1 drawn."""
    if k <= 0: return
    c1 = ((a[0] + b[0]) / 2, below)
    pts = [((1 - v) ** 2 * a[0] + 2 * (1 - v) * v * c1[0] + v * v * b[0], (1 - v) ** 2 * a[1] + 2 * (1 - v) * v * c1[1] + v * v * b[1]) for v in [q / 40 * k for q in range(41)]]
    d.line(pts, fill=RED_, width=10, joint="curve")
    if k >= 1:
        (ax, ay), (ex, ey) = pts[-3], pts[-1]; L = math.hypot(ex - ax, ey - ay) or 1; ux, uy = (ex - ax) / L, (ey - ay) / L
        d.polygon([(ex + ux * 16, ey + uy * 16), (ex - ux * 18 - uy * 22, ey - uy * 18 + ux * 22), (ex - ux * 18 + uy * 22, ey - uy * 18 - ux * 22)], fill=RED_)


def frame_sentence(d, t, cx, y, size, before, after, word, t_frame, t_arrow, t_drop, maxw):
    """There ___ <after>  + arrow from <after> back to the blank + <word> drops in (teacher sheet 3)."""
    if t < t_frame: return
    size = fit(d, [(before + " ", 0, False), ("MMM", 0, False), (" " + after, 0, False)], size, maxw); f = FONT(size)
    w0, wb, w2 = d.textlength(before + " ", font=f), d.textlength("MMM", font=f), d.textlength(" " + after, font=f)
    x0 = cx - (w0 + wb + w2) / 2; wx = x0 + w0
    d.text((x0, y), before + " ", font=f, fill=INK, anchor="lm"); d.line((wx, y + size * 0.45, wx + wb, y + size * 0.45), fill=INK, width=6)
    d.text((wx + wb, y), " " + after, font=f, fill=INK, anchor="lm")
    fk = d.textbbox((wx + wb, y), " " + after.rstrip("."), font=f, anchor="lm")
    arrow(d, ((fk[0] + fk[2]) / 2 + 10, fk[3] + 22), (wx + wb / 2, y + size * 0.45 + 18), fk[3] + 150, ease((t - t_arrow) / 0.7))
    if t >= t_drop - 0.25:
        v = ease((t - t_drop + 0.25) / 0.35)
        d.text((wx + wb / 2, y - 220 * (1 - v)), word, font=FONT(size), fill=RED_, anchor="mm", stroke_width=4, stroke_fill="white")


def merge_there_s(d, t, t0, cx, y, size, tail="", red_tail=False):
    """There is -> There's (teacher sheet 0): 'is' slides to There, the i shrinks into an apostrophe. t0 = start, 0.7 s."""
    u = ease((t - t0) / 0.7) if t0 is not None else 0.0
    f = FONT(size); wt_ = d.textlength("There", font=f); wsp = d.textlength(" ", font=f); wi = d.textlength("i", font=f); wap = d.textlength("'", font=f)
    ws = d.textlength("s", font=f); wtail = d.textlength(tail, font=f) if tail else 0
    full0 = wt_ + wsp + wi + ws + wtail; full1 = wt_ + wap + ws + wtail; W_ = full0 + (full1 - full0) * u; x0 = cx - W_ / 2
    d.text((x0, y), "There", font=f, fill=INK, anchor="lm")
    xi = x0 + wt_ + wsp * (1 - u)
    a = int(255 * (1 - u)); fi = FONT(size * (1 - 0.5 * u))
    if a > 8: d.text((xi + wi / 2, y), "i", font=fi, fill=RED_ + (a,), anchor="mm")
    if u > 0.05: d.text((xi + wap / 2 + (wi - wap) * (1 - u) / 2, y), "'", font=f, fill=RED_ + (int(255 * u),), anchor="mm")
    xs = xi + wi * (1 - u) + wap * u
    d.text((xs, y), "s", font=f, fill=RED_, anchor="lm")
    if tail: d.text((xs + ws, y), tail, font=f, fill=RED_ if red_tail else INK, anchor="lm")


def ball_xy():
    """ball centre + radius (px in 1920x1080) in the last B1 frame: DESK BALLXY in the same run's B1.log (12/03 v2, ball far away)."""
    lg = frames("B1", None)[0].parent.parent / "B1.log"
    for line in (lg.read_text(errors="ignore").splitlines() if lg.exists() else []):
        if line.startswith("DESK BALLXY"):
            v = line.split(); return float(v[2]) * 1920, float(v[3]) * 1080, max(6.0, float(v[5]) * 1080)
    print("no DESK BALLXY in", lg); return None


def ball_ring(d, bp, u, k):
    """yellow ring round the far ball (u = 0..1 pop) + a short arrow from the upper left (k = 0..1). Teacher 12/03 (RDQ 3B)."""
    if not bp or u <= 0: return
    x, y, r = bp; R = (r + 34) * u
    if R < 14: return                                                    # first pop frames: too small to draw a ring                                     # big enough for the back row
    d.ellipse((x - R, y - R, x + R, y + R), outline=INK, width=17); d.ellipse((x - R + 3, y - R + 3, x + R - 3, y + R - 3), outline=GOLDC, width=11)
    if k <= 0: return
    ux = uy = 1 / math.sqrt(2); ex, ey = x - (R + 12) * ux, y - (R + 12) * uy; L = 150 * k; sx, sy = ex - L * ux, ey - L * uy
    for col, w in ((INK, 22), (GOLDC, 13)): d.line((sx, sy, ex - 24 * ux, ey - 24 * uy), fill=col, width=w)
    hd = [(ex, ey), (ex - 40 * ux + 24 * uy, ey - 40 * uy - 24 * ux), (ex - 40 * ux - 24 * uy, ey - 40 * uy + 24 * ux)]
    d.polygon(hd, fill=GOLDC); d.line(hd + [hd[0]], fill=INK, width=4)


_mask = {}
def sharp_spot(im, still, bp, pad=70):
    """keep the ball area sharp (and not darkened) on a blurred board background (RDQ 4)."""
    if not bp: return im
    x, y, r = bp; R = int(r + pad)
    if R not in _mask:
        yy, xx = np.mgrid[-R:R, -R:R]; a = np.clip((R - np.hypot(xx, yy)) / (R * 0.35), 0, 1)
        _mask[R] = Image.fromarray((a * 255).astype(np.uint8), "L")
    box = (int(x) - R, int(y) - R, int(x) + R, int(y) + R)
    im.paste(img(still).crop(box), box[:2], _mask[R]); return im


# ---------- segments ----------
SEG = []                                                                 # dict(name, n, draw(i) -> Image, aud, subs, ass)


def add(name, seconds, draw, aud=(), subs=(), ass=()):
    SEG.append(dict(name=name, n=int(round(seconds * FPS)), draw=draw, aud=list(aud), subs=list(subs), ass=list(ass)))


def story(shot, secs, lines, red=(), title=False, deco=None):
    fs = frames(shot, int(round(secs * FPS)))
    def draw(i):
        im = img(fs[min(i, len(fs) - 1)])
        if title and i / FPS < 3.0:
            t = i / FPS; a = 1 - ease((t - 2.4) / 0.5); im = im.copy(); d = ImageDraw.Draw(im, "RGBA")
            d.text((960, 230), "There is / There are", font=FONT(150), fill=GOLDC + (int(255 * a),), anchor="mm", stroke_width=12, stroke_fill=INK + (int(255 * a),))
        if deco: im = im.copy(); deco(ImageDraw.Draw(im, "RGBA"), i / FPS)
        return im
    add(shot, secs, draw, [(k, at) for k, at in lines], [(k, at, set(red)) for k, at in lines])


# 1. story
story("O1", 7.0, [("S0_0_ken", 0.5), ("S0_1_friend", 5.45)], title=True)
BALL = ball_xy()                                                         # 12/03 v2: the ball stops far away at 3.2 s
story("B1", 7.0, [("S1_0_ken", 2.9)], {"there"}, deco=lambda d, t: ball_ring(d, BALL, pop((t - 3.3) / 0.4), ease((t - 3.6) / 0.35)))
story("K1", 5.5, [("S2_0_ken", 0.6)], {"there", "are"})
story("L1", 5.5, [("S3_0_ken", 0.7)], {"there", "is"})


# 2. big sentences: Ken says it, the teacher names the key words, they turn red with the Chinese card
def big(shot, kk, tk, words, red_idx, zh):
    still = frames(shot, None)[-1] if shot != "K1" else frames("K1", 66)[-1]
    t_ken = 0.4; t_t = t_ken + dur(kk) + 0.5; secs = t_t + dur(tk) + 1.6
    bp = BALL if shot == "B1" else None
    sy = 270 if bp and 330 < bp[1] < 560 else 420                        # keep the big sentence off the ball
    def draw(i):
        t = i / FPS; im = sharp_spot(blurred(still).copy(), still, bp); d = ImageDraw.Draw(im, "RGBA"); u = ease((t - t_t + 0.1) / 0.3)
        ball_ring(d, bp, 1.0, 1.0)
        size = fit(d, [(w + " ", 0, False) for w in words], 128, 1700); f = FONT(size)
        ws = [d.textlength(w + (" " if j + 1 < len(words) else ""), font=f) for j, w in enumerate(words)]; x = 960 - sum(ws) / 2
        for j, (w, wd) in enumerate(zip(words, ws)):
            col = RED_ if (j in red_idx and u > 0.5) else (255, 255, 255)
            d.text((x, sy), w, font=f, fill=col, anchor="lm", stroke_width=8, stroke_fill=INK)
            if j in red_idx and u > 0: d.line((x, sy + size * 0.55, x + d.textlength(w.strip(".!"), font=f) * u, sy + size * 0.55), fill=RED_, width=10)
            x += wd
        if t >= t_t:
            s = pop((t - t_t) / 0.4); en, zz = zh
            parts = [(en, RED_, False), (" = ", INK, False), (zz, INK, True)]
            sz = 96 * s; wsum = sum(d.textlength(p, font=FONT(sz * (0.82 if z else 1), z)) for p, _, z in parts)
            panel(d, (960 - wsum / 2 - 50, 560, 960 + wsum / 2 + 50, 700), min(1.0, s))
            ctext(d, 960, 630, parts, sz)
        return im
    add("S4_" + shot, secs, draw, [(kk, t_ken), (tk, t_t)], [])


big("B1", "S4_0_ken", "S4_1_teacher", ["Look!", "The", "ball", "is", "over", "there."], {5}, ("there", "那裡"))
big("K1", "S4_2_ken", "S4_3_teacher", ["Look!", "There", "are", "five", "koalas."], {1, 2}, ("There are", "有…"))
big("L1", "S4_4_ken", "S4_5_teacher", ["Be", "quiet.", "There", "is", "one", "lion."], {2, 3}, ("There is", "有…"))

# 3a. are board (koalas; pilot v1.1 layout)
K2 = frames("K2")[-1]
L0k, L1k, L2k = "S5_0_teacher", "S5_1_teacher", "S5_2_teacher"
a0 = 0.8; a1 = a0 + dur(L0k) + 0.7; a2 = a1 + dur(L1k) + 1.6; S5T = a2 + dur(L2k) + 2.0
BX = (1120, 70, 1880, 840); BCX = (BX[0] + BX[2]) // 2


def board_are(i):
    t = i / FPS; im = ImageEnhance.Brightness(img(K2)).enhance(0.92).copy(); d = ImageDraw.Draw(im, "RGBA")
    for j, (x, y) in enumerate(KPOS): badge(d, x, y, str(j + 1), pop((t - a0 - wt(L0k, j)) / 0.35))
    panel(d, BX, ease((t - a1 + 0.3) / 0.4))
    t_more = a1 + wt(L1k, 2); t_s = a1 + wt(L1k, 1)
    if t >= t_more:
        d.text((BCX, 160), "5 > 1", font=FONT(104 * pop((t - t_more) / 0.4)), fill=RED_, anchor="mm")
        if t >= t_more + 0.5:
            k2 = pop((t - t_more - 0.5) / 0.4); ctext(d, BCX, 285, [("複數", INK, True), (" > 1", RED_, False)], 96 * k2)
    if t >= a1:
        f = FONT(100); xs = ctext(d, BCX, 430, [("five koala", INK, False), ("s", RED_, False)], 100)
        if t >= t_s:
            sx0, sy0, sx1, sy1 = d.textbbox((xs[1][0], 430), "s", font=f, anchor="lm"); k = ease((t - t_s) / 0.4)
            d.arc((sx0 - 20, sy0 - 22, sx1 + 20, sy1 + 18), -90, -90 + 360 * k, fill=RED_, width=8)
    frame_sentence(d, t, BCX, 640, 84, "There", "five koalas.", "are", a1 + dur(L1k) + 0.2, a1 + dur(L1k) + 0.7, a2 + wt(L2k, 1), BX[2] - BX[0] - 80)
    return im


add("S5", S5T, board_are, [(L0k, a0), (L1k, a1), (L2k, a2)], [(L0k, a0, set()), (L1k, a1, set()), (L2k, a2, {"there", "are"})])

# 3b. is board (lion)
L2 = frames("L2")[-1]
M0, M1 = "S6_0_teacher", "S6_1_teacher"
b0 = 0.8; b1 = b0 + dur(M0) + 1.6; S6T = b1 + dur(M1) + 2.0


def board_is(i):
    t = i / FPS; im = ImageEnhance.Brightness(img(L2)).enhance(0.92).copy(); d = ImageDraw.Draw(im, "RGBA")
    t_one, t_only = b0 + wt(M0, 0), b0 + wt(M0, 2)
    badge(d, LPOS[0], LPOS[1] - 170, "1", pop((t - t_one) / 0.35))
    panel(d, BX, ease((t - b0 + 0.3) / 0.4))
    if t >= t_one:
        d.text((BCX, 160), "1", font=FONT(104 * pop((t - t_one) / 0.4)), fill=RED_, anchor="mm")
        ctext(d, BCX, 430, [("one lion", INK, False)], 100)
    if t >= t_only: ctext(d, BCX, 285, [("單數", INK, True), (" = 1", RED_, False)], 96 * pop((t - t_only) / 0.4))
    frame_sentence(d, t, BCX, 640, 84, "There", "one lion.", "is", b0 + dur(M0) + 0.2, b0 + dur(M0) + 0.7, b1 + wt(M1, 1), BX[2] - BX[0] - 80)
    return im


add("S6", S6T, board_is, [(M0, b0), (M1, b1)], [(M0, b0, set()), (M1, b1, {"there", "is"})])

# 3c. There is -> There's
N0, N1 = "S7_0_teacher", "S7_1_teacher"
c0 = 0.6; c1 = c0 + dur(N0) + 1.0; S7T = c1 + dur(N1) + 1.8


def board_merge(i):
    t = i / FPS; im = blurred(L2, 10, 0.75).copy(); d = ImageDraw.Draw(im, "RGBA"); panel(d, (300, 90, 1620, 800))
    tm = c0 + wt(N0, 2) - 0.2
    merge_there_s(d, t, tm, 960, 250, 150)
    if t >= tm + 0.7:
        s = pop((t - tm - 0.7) / 0.4); ctext(d, 960, 430, [("There is", INK, False), (" = ", INK, False), ("There's", RED_, False)], 92 * s)
        ctext(d, 960, 545, [("縮寫", INK, True)], 96 * s)
    if t >= c1:
        ctext(d, 960, 680, [("There", INK, False), ("'s", RED_, False), (" one lion.", INK, False)], 92 * pop((t - c1) / 0.35))
    return im


add("S7", S7T, board_merge, [(N0, c0), (N1, c1)], [(N0, c0, set()), (N1, c1, {"there's"})])

# 3d. rule card
P0, P1 = "S8_0_teacher", "S8_1_teacher"
d0 = 0.6; d1 = d0 + dur(P0) + 0.7; S8T = d1 + dur(P1) + 2.2
TH_K = img(K2).resize((560, 315)); TH_L = img(L2).resize((560, 315))


def rule_card(i):
    t = i / FPS; im = blurred(K2, 18, 0.55).copy(); d = ImageDraw.Draw(im, "RGBA")
    for col, (x0, th, lines_, on) in enumerate(((120, TH_K, [("There are", RED_), ("+ 2, 3, 4, 5…", INK), ("koala", INK)], d0), (1000, TH_L, [("There is / There's", RED_), ("+ one", INK), ("lion", INK)], d1))):
        hi = ease((t - on + 0.2) / 0.3) * (1 - ease((t - (d1 if col == 0 else 99)) / 0.3) * 0.6)
        panel(d, (x0, 80, x0 + 800, 840)); d.rounded_rectangle((x0, 80, x0 + 800, 840), 36, outline=RED_ + (int(255 * hi),), width=12)
        im.paste(th, (x0 + 120, 120)); d = ImageDraw.Draw(im, "RGBA")
        if t >= on - 0.2:
            s = pop((t - on + 0.2) / 0.4)
            ctext(d, x0 + 400, 520, [(lines_[0][0], RED_, False)], fit(d, [(lines_[0][0], 0, False)], 92, 720) * s)
            ctext(d, x0 + 400, 640, [(lines_[1][0], INK, False)], 84 * s)
            if col == 0: ctext(d, x0 + 400, 755, [("five koala", INK, False), ("s", RED_, False)], 80 * s)
            else: ctext(d, x0 + 400, 755, [("one lion", INK, False)], 80 * s)
    return im


add("S8", S8T, rule_card, [(P0, d0), (P1, d1)], [(P0, d0, set()), (P1, d1, set())])

# 4. repeat after me: Ken says it (sentence on screen in the subtitle version), Your turn! + 3-2-1
Q0, YT = "S9_0_teacher", "S9_1_teacher"
add("S9_intro", 0.5 + dur(Q0) + 0.9, lambda i: _card(blurred(frames("K1", 66)[-1]), "Repeat after me.", "跟著唸", i),
    [(Q0, 0.5)], [(Q0, 0.5, set())])


def _card(base, en, zh, i):
    im = base.copy(); d = ImageDraw.Draw(im, "RGBA"); s = pop(i / FPS / 0.4)
    d.text((960, 470), en, font=FONT(170 * s), fill=GOLDC, anchor="mm", stroke_width=12, stroke_fill=INK)
    if zh: d.text((960, 650), zh, font=FONT(80 * s, True), fill="white", anchor="mm", stroke_width=6, stroke_fill=INK)
    return im


for shot, kk, red in (("B1", "S1_0_ken", {"there"}), ("K1", "S2_0_ken", {"there", "are"}), ("L1", "S3_0_ken", {"there", "is"})):
    still = frames(shot, None)[-1] if shot != "K1" else frames("K1", 66)[-1]; ty = 0.3 + dur(kk) + 0.4; secs = ty + 1.2 + 3.0 + 0.3
    say = " ".join("{\\1c%s}%s{\\1c&H00FFFFFF&}" % (C.RED, w) if w.strip(".,!?").lower() in red else w for w, _, _ in W[kk])
    ass = [("Say", 0.0, secs, say), ("Turn", ty, secs, "Your turn!")] + [("Num", ty + 1.2 + q, ty + 1.2 + q + 0.98, "{\\fscx130\\fscy130\\t(0,250,\\fscx100\\fscy100)}%d" % (3 - q)) for q in range(3)]
    if shot == "B1":                                                     # the far ball keeps its yellow ring (RDQ 3B)
        ringed = img(still).copy(); ball_ring(ImageDraw.Draw(ringed, "RGBA"), BALL, 1.0, 1.0); still = ("ringed", still); _im[still] = ringed
    add("S9_" + shot, secs, (lambda st: lambda i: img(st))(still), [(kk, 0.3), (YT, ty)], [], ass)

# 5. quiz
QZ = "S10_0_teacher"
add("S10_intro", 0.5 + dur(QZ) + 1.0, lambda i: _card(blurred(frames("JP2", 84)[0]), "QUIZ TIME", "看一看、數一數", i), [(QZ, 0.5)], [(QZ, 0.5, set())])
QUIZ = [("JP2", "S10_1_teacher", ["There", "are", "six", "horses."], {1}, None),
        ("IN2", "S10_2_teacher", ["There", "are", "seven", "monkeys."], {1}, None),
        ("KE2", "S10_3_teacher", ["There", "is", "one", "rhino."], {1}, None),
        ("JV2", "S10_4_teacher", ["There", "is", "one", "tiger."], {1}, "S10_5_teacher")]
for q, (shot, ak, words, red_idx, ak2) in enumerate(QUIZ):
    fs = frames(shot, 84); CLIP, CD = 7.0, 5.0; ta = CLIP + CD + 0.3; tb = ta + dur(ak) + 0.8 if ak2 else None
    secs = (tb + dur(ak2) + 1.8) if ak2 else ta + dur(ak) + 1.8

    def draw(i, fs=fs, ta=ta, tb=tb, words=words, red_idx=red_idx, q=q):
        t = i / FPS
        if t < CLIP:
            im = img(fs[min(i, len(fs) - 1)]).copy(); d = ImageDraw.Draw(im, "RGBA")
            d.rounded_rectangle((40, 36, 330, 136), 24, fill=INK + (200,)); d.text((185, 86), "Q%d" % (q + 1), font=FONT(70), fill=GOLDC, anchor="mm")
            return im
        im = ImageEnhance.Brightness(img(fs[-1])).enhance(0.55).copy(); d = ImageDraw.Draw(im, "RGBA"); panel(d, (180, 300, 1740, 700))
        d.rounded_rectangle((40, 36, 330, 136), 24, fill=INK + (200,)); d.text((185, 86), "Q%d" % (q + 1), font=FONT(70), fill=GOLDC, anchor="mm")
        if t < ta - 0.3:                                                 # There ___ ___ ___.  + 5-4-3-2-1
            f = FONT(110); wt0 = d.textlength("There ", font=f); bl = (210, 250, 290); gap = 36
            x = 960 - (wt0 + sum(bl) + gap * 2 + 30) / 2; d.text((x, 500), "There ", font=f, fill=INK, anchor="lm"); bx = x + wt0
            for wd in bl: d.line((bx, 560, bx + wd, 560), fill=INK, width=8); bx += wd + gap
            d.text((bx - gap + 8, 500), ".", font=f, fill=INK, anchor="lm")
            n = 5 - int(t - CLIP); s = pop(((t - CLIP) % 1.0) / 0.3)
            d.ellipse((1560 - 90 * s, 160 - 90 * s, 1560 + 90 * s, 160 + 90 * s), fill=(255, 255, 255, 235), outline=RED_, width=10)
            d.text((1560, 164), str(max(1, n)), font=FONT(120 * s), fill=RED_, anchor="mm")
        elif tb is None or t < tb - 0.2:
            s = pop((t - ta + 0.3) / 0.4)
            ctext(d, 960, 500, [(w + (" " if j + 1 < len(words) else ""), RED_ if j in red_idx else INK, False) for j, w in enumerate(words)], 120 * s)
        else:                                                            # Q4: There is one tiger. -> There's one tiger.
            merge_there_s(d, t, tb - 0.2, 960, 500, 120, " one tiger.")
        return im
    aud = [(ak, ta)] + ([(ak2, tb)] if ak2 else []); subs = [(ak, ta, {"are", "is"})] + ([(ak2, tb, {"there's"})] if ak2 else [])
    add("S10_Q%d" % (q + 1), secs, draw, aud, subs)

# 6. ending
story("E1", 4.5, [("S11_0_ken", 0.5)])

# ---------- check pictures ----------
if CHECK:
    ck = OUT / "check"; ck.mkdir(exist_ok=True)
    for s in SEG:
        for u in (0.25, 0.55, 0.97):
            i = min(s["n"] - 1, int(s["n"] * u)); s["draw"](i).resize((960, 540)).save(ck / ("%s_%02d.jpg" % (s["name"], int(u * 100))), quality=85)
    print("check pictures in", ck, "| total", round(sum(s["n"] for s in SEG) / FPS, 1), "s"); raise SystemExit

# ---------- video (frames piped to ffmpeg), timeline ----------
tmp = Path(tempfile.mkdtemp()); n = 0; aud, ev, tl = [], [], []
p = subprocess.Popen(["ffmpeg", "-nostdin", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1920x1080", "-r", str(FPS), "-i", "-",
                      "-vf", "fps=24,format=yuv420p", "-c:v", "libx264", "-crf", "17", "-preset", "medium", str(tmp / "base.mp4")], stdin=subprocess.PIPE)
REDALL = set()


def subtitle(key, at, end, red):
    first = at + W[key][0][1] - 0.15; prev = first; parts = []
    for w, a, b in W[key]:
        a += at; b += at
        if a - prev > 0.02: parts.append("{\\k%d}" % round((a - prev) * 100))
        r = w.strip(".,!?:").lower() in red
        parts.append("{\\kf%d}%s%s%s " % (max(1, round((b - a) * 100)), "{\\1c%s\\2c%s}" % (C.RED, C.RED) if r else "", w,
                                          "{\\1c%s\\2c&H00FFFFFF&}" % C.GOLD if r else "")); prev = b
    ev.append("Dialogue: 0,%s,%s,Sub,,0,0,0,,%s" % (C.ts(first), C.ts(end), "".join(parts).strip()))


for s in SEG:
    t0 = n / FPS; t1 = (n + s["n"]) / FPS
    for i in range(s["n"]): p.stdin.write(s["draw"](i).tobytes()); n += 1
    for k, at in s["aud"]: aud.append((k, t0 + at))
    ss = sorted(s["subs"], key=lambda x: x[1])
    for j, (k, at, red) in enumerate(ss):
        end = min(t1, t0 + at + dur(k) + 1.2, t0 + ss[j + 1][1] - 0.05 if j + 1 < len(ss) else 1e9); subtitle(k, t0 + at, end, red)
    for style, a, b, txt in s["ass"]: ev.append("Dialogue: %d,%s,%s,%s,,0,0,0,,%s" % (0 if style == "Say" else 1, C.ts(t0 + a), C.ts(t0 + b), style, txt))
    tl.append({"segment": s["name"], "start": round(t0, 3), "end": round(t1, 3), "lines": [[k, round(t0 + at, 3)] for k, at in s["aud"]]})
    print(s["name"], round(t0, 1), "-", round(t1, 1), flush=True)
p.stdin.close(); p.wait(); TT = n / FPS
(OUT / "timeline.json").write_text(json.dumps({"length": TT, "fps": FPS, "segments": tl}, ensure_ascii=False, indent=1), encoding="utf-8")
HEAD = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Comic Relief,82,%s,&H00FFFFFF,&H00301A08,&H64000000,0,0,0,0,100,100,0,0,1,6,2,2,80,80,174,1
Style: Say,Comic Relief,82,&H00FFFFFF,&H00FFFFFF,&H00301A08,&H64000000,0,0,0,0,100,100,0,0,1,6,2,2,80,80,174,1
Style: Turn,Comic Relief,92,%s,&H00FFFFFF,&H00301A08,&H64000000,1,0,0,0,100,100,0,0,1,7,2,7,70,70,52,1
Style: Num,Comic Relief,150,&H00FFFFFF,&H00FFFFFF,&H003C3CE6,&H64000000,1,0,0,0,100,100,0,0,1,12,2,9,110,110,40,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" % (C.GOLD, C.GOLD)
(tmp / "sub.ass").write_text(HEAD + "\n".join(ev), encoding="utf-8")
(tmp / "listen.ass").write_text(HEAD + "\n".join(e for e in ev if ",Turn," in e or ",Num," in e), encoding="utf-8")
for f in C.FONTDIR.glob("ComicRelief*.ttf"): shutil.copy(f, tmp)


# ---------- sound: voices -16.3 LUFS, the holiday music 18 dB lower ----------
def pcm(p_):
    return np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(p_), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32).astype(float)


mix = np.zeros(int(TT * SR)); vo = {}
for k, t in aud:
    if k not in vo: vo[k] = pcm(A / (k + ".mp3")) * 10 ** ((-16.3 - C.lufs(A / (k + ".mp3"))) / 20)
    i = int(t * SR); x = vo[k][:len(mix) - i]; mix[i:i + len(x)] += x
m = pcm(C.MUSIC); fade = SR; bed = np.zeros(len(mix)); pos = 0
while pos < len(bed):
    x = m.copy(); x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    e = min(len(bed), pos + len(x)); bed[pos:e] += x[:e - pos]; pos += len(x) - fade
bed *= 10 ** ((-34.3 - C.lufs(C.MUSIC)) / 20) * np.clip((TT - np.arange(len(bed)) / SR) / 2.0, 0, 1)
(tmp / "mix.f32").write_bytes((mix + bed).astype(np.float32).tobytes())
C.run(["ffmpeg", "-nostdin", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(tmp / "mix.f32"), "-ac", "2", "-c:a", "pcm_f32le", str(tmp / "mix.wav")])
g = -16 - C.lufs(tmp / "mix.wav")
C.run(["ffmpeg", "-nostdin", "-y", "-i", str(tmp / "mix.wav"), "-af", "volume=%.2fdB,alimiter=limit=0.89:level=0" % g, "-ar", "48000", str(tmp / "final.wav")])
for tag in ("sub", "listen"):
    C.run(["ffmpeg", "-nostdin", "-y", "-i", "base.mp4", "-vf", "ass=%s.ass:fontsdir=." % tag, "-c:v", "libx264", "-crf", "17", "-preset", "medium", tag + "_v.mp4"], cwd=tmp)
    for h in (1080, 720):
        o = OUT / ("there_is_are_grammar_%s%s.mp4" % (tag, "" if h == 1080 else "_720"))
        v = ["-c:v", "copy"] if h == 1080 else ["-vf", "scale=-2:720", "-c:v", "libx264", "-crf", "19", "-preset", "medium"]
        C.run(["ffmpeg", "-nostdin", "-y", "-i", str(tmp / (tag + "_v.mp4")), "-i", str(tmp / "final.wav"), *v, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(o)])
        print(o.name, round(o.stat().st_size / 1e6, 1), "MB", C.lufs(o), "LUFS", flush=True)
print("length", round(TT, 1), "s")
shutil.rmtree(tmp, ignore_errors=True)
