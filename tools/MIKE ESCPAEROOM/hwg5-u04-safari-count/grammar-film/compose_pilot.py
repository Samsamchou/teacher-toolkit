"""Grammar film koala pilot: K1 (S2 "Look! There are five koalas.") + S5 "are" grammar board -> out/pilot_koala_{sub,listen}[_720].mp4
python grammar-film/compose_pilot.py   (frames: newest tabletop/qa/<run>/tout/<K1|K2> that is complete and 1920 wide)
S5 (teacher sheet 3): count 1-5 over the koalas -> 5 > 1 / 複數 > 1 -> the -s of koalas circled -> There ___ five koalas.
-> red arrow from "five koalas" back to the blank -> ARE drops in. Board on the right, picture on the left; subtitles stay
at the bottom (raised 56 px). Listening version: no subtitles; the board stays (it is the lesson, it carries no listening answer)."""
import json, shutil, subprocess, sys, tempfile, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
G = Path(__file__).resolve().parent; sys.path.insert(0, str(G.parent / "tabletop" / "src"))
import safari_compose as C
QA = G.parent / "tabletop" / "qa"; OUT = G / "out"; OUT.mkdir(exist_ok=True); A = G / "audio"
W = json.loads((A / "words.json").read_text(encoding="utf-8"))
FPS, SR = 12, 48000
FB = str(C.FONTDIR / "ComicRelief-Bold.ttf"); FZ = "C:/Windows/Fonts/msjhbd.ttc"
INK, RED_, CREAM = (60, 34, 14), (226, 40, 40), (255, 248, 230)
# koala centres in the K2 still (1920 px), counting order: left tree bottom -> top, then right tree bottom -> top. Filled from the render.
KPOS = json.loads((G / "koala_pos.json").read_text()) if (G / "koala_pos.json").exists() else [(600, 700), (600, 450), (900, 760), (900, 540), (900, 330)]


def frames(shot, n=None):
    for d in sorted(QA.iterdir(), reverse=True):
        p = d / "tout" / shot
        if not p.is_dir(): continue
        fs = sorted(p.glob("f*.png"))
        if fs and (n is None or len(fs) >= n) and Image.open(fs[0]).size[0] == 1920: return fs if n is None else fs[:n]
    raise SystemExit("no full render for " + shot)


def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)


def pop(u):                                                              # 0 -> 1.15 -> 1 bounce
    u = max(0.0, min(1.0, u)); return 1.15 * ease(u / 0.7) if u < 0.7 else 1.15 - 0.15 * ease((u - 0.7) / 0.3)


# ---------- timeline ----------
K1N = int(round(5.5 * FPS))
t_s5 = K1N / FPS + 0.3                                                   # S5 starts with a short cut
L0, L1, L2 = ("S5_0_teacher", t_s5 + 0.8), ("S5_1_teacher", None), ("S5_2_teacher", None)
end0 = L0[1] + W[L0[0]][-1][2]; L1 = (L1[0], end0 + 0.7)
end1 = L1[1] + W[L1[0]][-1][2]; L2 = (L2[0], end1 + 1.6)                 # time to read the frame + the arrow before "There are"
end2 = L2[1] + W[L2[0]][-1][2]; TT = end2 + 2.0
word = lambda key, at, i: (at + W[key][i][1], at + W[key][i][2])
T_FRAME = end1 + 0.2                                                     # There ___ five koalas. appears
T_ARROW = end1 + 0.7                                                     # arrow draws 0.7 s
T_ARE = word(L2[0], L2[1], 1)[0]                                         # "are" drops when she says it
T_MORE = word(L1[0], L1[1], 2)[0]; T_S = word(L1[0], L1[1], 1)[0]       # "More than one" -> 5 > 1 ; "koalas." -> circle the s
print("length", round(TT, 2), "S5 from", round(t_s5, 2), flush=True)

still = Image.open(frames("K2")[-1]).convert("RGB")
FONT = lambda s, z=False: ImageFont.truetype(FZ if z else FB, s)


