"""Count-guess film: rendered footage -> finished MP4 (1080p + 720p), on this PC (PIL + ffmpeg, no Blender).
  python count-guess-films/src/compose.py <film> [--blur 14] [--only-audio] [--sheet]
Timeline (spec rdq/RDQ-spec-count-guess-films-20261216.md, 21 s):
  0-7 s    blurred footage, the question stays at the top ("How many zebras are there?")
  7-12 s   still blurred, countdown 5 4 3 2 1 (big number) + sentence frame "There ___ ___ ___."
  12 s     the picture turns sharp in 0.6 s; the answer "There are seven zebras." at the bottom, read once (website voice)
  12-21 s  sharp footage (7 s+), question still at the top
Sound: one footfall layer per animal (CC0 single hoof / grass hits from sfx/bank), timed to that animal's foot-downs,
panned by where it is on screen; tigers also growl now and then. No music. Film loudness -16 LUFS.
Footage: renders/<film>/<tag>/f####.png (every 2nd frame; a full-size tag wins over a half-size one)."""
import argparse, json, math, random, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.signal import butter, sosfilt, resample_poly
sys.path.insert(0, str(Path(__file__).parent))
import run_gait as G
CG = Path(__file__).resolve().parents[1]
FONT = Path.home() / "AppData/Local/Microsoft/Windows/Fonts/ComicRelief-Bold.ttf"
W, H, FPS, SR = 1920, 1080, 24, 48000
NUM = {"zebras": ("seven", 7), "horses": ("six", 6), "tigers": ("five", 5),
       "lions": ("eight", 8), "monkeys": ("nine", 9), "elephants": ("five", 5), "koalas": ("four", 4)}
T_Q, T_CD, T_REV, RAMP, T_VOICE = 0.0, 7.0, 12.0, 0.6, 12.5
NAVY, ORANGE, WHITE = (28, 44, 88), (232, 106, 20), (255, 255, 255)


def font(px): return ImageFont.truetype(str(FONT), px)


# ---------------- pictures ----------------
def card(size, radius=36, fill=(255, 255, 255, 222), outline=(28, 44, 88, 255), width=5):
    im = Image.new("RGBA", size, (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([width // 2, width // 2, size[0] - 1 - width // 2, size[1] - 1 - width // 2], radius, fill=fill, outline=outline, width=width)
    return im


def text_runs(runs, px):
    """[(text, colour)] -> RGBA strip"""
    f = font(px); ws = [f.getlength(t) for t, _ in runs]; asc, desc = f.getmetrics()
    im = Image.new("RGBA", (int(sum(ws)) + 8, asc + desc + 8), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = 4
    for (t, c), w_ in zip(runs, ws): d.text((x, 4), t, font=f, fill=c); x += w_
    return im


def centred(base, im, cx, cy):
    base.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))


def question_layer(film):
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); t = text_runs([("How many %s are there?" % film, NAVY)], 76)
    c = card((t.width + 110, t.height + 44)); centred(c, t, c.width / 2, c.height / 2); centred(L, c, W / 2, 40 + c.height / 2)
    return L


def frame_layer(film):
    """sentence frame for the countdown: There ___ ___ ___."""
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); t = text_runs([("There ___ ___ ___.", NAVY)], 88)
    c = card((t.width + 120, t.height + 46)); centred(c, t, c.width / 2, c.height / 2)
    centred(L, c, W / 2, H - 84 - c.height / 2)
    return L


def answer_layer(film):
    word = NUM[film][0]
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); t = text_runs([("There ", NAVY), ("are ", ORANGE), (word + " ", ORANGE), (film, ORANGE), (".", NAVY)], 92)
    c = card((t.width + 120, t.height + 46), outline=(232, 106, 20, 255), width=7); centred(c, t, c.width / 2, c.height / 2)
    centred(L, c, W / 2, H - 84 - c.height / 2)
    return L


