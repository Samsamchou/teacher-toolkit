"""Assemble shots + voices + overlays + karaoke subtitles.
  python -X utf8 scripts/assemble.py zebra            -> final/pilot_zebra_{sub,listen}_{1080p,720p}.mp4, final/_qa_zebra.jpg, timeline
edit.json: {"zebra": [{"id","src","in","out","lines":[[line id, start in shot | "auto"]], "cd":3, "badges":[...], "badge_line":id, "ok_at":sec, "marginv":n}]}
"auto" = start the approved voice where Seedance's own voice starts (mouth movement follows it); its audio is not used.
Listening version = no subtitles, overlays stay. Frames are composited with PIL through ffmpeg pipes (no -loop, no drawtext).
"""
import json, math, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont

FILM = Path(__file__).resolve().parents[1]
SEQ = sys.argv[1]
EDIT_ALL = json.loads((FILM / "edit.json").read_text(encoding="utf-8"))
EDIT = EDIT_ALL[SEQ]
V = {l["id"]: l for l in json.loads((FILM / "voices.json").read_text(encoding="utf-8"))["lines"]}
WT = json.loads((FILM / "work" / "word_times.json").read_text(encoding="utf-8"))
WORK = Path(r"C:\Users\User\kenya-work") / SEQ; WORK.mkdir(parents=True, exist_ok=True)
OUT = FILM / "final"; OUT.mkdir(exist_ok=True)
SR, FPS, W, H = 48000, 24, 1920, 1080
NAME = {"amani": "Amani", "teddy": "Teddy", "amber": "Amber", "abu": "Abu", "narrator": None}
COLOR = {"amani": "&H008CE6A0", "teddy": "&H003C8CFF", "amber": "&H00B48CFF", "abu": "&H00FFD27A"}
BOLD = str(FILM / "fonts" / "ComicRelief-Bold.ttf")


def run(*a):
    subprocess.run([str(x) for x in a], check=True)


def load(f):
    raw = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(f), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def active_rms(w):
    v = w[np.abs(w) > 0.01 * np.abs(w).max() * 3]
    return float(np.sqrt((v ** 2).mean()))


