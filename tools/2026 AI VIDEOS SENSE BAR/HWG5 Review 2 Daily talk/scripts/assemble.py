"""Assemble HWG5 Review 2 Daily Talk <Where Are the Animals?> (adapted from HWG7 Review 2 scripts/assemble.py).
  python scripts/assemble.py            -> final/HWG5R2_{1080p,720p}_{sub,nosub}.mp4, final/timeline.json, work/assemble/subs.ass
  python scripts/assemble.py --words    -> only (re)measure word times (work/word_times.json)
- v2 (12/13): opening A01-A04 = HWG7 Review 2 S01-S04 (the ship lands, "Hi! I'm Zibo!", "Hi! I'm Jay. This is Nina."),
  A05 = hatch opens, the animals run out (Muse), A06 = "Oh no! My animals!" (Flow); then Flow clips S02-S16 + Muse S17.
  Subtitled version: picture 84 % on top, subtitles in a dark band below (BAND px), so no line covers a face or an animal.
  S13: Nina's two soft hums after the line are replaced by the clip's own room tone (HUSH).
- Overlays (code-drawn, keyed on the clip's own time, so the review shows them too): numbers 1-5 (S06) and 1 (S08) pop in on the
  number word, heart (S12, S14), cross (S13), camera flash + photo border + shutter sound (S15).
- gamma: S12 / S13 / S14 are matched to the same brightness.
- Review: card, then the 4 Daily Talk lines (each twice + 3 s "Your turn!" pause), then the other lines once.
Sound / subtitle rules: same speech RMS per clip; music 18 dB under speech; -16 LUFS; Comic Relief 88 karaoke in the band; 1080p + 720p."""
import json, os, math, re, subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FILM = Path(__file__).resolve().parents[1]
WORK = FILM / "work" / "assemble"; WORK.mkdir(parents=True, exist_ok=True)
OUT = FILM / "final"; OUT.mkdir(exist_ok=True)
SR, FPS, W, H = 48000, 24, 1920, 1080
MUSIC = FILM.parent / "SF3 R2 Daily talk" / "music" / "sf3_theme_s23_instrumental.wav"
ENDING = FILM / "ending" / "ending.mp4"
FONT_B = str(FILM / "fonts" / "ComicRelief-Bold.ttf")
MUSIC_UNDER_DB, ENDING_MUSIC_DB, TARGET_LUFS = -18.0, -8.0, -16.0
P = "HWG5R2"
NAME = {"jay": "Jay", "nina": "Nina", "zibo": "Zibo", "all": "All", "narrator": ""}
COLOR = {"jay": "&H00FFA040", "nina": "&H00C080FF", "zibo": "&H0060E070", "all": "&H0000E6FF", "narrator": "&H00FFFFFF"}  # &HAABBGGRR

