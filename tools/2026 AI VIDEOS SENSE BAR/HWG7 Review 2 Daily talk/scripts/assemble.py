"""Assemble HWG7 Review 2 Daily Talk 〈A New Friend in Ershui〉 (adapted from SF3 R2 scripts/assemble.py).
  python scripts/assemble.py            -> final/HWG7R2_{1080p,720p}_{sub,nosub}.mp4, final/timeline.json, work/assemble/subs.ass
  python scripts/assemble.py --words    -> only (re)measure word times (work/word_times.json)
Pieces
- Main film: Flow clips (voices + ambience baked in) and the Muse crowd shot S17, trimmed per SHOTS (in/out seconds).
  S01 / S02 / S21 (Muse) come from scripts/build_muse.py; a shot whose file is missing is skipped.
- Imagination inserts I1-I4: 3.5 s, dreamy white vignette, 0.4 s fade from / to white, clip SFX only.
- Clocks (code-drawn, Comic Relief): S06 6:30, S08 7:30, S14 7:00, S16 8:30 pop in on the time word; I2 7:00, I3 8:30 in the corner.
- Review: "Let's Review!" card, then the 11 target lines replayed back to back (speech span of each clip) with a "Review" tag.
- Ending: ending/ending.mp4 (AI-tool credits + title, render_ending_fit.py).
Sound / subtitle rules (tools/動畫共用踩坑規則.md): every spoken clip gained to the same speech RMS; music (SF3 series theme)
18 dB under speech, 1-4 kHz dipped while someone speaks, up in the ending; one fixed gain to -16 LUFS + limiter;
Comic Relief 88 karaoke, MarginV 130 (raised 56 px), speaker names in colour; 1080p + 720p, sub + nosub."""
import json, math, re, subprocess, sys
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
P = "HWG7R2"
NAME = {"jay": "Jay", "nina": "Nina", "zibo": "Zibo", "all": "All", "narrator": ""}
COLOR = {"jay": "&H00FFA040", "nina": "&H00C080FF", "zibo": "&H0060E070", "all": "&H0000E6FF", "narrator": "&H00FFFFFF"}  # &HAABBGGRR

