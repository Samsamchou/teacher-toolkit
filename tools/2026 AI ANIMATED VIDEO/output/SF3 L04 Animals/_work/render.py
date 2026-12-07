"""Hand-shadow animal film: frames by PIL -> ffmpeg; audio mixed with numpy.

usage: python render.py dog [--preview] [--frames t1,t2,...]
  --frames  write only those still frames to ../qa/<animal>/ (for checking)
Spec: rdq/RDQ-spec-hand-shadow-animals-20261207.md (confirmed 2026-12-07)
"""
import json, math, pathlib, subprocess, sys
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
A = ROOT / "assets"
W, H, FPS = 1920, 1080, 30
BG = (172, 226, 236)
INK = (20, 20, 20)
FONT_B = "C:/Users/User/AppData/Local/Microsoft/Windows/Fonts/ComicRelief-Bold.ttf"
FONT_R = "C:/Users/User/AppData/Local/Microsoft/Windows/Fonts/ComicRelief-Regular.ttf"
YOUR_TURN = False          # 建議②，老師第一輪未採納；要時改 True
CAP_BOTTOM = H - 92        # 字幕底邊離畫面底 ≥84 px（往上 56 px 規則）
MUSIC = pathlib.Path("G:/我的雲端硬碟/teacher-toolkit/tools/2026 AI ANIMATED VIDEO/output/hwg7-u03-vienna-cutout/audio/music/k545_1_allegro.wav")

# ---------------------------------------------------------------- animal data
ANIMALS = {
    "dog": {
        "word": "dog",
        "answer_voice": "a_dog",
        "sound_text": "Woof! Woof!",
        "sfx": "dog_bark2.wav", "sfx_hits": [0.14, 0.56],
        "final": "dog_final_a", "steps": ["dog_s1", "dog_s2", "dog_final_a", "dog_final_a"],
        "captions": ["Step 1: Make a fist. Put your little finger out.",
                     "Step 2: Put your other hand on top.",
                     "Step 3: Thumb up! It's the ear.",
                     "Step 4: Move your little finger. Woof!"],
        "crop": (250, 0, 1672, 941),
        # movable part (lower jaw = little finger) in source px; pivot at the knuckle
        "part": {"poly": [(290, 688), (585, 697), (640, 722), (668, 792), (640, 806), (290, 806)],
                 "erase_xmax": 596, "pivot": (650, 745), "max_deg": 13},
        "photos": ["dog/dog_02.jpg", "dog/dog_01.jpg", "dog/dog_03.jpg"],
    },
}


def font(size, bold=True):
    return ImageFont.truetype(FONT_B if bold else FONT_R, size)