F = lambda s: str(FILM / s)
H7DIR = FILM.parent / "HWG7 Review 2 Daily talk"
H7 = lambda s: str(H7DIR / s)
BAND = 170                                                  # subtitle band (px of 1080) under the 84 % picture
HUSH = {"S13": (4.2, 5.15, 3.7, 4.2)}                       # source secs (cut from, to, room tone from, to): Nina's hums
# id, source, in, out, lines [(speaker, text, (win_a, win_b) or None)], extra
SHOTS = [
    dict(id="A01", src=H7("muse/s01/s01_selected.mp4"), a=0, b=None, lines=[("narrator", "One afternoon, a spaceship comes to Ershui.", None)]),
    dict(id="A02", src=H7("muse/s02/s02_selected.mp4"), a=7 / 24, b=None, lines=[]),
    dict(id="A03", src=H7("flow/s03_flow_raw.mp4"), a=0, b=None, lines=[("zibo", "Hi! I'm Zibo!", None)]),
    dict(id="A04", src=H7("flow/s04_flow_raw.mp4"), a=0, b=5.4, lines=[("jay", "Hi! I'm Jay. This is Nina.", None)]),
    dict(id="A05", src=F("muse/o01/o01_selected.mp4"), a=0, b=3.75, lines=[], db=-5),
    dict(id="A06", src=F("flow/o02_flow_raw.mp4"), a=0, b=None, lines=[("zibo", "Oh no! My animals!", None)]),
    dict(id="S02", src=F("flow/s02_flow_raw.mp4"), a=0, b=4.8, lines=[("zibo", "Where are you going?", None)]),
    dict(id="S03", src=F("flow/s03_flow_raw.mp4"), a=0.6, b=4.9, lines=[("jay", "I'm going to the library.", None)]),
    dict(id="S04", src=F("flow/s04_flow_raw.mp4"), a=0.8, b=5.4, lines=[("nina", "We're going to the supermarket.", None)]),
    dict(id="S05", src=F("flow/s05_flow_raw.mp4"), a=0, b=6.0, lines=[("zibo", "How many monkeys are there?", None)]),   # long tail: time to count
    dict(id="S06", src=F("flow/s06_flow_raw.mp4"), a=1.4, b=6.0, lines=[("nina", "There are five monkeys.", None)]),
    dict(id="S07", src=F("flow/s07_flow_raw.mp4"), a=0, b=3.95, lines=[("nina", "Excuse me.", None)]),   # 4.05 s on: a banana pops back
    dict(id="S08", src=F("flow/s08_flow_raw.mp4"), a=0, b=4.6, lines=[("jay", "There's one lion.", None)]),
    dict(id="S09", src=F("flow/s09_flow_raw.mp4"), a=0, b=None, lines=[("jay", "Calm down.", None)]),
    dict(id="S10", src=F("flow/s10_flow_raw.mp4"), a=0.8, b=4.9, lines=[("zibo", "Where's the park?", None)]),
    dict(id="S11", src=F("flow/s11_flow_raw.mp4"), a=0, b=5.2, lines=[("nina", "It's on Blue Street.", None)]),
    dict(id="S12", src=F("flow/s12_flow_raw.mp4"), a=0, b=6.0, gamma=0.82, lines=[("zibo", "Does he like horses?", (0, 2.6)), ("nina", "Yes, he does.", (2.6, 6.1))]),
    dict(id="S13", src=F("flow/s13_flow_raw.mp4"), a=0.4, b=6.0, gamma=1.07, lines=[("zibo", "Does she like lions?", None)]),
    dict(id="S14", src=F("flow/s14_flow_raw.mp4"), a=0, b=5.8, gamma=0.79, lines=[("jay", "No, she doesn't. She likes koalas.", None)]),
    dict(id="S15", src=F("flow/s15_flow_raw.mp4"), a=0, b=5.2, lines=[("nina", "Say cheese!", None)], rev_end=3.1),
    dict(id="S16", src=F("flow/s16_flow_raw.mp4"), a=0, b=4.8, lines=[("jay", "Take care!", None)]),
    dict(id="S17", src=F("muse/s17/s17_selected.mp4"), a=0, b=None, lines=[], db=-3),
]
# measured voice start of the first word (50 ms energy, source seconds): whisper starts it 0.2-2 s early
ONSET = {"S02": 2.45, "S03": 2.0, "S04": 2.45, "S05": 1.6, "S06": 3.35, "S07": 1.1, "S08": 1.55, "S09": 1.95, "S10": 2.75, "S11": 1.55,
         "S12": 0.68, "S13": 2.1, "S14": 1.3, "S15": 1.4, "S16": 1.3}
TALK = ["S07", "S09", "S15", "S16"]                        # the 4 Daily Talk lines: twice + 3 s pause
QUICK = ["S02", "S03", "S04", "S05", "S06", "S08", "S10", "S11", "S12", "S13", "S14"]
PAUSE, FLASH = 3.0, 3.25
STILL = {"S07": 3.8, "S09": 5.9, "S15": 4.6, "S16": 3.0}    # pause picture (source time): the moment that shows what the line does


def run(*a):
    subprocess.run([str(x) for x in a], check=True)


def dur(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)],
                                capture_output=True, text=True).stdout)


def nframes(f):
    r = subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries",
                        "stream=nb_read_packets", "-of", "csv=p=0", str(f)], capture_output=True, text=True)
    return int(r.stdout.strip())


def load(f, a=0.0, d=None):
    tmp = WORK / "_rs.wav"
    cmd = ["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", f"{a:.3f}", "-i", f]
    if d: cmd += ["-t", f"{d:.3f}"]
    run(*cmd, "-vn", "-ar", SR, "-ac", 1, tmp)
    return sf.read(str(tmp), dtype="float32")[0]


def ts(t):
    h, r = divmod(max(t, 0), 3600); m, r = divmod(r, 60)
    return f"{int(h)}:{int(m):02d}:{r:05.2f}"


def lufs(wav):
    r = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(wav), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])


def rms(x):
    return float(np.sqrt(np.mean(x ** 2))) + 1e-9


# ---------------- word times (whisper on each clip's own audio; times from the clip start) ----------------
WT_FILE = FILM / "work" / "word_times.json"