F = lambda s: str(FILM / s)
# id, source, in, out, lines [(speaker, text, (win_a, win_b) or None)], extra
SHOTS = [
    dict(id="S01", src=F("muse/s01/s01_selected.mp4"), a=0, b=None, lines=[("narrator", "One afternoon, a spaceship comes to Ershui.", None)]),
    dict(id="S02", src=F("muse/s02/s02_selected.mp4"), a=7 / 24, b=None, lines=[]),
    dict(id="S03", src=F("flow/s03_flow_raw.mp4"), a=0, b=None, lines=[("zibo", "Hi! I'm Zibo!", None)]),
    dict(id="S04", src=F("flow/s04_flow_raw.mp4"), a=0, b=5.4, lines=[("jay", "Hi! I'm Jay. This is Nina.", None)]),
    dict(id="S05", src=F("flow/s05_flow_raw.mp4"), a=0, b=None, lines=[("zibo", "You look tired. What time do you get up?", None)]),
    dict(id="S06", src=F("flow/s06_flow_raw.mp4"), a=1.4, b=4.25, lines=[("jay", "I get up at six thirty.", (0, 4.0))], clock=("6:30", "six"), clock_at=(1035, 178)),  # 0-1.4 s: Zibo has three arms; clock between Jay and Nina
    dict(id="S07", src=F("flow/s07_flow_raw.mp4"), a=0, b=4.17, lines=[("zibo", "What time does he go to school?", None)]),  # 4.2 s on: extra arm
    dict(id="S08", src=F("flow/s08_flow_raw.mp4"), a=0, b=4.0, lines=[("nina", "He goes to school at seven thirty.", None)], clock=("7:30", "seven"), sub_end=3.98),
    dict(id="S09", src=F("muse/s09/s09_selected.mp4"), a=0, b=None, lines=[("zibo", "What do you do in your free time?", None)]),  # 12/12 remake: they walk the way they face (scripts/build_s09.py)
    dict(id="S10", src=F("flow/s10_flow_raw.mp4"), a=0.95, b=5.2, lines=[("jay", "I surf the Internet in my free time.", None)]),
    dict(id="I4", src=F("muse/i4/i4_selected.mp4"), a=0.0, b=3.58, lines=[], insert=True),      # 12/12 v3: Jay surfs the Internet (dolphins), scripts/build_i4.py
    dict(id="S11", src=F("flow/s11_flow_raw.mp4"), a=0, b=4.6, lines=[("zibo", "What does she do in her free time?", None)]),
    dict(id="S12", src=F("flow/s12_flow_raw.mp4"), a=0, b=4.8, lines=[("jay", "She studies English in her free time.", None)]),
    dict(id="I1", src=F("flow/i1_flow_raw.mp4"), a=1.0, b=4.5, lines=[], insert=True),
    dict(id="S13", src=F("flow/s13_flow_raw.mp4"), a=0, b=5.6, lines=[("zibo", "What time do you do your homework?", None)]),
    dict(id="S14", src=F("flow/s14_flow_raw.mp4"), a=0, b=4.6, lines=[("nina", "I do my homework at seven o'clock.", None)], clock=("7:00", "seven")),
    dict(id="I2", src=F("flow/i2_flow_raw.mp4"), a=1.0, b=4.5, lines=[], insert=True, clock=("7:00", None)),
    dict(id="S15", src=F("flow/s15_flow_raw.mp4"), a=0, b=5.2, lines=[("zibo", "What time does he take a shower?", None)]),
    dict(id="S16", src=F("flow/s16_flow_raw.mp4"), a=0, b=4.8, lines=[("nina", "He takes a shower at eight thirty.", None)], clock=("8:30", "eight"), zoom=(1.15, 0.485, 0.565)),  # punch-in hides the jump cut from S15
    dict(id="I3", src=F("flow/i3_flow_raw.mp4"), a=1.5, b=5.0, lines=[], insert=True, clock=("8:30", None)),
    dict(id="S17", src=F("muse/s17/s17_selected.mp4"), a=0, b=None, lines=[], db=-4, tail=0.65),  # cheer 4 dB down, rings out under S18
    dict(id="S18", src=F("flow/s18_flow_raw.mp4"), a=0, b=4.0, lines=[("jay", "Excuse me! Excuse me!", None)]),
    dict(id="S19", src=F("flow/s19_flow_raw.mp4"), a=0, b=4.2, lines=[("nina", "Calm down!", None)]),
    dict(id="S20", src=F("flow/s20_flow_raw.mp4"), a=1.75, b=None, lines=[("nina", "Say cheese!", (0, 3.55)), ("all", "Cheese!", (3.55, 6.1))], fix={1: (3.6, 4.5)}, rev_end=3.45),  # before 1.75 s: looks like a rewind of S18; rev_end: before the flash
    dict(id="S21", src=F("muse/s21/s21_selected.mp4"), a=0, b=None, lines=[("zibo", "See you!", None)], sub_end=40 / 24),
]
# measured voice start of the first word (50 ms energy, source seconds): whisper starts it 0.2-0.8 s early
ONSET = {"S05": 1.71, "S06": 1.66, "S07": 2.25, "S08": 1.29, "S09": 3.72, "S10": 1.75, "S11": 1.30, "S13": 2.90, "S15": 2.73,
         "S16": 1.43, "S18": 1.94, "S19": 2.67, "S20": 2.54}
# the 11 review lines: (shot, line index, text override, window)
REVIEW = [("S05", 0, "What time do you get up?", (3.4, 6.1)), ("S06", 0, None, None), ("S09", 0, None, None), ("S10", 0, None, None),
          ("S11", 0, None, None), ("S12", 0, None, None), ("S15", 0, None, None), ("S16", 0, None, None),
          ("S18", 0, None, None), ("S19", 0, None, None), ("S20", 0, None, None)]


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


def measure_words():
    from faster_whisper import WhisperModel
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    out = {}
    for s in SHOTS:
        if not s["lines"] or not Path(s["src"]).exists():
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


if "--words" in sys.argv or not WT_FILE.exists():
    WT = measure_words()
    if "--words" in sys.argv:
        sys.exit()
else:
    WT = json.loads(WT_FILE.read_text(encoding="utf-8"))

for sid, t_on in ONSET.items():
    w = WT[sid][0]["words"]
    n_late = next(i for i, x in enumerate(w) if x["s"] > t_on + 0.12 * max(i, 1))        # first word that can keep its time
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