def board(t):
    """S5 frame at time t."""
    im = ImageEnhance.Brightness(still).enhance(0.92).copy(); d = ImageDraw.Draw(im, "RGBA")
    # numbers over the koalas, one per counted word
    for i, (x, y) in enumerate(KPOS):
        ta = word(L0[0], L0[1], i)[0]; s = pop((t - ta) / 0.35)
        if s <= 0: continue
        r = int(52 * s); d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 214, 60, 235), outline=INK, width=max(1, int(6 * s)))
        d.text((x, y + 2), str(i + 1), font=FONT(max(8, int(70 * s))), fill=INK, anchor="mm")
    # board panel on the right (every line measured and centred; too long -> smaller)
    bx0, by0, bx1, by1 = 1120, 70, 1880, 840; cx = (bx0 + bx1) // 2; u = ease((t - L1[1] + 0.3) / 0.4)
    if u > 0:
        d.rounded_rectangle((bx0, by0, bx1, by1), 36, fill=CREAM + (int(238 * u),), outline=INK + (int(255 * u),), width=6)

    def fit(parts, size, maxw=bx1 - bx0 - 80):
        """parts = [(text, colour, chinese?)] -> font size that fits, widths."""
        while True:
            ws = [d.textlength(x, font=FONT(size, z)) for x, _, z in parts]
            if sum(ws) <= maxw or size < 30: return size, ws
            size -= 4
    if t >= T_MORE:                                                      # teacher 12/03: two lines "5 > 1" and "複數 > 1"
        k = pop((t - T_MORE) / 0.4); d.text((cx, 160), "5 > 1", font=FONT(max(8, int(104 * k))), fill=RED_, anchor="mm")
        if t >= T_MORE + 0.5:
            k2 = pop((t - T_MORE - 0.5) / 0.4); fz, fe = FONT(max(8, int(82 * k2)), True), FONT(max(8, int(96 * k2)))
            w1, w2 = d.textlength("複數", font=fz), d.textlength(" > 1", font=fe); x = cx - (w1 + w2) / 2
            d.text((x, 285), "複數", font=fz, fill=INK, anchor="lm"); d.text((x + w1, 285), " > 1", font=fe, fill=RED_, anchor="lm")
    if t >= L1[1]:                                                       # five koala(s) with the -s circled
        y = 430; size, ws = fit([("five koala", INK, False), ("s", RED_, False)], 100); f = FONT(size); x = cx - sum(ws) / 2
        d.text((x, y), "five koala", font=f, fill=INK, anchor="lm"); d.text((x + ws[0], y), "s", font=f, fill=RED_, anchor="lm")
        if t >= T_S:
            sx0, sy0, sx1, sy1 = d.textbbox((x + ws[0], y), "s", font=f, anchor="lm"); kk = ease((t - T_S) / 0.4)
            d.arc((sx0 - 20, sy0 - 22, sx1 + 20, sy1 + 18), -90, -90 + 360 * kk, fill=RED_, width=8)
    if t >= T_FRAME:                                                     # There ___ five koalas.
        y = 640; bwf = 3.2                                               # blank = 3.2 x the space width
        size, ws = fit([("There ", INK, False), ("M" * 3, INK, False), (" five koalas.", INK, False)], 84); f = FONT(size)
        x0 = cx - sum(ws) / 2; wx = x0 + ws[0]; bw = ws[1]
        d.text((x0, y), "There ", font=f, fill=INK, anchor="lm")
        d.line((wx, y + size * 0.45, wx + bw, y + size * 0.45), fill=INK, width=6)
        d.text((wx + bw, y), " five koalas.", font=f, fill=INK, anchor="lm")
        fk = d.textbbox((wx + bw, y), " five koalas", font=f, anchor="lm")
        k = ease((t - T_ARROW) / 0.7)                                    # red arrow: from under "five koalas", round under the line, up to the blank
        if k > 0:
            p0 = ((fk[0] + fk[2]) / 2 + 10, fk[3] + 22); p2 = (wx + bw / 2, y + size * 0.45 + 18); c1 = ((p0[0] + p2[0]) / 2, fk[3] + 150)
            pts = [((1 - v) ** 2 * p0[0] + 2 * (1 - v) * v * c1[0] + v * v * p2[0], (1 - v) ** 2 * p0[1] + 2 * (1 - v) * v * c1[1] + v * v * p2[1])
                   for v in [q / 40 * k for q in range(41)]]
            d.line(pts, fill=RED_, width=10, joint="curve")
            if k >= 1:                                                   # head points along the curve's end (up into the blank)
                (ax, ay), (ex, ey) = pts[-3], pts[-1]; L = math.hypot(ex - ax, ey - ay) or 1; ux, uy = (ex - ax) / L, (ey - ay) / L
                d.polygon([(ex + ux * 16, ey + uy * 16), (ex - ux * 18 - uy * 22, ey - uy * 18 + ux * 22), (ex - ux * 18 + uy * 22, ey - uy * 18 - ux * 22)], fill=RED_)
        if t >= T_ARE - 0.25:                                            # ARE drops into the blank
            v = ease((t - T_ARE + 0.25) / 0.35); yy = y - 220 * (1 - v)
            d.text((wx + bw / 2, yy), "are", font=FONT(size), fill=RED_, anchor="mm", stroke_width=4, stroke_fill="white")
    return im


tmp = Path(tempfile.mkdtemp()); (tmp / "seq").mkdir(); n = 0
for f in frames("K1", K1N): shutil.copy(f, tmp / "seq" / ("%05d.png" % n)); n += 1
cut = Image.open(frames("K1", K1N)[-1]).convert("RGB")
while n / FPS < t_s5: cut.save(tmp / "seq" / ("%05d.png" % n), compress_level=1); n += 1
while n / FPS < TT: board(n / FPS).save(tmp / "seq" / ("%05d.png" % n), compress_level=1); n += 1
TT = n / FPS
for t in (T_MORE + 1.0, T_S + 0.6, T_ARROW + 0.8, T_ARE + 0.8):           # check frames
    board(t).resize((960, 540)).save(OUT / ("check_s5_%.1f.jpg" % t), quality=88)