def measure_words(keep=None):
    """keep = word times already measured (12/13: only new shots are measured, the approved v1 times stay)"""
    from faster_whisper import WhisperModel
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    out = dict(keep or {})
    for s in SHOTS:
        if not s["lines"] or not Path(s["src"]).exists() or s["id"] in out:
            continue
        a16 =subprocess.run(["ffmpeg", "-v", "error", "-i", s["src"], "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
        pcm = np.frombuffer(a16, np.float32)
        prompt = " ".join(t for _, t, _ in s["lines"])
        env = np.array([20 * np.log10(np.sqrt(np.mean(pcm[i:i + 1600] ** 2)) + 1e-6) for i in range(0, len(pcm) - 1600, 1600)])

        def words_of(**kw):
            segs, _ = model.transcribe(pcm, language="en", word_timestamps=True, vad_filter=False, temperature=0, **kw)
            ws = []
            for g in segs:
                for w in g.words:
                    tok = w.word.strip()
                    if ws and tok and tok[0] in "'," :
                        ws[-1] = (ws[-1][0] + tok, ws[-1][1], w.end)
                    elif tok:
                        ws.append((tok, w.start, w.end))
            return ws
        tries = [words_of(initial_prompt=prompt), words_of()]
        res = []
        for li, (spk, text, win) in enumerate(s["lines"]):
            script = text.split()
            fix = s.get("fix", {}).get(li)
            if fix:                                  # hand-measured (energy envelope) span for a line whisper misses
                t0, t1 = fix; L = np.cumsum([0] + [len(t) + 1 for t in script]); L = L / L[-1]
                r = [dict(w=t, s=round(t0 + (t1 - t0) * L[i], 2), e=round(t0 + (t1 - t0) * L[i + 1], 2)) for i, t in enumerate(script)]
                res.append(dict(speaker=spk, text=text, words=r)); print(s["id"], "fixed", r[0]["s"], "-", r[-1]["e"]); continue
            how, sw = "spread", None
            for ws in tries:
                cand = [x for x in ws if win is None or win[0] <= (x[1] + x[2]) / 2 < win[1]]
                if len(cand) == len(script):
                    sw, how = cand, "match"; break
            if sw:
                r = [dict(w=t, s=round(x[1], 2), e=round(x[2], 2)) for t, x in zip(script, sw)]
                # whisper often stretches the first word back to 0 s: start it where the voice actually begins
                w0 = r[0]
                if w0["e"] - w0["s"] > 0.7:
                    lo, hi = int(max(w0["s"], 0) * 10), int(w0["e"] * 10) + 1
                    thr = env[int(r[0]["s"] * 10): int(r[-1]["e"] * 10) + 1].max() - 12
                    loud = [i for i in range(lo, min(hi, len(env))) if env[i] > thr]
                    w0["s"] = round(min(loud[0] / 10, w0["e"] - 0.15) if loud else w0["e"] - 0.3, 2); how += "+onset"
            else:
                sw = tries[0]
                t0 = sw[0][1] if sw else 0.5; t1 = sw[-1][2] if sw else t0 + 0.35 * len(script)
                L = np.cumsum([0] + [len(t) + 1 for t in script]); L = L / L[-1]
                r = [dict(w=t, s=round(t0 + (t1 - t0) * L[i], 2), e=round(t0 + (t1 - t0) * L[i + 1], 2)) for i, t in enumerate(script)]
            res.append(dict(speaker=spk, text=text, words=r))
            print(s["id"], how, "|", " ".join(x[0] for x in (sw or [])), "|", " ".join(f"{x['w']}{x['s']}" for x in r), "-", r[-1]["e"])
        out[s["id"]] = res
    WT_FILE.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    return out


WT = json.loads(WT_FILE.read_text(encoding="utf-8")) if WT_FILE.exists() and "--words-all" not in sys.argv else {}
WT.pop("S01", None)                                        # v1 opening (no lines) is gone
h7wt = json.loads((H7DIR / "work" / "word_times.json").read_text(encoding="utf-8"))
for k in ("A01", "A03", "A04"): WT.setdefault(k, h7wt["S" + k[1:]])   # same clips, same source times as HWG7
if any(s["lines"] and Path(s["src"]).exists() and s["id"] not in WT for s in SHOTS) or "--words" in sys.argv:
    WT = measure_words(WT)
    if "--words" in sys.argv or "--words-all" in sys.argv:
        sys.exit()

for sid, t_on in ONSET.items():
    w = WT[sid][0]["words"]
    n_late = next((i for i, x in enumerate(w) if x["s"] > t_on + 0.12 * max(i, 1)), 1)        # first word that can keep its time
    for i in range(n_late):
        w[i]["s"] = round(t_on + (w[n_late]["s"] - t_on) * i / n_late, 2)
    for i in range(n_late):
        w[i]["e"] = w[i + 1]["s"]

# ---------------- overlays ----------------
INK, RED, WHITE, GOLD = (40, 48, 70, 255), (226, 72, 62, 255), (255, 255, 255, 255), (255, 196, 40, 255)
FN = {k: ImageFont.truetype(FONT_B, k) for k in (40, 56, 64, 150)}


def ease(x):
    x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)


def pop(x):
    x = min(max(x, 0.0), 1.0)
    return 1.15 * math.sin(x * math.pi / 2) if x < 0.7 else 1.15 - 0.15 * ease((x - 0.7) / 0.3)


def shadowed(L, draw_fn):
    sh = Image.new("RGBA", L.size, (0, 0, 0, 0)); draw_fn(ImageDraw.Draw(sh))
    a = sh.split()[3].filter(ImageFilter.GaussianBlur(8)).point(lambda v: int(v * 0.45))
    blk = Image.new("RGBA", L.size, (0, 0, 0, 255)); blk.putalpha(a)
    L.alpha_composite(blk, (6, 8)); draw_fn(ImageDraw.Draw(L))


def badge(L, x, y, n, s):
    if s <= 0: return
    r = 50 * s; f = ImageFont.truetype(FONT_B, max(8, int(72 * s)))

    def draw(d):
        d.ellipse((x - r, y - r, x + r, y + r), fill=GOLD, outline=INK, width=6)
        if s > 0.3: d.text((x, y - 2), str(n), font=f, fill=INK, anchor="mm")
    shadowed(L, draw)


def heart(L, x, y, s):
    if s <= 0: return
    R = 78 * s
    pts = [(x + R * 16 * math.sin(a) ** 3 / 16, y - R * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) / 16)
           for a in np.linspace(0, 2 * math.pi, 120)]
    big = [(x + (px - x) * 1.16, y + (py - y) * 1.16) for px, py in pts]
    shadowed(L, lambda d: (d.polygon(big, fill=WHITE), d.polygon(pts, fill=(240, 70, 110, 255))))