def clock_layer(t, tm, t0, small=False, at=None):
    """Analog clock top-right; hands sweep from 12:00 to the time; digital label pops after the sweep."""
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if t < t0:
        return L
    hh_t, mm_t = map(int, tm.split(":"))
    s = pop((t - t0) / 0.35)
    R = 92 if small else 118
    cx, cy = at or (W - 60 - R, 60 + R); r = R * s
    sw = ease((t - t0 - 0.25) / 0.9)
    tot = (hh_t % 12) * 60 + mm_t                      # minutes after 12:00
    cur = sw * tot
    hdeg, mdeg = cur / 720 * 360, (cur % 60) / 60 * 360 if sw < 1 else mm_t / 60 * 360

    def hand(d, deg, ln, wd, col):
        a = math.radians(deg - 90); d.line((cx, cy, cx + math.cos(a) * ln, cy + math.sin(a) * ln), fill=col, width=wd)

    def draw(d):
        d.ellipse((cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill=GOLD, outline=INK, width=6)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=WHITE, outline=INK, width=4)
        for k in range(12):
            a = math.radians(k * 30 - 90); r1 = r * (0.8 if k % 3 == 0 else 0.86)
            d.line((cx + math.cos(a) * r1, cy + math.sin(a) * r1, cx + math.cos(a) * r * 0.93, cy + math.sin(a) * r * 0.93),
                   fill=INK, width=5 if k % 3 == 0 else 3)
        if s > 0.6:
            for k, n in ((0, "12"), (3, "3"), (6, "6"), (9, "9")):
                a = math.radians(k * 30 - 90)
                d.text((cx + math.cos(a) * r * 0.64, cy + math.sin(a) * r * 0.64), n, font=FN[40], fill=INK, anchor="mm")
        hand(d, hdeg, r * 0.5, 14, INK); hand(d, mdeg, r * 0.74, 9, RED)
        d.ellipse((cx - 12, cy - 12, cx + 12, cy + 12), fill=INK)
        ca = ease((t - t0 - 1.1) / 0.3)
        if ca > 0:
            f = FN[56] if small else FN[64]
            wd = d.textlength(tm, font=f)
            bx, by = cx - (wd + 56) / 2, cy + R + 22 + int((1 - ca) * 18)
            d.rounded_rectangle((bx, by, bx + wd + 56, by + (78 if small else 88)), 22, fill=GOLD, outline=INK, width=5)
            d.text((bx + 28 + wd / 2, by + (39 if small else 44)), tm, font=f, fill=INK, anchor="mm")
    shadowed(L, draw)
    return L


VIG = None


def dream(img, t, d):
    """Imagination insert: soft white vignette + fade from / to white."""
    global VIG
    if VIG is None:
        yy, xx = np.mgrid[0:H, 0:W]
        rr = np.hypot((xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2))
        VIG = np.clip((rr - 0.62) / 0.55, 0, 1)[..., None] ** 1.4 * 0.85
    a = np.asarray(img, np.float32)
    a = a * (1 - VIG) + 255 * VIG
    f = max(1 - ease(t / 0.4), 1 - ease((d - t) / 0.4))
    a = a * (1 - f) + 255 * f
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def review_tag(L):
    def draw(d):
        wd = d.textlength("Review", font=FN[56])
        d.rounded_rectangle((50, 44, 50 + wd + 60, 44 + 84), 26, fill=GOLD, outline=INK, width=5)
        d.text((80 + wd / 2, 86), "Review", font=FN[56], fill=INK, anchor="mm")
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
    ck = s.get("clock")
    if s.get("insert"):
        def fn(img, tt, d=d, ck=ck):
            img = dream(img, tt, d)
            if ck:
                im = img.convert("RGBA"); im.alpha_composite(clock_layer(tt, ck[0], 0.25, small=True)); img = im.convert("RGB")
            return img
    elif ck:
        t0 = word_time(s["id"], ck[1]) - a - 0.35

        def fn(img, tt, ck=ck, t0=t0, at=s.get("clock_at"), z=s.get("zoom")):
            im = (punch(img, z) if z else img).convert("RGBA"); im.alpha_composite(clock_layer(tt, ck[0], t0, at=at)); return im.convert("RGB")
    v = render_seg(f"{k:02d}_{s['id']}", s["src"], a, d, fn)
    segs.append(dict(id=s["id"], start=t, dur=d, file=v, src=s["src"], a=a, shot=s,
                     lines=[dict(speaker=L["speaker"], text=L["text"], words=[dict(w=w["w"], s=w["s"] - a, e=w["e"] - a) for w in L["words"]])
                            for L in WT.get(s["id"], [])]))
    t += d
main_len = t
print("missing (skipped):", missing)