# ---------- subtitles ----------
REDW = {"there", "are"}
ev = []


def subtitle(key, at, end, red=REDW):
    first = at + W[key][0][1] - 0.15; prev = first; parts = []
    for w, a, b in W[key]:
        a += at; b += at
        if a - prev > 0.02: parts.append("{\\k%d}" % round((a - prev) * 100))
        r = w.strip(".,!?").lower() in red
        parts.append("{\\kf%d}%s%s%s " % (max(1, round((b - a) * 100)), "{\\1c%s\\2c%s}" % (C.RED, C.RED) if r else "", w,
                                          "{\\1c%s\\2c&H00FFFFFF&}" % C.GOLD if r else "")); prev = b
    ev.append("Dialogue: 0,%s,%s,Sub,,0,0,0,,%s" % (C.ts(first), C.ts(end), "".join(parts).strip()))


aud = [("S2_0_ken", 0.6), L0, L1, L2]
subtitle("S2_0_ken", 0.6, K1N / FPS); subtitle(L0[0], L0[1], L1[1] - 0.1, set()); subtitle(L1[0], L1[1], L2[1] - 0.1, set()); subtitle(L2[0], L2[1], TT)
HEAD = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Comic Relief,82,%s,&H00FFFFFF,&H00301A08,&H64000000,0,0,0,0,100,100,0,0,1,6,2,2,80,80,174,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" % C.GOLD
(tmp / "sub.ass").write_text(HEAD + "\n".join(ev), encoding="utf-8"); (tmp / "listen.ass").write_text(HEAD, encoding="utf-8")
for f in C.FONTDIR.glob("ComicRelief*.ttf"): shutil.copy(f, tmp)
(OUT / "timeline_pilot.json").write_text(json.dumps({"length": TT, "audio": aud, "k1_frames": K1N, "s5_from": t_s5,
                                                    "events": {"more": T_MORE, "s": T_S, "frame": T_FRAME, "arrow": T_ARROW, "are": T_ARE}}, indent=1), encoding="utf-8")


# ---------- sound: voices -16.3 LUFS, music 18 dB lower (same as the Kenya film) ----------
def pcm(p):
    return np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32).astype(float)


mix = np.zeros(int(TT * SR))
for k, t in aud:
    x = pcm(A / (k + ".mp3")) * 10 ** ((-16.3 - C.lufs(A / (k + ".mp3"))) / 20); i = int(t * SR); x = x[:len(mix) - i]; mix[i:i + len(x)] += x
m = pcm(C.MUSIC)[:len(mix)]; bed = np.zeros(len(mix)); bed[:len(m)] = m
bed *= 10 ** ((-34.3 - C.lufs(C.MUSIC)) / 20) * np.clip(np.arange(len(bed)) / SR / 1.0, 0, 1) * np.clip((TT - np.arange(len(bed)) / SR) / 2.0, 0, 1)
(tmp / "mix.f32").write_bytes((mix + bed).astype(np.float32).tobytes())
C.run(["ffmpeg", "-nostdin", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(tmp / "mix.f32"), "-ac", "2", "-c:a", "pcm_f32le", str(tmp / "mix.wav")])
g = -16 - C.lufs(tmp / "mix.wav")
C.run(["ffmpeg", "-nostdin", "-y", "-i", str(tmp / "mix.wav"), "-af", "volume=%.2fdB,alimiter=limit=0.89:level=0" % g, "-ar", "48000", str(tmp / "final.wav")])
for tag in ("sub", "listen"):
    C.run(["ffmpeg", "-nostdin", "-y", "-framerate", str(FPS), "-i", "seq/%05d.png", "-vf", "ass=%s.ass:fontsdir=.,fps=24,format=yuv420p" % tag,
           "-c:v", "libx264", "-crf", "17", "-preset", "medium", tag + "_v.mp4"], cwd=tmp)
    for h in (1080, 720):
        o = OUT / ("pilot_koala_%s%s.mp4" % (tag, "" if h == 1080 else "_720"))
        v = ["-c:v", "copy"] if h == 1080 else ["-vf", "scale=-2:720", "-c:v", "libx264", "-crf", "19", "-preset", "medium"]
        C.run(["ffmpeg", "-nostdin", "-y", "-i", str(tmp / (tag + "_v.mp4")), "-i", str(tmp / "final.wav"), *v, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(o)])
        print(o.name, round(o.stat().st_size / 1e6, 1), "MB", C.lufs(o), "LUFS", flush=True)
shutil.rmtree(tmp, ignore_errors=True)