def cross(L, x, y, s):
    if s <= 0: return
    r = 52 * s

    def draw(d):
        for w, c in ((int(50 * s), WHITE), (int(30 * s), RED)):
            for p, q in (((x - r, y - r), (x + r, y + r)), ((x - r, y + r), (x + r, y - r))):
                d.line((p, q), fill=c, width=max(w, 1))
                for e in (p, q): d.ellipse((e[0] - w / 2, e[1] - w / 2, e[0] + w / 2, e[1] + w / 2), fill=c)
    shadowed(L, draw)


MONKEYS = [(293, 640), (533, 676), (763, 645), (998, 671), (1212, 635)]


def overlay(sid, img, u):
    """u = time in the source clip. Numbers appear on the number word."""
    if sid not in ("S06", "S08", "S12", "S13", "S14", "S15"): return img
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); im = img.convert("RGBA")
    if sid == "S06":
        t0 = word_time("S06", "five")
        for k, (x, y) in enumerate(MONKEYS): badge(L, x, y, k + 1, pop((u - t0 - 0.24 * k) / 0.3))
    elif sid == "S08":
        badge(L, 1400, 440, 1, pop((u - word_time("S08", "one")) / 0.3))
    elif sid in ("S12", "S14"):
        t0, x, y = (3.6, 1330, 205) if sid == "S12" else (word_time("S14", "likes"), 1570, 330)
        beat = 1 + 0.07 * math.sin(max(u - t0 - 0.45, 0) * 2 * math.pi * 1.2)
        heart(L, x, y, pop((u - t0) / 0.4) * beat)
    elif sid == "S13":
        cross(L, 1745, 330, pop((u - 4.2) / 0.35))
    elif sid == "S15" and u >= FLASH:
        ImageDraw.Draw(L).rectangle((0, 0, W - 1, H - 1), outline=WHITE, width=34)
        im.alpha_composite(L); a = 1 - ease((u - FLASH - 0.06) / 0.55)
        return Image.blend(im.convert("RGB"), Image.new("RGB", (W, H), (255, 255, 255)), a)
    im.alpha_composite(L); return im.convert("RGB")


def graded(s, img):
    g = s.get("gamma")
    return img.point([round(255 * (v / 255) ** g) for v in range(256)] * 3) if g else img


def review_tag(L, text="Review", left=None):
    """left = remaining share of the pause (0-1): draws a bar that runs out."""
    def draw(d):
        wd = d.textlength(text, font=FN[56])
        d.rounded_rectangle((50, 44, 50 + wd + 60, 44 + 84), 26, fill=GOLD, outline=INK, width=5)
        d.text((80 + wd / 2, 86), text, font=FN[56], fill=INK, anchor="mm")
        if left is not None:
            x0, x1 = 60, 50 + wd + 50
            d.rounded_rectangle((x0, 146, x1, 172), 13, fill=WHITE, outline=INK, width=4)
            if left > 0.03: d.rounded_rectangle((x0 + 5, 151, x0 + 5 + (x1 - x0 - 10) * left, 167), 8, fill=RED)
    shadowed(L, draw)
    return L


