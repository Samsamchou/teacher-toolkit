"""Kenya film: story round + repeat round + ending -> out/kenya_there_is_are_{sub,listen}[_720].mp4
python kenya-film/compose_film.py      (frames: newest tabletop/qa/<run>/tout/<shot> that is complete and 1920 wide)
Repeat round (spec 4A): the sentence again with the speaker, then "Your turn!" + a 3 s countdown over the animals."""
import json, shutil, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
K = Path(__file__).resolve().parent; sys.path.insert(0, str(K.parent / "tabletop" / "src"))
import safari_compose as C
QA = K.parent / "tabletop" / "qa"; OUT = K / "out"; OUT.mkdir(exist_ok=True); A = K / "audio"
W = json.loads((A / "words.json").read_text(encoding="utf-8"))
DUR = {"A0": 5.6, "A1": 3.2, "A2": 2.25, "A3": 4.75, "Z1": 4.0, "Z2": 2.25, "Z3": 4.25, "R1": 3.5, "R2": 2.5, "R3": 4.25,
       "L1": 3.0, "L2": 2.5, "L3": 4.25, "M1": 3.0, "M2": 2.5, "M3": 4.25, "E1": 10.0}
N = {k: int(round(v * 12)) for k, v in DUR.items()}
LINES = {"A0": [("S0_0_amani", .5)], "A1": [("S0_1_girl", .3)], "A2": [("S0_2_boy", .3)], "A3": [("S0_3_amani", .35)],
         "Z1": [("S1_0_girl", .6)], "Z2": [("S1_1_girl", .35)], "R1": [("S2_0_boy", .6)], "R2": [("S2_1_boy", .35)],
         "L1": [("S3_0_amani", .75)], "L2": [("S3_1_amani", .35)], "M1": [("S4_0_amani", .75)], "M2": [("S4_1_amani", .35)],
         "E1": [("S6_0_girl", .5), ("S6_1_boy", 2.1), ("S6_2_amani", 6.8)]}
REDW = {"six", "zebras", "four", "rhinos", "one", "lion", "monkey"}         # number + animal words, like the site films
SR = 48000


def bare(w): return w.strip(".,!?").lower()


def frames(shot):
    for d in sorted(QA.iterdir(), reverse=True):
        p = d / "tout" / shot
        if not p.is_dir(): continue
        fs = sorted(p.glob("f*.png"))
        if len(fs) >= N[shot] and Image.open(fs[0]).size[0] == 1920: return fs[:N[shot]]
    raise SystemExit("no full render for " + shot)


# ---------- timeline: (shot, frame count, kind) ----------
T = [(s, N[s], "story") for s in ("A0", "A1", "A2", "A3")]
for a in "ZRLM": T += [(a + "1", N[a + "1"], "story"), (a + "2", N[a + "2"], "story"), (a + "3", 36, "story")]
T.append(("CARD", 30, "card"))
for a in "ZRLM":
    for k in "12": T += [(a + k, N[a + k], "say"), (a + "3", N[a + "3"], "turn")]
T.append(("E1", N["E1"], "story"))

tmp = Path(tempfile.mkdtemp()); (tmp / "seq").mkdir(); n = 0; ev, aud = [], []
FB = str(C.FONTDIR / "ComicRelief-Bold.ttf")


def subtitle(key, at, end):
    first = at + W[key][0][1] - 0.15; prev = first; parts = []
    for w, a, b in W[key]:
        a += at; b += at
        if a - prev > 0.02: parts.append("{\\k%d}" % round((a - prev) * 100))
        red = bare(w) in REDW and key[1] in "1234"
        parts.append("{\\kf%d}%s%s%s " % (max(1, round((b - a) * 100)), "{\\1c%s\\2c%s}" % (C.RED, C.RED) if red else "", w,
                                          "{\\1c%s\\2c&H00FFFFFF&}" % C.GOLD if red else "")); prev = b
    ev.append("Dialogue: 0,%s,%s,Sub,,0,0,0,,%s" % (C.ts(first), C.ts(end), "".join(parts).strip()))