def onset(f, t_in):
    w = load(f)[int(t_in * SR):]
    n = int(0.02 * SR)
    r = np.sqrt(np.mean(w[: len(w) // n * n].reshape(-1, n) ** 2, axis=1))
    idx = np.where(r > max(0.02, r.max() * 0.15))[0]
    return float(idx[0] * 0.02) if len(idx) else None


def badge(d, n, cx, cy, r, k):
    r = r * k
    if r < 3:
        return
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 122, 0, 255), outline=(255, 255, 255, 255), width=max(2, int(r * 0.12)))
    d.text((cx, cy), str(n), font=ImageFont.truetype(BOLD, max(6, int(r * 1.25))), fill=(255, 255, 255, 255), anchor="mm")


def pop(x):
    if x < 0:
        return 0
    return 1.25 * x / 0.12 if x < 0.12 else max(1.0, 1.25 - (x - 0.12) / 0.12 * 0.25)


def overlay(im, sh, t):
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov); used = False
    cd = sh.get("cd")
    if cd and t < cd:                                    # shrinking ring, no digits
        cx, cy, r = sh.get("cd_at", [960, 150]) + [92]
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(20, 30, 60, 170))
        d.arc([cx - r + 12, cy - r + 12, cx + r - 12, cy + r - 12], -90, -90 + 360 * (1 - t / cd), fill=(255, 214, 0, 255), width=20)
        d.text((cx, cy), "?", font=ImageFont.truetype(BOLD, 92), fill=(255, 255, 255, 255), anchor="mm"); used = True
    for n, (cx, cy, r, at) in enumerate(sh.get("_badges", []), 1):
        if t >= at:
            badge(d, n, cx, cy, r, pop(t - at)); used = True
    for c in sh.get("cards", []):
        k = pop(t - c["_at"])
        if k > 0.1:
            w, h = int(250 * k), int(190 * k); x, y = c["at"]
            d.rounded_rectangle([x - w // 2 - 8, y - h // 2 - 8, x + w // 2 + 8, y + h // 2 + 8], 34, fill=(255, 255, 255, 255))
            ov.alpha_composite(c["_im"].resize((w, h)), (x - w // 2, y - h // 2)); d = ImageDraw.Draw(ov)
            badge(d, c["n"], x, y + h // 2 + 30, 58, k)
            used = True
    if sh.get("no_at") is not None and t >= sh["no_at"]:
        k = pop(t - sh["no_at"]); cx, cy = sh.get("no_pos", [215, 180]); s = sh.get("no_r", 110) * k
        if s > 5:
            d.ellipse([cx - s, cy - s, cx + s, cy + s], fill=(225, 45, 45, 255), outline=(255, 255, 255, 255), width=10)
            q = s * .42
            for a, b in (((cx - q, cy - q), (cx + q, cy + q)), ((cx - q, cy + q), (cx + q, cy - q))):
                d.line([a, b], fill=(255, 255, 255, 255), width=max(4, int(s * .22)))
        used = True
    if sh.get("ok_at") is not None and t >= sh["ok_at"]:
        k = pop(t - sh["ok_at"]); cx, cy = sh.get("ok_pos", [300, 230]); s = 110 * k
        if s > 5:
            d.ellipse([cx - s, cy - s, cx + s, cy + s], fill=(46, 170, 70, 255), outline=(255, 255, 255, 255), width=10)
            d.line([(cx - s * .5, cy + s * .02), (cx - s * .12, cy + s * .42), (cx + s * .55, cy - s * .38)], fill=(255, 255, 255, 255), width=max(4, int(s * .2)), joint="curve")
            hx, hy, hs = cx, cy + 250, 95 * k * (1 + 0.06 * math.sin((t - sh["ok_at"]) * 8))
            pts = []
            for i in range(80):
                a = 2 * math.pi * i / 80
                pts.append((hx + hs * math.sin(a) ** 3, hy - hs / 16 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))))
            d.polygon(pts, fill=(240, 60, 90, 255), outline=(255, 255, 255, 255), width=8)
        used = True
    return Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB") if used else im


TM = json.loads((FILM / "voices_final" / "times.json").read_text(encoding="utf-8"))


def line_audio(L):
    """Approved voice; with part offsets every sentence is placed on its own mouth movement. Returns wave, start, words."""
    w = load(FILM / "voices_final" / f"{L[0]}.wav")
    w = w * (0.13 / active_rms(w))
    words = [dict(x) for x in WT[L[0]]]
    if len(L) < 3:
        return w, L[1], words
    ps = [x[1] for x in TM[L[0]]["parts"]]; off = L[2]; at = ps[0] + off[0]
    cut = [0] + [max(0, int((x - 0.06) * SR)) for x in ps[1:]] + [len(w)]
    out = np.zeros(int((ps[-1] + off[-1] - at + (len(w) / SR - ps[-1]) + 0.3) * SR), np.float32)
    j = 0
    for k in range(len(ps)):
        seg = w[cut[k]:cut[k + 1]]; a = int((cut[k] / SR + off[k] - at) * SR); out[a:a + len(seg)] += seg
        for _ in V[L[0]]["parts"][k].split():
            words[j]["s"] += off[k] - at; words[j]["e"] += off[k] - at; j += 1
    return out, at, words


# 1) timing
t0 = 0.0
for sh in EDIT:
    sh["_src"] = FILM / sh["src"]
    sh["_n"] = round((sh["out"] - sh["in"]) * sh.get("speed", 1) * FPS)
    sh["_start"] = t0
    t0 += sh["_n"] / FPS
    for L in sh.get("lines", []):
        if L[1] == "auto":
            o = onset(sh["_src"], sh["in"])
            L[1] = o if o is not None else 0.5
            print(sh["id"], L[0], "voice starts at", L[1])
    if sh.get("badge_line"):
        at = next(L[1] for L in sh["lines"] if L[0] == sh["badge_line"])
        wi = sh.get("badge_words", list(range(len(sh["badges"]))))
        sh["_badges"] = [[*b, at + WT[sh["badge_line"]][k]["s"]] for b, k in zip(sh["badges"], wi)]
    for c in sh.get("cards", []):
        at = next(L[1] for L in sh["lines"] if L[0] == c["line"])
        c["_at"] = at + WT[c["line"]][c["word"]]["s"]
        im0 = Image.open(FILM / c["img"]).convert("RGB").crop(c["crop"]).resize((250, 190), Image.LANCZOS)
        mk = Image.new("L", (250, 190), 0); ImageDraw.Draw(mk).rounded_rectangle([0, 0, 249, 189], 28, fill=255)
        c["_im"] = im0.convert("RGBA"); c["_im"].putalpha(mk)
total = t0

# 2) video segments with overlays
for k, sh in enumerate(EDIT):
    dst = WORK / f"{k:02d}_{sh['id']}.mp4"; sh["_file"] = dst
    cr = ("crop=%d:%d:%d:%d," % (sh["crop"][2], sh["crop"][3], sh["crop"][0], sh["crop"][1])) if sh.get("crop") else ""
    if len(sys.argv) > 2 and sh["id"] not in sys.argv[2:] and dst.exists():
        continue  # only the named shots are rendered again
    sp = f"setpts={sh['speed']}*PTS," if sh.get("speed") else ""
    vf = f"{sp}fps={FPS},{cr}scale={W}:{H}:flags=lanczos,setsar=1"
    dec = subprocess.Popen(["ffmpeg", "-nostdin", "-loglevel", "error", "-ss", f"{sh['in']:.4f}", "-i", str(sh["_src"]), "-an", "-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", str(dst)], stdin=subprocess.PIPE)
    got, last = 0, None
    lut = None
    if sh.get("match"):
        raw = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-ss", f"{sh['in'] + 1.0:.3f}", "-i", str(sh["_src"]), "-frames:v", "1",
                              "-vf", "scale=480:270", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
        cl = np.frombuffer(raw, np.uint8).reshape(270, 480, 3).astype(np.float32).mean(axis=(0, 1)) / 255
        rf = np.asarray(Image.open(FILM / sh["match"]).convert("RGB").resize((480, 270))).astype(np.float32).mean(axis=(0, 1)) / 255
        g = np.clip(np.log(rf) / np.log(cl), 0.6, 1.0)                 # only brighter, never darker
        x = np.arange(256) / 255
        lut = np.stack([(255 * x ** g[c]) for c in range(3)], 1).round().astype(np.uint8)
        print(sh["id"], "match gamma", np.round(g, 3))
    mth = None
    if sh.get("mouth"):                                  # speaker in the picture opens the mouth (scripts/mouth.py)
        import mouth
        lid = sh["mouth"]; mth = mouth.Mouth(sh["id"], load(FILM / "voices_final" / f"{lid}.wav"), SR, next(L[1] for L in sh["lines"] if L[0] == lid), FPS, WT[lid])
    for i in range(sh["_n"]):
        buf = dec.stdout.read(W * H * 3)
        if len(buf) == W * H * 3:
            last = buf; got += 1
        im = Image.frombytes("RGB", (W, H), last)
        if lut is not None:
            a = np.frombuffer(last, np.uint8).reshape(H, W, 3)
            im = Image.fromarray(np.stack([lut[:, c][a[..., c]] for c in range(3)], 2))
        if mth:
            im = mth.apply(im, i)
        im = overlay(im, sh, i / FPS)
        tt = i / FPS; g = 1.0
        if sh.get("fade_in"): g = min(g, tt / sh["fade_in"])
        if sh.get("fade_out"): g = min(g, (sh["_n"] / FPS - tt) / sh["fade_out"])
        if g < 1.0: im = Image.blend(Image.new("RGB", (W, H)), im, max(0.0, g))
        enc.stdin.write(im.tobytes())
    dec.stdout.close(); dec.kill(); enc.stdin.close(); enc.wait()
    if got < sh["_n"]:
        print(f"WARN {sh['id']}: {sh['_n'] - got} frozen frames at the end")

# 3) audio
mix = np.zeros(int((total + 0.2) * SR), np.float32); events = []


def put(w, at, g=1.0):
    a = int(at * SR); w = w[: max(0, len(mix) - a)]; mix[a:a + len(w)] += w * g


def tone(fs, n, dec):
    x = np.arange(int(n * SR)) / SR
    return (sum(np.sin(2 * np.pi * f * x) for f in fs) / len(fs) * np.exp(-x * dec)).astype(np.float32)


for sh in EDIT:
    for Lx in sh.get("lines", []):
        lid, at = Lx[0], Lx[1]
        w, at, WT[lid] = line_audio(Lx)
        put(w, sh["_start"] + at)
        events.append((sh["_start"] + at, lid, len(w) / SR, sh))
        if at + len(w) / SR > sh["_n"] / FPS + 0.02:
            print(f"WARN {lid} runs {at + len(w) / SR - sh['_n'] / FPS:.2f}s past the end of {sh['id']}")
    if sh.get("cd"):
        for s in range(int(sh["cd"])):
            put(tone([660, 1320], 0.18, 28), sh["_start"] + s, 0.12)
    for b in sh.get("_badges", []):
        put(tone([880, 1760], 0.12, 35), sh["_start"] + b[3], 0.05)
    for c in sh.get("cards", []):
        put(tone([880, 1760], 0.12, 35), sh["_start"] + c["_at"], 0.05)
    if sh.get("no_at") is not None:
        put(tone([311, 233], 0.45, 9), sh["_start"] + sh["no_at"], 0.10)
    if sh.get("ok_at") is not None:
        put(tone([1047, 1319], 0.5, 8), sh["_start"] + sh["ok_at"], 0.08); put(tone([1568], 0.7, 6), sh["_start"] + sh["ok_at"] + 0.14, 0.08)
msk = np.zeros(len(mix), np.float32)
for at, lid, ln, sh in events:
    msk[int(at * SR):int((at + ln) * SR)] = 1
kk = int(0.4 * SR); cs = np.concatenate([[0.0], np.cumsum(msk, dtype=np.float64)]); ar = np.arange(len(mix))
dk = np.clip((cs[np.clip(ar + kk // 2, 0, len(mix))] - cs[np.clip(ar - kk // 2, 0, len(mix))]) / kk * 1.5, 0, 1).astype(np.float32)
for sh in EDIT:
    for name, lv in sh.get("amb", []):
        a = load(FILM / "work" / "sfx" / f"{name}.wav"); a = a / float(np.sqrt((a ** 2).mean()))
        n = sh["_n"] * SR // FPS; a = np.tile(a, n // len(a) + 1)[:n].copy()
        f = int(0.35 * SR); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
        s0 = int(sh["_start"] * SR); a = a[: len(mix) - s0]
        mix[s0:s0 + len(a)] += a * lv * (1 - 0.6 * dk[s0:s0 + len(a)])
MUS = EDIT_ALL.get("music")
if MUS and SEQ == "film":
    mus = load(FILM / MUS); eqf = WORK / "mus_eq.wav"
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", FILM / MUS, "-ar", SR, "-ac", 1, "-af", "equalizer=f=2000:t=h:w=3000:g=-8", eqf)
    meq = load(eqf); n = len(mix); xf = 3 * SR

    def fit(x):
        while len(x) < n:
            x = np.concatenate([x[:-xf], x[-xf:] * np.linspace(1, 0, xf) + x[:xf] * np.linspace(0, 1, xf), x[xf:]])
        return x[:n].astype(np.float32)
    mus, meq = fit(mus), fit(meq); nr = float(np.sqrt((mus ** 2).mean())); mus /= nr; meq /= nr
    mask = np.zeros(n, np.float32)
    for at, lid, ln, sh in events:
        mask[int(at * SR):int((at + ln) * SR)] = 1
    kk = int(0.5 * SR); c = np.concatenate([[0.0], np.cumsum(mask, dtype=np.float64)])
    lo = np.clip(np.arange(n) - kk // 2, 0, n); hi = np.clip(np.arange(n) + kk // 2, 0, n)
    duck = np.clip((c[hi] - c[lo]) / kk * 1.5, 0, 1).astype(np.float32)
    under = 0.13 * 10 ** (-18 / 20) * 0.75; gap = under * 10 ** (3 / 20)
    gain = gap - (gap - under) * duck; f = int(2.5 * SR); gain[-f:] *= np.linspace(1, 0, f)
    mix += (mus * (1 - duck) + meq * duck) * gain
sf.write(str(WORK / "raw.wav"), np.stack([mix, mix], 1), SR, subtype="FLOAT")
info = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(WORK / "raw.wav"), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
lufs = float(info.rsplit("I:", 1)[1].split("LUFS")[0])
x = mix * 10 ** ((-16 - lufs) / 20)
pk = 10 ** (-2 / 20); x = np.where(np.abs(x) > 0.6, np.sign(x) * (0.6 + (pk - 0.6) * np.tanh((np.abs(x) - 0.6) / (pk - 0.6))), x)
sf.write(str(WORK / "mix.wav"), np.stack([x, x], 1), SR, subtype="PCM_16")

# 4) subtitles
ts = lambda t: f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"
head = ("[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 0\n\n[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
        "Style: Line,Comic Relief,88,&H0000E6FF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,6,2,2,80,80,130,1\n\n"
        "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
events.sort(key=lambda e: e[0]); lines = []
for i, (at, lid, ln, sh) in enumerate(events):
    who, words = V[lid]["who"], WT[lid]
    a = max(0, at + words[0]["s"] - 0.2); b = at + ln + 0.5
    if i + 1 < len(events):
        b = min(b, events[i + 1][0] + WT[events[i + 1][1]][0]["s"] - 0.2 - 0.05)
    b = min(b, sh["_start"] + sh["_n"] / FPS)
    k = [f"{{\\k{round((at + words[0]['s'] - a) * 100)}}}"]
    for j, w in enumerate(words):
        nx = words[j + 1]["s"] if j + 1 < len(words) else w["e"]
        k.append(f"{{\\k{max(1, round((nx - w['s']) * 100))}}}{w['w']} ")
    nm = f"{{\\1c{COLOR[who]}\\2c{COLOR[who]}}}{NAME[who]}: {{\\1c&H0000E6FF&\\2c&H00FFFFFF&}}" if NAME[who] else ""
    it = "" if NAME[who] else "{\\i1}"
    lines.append(f"Dialogue: 0,{ts(a)},{ts(b)},Line,,0,0,{sh.get('marginv', 0)},,{it}{nm}{''.join(k).rstrip()}")
ass = WORK / "subs.ass"; ass.write_text(head + "\n".join(lines) + "\n", encoding="utf-8-sig")

# 5) join, mux (no -shortest), subtitles, 720p
lst = WORK / "list.txt"; lst.write_text("".join(f"file '{s['_file'].name}'\n" for s in EDIT), encoding="utf-8", newline="\n")
silent = WORK / "silent.mp4"
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", silent)
name = f"pilot_{SEQ}" if SEQ != "film" else "HWG5U04_Kenya_Safari"
esc = lambda p: str(p).replace("\\", "/").replace(":", "\\:")
fd = WORK / "fonts"; fd.mkdir(exist_ok=True)
for f in (FILM / "fonts").glob("*.ttf"):
    (fd / f.name).write_bytes(f.read_bytes())
for kind, vf in (("sub", f"ass='{esc(ass)}':fontsdir='{esc(fd)}'"), ("listen", "null")):
    v = WORK / f"v_{kind}.mp4"
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", silent, "-an", "-vf", vf, "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", v)
    o = OUT / f"{name}_{kind}_1080p.mp4"; tmp = WORK / o.name
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", v, "-i", WORK / "mix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", f"{total:.3f}", tmp)
    o.write_bytes(tmp.read_bytes())
    tmp7 = WORK / f"{name}_{kind}_720p.mp4"
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", tmp, "-vf", "scale=1280:720:flags=lanczos", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "copy", tmp7)
    (OUT / tmp7.name).write_bytes(tmp7.read_bytes())
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", WORK / f"{name}_sub_1080p.mp4", "-vf", f"fps={1 if total < 40 else 0.5},scale=480:-1,tile=6x13", "-frames:v", "1", WORK / "qa.jpg")
(OUT / f"_qa_{SEQ}.jpg").write_bytes((WORK / "qa.jpg").read_bytes())
(OUT / f"timeline_{SEQ}.json").write_text(json.dumps([dict(id=s["id"], start=round(s["_start"], 3), dur=s["_n"] / FPS, src=s["src"]) for s in EDIT], indent=1), encoding="utf-8")
print(f"total {total:.2f}s, raw {lufs:.1f} LUFS")