# ---------------- segment rendering ----------------
def render_seg(name, src, a, d, frame_fn=None):
    """Trim src [a, a+d] -> 1920x1080 24 fps silent mp4; frame_fn(img, t) may draw on each frame."""
    out = WORK / f"{name}.mp4"
    n = int(round(d * FPS))
    if out.exists() and out.stat().st_mtime > max(Path(src).stat().st_mtime, Path(__file__).stat().st_mtime) and nframes(out) == n:
        return out
    vf = f"fps={FPS},scale={W}:{H}:flags=lanczos,setsar=1"
    if frame_fn is None:
        run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", f"{max(a - 0.01, 0):.3f}", "-i", src, "-an", "-vf", vf + ",format=yuv420p",
            "-frames:v", n, "-c:v", "libx264", "-preset", "medium", "-crf", "17", out)
    else:
        dec = subprocess.Popen(["ffmpeg", "-nostdin", "-loglevel", "error", "-ss", f"{max(a - 0.01, 0):.3f}", "-i", src, "-an", "-vf", vf,
                                "-frames:v", str(n), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        enc = subprocess.Popen(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                                "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", str(out)],
                               stdin=subprocess.PIPE)
        last = None
        for k in range(n):
            buf = dec.stdout.read(W * H * 3)
            if len(buf) < W * H * 3:
                buf = last                       # source a frame short: hold the last frame
            last = buf
            img = Image.frombuffer("RGB", (W, H), buf, "raw", "RGB", 0, 1).copy()
            enc.stdin.write(frame_fn(img, k / FPS).tobytes())
        dec.stdout.close(); dec.wait(); enc.stdin.close(); enc.wait()
    assert nframes(out) == n, (name, nframes(out), n)
    return out


def punch(img, z):
    """Static punch-in: (scale, centre x, centre y) as fractions of the frame."""
    k, fx, fy = z; w, h = W / k, H / k
    x0 = min(max(fx * W - w / 2, 0), W - w); y0 = min(max(fy * H - h / 2, 0), H - h)
    return img.resize((W, H), Image.LANCZOS, box=(x0, y0, x0 + w, y0 + h))


def word_time(shot, word):
    for w in WT[shot][0]["words"]:
        if w["w"].lower().strip(".,!?") == word:
            return w["s"]
    raise SystemExit(f"{word} not in {shot}")


segs, t = [], 0.0
missing = []
for k, s in enumerate(SHOTS):
    if not Path(s["src"]).exists():
        missing.append(s["id"]); continue
    a = s["a"]; b = min(s["b"] if s["b"] is not None else 99, nframes(s["src"]) / FPS)
    d = int(round((b - a) * FPS)) / FPS
    fn = None
    if s.get("gamma") or s["id"] in ("S06", "S08", "S12", "S13", "S14", "S15"):
        def fn(img, tt, s=s, a=a): return overlay(s["id"], graded(s, img), tt + a)
    v = render_seg(f"{k:02d}_{s['id']}", s["src"], a, d, fn)
    segs.append(dict(id=s["id"], start=t, dur=d, file=v, src=s["src"], a=a, shot=s,
                     lines=[dict(speaker=L["speaker"], text=L["text"], words=[dict(w=w["w"], s=w["s"] - a, e=w["e"] - a) for w in L["words"]])
                            for L in WT.get(s["id"], [])]))
    t += d
main_len = t
print("missing (skipped):", missing)

# review: title card, 4 Daily Talk lines (twice + pause), then the other lines
import io


def last_frame(f):
    b = subprocess.run(["ffmpeg", "-v", "error", "-sseof", "-0.3", "-i", str(f), "-update", "1", "-f", "image2pipe", "-vcodec", "png", "-frames:v", "1", "-"],
                       capture_output=True).stdout
    return Image.open(io.BytesIO(b)).convert("RGB")


card_src = next(g["file"] for g in segs if g["id"] == "S16")
im = last_frame(card_src)
bg = im.filter(ImageFilter.GaussianBlur(14)); bg = Image.blend(bg, Image.new("RGB", bg.size, (20, 30, 60)), 0.45)


def card_fn(img, tt):
    L = bg.convert("RGBA"); s = pop(tt / 0.45)
    if s > 0:
        txt = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(txt)
        d.text((W / 2, H / 2 - 30), "Let's Review!", font=FN[150], fill=GOLD, anchor="mm", stroke_width=8, stroke_fill=INK)
        d.text((W / 2, H / 2 + 110), "Listen and say it.", font=FN[64], fill=WHITE, anchor="mm", stroke_width=5, stroke_fill=INK)
        txt = txt.resize((max(1, int(W * s)), max(1, int(H * s))), Image.LANCZOS)
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        x, y = (W - txt.width) // 2, (H - txt.height) // 2
        if x >= 0: lay.alpha_composite(txt, (x, y))
        else: lay = txt.crop((-x, -y, -x + W, -y + H))
        L.alpha_composite(lay)
    return L.convert("RGB")


rev_segs = []
v = render_seg("R00_card", str(card_src), 0, 2.2, card_fn)
rev_segs.append(dict(id="Rcard", start=t, dur=2.2, file=v, src=None, lines=[])); t += 2.2
byid = {g["id"]: g for g in segs}


def review_clip(tag, sid):
    global t
    g = byid[sid]; s = g["shot"]; ws = [w for L in g["lines"] for w in L["words"]]
    a = max(g["a"], g["a"] + ws[0]["s"] - 0.3); b = min(g["a"] + g["dur"], g["a"] + ws[-1]["e"] + (0.9 if sid == "S06" else 0.5), s.get("rev_end", 99))
    d = int((b - a) * FPS) / FPS
    v = render_seg(f"{tag}_{sid}", g["src"], a, d,
                   lambda img, tt, s=s, a=a: review_tag(overlay(s["id"], graded(s, img), tt + a).convert("RGBA")).convert("RGB"))
    r = dict(id=f"{tag}_{sid}", start=t, dur=d, file=v, src=g["src"], a=a,
             lines=[dict(speaker=L["speaker"], text=L["text"], words=[dict(w=w["w"], s=w["s"] + g["a"] - a, e=w["e"] + g["a"] - a) for w in L["words"]])
                    for L in g["lines"]])
    rev_segs.append(r); t += d
    return r


for j, sid in enumerate(TALK):
    review_clip(f"T{j + 1}a", sid); r = review_clip(f"T{j + 1}b", sid)
    b = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(STILL[sid]), "-i", byid[sid]["src"], "-frames:v", "1", "-vf", f"scale={W}:{H}:flags=lanczos",
                        "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True).stdout
    still = overlay(sid, graded(byid[sid]["shot"], Image.open(io.BytesIO(b)).convert("RGB")), STILL[sid])

    def pause_fn(img, tt, still=still):
        return review_tag(still.convert("RGBA"), "Your turn!", 1 - tt / PAUSE).convert("RGB")
    v = render_seg(f"T{j + 1}c_{sid}", str(r["file"]), 0, PAUSE, pause_fn)
    L0 = r["lines"][0]
    rev_segs.append(dict(id=f"T{j + 1}c_{sid}", start=t, dur=PAUSE, file=v, src=None, lines=[], still=(L0["speaker"], L0["text"]))); t += PAUSE
for j, sid in enumerate(QUICK):
    review_clip(f"Q{j + 1:02d}", sid)
rev_len = t - main_len
body_len = t

end_v = WORK / "ending.mp4"
if not end_v.exists() or end_v.stat().st_mtime < ENDING.stat().st_mtime:
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", ENDING, "-an", "-vf", f"fps={FPS},scale={W}:{H},format=yuv420p",
        "-c:v", "libx264", "-preset", "medium", "-crf", "17", end_v)