def number_img(n, s):
    r = int(170 * s); im = Image.new("RGBA", (2 * r + 20, 2 * r + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([10, 10, 10 + 2 * r, 10 + 2 * r], fill=(232, 106, 20, 235), outline=(255, 255, 255, 255), width=max(4, int(10 * s)))
    f = font(int(250 * s)); tw = f.getlength(str(n)); asc, desc = f.getmetrics()
    d.text((10 + r - tw / 2, 10 + r - (asc + desc) / 2 - 6 * s), str(n), font=f, fill=WHITE)
    return im


def sigma_at(t, blur):
    if t < T_REV: return blur
    return blur * max(0.0, 1.0 - (t - T_REV) / RAMP)


def footage(film):
    """output frame -> png path (every 2nd frame rendered; full size wins)"""
    best = {}
    for d in sorted(q for q in (CG / "renders" / film).iterdir() if q.is_dir()):
        for p in d.glob("f*.png"):
            fr = int(p.stem[1:]); w_ = Image.open(p).width
            if fr not in best or w_ > best[fr][1]: best[fr] = (p, w_)
    return {k: v[0] for k, v in best.items()}


GLASS = {}


def glass_field(amp, cell=26):
    """frosted bathroom glass: a fixed smooth random displacement (half-size pixels); the outlines melt into each other"""
    if amp not in GLASS:
        r = np.random.default_rng(16); w, h = W // 2, H // 2; out = []
        for _ in range(2):
            g = r.uniform(-1, 1, (h // cell + 3, w // cell + 3)).astype(np.float32)
            f = np.asarray(Image.fromarray(g, "F").resize((w + 3 * cell, h + 3 * cell), Image.BICUBIC))[cell:cell + h, cell:cell + w]
            fine = np.asarray(Image.fromarray(r.uniform(-1, 1, (h // 6 + 3, w // 6 + 3)).astype(np.float32), "F").resize((w + 18, h + 18), Image.BICUBIC))[6:6 + h, 6:6 + w]
            out.append((0.75 * f + 0.25 * fine) * amp / 2)
        yy, xx = np.mgrid[0:h, 0:w]; GLASS[amp] = (np.clip(yy + out[1], 0, h - 1).astype(int), np.clip(xx + out[0], 0, w - 1).astype(int))
    return GLASS[amp]


def picture(film, blur, t, src, cache, glass=0.0):
    key = (src, round(sigma_at(t, blur), 2))
    if key not in cache:
        cache.clear()
        im = Image.open(src).convert("RGB")
        s = sigma_at(t, blur)
        if s > 0.3:
            k = s / blur if blur else 0.0
            sm = im.resize((W // 2, H // 2), Image.LANCZOS)
            if glass and k > 0.02:
                yi, xi = glass_field(glass); a = np.asarray(sm); g = Image.fromarray(a[yi, xi])
                sm = Image.blend(sm, g, min(1.0, k)) if k < 1 else g
            sm = sm.filter(ImageFilter.GaussianBlur(s / 2)); im = sm.resize((W, H), Image.BICUBIC)
        elif im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
        cache[key] = im.convert("RGBA")
    return cache[key].copy()


def overlay(film, t, im, layers):
    im.alpha_composite(layers["q"])
    if T_CD <= t < T_REV:
        k = int(t - T_CD); u = t - T_CD - k; s = 1.0 + 0.28 * max(0.0, 1 - u / 0.22) ** 2
        centred(im, number_img(5 - k, s), W / 2, H / 2 - 40); im.alpha_composite(layers["frame"])
    elif t >= T_REV:
        a = min(1.0, (t - T_REV) / 0.35)
        if a < 1: L = layers["ans"].copy(); L.putalpha(L.getchannel("A").point(lambda v: int(v * a))); im.alpha_composite(L)
        else: im.alpha_composite(layers["ans"])
    return im


# ---------------- sound ----------------
def bank(kind):
    out = []
    for p in sorted((CG / "sfx" / "bank").glob(kind + "_*.wav")):
        x, sr = sf.read(p); n = int(SR * 0.01); e = np.sqrt(np.convolve(x * x, np.ones(n) / n, "same"))[::n]; db = 20 * np.log10(e + 1e-6)
        pk = int(np.argmax(db))
        if kind == "growl" or not (db[pk + 4:] > db[pk] - 6).any(): out.append(x)
    return out


def place(mix, clip, t, gain, pan):
    a = int(t * SR)
    if a >= len(mix) or a + len(clip) <= 0: return
    th = (pan + 1) * math.pi / 4; l, r = math.cos(th) * gain, math.sin(th) * gain
    seg = clip[: len(mix) - a] if a >= 0 else clip[-a:]; a = max(a, 0)
    mix[a:a + len(seg), 0] += seg * l; mix[a:a + len(seg), 1] += seg * r


def pitch(clip, f):
    up = int(round(100 / f)); return resample_poly(clip, up, 100) if up != 100 else clip


RAW = CG / "sfx" / "raw"


def load(p, trim=None):
    x, sr = sf.read(str(p)); x = x.mean(1) if x.ndim > 1 else x
    if sr != SR: x = resample_poly(x, SR // math.gcd(SR, sr), sr // math.gcd(SR, sr))
    if trim: a, b = trim; x = x[int(a * SR):int(b * SR)]
    n = min(len(x) // 4, int(0.02 * SR)); x = x.copy(); x[-n:] *= np.linspace(1, 0, n); return x


def palms():
    """12/16 teacher: monkeys did not sound like nine monkeys running. Real CC0 sand / stone footsteps (OpenGameArt, Fantozzi),
    shortened and pitched up -> light, quick palm and foot pats on dry ground (spec rdq/RDQ-spec-monkeys-sound-20261216.md)."""
    d = RAW / "oga_fantozzi" / "Fantozzi-footsteps" / "flac"; out = {"sand": [], "stone": []}
    for k in out:
        for p in sorted(d.glob("Fantozzi-%s*.flac" % k.capitalize())):
            x = load(p); pk = int(np.argmax(np.abs(x))); x = x[max(0, pk - int(0.004 * SR)):]
            L = int((0.11 if k == "stone" else 0.17) * SR); x = x[:L] * np.exp(-np.arange(min(L, len(x))) / (0.035 * SR))
            out[k].append(x / (np.abs(x).max() + 1e-9))
    return out


CALL_SETS = {   # (time s, clip, pitch factor, pan): baboon grunts / bark first, one familiar monkey call in B; nothing after 11.5 s
    "A": [(2.4, "grunt", 1.30, -0.35), (6.1, "bark", 1.55, 0.40), (9.15, "grunt2", 1.25, 0.10)],
    "B": [(2.4, "grunt", 1.30, -0.35), (6.1, "monkey", 1.0, 0.40), (9.15, "grunt2", 1.25, 0.10)]}
CALLS = "B"          # 12/16 teacher chose B


def call_clip(name):
    g = RAW / "oga_gorilla" / "flac"
    if name == "grunt":  return load(g / "gorilla_grunt.flac", (2.75, 3.5))        # two quick low grunts
    if name == "grunt2": return load(g / "gorilla_grunt.flac", (0.0, 0.95))        # grunt, grunt
    if name == "bark":   return load(g / "gorilla_roar.flac", (0.03, 0.55))        # short sharp bark (pitched up)
    if name == "monkey": return load(RAW / "oga_monkey" / "monkey-2.wav", (0.0, 1.0))
    raise KeyError(name)


QUIET = {"koalas": -16.0}      # herd level vs the standard mix (dB); the voice keeps the standard level


def soundtrack(film, T):
    tm = json.loads((CG / "renders" / film / "timing.json").read_text())
    rnd = random.Random(7); mix = np.zeros((int(T * SR), 2))
    hoof = bank("hoof"); grass = bank("grass"); growl = bank("growl"); pal = palms() if film == "monkeys" else None
    lp_dirt = butter(2, 4200, "lp", fs=SR, output="sos"); lp_thud = butter(2, 700, "lp", fs=SR, output="sos")
    lp_boom = butter(2, 320, "lp", fs=SR, output="sos")
    for i, a in enumerate(tm["animals"]):
        base = rnd.uniform(0.94, 1.06); g_row = 1.0 if a["row"] == "front" else 0.72; sx = a["screen_x_every_2_frames"]
        for t, leg in G.foot_downs(a["model"], 0.0, T, a["cycle"], a["phase"]):
            px = sx[min(len(sx) - 1, int(t * FPS / 2))]; pan = max(-1.0, min(1.0, (px - 0.5) * 1.6))
            g = g_row * (1.0 if leg[0] == "H" else 0.85) * rnd.uniform(0.78, 1.08)
            if film in ("tigers", "lions"):           # soft big-cat pads: grass swish + a muffled thud
                place(mix, pitch(rnd.choice(grass), base * rnd.uniform(0.95, 1.05)), t - 0.01, 0.55 * g, pan)
                place(mix, sosfilt(lp_thud, pitch(rnd.choice(hoof), 0.8)), t, 0.30 * g, pan)
            elif film == "monkeys":                   # palm / foot pats on dry ground + a little dust and dry grass
                place(mix, pitch(rnd.choice(pal["stone"]), 1.35 * base * rnd.uniform(0.93, 1.07)), t + rnd.uniform(-0.012, 0.012), 0.55 * g, pan)
                place(mix, pitch(rnd.choice(pal["sand"]), 1.2 * base * rnd.uniform(0.95, 1.05)), t + 0.006, 0.40 * g, pan)
                place(mix, pitch(rnd.choice(grass), 1.15 * base), t, 0.10 * g, pan)
            elif film == "koalas":                    # soft padded steps on leaf litter
                place(mix, pitch(rnd.choice(grass), 1.05 * base * rnd.uniform(0.95, 1.05)), t, 0.40 * g, pan)
                place(mix, sosfilt(lp_thud, pitch(rnd.choice(hoof), 0.9)), t, 0.10 * g, pan)
            elif film == "elephants":                 # heavy, deep, slow footfalls
                place(mix, sosfilt(lp_boom, pitch(rnd.choice(hoof), 0.5 * base)), t, 1.0 * g, pan)
                place(mix, pitch(rnd.choice(grass), 0.7 * base), t + 0.01, 0.30 * g, pan)
            else:
                place(mix, sosfilt(lp_dirt, pitch(rnd.choice(hoof), base * rnd.uniform(0.96, 1.04))), t, g, pan)
    if film in ("tigers", "lions"):            # now and then one big cat growls (one in the blurred part, one in the sharp part)
        for t, k, j in ((4.2, 2, 0), (15.0, 0, 3)):
            a = tm["animals"][k % len(tm["animals"])]; px = a["screen_x_every_2_frames"][int(t * FPS / 2)]
            place(mix, growl[j % len(growl)], t, 0.5, max(-1.0, min(1.0, (px - 0.5) * 1.6)))
    mix *= 10 ** (-24 / 20) / (np.sqrt(np.mean(mix ** 2)) + 1e-9)            # herd at about -24 dBFS RMS
    if film == "monkeys":                      # 2-3 calls, all before 11.5 s so the answer voice stays clear
        for t, name, f, pan in CALL_SETS[CALLS]:
            c = pitch(call_clip(name), f); act = c[np.abs(c) > 0.05 * np.abs(c).max()]
            c = c * 10 ** (-15 / 20) / (np.sqrt(np.mean(act ** 2)) + 1e-9); assert t + len(c) / SR < 11.5, name
            place(mix, c, t, 1.0, pan)
    v, sr = sf.read(str(CG / "audio" / (film + ".wav")))
    if v.ndim > 1: v = v.mean(1)
    v = v * 10 ** (-17 / 20) / (np.sqrt(np.mean(v[np.abs(v) > 0.01] ** 2)) + 1e-9)
    t1 = T_VOICE + len(v) / SR + 0.3; tt = np.arange(len(mix)) / SR
    duck = 1 - 0.55 * np.clip(np.minimum((tt - (T_VOICE - 0.3)) / 0.25, (t1 + 0.4 - tt) / 0.4), 0, 1)
    mix *= duck[:, None]; a = int(T_VOICE * SR)
    herd = mix.copy(); mix[a:a + len(v)] += v[:, None] * 0.95
    fi, fo = int(0.3 * SR), int(0.6 * SR); mix[:fi] *= np.linspace(0, 1, fi)[:, None]; mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
    raw = CG / "work" / (film + "_mix.wav"); raw.parent.mkdir(exist_ok=True); sf.write(raw, mix.astype(np.float32), SR)
    if film in QUIET:     # 12/16 teacher: koala steps too loud. Gain of the standard mix (voice as loud as the other films),
        r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(raw), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json",
                            "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace")
        m = json.loads(r.stderr[r.stderr.rfind("{"):r.stderr.rfind("}") + 1]); gain = -16.0 - float(m["input_i"])
        mix = mix - herd + herd * 10 ** (QUIET[film] / 20)          # ... then the herd alone QUIET dB quieter
        sf.write(raw, mix.astype(np.float32), SR); out = CG / "work" / (film + "_audio.wav")
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(raw), "-af",
                        "volume=%.2fdB,alimiter=limit=0.84:attack=3:release=40:level=false" % gain, "-ar", str(SR), str(out)], check=True)
        print("audio", out, "standard gain %.2f dB, herd %+.0f dB" % (gain, QUIET[film]), flush=True)
        return out
    # two-pass loudnorm -> -16 LUFS
    def measure(pre):
        r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(raw), "-af", pre + "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        return json.loads(r.stderr[r.stderr.rfind("{"):r.stderr.rfind("}") + 1])
    pre = ""; m = measure(pre); gain = -16.0 - float(m["input_i"])
    if float(m["input_tp"]) + gain > -1.5:      # 12/16 koalas: soft steps + voice peaks -> linear gain stopped at -17.7 LUFS
        pre = "alimiter=limit=%.4f:attack=3:release=40:level=false," % (10 ** ((-1.8 - gain) / 20)); m = measure(pre)
        print("audio: peak limiter before loudnorm", pre, flush=True)
    out = CG / "work" / (film + "_audio.wav")
    af = pre + ("loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true"
          % (m["input_i"], m["input_tp"], m["input_lra"], m["input_thresh"], m["target_offset"]))
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(raw), "-af", af, "-ar", str(SR), str(out)], check=True)
    print("audio", out, "measured before", m["input_i"], "LUFS", flush=True)
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("film"); ap.add_argument("--blur", type=float, default=14.0); ap.add_argument("--glass", type=float, default=0.0)
    ap.add_argument("--only-audio", action="store_true"); ap.add_argument("--sheet", action="store_true")
    ap.add_argument("--calls", default="B", help="monkeys: call set A (baboon) or B (baboon + one monkey call)")
    o = ap.parse_args(); film = o.film; T = 21.0
    global CALLS; CALLS = o.calls
    mp3 = CG / "audio" / (film + ".mp3"); wav = CG / "audio" / (film + ".wav")
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(mp3), "-ar", str(SR), "-ac", "1", str(wav)], check=True)
    aud = soundtrack(film, T)
    if o.only_audio: return
    src = footage(film); layers = {"q": question_layer(film), "frame": frame_layer(film), "ans": answer_layer(film)}
    out = CG / "out"; out.mkdir(exist_ok=True); qa = CG / "qa"; qa.mkdir(exist_ok=True)
    nfr = int(T * FPS); cache = {}
    if o.sheet:
        ts = [1.0, 8.3, 11.5, 12.3, 13.5, 19.0]; S = Image.new("RGB", (W // 3 * 3, H // 3 * 2))
        for k, t in enumerate(ts):
            fr = int(t * FPS); fr -= fr % 2; im = overlay(film, t, picture(film, o.blur, t, src[min(src, key=lambda q: abs(q - fr))], cache, o.glass), layers)
            S.paste(im.convert("RGB").resize((W // 3, H // 3)), ((k % 3) * (W // 3), (k // 3) * (H // 3)))
        S.save(qa / ("%s_sheet_blur%d_glass%d.jpg" % (film, o.blur, o.glass)), quality=88); print("sheet", qa); return
    final = out / ("%s_%d.mp4" % (film, NUM[film][1]))
    p = subprocess.Popen(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (W, H),
                          "-r", str(FPS), "-i", "-", "-i", str(aud), "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p",
                          "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(final)], stdin=subprocess.PIPE)
    keys = sorted(src)
    for n in range(nfr):
        t = n / FPS; fr = n - n % 2; s_ = src.get(fr) or src[min(keys, key=lambda q: abs(q - fr))]
        im = overlay(film, t, picture(film, o.blur, t, s_, cache, o.glass), layers)
        p.stdin.write(im.convert("RGB").tobytes())
        if n % 48 == 0: print("frame", n, "/", nfr, flush=True)
    p.stdin.close(); p.wait()
    small = out / ("%s_%d_720.mp4" % (film, NUM[film][1]))
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(final), "-vf", "scale=1280:720", "-c:v", "libx264", "-crf", "20",
                    "-preset", "slow", "-c:a", "copy", "-movflags", "+faststart", str(small)], check=True)
    print("done", final, small)


if __name__ == "__main__":
    main()