for i, (s, cnt, kind) in enumerate(T):
    t0, t1 = n / 12, (n + cnt) / 12
    if kind == "card":
        im = ImageEnhance.Brightness(Image.open(frames("Z3")[0]).convert("RGB").filter(ImageFilter.GaussianBlur(14))).enhance(0.72); d = ImageDraw.Draw(im)
        d.text((960, 470), "Your turn!", font=ImageFont.truetype(FB, 190), fill=(255, 214, 60), anchor="mm", stroke_width=12, stroke_fill=(60, 34, 14))
        d.text((960, 660), "Listen and repeat.", font=ImageFont.truetype(FB, 92), fill="white", anchor="mm", stroke_width=8, stroke_fill=(60, 34, 14))
        for _ in range(cnt): im.save(tmp / "seq" / ("%05d.png" % n), compress_level=1); n += 1
        aud.append(("S5_turn_amani", t0 + 0.5)); continue
    for f in frames(s)[:cnt]: shutil.copy(f, tmp / "seq" / ("%05d.png" % n)); n += 1
    ls = LINES.get(s, [])
    for j, (key, at) in enumerate(ls):
        end = t1 if j + 1 == len(ls) else t0 + ls[j + 1][1] - 0.05
        subtitle(key, t0 + at, min(end, t0 + at + W[key][-1][2] + 1.2)); aud.append((key, t0 + at))
    if kind == "turn":
        key = LINES[T[i - 1][0]][0][0]; aud.append(("S5_turn_amani", t0 + 0.10))
        txt = " ".join("{\\1c%s}%s{\\1c&H00FFFFFF&}" % (C.RED, w) if bare(w) in REDW else w for w, _, _ in W[key])
        ev.append("Dialogue: 0,%s,%s,Say,,0,0,0,,%s" % (C.ts(t0), C.ts(t1), txt))
        ev.append("Dialogue: 1,%s,%s,Turn,,0,0,0,,Your turn!" % (C.ts(t0), C.ts(t1)))
        for q in range(3):
            ev.append("Dialogue: 1,%s,%s,Num,,0,0,0,,{\\fscx130\\fscy130\\t(0,250,\\fscx100\\fscy100)}%d" % (C.ts(t0 + 1.2 + q), C.ts(t0 + 1.2 + q + 0.98), 3 - q))
TT = n / 12; print("length", round(TT, 2), "s", len(T), "pieces", flush=True)
(OUT / "timeline.json").write_text(json.dumps({"length": TT, "audio": aud, "pieces": T}, indent=0), encoding="utf-8")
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
# listening version: no sentences on screen; "Your turn!" and the countdown stay (they carry no answer)
(tmp / "listen.ass").write_text(HEAD + "\n".join(e for e in ev if ",Turn," in e or ",Num," in e), encoding="utf-8")
for f in C.FONTDIR.glob("ComicRelief*.ttf"): shutil.copy(f, tmp)

# ---------- sound: voices at -16.3 LUFS over the holiday music 18 dB lower (plain numpy: a 30-input ffmpeg graph hangs) ----------
def pcm(p):
    return np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32).astype(float)


mix = np.zeros(int(TT * SR))
vo = {k: pcm(A / (k + ".mp3")) * 10 ** ((-16.3 - C.lufs(A / (k + ".mp3"))) / 20) for k in {k for k, _ in aud}}
for k, t in aud:
    i = int(t * SR); x = vo[k][:len(mix) - i]; mix[i:i + len(x)] += x
m = pcm(C.MUSIC); fade = SR; bed = np.zeros(len(mix)); pos = 0; print("music", round(len(m) / SR, 1), "s", flush=True)
while pos < len(bed):
    x = m.copy(); x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    e = min(len(bed), pos + len(x)); bed[pos:e] += x[:e - pos]; pos += len(x) - fade
bed *= 10 ** ((-34.3 - C.lufs(C.MUSIC)) / 20) * np.clip((TT - np.arange(len(bed)) / SR) / 2.0, 0, 1)
(tmp / "mix.f32").write_bytes((mix + bed).astype(np.float32).tobytes())
C.run(["ffmpeg", "-nostdin", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(tmp / "mix.f32"), "-ac", "2", "-c:a", "pcm_f32le", str(tmp / "mix.wav")])
g = -16 - C.lufs(tmp / "mix.wav")
C.run(["ffmpeg", "-nostdin", "-y", "-i", str(tmp / "mix.wav"), "-af", "volume=%.2fdB,alimiter=limit=0.89:level=0" % g, "-ar", "48000", str(tmp / "final.wav")])
for tag in ("sub", "listen"):
    C.run(["ffmpeg", "-nostdin", "-y", "-framerate", "12", "-i", "seq/%05d.png", "-vf", "ass=%s.ass:fontsdir=.,fps=24,format=yuv420p" % tag,
           "-c:v", "libx264", "-crf", "17", "-preset", "medium", tag + "_v.mp4"], cwd=tmp)
    for h in (1080, 720):
        o = OUT / ("kenya_there_is_are_%s%s.mp4" % (tag, "" if h == 1080 else "_720"))
        v = ["-c:v", "copy"] if h == 1080 else ["-vf", "scale=-2:720", "-c:v", "libx264", "-crf", "19", "-preset", "medium"]
        C.run(["ffmpeg", "-nostdin", "-y", "-i", str(tmp / (tag + "_v.mp4")), "-i", str(tmp / "final.wav"), *v, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(o)])
        print(o.name, round(o.stat().st_size / 1e6, 1), "MB", C.lufs(o), "LUFS", flush=True)
shutil.rmtree(tmp, ignore_errors=True)