def ease(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


# ---------------------------------------------------------------- rig
class Rig:
    """cut-out photo + silhouette, with an optional rotating part (mouth)."""

    def __init__(self, name, crop, part=None):
        img = Image.open(A / "gen" / f"{name}.png").convert("RGB")
        mask = Image.open(A / "masks" / f"{name}_mask.png").convert("L")
        self.photo = img.crop(crop)
        self.mask = mask.crop(crop)
        self.ox, self.oy = crop[0], crop[1]
        self.part = part
        self.cache = {}

    def _at(self, deg):
        rgba = self.photo.copy()
        rgba.putalpha(self.mask)
        if not self.part or abs(deg) < 0.05:
            return rgba
        p = self.part
        poly = [(x - self.ox, y - self.oy) for x, y in p["poly"]]
        pv = (p["pivot"][0] - self.ox, p["pivot"][1] - self.oy)
        sel = Image.new("L", rgba.size, 0)
        ImageDraw.Draw(sel).polygon(poly, fill=255)
        piece = Image.new("RGBA", rgba.size, (0, 0, 0, 0))
        piece.paste(rgba, mask=Image.composite(rgba.getchannel("A"), Image.new("L", rgba.size, 0), sel))
        # erase only the free finger, keep the palm behind the knuckle
        er = Image.new("L", rgba.size, 0)
        ImageDraw.Draw(er).polygon(poly, fill=255)
        ImageDraw.Draw(er).rectangle([p["erase_xmax"] - self.ox, 0, rgba.size[0], rgba.size[1]], fill=0)
        a = np.asarray(rgba.getchannel("A")).copy()
        a[np.asarray(er) > 0] = 0
        base = rgba.copy()
        base.putalpha(Image.fromarray(a))
        rot = piece.rotate(deg, resample=Image.BICUBIC, center=pv)
        base.alpha_composite(rot)
        return base

    def get(self, deg, scale):
        key = (round(deg * 2) / 2, round(scale, 3))
        if key not in self.cache:
            im = self._at(key[0])
            w, h = im.size
            im = im.resize((int(w * scale), int(h * scale)), Image.LANCZOS)
            sil = Image.new("RGBA", im.size, (0, 0, 0, 255))
            sil.putalpha(im.getchannel("A").point(lambda v: 255 if v > 110 else 0))
            self.cache[key] = (im, sil)
        return self.cache[key]


# ---------------------------------------------------------------- drawing helpers
def text_center(img, txt, cx, cy, size, fill=INK, bold=True, stroke=0, stroke_fill=(255, 255, 255)):
    d = ImageDraw.Draw(img)
    f = font(size, bold)
    l, t, r, b = d.textbbox((0, 0), txt, font=f, stroke_width=stroke)
    d.text((cx - (r - l) / 2 - l, cy - (b - t) / 2 - t), txt, font=f, fill=fill,
           stroke_width=stroke, stroke_fill=stroke_fill)


def caption(img, txt, alpha=1.0, size=58):
    if alpha <= 0:
        return
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    f = font(size)
    l, t, r, b = d.textbbox((0, 0), txt, font=f)
    tw, th = r - l, b - t
    pad = 28
    x0, y1 = (W - tw) / 2 - pad, CAP_BOTTOM
    y0 = y1 - th - 2 * pad
    d.rounded_rectangle([x0, y0, x0 + tw + 2 * pad, y1], radius=30, fill=(255, 255, 255, int(235 * alpha)))
    d.text((x0 + pad - l, y0 + pad - t), txt, font=f, fill=INK + (int(255 * alpha),))
    img.alpha_composite(layer)


def paste_center(img, im, cx, cy, alpha=1.0):
    if alpha <= 0:
        return
    if alpha < 1:
        im = im.copy()
        im.putalpha(im.getchannel("A").point(lambda v: int(v * alpha)))
    img.alpha_composite(im, (int(cx - im.size[0] / 2), int(cy - im.size[1] / 2)))


def paste_right_anchored(img, im, right_x, cy, alpha=1.0):
    """arm runs off the right side of the panel"""
    if alpha <= 0:
        return
    if alpha < 1:
        im = im.copy()
        im.putalpha(im.getchannel("A").point(lambda v: int(v * alpha)))
    img.alpha_composite(im, (int(right_x - im.size[0]), int(cy - im.size[1] / 2)))


PHOTO_CACHE = {}


def photo_card(rel, maxw, maxh):
    key = (rel, maxw, maxh)
    if key not in PHOTO_CACHE:
        im = Image.open(A / "photos" / rel).convert("RGB")
        s = min(maxw / im.width, maxh / im.height)
        im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
        b = 14
        card = Image.new("RGBA", (im.width + 2 * b, im.height + 2 * b), (0, 0, 0, 0))
        m = Image.new("L", card.size, 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, card.width - 1, card.height - 1], radius=28, fill=255)
        card.paste((255, 255, 255, 255), mask=m)
        im_m = Image.new("L", im.size, 0)
        ImageDraw.Draw(im_m).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=18, fill=255)
        card.paste(im, (b, b), im_m)
        sh = Image.new("RGBA", (card.width + 40, card.height + 40), (0, 0, 0, 0))
        sm = Image.new("L", sh.size, 0)
        ImageDraw.Draw(sm).rounded_rectangle([20, 26, card.width + 20, card.height + 26], radius=28, fill=70)
        sh.putalpha(sm.filter(ImageFilter.GaussianBlur(12)))
        sh.alpha_composite(card, (20, 20))
        PHOTO_CACHE[key] = sh
    return PHOTO_CACHE[key]