end_len = nframes(end_v) / FPS
total = body_len + end_len
N = int(round(total * SR))
allsegs = segs + rev_segs

# ---------------- audio ----------------
track = np.zeros(N, np.float32); mask = np.zeros(N, np.float32)
speech_rms, auds = {}, []
for g in allsegs:
    if g["src"] is None:
        auds.append(None); continue
    x = load(g["src"], g["a"], g["dur"]); n = int(round(g["dur"] * SR)); x = np.pad(x, (0, max(0, n - len(x))))[:n]
    hk = next((k for k, v in HUSH.items() if byid.get(k, {}).get("src") == g["src"]), None)
    if hk:                                                 # hums -> room tone from the same clip (tiled, 30 ms crossfades)
        h0, h1, r0, r1 = HUSH[hk]; tone = load(g["src"], r0, r1 - r0); f = int(0.03 * SR)
        i0, i1 = max(0, int((h0 - g["a"]) * SR)), min(n, int((h1 - g["a"]) * SR))
        if i1 > i0:
            fill = np.concatenate([tone] * (int((i1 - i0) / len(tone)) + 2))[: i1 - i0 + 2 * f]
            ramp_ = np.linspace(0, 1, f)
            seg = x[max(0, i0 - f): min(n, i1 + f)].copy(); fl = fill[: len(seg)]
            w_ = np.ones(len(seg)); w_[:f] = ramp_[: min(f, len(seg))]; w_[-f:] = ramp_[::-1][: min(f, len(seg))]
            x[max(0, i0 - f): min(n, i1 + f)] = seg * (1 - w_) + fl * w_
    sp = [w for L in g["lines"] for w in L["words"]]
    if sp:
        s0, s1 = int(max(sp[0]["s"], 0) * SR), max(int(sp[-1]["e"] * SR), int(max(sp[0]["s"], 0) * SR) + SR // 4)
        speech_rms[g["id"]] = rms(x[s0:s1])
    auds.append(x)
ref = float(np.median(list(speech_rms.values())))
gains = {k: ref / v for k, v in speech_rms.items()}
g_med = float(np.median([gains[k] for k in gains if not k.startswith("R")]))
for g, x in zip(allsegs, auds):
    if x is None:
        continue
    sh = g.get("shot", {}); x = x * gains.get(g["id"], g_med) * 10 ** (sh.get("db", 0) / 20)
    if sh.get("tail"):                               # crowd rings out: last bit mirrored and faded under the next shot
        m = int(sh["tail"] * SR); q = int(0.12 * SR)  # the clip's last ~0.1 s is silent: start the mirror before it
        e = int(round((g["start"] + g["dur"]) * SR)) - q; y = x[len(x) - q - m:len(x) - q][::-1] * np.linspace(1, 0, m) ** 1.5
        y[:int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR)); track[e:e + m] += y
    fd = int((0.02) * SR)
    x[:fd] *= np.linspace(0, 1, fd); x[-fd:] *= np.linspace(1, 0, fd)
    a0 = int(round(g["start"] * SR)); track[a0:a0 + len(x)] += x[: N - a0]
    for L in g["lines"]:
        if L["words"]:
            mask[a0 + int(max(L["words"][0]["s"], 0) * SR): a0 + int(L["words"][-1]["e"] * SR)] = 1