# review: title card + 11 speech spans
card_src = segs[-1]["file"]
card = WORK / "review_card.png"
import io
im = Image.open(io.BytesIO(subprocess.run(["ffmpeg", "-v", "error", "-sseof", "-0.3", "-i", str(card_src), "-frames:v", "1",
                                          "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True).stdout)).convert("RGB")
bg = im.filter(ImageFilter.GaussianBlur(14)); bg = Image.blend(bg, Image.new("RGB", bg.size, (20, 30, 60)), 0.45)
bg.save(card)


def card_fn(img, tt):
    L = bg.convert("RGBA"); s = pop(tt / 0.45)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if s > 0:
        txt = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(txt)
        d.text((W / 2, H / 2 - 30), "Let's Review!", font=FN[150], fill=GOLD, anchor="mm", stroke_width=8, stroke_fill=INK)
        d.text((W / 2, H / 2 + 110), "Listen and say it again.", font=FN[64], fill=WHITE, anchor="mm", stroke_width=5, stroke_fill=INK)
        txt = txt.resize((max(1, int(W * s)), max(1, int(H * s))), Image.LANCZOS)
        lay.alpha_composite(txt, ((W - txt.width) // 2, (H - txt.height) // 2))
    L.alpha_composite(lay); return L.convert("RGB")


rev_segs = []
v = render_seg("R00_card", str(card_src), 0, 2.0, card_fn)
rev_segs.append(dict(id="Rcard", start=t, dur=2.0, file=v, src=None, lines=[])); t += 2.0
byid = {g["id"]: g for g in segs}
for j, (sid, li, text, win) in enumerate(REVIEW):
    g = byid[sid]; L = g["lines"][li]
    ws = [w for w in L["words"] if win is None or win[0] - g["a"] <= (w["s"] + w["e"]) / 2 < win[1] - g["a"]]
    if text:
        script = text.split(); ws = ws[-len(script):]
        ws = [dict(w=x, s=w["s"], e=w["e"]) for x, w in zip(script, ws)]
    a = max(g["a"], g["a"] + ws[0]["s"] - 0.3); b = min(g["a"] + g["dur"], g["a"] + ws[-1]["e"] + 0.45, g["shot"].get("rev_end", 99))
    d = int((b - a) * FPS) / FPS
    v = render_seg(f"R{j + 1:02d}_{sid}", g["src"], a, d, lambda img, tt, z=g["shot"].get("zoom"): review_tag((punch(img, z) if z else img).convert("RGBA")).convert("RGB"))
    rev_segs.append(dict(id=f"R{j + 1:02d}_{sid}", start=t, dur=d, file=v, src=g["src"], a=a,
                         lines=[dict(speaker=L["speaker"], text=text or L["text"],
                                     words=[dict(w=w["w"], s=w["s"] + g["a"] - a, e=w["e"] + g["a"] - a) for w in ws])]))
    t += d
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
    fd = int((0.4 if g.get("shot", {}).get("insert") else 0.02) * SR)
    x[:fd] *= np.linspace(0, 1, fd); x[-fd:] *= np.linspace(1, 0, fd)
    a0 = int(round(g["start"] * SR)); track[a0:a0 + len(x)] += x[: N - a0]
    for L in g["lines"]:
        if L["words"]:
            mask[a0 + int(max(L["words"][0]["s"], 0) * SR): a0 + int(L["words"][-1]["e"] * SR)] = 1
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
    lines.append(f"Dialogue: 0,{ts(a)},{ts(b)},{style},,0,0,0,,{name}{''.join(parts).rstrip()}")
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
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", nosub, "-vf", f"ass='{assp}':fontsdir='{fdir}'",
    "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-c:a", "copy", sub)
for src, tag in ((sub, "sub"), (nosub, "nosub")):
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", src, "-vf", "scale=1280:720:flags=lanczos",
        "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-c:a", "aac", "-b:a", "128k", OUT / f"{P}_720p_{tag}.mp4")
(OUT / "timeline.json").write_text(json.dumps([dict(id=g["id"], start=round(g["start"], 3), dur=round(g["dur"], 3),
                                                    src=str(Path(g["src"]).relative_to(FILM)) if g["src"] else None, a=g.get("a"))
                                               for g in allsegs], indent=1), encoding="utf-8")
print(f"done: main {main_len:.2f}s + review {rev_len:.2f}s + ending {end_len:.2f}s = {total:.2f}s, {nf} frames; {len(lines)} subtitle lines; missing {missing}")