# ---------------------------------------------------------------- film
class Film:
    def __init__(self, key):
        self.k = key
        self.d = ANIMALS[key]
        d = self.d
        self.final = Rig(d["final"], d["crop"], d["part"])
        self.steps = [Rig(n, d["crop"], d["part"] if n == d["final"] else None) for n in d["steps"]]
        # timeline (seconds)
        T = {}
        T["guess"] = (0.0, 9.0)
        T["reveal"] = (9.0, 14.5)
        T["how"] = (14.5, 16.5)
        st = 16.5
        T["steps"] = []
        for i in range(len(d["steps"])):
            T["steps"].append((st, st + 7.0))
            st += 7.0
        T["realtitle"] = (st, st + 1.6)
        st += 1.6
        T["real"] = []
        for _ in d["photos"]:
            T["real"].append((st, st + 3.4))
            st += 3.4
        T["show"] = (st, st + 7.0)
        st += 7.0
        if YOUR_TURN:
            T["yourturn"] = (st, st + 10.0)
            st += 10.0
        T["end"] = (st, st + 6.5)
        self.T = T
        self.dur = st + 6.5
        # mouth hits (sfx onsets) -> mouth angle curve
        self.sfx_events = []   # (time, file)
        hits = d["sfx_hits"]
        r0 = T["reveal"][0] + 0.15
        self.sfx_events.append(r0)
        s4 = T["steps"][-1][0]
        self.sfx_events += [s4 + 2.6, s4 + 4.6]
        sh = T["show"][0]
        self.sfx_events += [sh + 1.2, sh + 3.6]
        self.mouth_hits = [e + h for e in self.sfx_events for h in hits]
        self.voice_events = [(0.7, "q"), (T["reveal"][0] + 1.9, d["answer_voice"])]

    # mouth angle: quick open at each bark, plus a silent chomp in the guess part
    def mouth(self, t):
        a = 0.0
        hits = self.mouth_hits + [2.4, 2.8, 6.0, 6.4]
        for h in hits:
            x = t - h
            if -0.06 <= x <= 0.32:
                v = math.sin(math.pi * (x + 0.06) / 0.38)
                a = max(a, v)
        return a * self.d["part"]["max_deg"]

    # ------------------------------------------------ scenes
    def scene_guess(self, img, t):
        t0, t1 = self.T["guess"]
        bob = math.sin(t * 2.2) * 6
        _, sil = self.final.get(self.mouth(t), 0.84)
        paste_right_anchored(img, sil, W + 12, H / 2 + 70 + bob)
        text_center(img, "What animal is it?", W / 2, 120, 92, stroke=6)
        # countdown 3-2-1 in the last 3 s, gentle "?" before
        left = t1 - t
        if left <= 3.0:
            n = int(math.ceil(left))
            ph = left - (n - 1)
            s = 1.0 + 0.25 * ease((ph - 0.75) / 0.25) if ph > 0.75 else 1.0
            r = 92 * s
            d = ImageDraw.Draw(img)
            cx, cy = W - 190, 250
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255), outline=(255, 140, 60), width=10)
            text_center(img, str(n), cx, cy, int(120 * s), fill=(255, 110, 40))
        else:
            q_s = 1.0 + 0.06 * math.sin(t * 4)
            text_center(img, "?", W - 190, 250, int(220 * q_s), fill=(255, 110, 40), stroke=8)

    def scene_reveal(self, img, t):
        t0, t1 = self.T["reveal"]
        u = t - t0
        move = ease((u - 1.0) / 0.8)
        sc = 0.84 - 0.26 * move
        _, sil = self.final.get(self.mouth(t), sc)
        paste_right_anchored(img, sil, W + 12, H / 2 + 70 - 40 * move)
        if 0.1 < u < 1.6:
            pop = ease((u - 0.1) / 0.2)
            text_center(img, self.d["sound_text"], 560, 300, int(120 * (0.6 + 0.4 * pop)),
                        fill=(255, 110, 40), stroke=8)
        if u > 1.0:
            card = photo_card(self.d["photos"][0], 760, 560)
            a = ease((u - 1.0) / 0.6)
            paste_center(img, card, 500, 500 + 40 * (1 - a), a)
        if u > 1.8:
            a = ease((u - 1.8) / 0.4)
            s = 1.0 + 0.15 * (1 - ease((u - 1.8) / 0.5))
            text_center(img, f"It's a {self.d['word']}!", W / 2, 140, int(110 * s), fill=(220, 40, 60), stroke=8)
            caption(img, self.d["word"], a, size=90)

    def scene_how(self, img, t):
        t0, t1 = self.T["how"]
        a = ease((t - t0) / 0.4)
        text_center(img, "How can I make it?", W / 2, H / 2, int(120 * (0.8 + 0.2 * a)), stroke=8)

    def split(self, img, rig, deg, alpha=1.0, sc=0.62):
        ph, sil = rig.get(deg, sc)
        paste_right_anchored(img, sil, 960 - 10, H / 2 - 40, alpha)
        paste_right_anchored(img, ph, W + 10, H / 2 - 40, alpha)

    def scene_steps(self, img, t):
        steps = self.T["steps"]
        i = max(k for k, (a, b) in enumerate(steps) if t >= a - 1e-6) if t >= steps[0][0] else 0
        a, b = steps[i]
        u = t - a
        deg = self.mouth(t) if self.d["steps"][i] == self.d["final"] else 0.0
        if i > 0 and u < 0.7 and self.d["steps"][i] != self.d["steps"][i - 1]:
            k = ease(u / 0.7)
            self.split(img, self.steps[i - 1], 0.0, 1.0)
            self.split(img, self.steps[i], deg, k)
        else:
            self.split(img, self.steps[i], deg)
        # divider + labels
        d = ImageDraw.Draw(img)
        d.line([(960, 120), (960, H - 230)], fill=(255, 255, 255), width=4)
        text_center(img, "shadow", 480, 90, 52, fill=(60, 60, 60))
        text_center(img, "hands", 1440, 90, 52, fill=(60, 60, 60))
        badge = f"{i + 1}"
        d.ellipse([60, 50, 170, 160], fill=(255, 110, 40))
        text_center(img, badge, 115, 105, 76, fill=(255, 255, 255))
        caption(img, self.d["captions"][i], ease(u / 0.4))

    def scene_realtitle(self, img, t):
        t0, _ = self.T["realtitle"]
        a = ease((t - t0) / 0.4)
        text_center(img, "Real World", W / 2, H / 2, int(130 * (0.8 + 0.2 * a)), stroke=8)

    def scene_real(self, img, t):
        idx = max(k for k, (a, b) in enumerate(self.T["real"]) if t >= a - 1e-6) if t >= self.T["real"][0][0] else 0
        a, b = self.T["real"][idx]
        u = t - a
        card = photo_card(self.d["photos"][idx], 820, 640)
        k = ease(u / 0.5)
        paste_center(img, card, 500, H / 2 - 30 + 30 * (1 - k), k)
        _, sil = self.final.get(0.0, 0.56)
        bob = math.sin(t * 2.2) * 5
        paste_right_anchored(img, sil, W + 12, H / 2 - 30 + bob)
        caption(img, self.d["word"], size=90)

    def scene_show(self, img, t):
        t0, _ = self.T["show"]
        u = t - t0
        bob = math.sin(t * 2.0) * 8
        tilt = math.sin(t * 1.3) * 2
        _, sil = self.final.get(self.mouth(t), 0.84)
        if abs(tilt) > 0.1:
            sil = sil.rotate(tilt, resample=Image.BICUBIC, expand=True, center=(sil.size[0], sil.size[1] * 0.6))
        paste_right_anchored(img, sil, W + 40, H / 2 + 40 + bob)
        for e in self.sfx_events:
            if 0 <= t - e < 1.2 and e >= t0:
                v = t - e
                text_center(img, self.d["sound_text"], 520, 200 - 30 * v, 100, fill=(255, 110, 40), stroke=8)

    def scene_end(self, img, t):
        t0, _ = self.T["end"]
        u = t - t0
        a = ease(u / 0.5)
        card = photo_card(self.d["photos"][0], 620, 440)
        paste_center(img, card, 520, 400, a)
        _, sil = self.final.get(0.0, 0.5)
        paste_right_anchored(img, sil, W + 12, 400, a)
        text_center(img, self.d["word"], W / 2, 760, int(170 * (0.8 + 0.2 * a)), fill=(220, 40, 60), stroke=10)
        # credits (small, bottom)
        lines = credit_lines(self.d)
        y = H - 40 - 30 * len(lines)
        for ln in lines:
            text_center(img, ln, W / 2, y, 24, fill=(50, 70, 80), bold=False)
            y += 30

    # ------------------------------------------------ frame
    def scene_fn(self, t):
        T = self.T
        if t < T["guess"][1]:
            return self.scene_guess
        if t < T["reveal"][1]:
            return self.scene_reveal
        if t < T["how"][1]:
            return self.scene_how
        if t < T["steps"][-1][1]:
            return self.scene_steps
        if t < T["realtitle"][1]:
            return self.scene_realtitle
        if t < T["real"][-1][1]:
            return self.scene_real
        if t < T["show"][1]:
            return self.scene_show
        return self.scene_end

    def boundaries(self):
        T = self.T
        return [T["guess"][1], T["reveal"][1], T["how"][1], T["steps"][-1][1], T["realtitle"][1],
                T["real"][-1][1], T["show"][1]]

    def frame(self, t):
        img = Image.new("RGBA", (W, H), BG + (255,))
        fn = self.scene_fn(t)
        fn(img, t)
        # 0.35 s cross-fade after each scene boundary
        for b in self.boundaries():
            if b <= t < b + 0.35:
                prev = Image.new("RGBA", (W, H), BG + (255,))
                self.scene_fn(b - 1e-3)(prev, b - 1e-3)
                img = Image.blend(prev, img, ease((t - b) / 0.35))
        return img.convert("RGB")

    # ------------------------------------------------ audio
    def audio(self, path):
        sr = 48000
        n = int(round(self.dur * FPS)) * sr // FPS
        voice = np.zeros(n)
        sfx = np.zeros(n)

        def put(buf, x, t, gain_db):
            i = int(t * sr)
            x = x[: max(0, n - i)]
            buf[i:i + len(x)] += x * 10 ** (gain_db / 20)

        def load(p, target_rms_db):
            x, s = sf.read(p)
            if x.ndim > 1:
                x = x.mean(axis=1)
            assert s == sr, (p, s)
            act = x[np.abs(x) > 0.02 * np.abs(x).max()]
            rms = np.sqrt(np.mean(act ** 2)) if len(act) else 1e-6
            return x * (10 ** (target_rms_db / 20) / rms)

        for t, k in self.voice_events:
            put(voice, load(A / "voice" / f"{k}.wav", -20), t, 0)
        bark = load(A / "sfx" / self.d["sfx"], -20)
        for e in self.sfx_events:
            put(sfx, bark, e, -6)
        # tick for the countdown
        tick_t = np.arange(int(0.08 * sr)) / sr
        tick = np.sin(2 * np.pi * 1320 * tick_t) * np.exp(-tick_t * 40) * 0.12
        for k in (3, 2, 1):
            put(sfx, tick, self.T["guess"][1] - k, 0)
        # music: −18 dB under voice while speaking, else 1/4 level
        m, s = sf.read(MUSIC)
        if m.ndim > 1:
            m = m.mean(axis=1)
        if s != sr:
            idx = np.arange(0, len(m), s / sr)
            m = np.interp(idx, np.arange(len(m)), m)
        m = np.tile(m, int(np.ceil(n / len(m))) + 1)[:n]
        m = m / np.sqrt(np.mean(m ** 2)) * 10 ** (-20 / 20)       # music RMS −20 dBFS as reference
        env = np.full(n, 10 ** (-12 / 20))                        # no voice: 1/4 (−12 dB)
        for t, k in self.voice_events:
            L = len(sf.read(A / "voice" / f"{k}.wav")[0])
            a, b = int((t - 0.25) * sr), int(t * sr) + L + int(0.25 * sr)
            env[max(0, a):b] = 10 ** (-18 / 20)                   # 18 dB under voice
        env = np.convolve(env, np.ones(2400) / 2400, "same")
        fade = np.ones(n)
        fl = int(1.5 * sr)
        fade[-fl:] = np.linspace(1, 0, fl)
        fade[:int(0.5 * sr)] = np.linspace(0, 1, int(0.5 * sr))
        mix = voice + sfx + m * env * fade
        sf.write(path, np.stack([mix, mix], axis=1).astype(np.float32), sr, subtype="FLOAT")