g15 = byid["S15"]; nz = np.random.default_rng(5)          # camera shutter: two short clicks on the flash
for dt, amp in ((0.0, 1.0), (0.11, 0.75)):
    m = int(0.05 * SR); y = nz.standard_normal(m).astype(np.float32) * np.exp(-np.arange(m) / (0.008 * SR)); y = np.diff(y, prepend=0)
    e = int((g15["start"] + FLASH - g15["a"] + dt) * SR); track[e:e + m] += y / np.abs(y).max() * ref * 2.2 * amp
print("clip gains (dB):", {k: round(20 * np.log10(v), 1) for k, v in gains.items() if not k.startswith("R")}, "silent:", round(20 * np.log10(g_med), 1))

mus = load(str(MUSIC))
eq = WORK / "_music_eq.wav"
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", MUSIC, "-ar", SR, "-ac", 1, "-af", "equalizer=f=2000:t=h:w=3000:g=-8", eq)
mus_eq = sf.read(str(eq), dtype="float32")[0]


def fit_len(x):
    xf = 3 * SR
    while len(x) < N:
        x = np.concatenate([x[:-xf], x[-xf:] * np.linspace(1, 0, xf) + x[:xf] * np.linspace(0, 1, xf), x[xf:]])
    return x[:N]


mus, mus_eq = fit_len(mus), fit_len(mus_eq)
m_rms = rms(mus[: int(body_len * SR)])
k = int(0.25 * SR)
c = np.concatenate([[0.0], np.cumsum(mask, dtype=np.float64)])
idx = np.arange(N); lo = np.clip(idx - k // 2, 0, N); hi = np.clip(idx + k // 2, 0, N)
duck = np.clip(((c[hi] - c[lo]) / k).astype(np.float32) * 1.5, 0, 1)
gain = np.full(N, ref * 10 ** (MUSIC_UNDER_DB / 20) / m_rms, np.float32)
m0, ramp = int(body_len * SR), int(2.0 * SR)
g_end = ref * 10 ** (ENDING_MUSIC_DB / 20) / m_rms
gain[m0:m0 + ramp] = np.linspace(gain[0], g_end, ramp); gain[m0 + ramp:] = g_end
gain[:int(0.8 * SR)] *= np.linspace(0, 1, int(0.8 * SR))
fo = int(3.5 * SR); gain[N - fo:] *= np.linspace(1, 0, fo)
music = mus * gain * (1 - duck) + mus_eq * gain * duck
mix = track + music
raw = WORK / "_raw.wav"
pk = float(np.abs(mix).max()); sf.write(str(raw), np.stack([mix, mix], 1) * (0.5 / pk), SR)
i0, _ = lufs(raw)
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", raw, "-af", f"volume={TARGET_LUFS - i0:.2f}dB,alimiter=limit=0.84:level=false",
    "-ar", SR, "-c:a", "pcm_s16le", WORK / "mix.wav")
print("mix LUFS / true peak:", lufs(WORK / "mix.wav"))
sp_s, mu_s = [], []
for sec in range(int(body_len)):
    a_, b_ = sec * SR, (sec + 1) * SR
    if mask[a_:b_].mean() > 0.5:
        sp_s.append(rms(track[a_:b_])); mu_s.append(rms(music[a_:b_]))
print(f"speech seconds: music vs clip audio = {20 * np.log10(np.median(mu_s) / np.median(sp_s)):.1f} dB")