def credit_lines(d):
    src = json.loads((A / "photos" / "sources.json").read_text(encoding="utf-8"))
    by = {s["file"]: s for s in src}
    ph = []
    for rel in d["photos"]:
        s = by.get(rel)
        if s:
            ph.append(f"{s['author']} ({s['license']})")
    return ["Photos: Wikimedia Commons - " + ", ".join(ph),
            "Sound: BigSoundBank.com (CC0)  ·  Music: Mozart K. 545, public domain  ·  Hand photos: AI-generated"]


def render(key, preview=False, frames=None):
    f = Film(key)
    out = ROOT / "renders" / key
    out.mkdir(parents=True, exist_ok=True)
    if frames:
        q = ROOT / "qa" / key
        q.mkdir(parents=True, exist_ok=True)
        for t in frames:
            f.frame(t).save(q / f"t{t:06.2f}.png")
        print("frames ->", q)
        return
    nf = int(round(f.dur * FPS))
    print(f"{key}: {f.dur:.2f}s, {nf} frames")
    tmp = pathlib.Path("C:/Users/User/hand-shadow-work/render")
    tmp.mkdir(parents=True, exist_ok=True)
    silent = tmp / f"{key}_silent.mp4"
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                          "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium",
                          "-crf", "18", "-pix_fmt", "yuv420p", str(silent)], stdin=subprocess.PIPE)
    for i in range(nf):
        p.stdin.write(f.frame(i / FPS).tobytes())
        if i % 300 == 0:
            print(" frame", i)
    p.stdin.close()
    p.wait()
    wav = tmp / f"{key}_mix.wav"
    f.audio(wav)
    # whole film −16 LUFS: measure, one gain, limiter (level=false)
    meas = subprocess.run(["ffmpeg", "-nostdin", "-i", str(wav), "-af", "ebur128", "-f", "null", "-"],
                          capture_output=True, encoding="utf-8", errors="replace").stderr
    I = float([l for l in meas.splitlines() if l.strip().startswith("I:")][-1].split()[1])
    gain = -16.0 - I
    v = "v1"
    o1080 = out / f"{key}_hand_shadow_{v}_1080p.mp4"
    o720 = out / f"{key}_hand_shadow_{v}_720p.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-i", str(silent), "-i", str(wav),
                    "-af", f"volume={gain:.2f}dB,alimiter=limit=0.89:level=false", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", str(o1080)], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-i", str(o1080), "-vf", "scale=1280:720",
                    "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-c:a", "copy", str(o720)], check=True)
    print("done:", o1080, o720, f"gain {gain:.1f} dB")


if __name__ == "__main__":
    key = sys.argv[1]
    fr = None
    if "--frames" in sys.argv:
        fr = [float(x) for x in sys.argv[sys.argv.index("--frames") + 1].split(",")]
    render(key, frames=fr)