# ---------------- subtitles ----------------
head = ("[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 0\n\n[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, "
        "ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
        "Style: Line,Comic Relief,88,&H0000E6FF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,5,2,2,80,80,130,1\n"
        "Style: Narr,Comic Relief,82,&H0000E6FF,&H00F0F0FF,&H00402000,&H64000000,0,1,0,0,100,100,0,0,1,5,2,2,80,80,130,1\n\n"
        "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
ev = []
for g in allsegs:
    for L in g["lines"]:
        w = L["words"]
        if not w:
            continue
        st0 = g["start"]
        a = max(st0, st0 + w[0]["s"] - 0.25)
        b = min(st0 + w[-1]["e"] + 1.2, st0 + g["dur"]); b = max(b, st0 + w[-1]["e"] + 0.4)
        b = min(b, st0 + g.get("shot", {}).get("sub_end", 99))
        ev.append([a, b, L, st0])
ev.sort(key=lambda e: e[0])
for j in range(len(ev) - 1):
    ev[j][1] = min(ev[j][1], ev[j + 1][0] - 0.12)
PH = H - BAND; PW = round(W * PH / H) // 2 * 2; SUB_Y = PH + BAND // 2 - 4       # 1618 x 910 picture, text centred in the band
FN88 = ImageFont.truetype(FONT_B, 88); _d = ImageDraw.Draw(Image.new("RGB", (8, 8)))


def at_band(who, text):
    """position tag: centred in the band; long lines shrink so they stay on one line inside 1800 px"""
    wd = _d.textlength((NAME[who] + ": " if NAME[who] else "") + text, font=FN88)
    return f"{{\\an5\\pos({W // 2},{SUB_Y})" + (f"\\fs{int(88 * 1800 / wd)}" if wd > 1800 else "") + "}"


lines = []
for a, b, L, st0 in ev:
    w = L["words"]
    parts = [f"{{\\k{max(0, round((st0 + w[0]['s'] - a) * 100))}}}"]
    for kk, x in enumerate(w):
        nxt = w[kk + 1]["s"] if kk + 1 < len(w) else x["e"]
        parts.append(f"{{\\k{max(1, round((nxt - x['s']) * 100))}}}{x['w']} ")
    who = L["speaker"]
    if who == "narrator":
        style, name = "Narr", ""
    else:
        style = "Line"
        name = f"{{\\1c{COLOR[who]}\\2c{COLOR[who]}}}{NAME[who]}: {{\\1c&H0000E6FF&\\2c&H00FFFFFF&}}"
    lines.append(f"Dialogue: 0,{ts(a)},{ts(b)},{style},,0,0,0,,{at_band(who, L['text'])}{name}{''.join(parts).rstrip()}")
for g in rev_segs:                                         # pause: the whole line stays on screen in white
    if g.get("still"):
        who, text = g["still"]
        lines.append(f"Dialogue: 0,{ts(g['start'])},{ts(g['start'] + g['dur'] - 0.1)},Line,,0,0,0,,{at_band(who, text)}{{\\1c{COLOR[who]}}}{NAME[who]}: {{\\1c&H00FFFFFF&}}{text}")
ass = WORK / "subs.ass"
ass.write_text(head + "\n".join(lines) + "\n", encoding="utf-8-sig")

# ---------------- video ----------------
lst = WORK / "list.txt"
lst.write_text("".join(f"file '{g['file'].name}'\n" for g in allsegs) + "file 'ending.mp4'\n", encoding="utf-8")
silent = WORK / "silent.mp4"
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c:v", "copy", silent)
nf = nframes(silent); T = nf / FPS
nosub = OUT / f"{P}_1080p_nosub.mp4"
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", silent, "-i", WORK / "mix.wav", "-map", "0:v", "-map", "1:a",
    "-c:v", "copy", "-af", "apad", "-t", f"{T:.4f}", "-c:a", "aac", "-b:a", "192k", nosub)
assp = ass.as_posix().replace(":", "\\:"); fdir = (FILM / "fonts").as_posix().replace(":", "\\:")
sub = OUT / f"{P}_1080p_sub.mp4"
fc = (f"[0:v]split[a][b];[b]gblur=sigma=40,colorchannelmixer=rr=0.45:gg=0.45:bb=0.45,"
      f"drawbox=x=0:y={PH}:w={W}:h={BAND}:color=0x101622:t=fill[bg];[a]scale={PW}:{PH}:flags=lanczos[fg];"
      f"[bg][fg]overlay={(W - PW) // 2}:0,ass='{assp}':fontsdir='{fdir}'[v]")
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", nosub, "-filter_complex", fc, "-map", "[v]", "-map", "0:a",
    "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-c:a", "copy", sub)
for src, tag in ((sub, "sub"), (nosub, "nosub")):
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", src, "-vf", "scale=1280:720:flags=lanczos",
        "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-c:a", "aac", "-b:a", "128k", OUT / f"{P}_720p_{tag}.mp4")
(OUT / "timeline.json").write_text(json.dumps([dict(id=g["id"], start=round(g["start"], 3), dur=round(g["dur"], 3),
                                                    src=Path(os.path.relpath(g["src"], FILM)).as_posix() if g["src"] else None, a=g.get("a"))
                                               for g in allsegs], indent=1), encoding="utf-8")
print(f"done: main {main_len:.2f}s + review {rev_len:.2f}s + ending {end_len:.2f}s = {total:.2f}s, {nf} frames; {len(lines)} subtitle lines; missing {missing}")
