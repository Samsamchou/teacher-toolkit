"""Hand-shadow film v2: real-hand slow-motion clip (KIE Kling) + synced silhouette (shadow-puppet style).

usage: python render_v2.py dog [--frames t1,t2,...]
Spec: rdq/RDQ-spec-hand-shadow-animals-v2-20261208.md (confirmed 2026-12-08)
Order: A slow motion -> B "What animal do you have?" + 3-2-1 -> C woof woof + "I have a dog."
       -> D "How can I make it?" -> E 4 steps (clip pieces, hold on each pose) -> F Real World x3 -> G end card
Needs: C:/Users/User/hand-shadow-work/kling/<animal>/f%04d.png + masks.npy (seg_video.py)
"""
import math, pathlib, subprocess, sys
from collections import OrderedDict
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import render as R  # noqa: E402  (helpers: text_center, caption, photo_card, credit_lines, ease, paste_*)

W, H, FPS = R.W, R.H, R.FPS
BG = R.BG
ease = R.ease
A = R.A
ROOT = R.ROOT
CLIP_FPS = 24

ANIMALS = {
    "dog": {
        "word": "dog",
        "answer_voice": "a2_dog", "answer_text": "I have a dog.",
        "sound_text": "Woof!",
        "sfx": "dog_woof1.wav",
        # clip times (s): mouth open/close cycle and its widest point
        "mouth": (6.8, 9.0, 7.8),
        # steps: (clip start, clip end, seconds on screen)
        "steps": [(0.0, 1.5, 6.0), (1.5, 3.6, 6.0), (3.6, 5.3, 6.0), (5.3, 10.0, 6.5)],
        "captions": ["Step 1: Make a fist. Put your little finger out.",
                     "Step 2: Put your other hand on top.",
                     "Step 3: Thumb up! It's the ear.",
                     "Step 4: Move your little finger. Woof!"],
        "photo": "dog/dog_02.jpg",
    },
    "cat": {
        "word": "cat",
        "answer_voice": "a2_cat", "answer_text": "I have a cat.",
        "sound_text": "Meow!",
        "sfx": "cat_meow1.wav",
        # ears fold forward and rise again (the cat's "action")
        "mouth": (6.9, 9.5, 8.0),
        "steps": [(0.0, 2.25, 6.0), (2.25, 3.25, 5.5), (3.25, 5.0, 6.0), (5.0, 10.0, 6.5)],
        "captions": ["Step 1: Make a fist. Your thumb is the nose.",
                     "Step 2: Put up two fingers. They're the ears.",
                     "Step 3: Put your other hand under it.",
                     "Step 4: Move the ears. Meow!"],
        "photo": "cat/cat_01.jpg",
    },
    "pig": {
        "word": "pig",
        "answer_voice": "a2_pig", "answer_text": "I have a pig.",
        "sound_text": "Oink!",
        "sfx": "pig_oink1.wav",
        # the four leg fingers walk (Kling skipped the open-hands start: legs are already down at 0 s)
        "mouth": (4.5, 6.5, 5.5),
        "steps": [(0.0, 0.6, 5.0), (0.6, 2.25, 6.0), (2.25, 4.0, 5.5), (4.0, 10.0, 7.0)],
        "captions": ["Step 1: Put your hand down. Your fingers are the legs.",
                     "Step 2: Make a fist with your other hand. It's the head.",
                     "Step 3: Thumb up! It's the ear.",
                     "Step 4: Move the legs. Oink!"],
        "photo": "pig/pig_01.jpg",
    },
    "fish": {
        "word": "fish",
        "answer_voice": "a2_fish", "answer_text": "I have a fish.",
        "sound_text": "Blub, blub!", "sound_size": 96, "step_sound_size": 80,
        "sound_pos": [(330, 250), (420, 380)],
        "sfx": "fish_blub1.wav",
        "mouth": (5.0, 7.0, 5.9),       # fins flap back, then forward
        "steps": [(0.0, 0.3, 5.0), (0.3, 2.25, 6.0), (2.25, 4.0, 6.0), (4.0, 10.0, 7.0)],
        "captions": ["Step 1: Put one hand on top of the other.",
                     "Step 2: Top thumb up! It's a fin.",
                     "Step 3: Bottom thumb down! It's a fin, too.",
                     "Step 4: Move your thumbs. Swim, swim!"],
        "photo": "fish/fish_01.jpg",
    },
    "turtle": {
        "word": "turtle",
        "answer_voice": "a2_turtle", "answer_text": "I have a turtle.",
        "sound_text": "Peek-a-boo!", "sound_size": 96, "step_sound_size": 80,
        "sound_pos": [(330, 250), (420, 380)],
        "sfx": "turtle_pop1.wav",
        "mouth": (5.2, 9.0, 8.6),       # head in, then the pop sound when it pokes out
        "steps": [(0.0, 2.0, 6.0), (2.0, 3.25, 5.5), (3.25, 5.0, 6.0), (5.0, 10.0, 6.5)],
        "captions": ["Step 1: Point your finger. It's the head.",
                     "Step 2: Put your other fingers down. They're the legs.",
                     "Step 3: Make a shell with your other hand.",
                     "Step 4: Head in, head out. Peek-a-boo!"],
        "photo": "turtle/turtle_01.jpg",
    },
    # arms come up from the bottom: silhouettes sit on the bottom edge, step captions move to the top
    "rabbit": {
        "word": "rabbit", "anchor": "br",
        "answer_voice": "a2_rabbit", "answer_text": "I have a rabbit.",
        "sound_text": "Hop, hop!", "sound_size": 110, "step_sound_size": 84,
        "sound_pos": [(330, 330), (760, 150)],   # 2nd one shows while the photo card comes in: keep it above
        "sfx": "rabbit_boing1.wav",
        # Kling skipped the open-hands start: the ears are already up at 0 s
        "mouth": (5.8, 9.2, 7.2),       # ears fold forward; the boing when they are folded
        "steps": [(0.0, 0.3, 5.0), (0.3, 1.75, 6.0), (1.75, 4.75, 6.5), (4.75, 10.0, 7.0)],
        "captions": ["Step 1: Put up two fingers. They're the ears.",
                     "Step 2: Make a circle. It's the eye.",
                     "Step 3: Put your other hand under it. They're the paws.",
                     "Step 4: Move the ears. Hop, hop!"],
        "photo": "rabbit/rabbit_01.jpg",
    },
    "bird": {
        "word": "bird", "anchor": "br",
        "answer_voice": "a2_bird", "answer_text": "I have a bird.",
        "sound_text": "Tweet, tweet!", "sound_size": 100, "step_sound_size": 80,
        "sound_pos": [(360, 330), (560, 470)],
        "sfx": "bird_tweet1.wav",
        "mouth": (7.2, 9.2, 8.2),       # the wing flaps down once and comes back
        "steps": [(0.0, 0.5, 5.5), (0.5, 3.25, 6.0), (3.25, 5.25, 6.0), (5.25, 10.0, 7.0)],
        "captions": ["Step 1: Put one hand up. Put your other hand in front.",
                     "Step 2: Close your fingers. It's the head.",
                     "Step 3: Open your other hand. It's the wing.",
                     "Step 4: Flap the wing. Tweet, tweet!"],
        "photo": "bird/bird_01.jpg",
    },
    "frog": {
        "word": "frog", "anchor": "bottom",
        "answer_voice": "a2_frog", "answer_text": "I have a frog.",
        "sound_text": "Ribbit!", "sound_size": 110, "step_sound_size": 84,
        "sound_pos": [(300, 330), (1620, 330)],
        "sfx": "frog_ribbit1.wav",
        # Kling opened the mouth but never closed it: after 8.0 s the clip plays backward (mirror_after)
        "mirror_after": 8.0,
        "mouth": (5.5, 10.5, 8.0),      # closed -> wide open (8.0) -> closed again
        "steps": [(0.0, 0.3, 5.0), (0.3, 2.5, 6.0), (2.5, 4.75, 6.0), (4.75, 10.0, 7.0)],
        "captions": ["Step 1: Put your hands up.",
                     "Step 2: Touch your fingers at the top.",
                     "Step 3: Touch your thumbs. It's the mouth.",
                     "Step 4: Open and close the mouth. Ribbit!"],
        "photo": "frog/frog_01.jpg",
    },
}

FIT_SPLIT = (900, 800)      # bottom-anchored silhouettes: max size in one half of the split view
FIT_BIG = (1500, 830)       # ... and in the full-screen view (scale 1.22)
TOP_CAP = 200               # bottom edge of the step caption when it moves to the top


class ClipRig:
    def __init__(self, animal):
        wd = pathlib.Path(f"C:/Users/User/hand-shadow-work/kling/{animal}")
        self.files = sorted(wd.glob("f*.png"))
        self.masks = np.load(wd / "masks.npy")
        n, h, w = self.masks.shape
        ys, xs = np.nonzero(self.masks.max(axis=0))
        self.anchor = ANIMALS[animal].get("anchor", "right")
        if self.anchor == "bottom":      # front view: crop both sides, arms run off the bottom edge
            self.crop = (max(0, xs.min() - 24), max(0, ys.min() - 24), min(w, xs.max() + 25), h)
        else:                            # arms run off the right (and bottom) edge
            self.crop = (max(0, xs.min() - 24), max(0, ys.min() - 24), w, h)
        self.cw, self.ch = self.crop[2] - self.crop[0], self.crop[3] - self.crop[1]
        self.n = n
        self.dur = n / CLIP_FPS
        # wider hand shapes (e.g. pig) are shown smaller so they fit the same space as the dog (crop width 1116)
        self.k = min(1.0, 1116 / self.cw) if self.anchor == "right" else 1.0
        self.cache = OrderedDict()
        self.mir = ANIMALS[animal].get("mirror_after")

    def idx(self, ct):
        if self.mir and ct > self.mir:   # play the clip backward after this time
            ct = 2 * self.mir - ct
        return int(min(self.n - 1, max(0, round(ct * CLIP_FPS))))

    def get(self, ct, scale):
        scale = scale * self.k
        i = self.idx(ct)
        key = (i, round(scale, 3))
        if key in self.cache:
            self.cache.move_to_end(key)
            return self.cache[key]
        x0, y0, x1, y1 = self.crop
        img = Image.open(self.files[i]).convert("RGB").crop(self.crop)
        m = Image.fromarray(self.masks[i][y0:y1, x0:x1])
        size = (int(img.width * scale), int(img.height * scale))
        img = img.resize(size, Image.LANCZOS)
        ms = m.resize(size, Image.BILINEAR)
        photo = img.convert("RGBA")
        photo.putalpha(ms)
        sil = Image.new("RGBA", size, (0, 0, 0, 255))
        sil.putalpha(ms.point(lambda v: 255 if v > 127 else 0))
        self.cache[key] = (photo, sil)
        if len(self.cache) > 60:
            self.cache.popitem(last=False)
        return photo, sil


class Film:
    def __init__(self, key):
        self.k = key
        self.d = ANIMALS[key]
        self.c = ClipRig(key)
        d = self.d
        T = {}
        t = 0.0
        T["slow"] = (t, t + self.c.dur); t += self.c.dur
        T["ask"] = (t, t + 4.6); t += 4.6
        T["reveal"] = (t, t + 6.0); t += 6.0
        T["how"] = (t, t + 2.0); t += 2.0
        T["steps"] = []
        for s in d["steps"]:
            T["steps"].append((t, t + s[2])); t += s[2]
        T["realtitle"] = (t, t + 1.6); t += 1.6
        T["real"] = []
        for k in range(6):                      # photo, shadow, photo, shadow, photo, shadow
            T["real"].append((t, t + 2.0)); t += 2.0
        T["end"] = (t, t + 6.5); t += 6.5
        self.T, self.dur = T, t
        m0, m1, mp = d["mouth"]
        self.cyc = (m1 - m0) / 2.0                 # mouth cycle played at 2x in the reveal
        r0 = T["reveal"][0]
        self.rev_cycles = [r0 + 0.1, r0 + 0.1 + self.cyc + 0.05]
        peak = (mp - m0) / 2.0
        self.woofs = [c + peak - 0.12 for c in self.rev_cycles]
        s4 = T["steps"][3][0]
        st = d["steps"][3]
        self.woofs.append(s4 + 0.3 + (mp - st[0]) - 0.12)
        self.voices = [(T["ask"][0] + 0.3, "q2"), (r0 + 2.9, d["answer_voice"])]

    # ------------------------------------------------ layouts
    @property
    def low(self):
        """arms come up from the bottom edge"""
        return self.c.anchor != "right"

    def put(self, img, im, ax, bottom=None, cy=None, alpha=1.0, fade=0.0):
        """paste a cut-out: ax = right edge ("right"/"br") or centre ("bottom"); bottom edge or vertical centre"""
        if alpha <= 0:
            return
        a = im.getchannel("A")
        if fade > 0:                     # arms fade out toward the bottom (small end-card silhouette)
            h = im.size[1]
            g = np.ones(h)
            n0 = int(h * (1 - fade))
            g[n0:] = np.linspace(1, 0, h - n0)
            a = Image.fromarray((np.asarray(a) * g[:, None]).astype(np.uint8))
        if alpha < 1:
            a = a.point(lambda v: int(v * alpha))
        im = im.copy()
        im.putalpha(a)
        w, h = im.size
        x = ax - w / 2 if self.c.anchor == "bottom" else ax - w
        y = bottom - h if bottom is not None else cy - h / 2
        img.alpha_composite(im, (int(x), int(y)))

    def split(self, img, ct, alpha=1.0):
        if not self.low:
            photo, sil = self.c.get(ct, 0.78)
            R.paste_right_anchored(img, sil, 950, H / 2 - 30, alpha)
            R.paste_right_anchored(img, photo, W + 10, H / 2 - 30, alpha)
            return
        s = min(FIT_SPLIT[0] / self.c.cw, FIT_SPLIT[1] / self.c.ch)
        photo, sil = self.c.get(ct, s)
        xl, xr = (480, 1440) if self.c.anchor == "bottom" else (950, W + 10)
        self.put(img, sil, xl, bottom=H + 6, alpha=alpha)
        self.put(img, photo, xr, bottom=H + 6, alpha=alpha)

    def big(self, img, ct, scale=1.22, cy=H / 2 + 80, right=W + 12, alpha=1.0, cx=W / 2, fade=False, lift=0.0):
        if not self.low:
            _, sil = self.c.get(ct, scale)
            R.paste_right_anchored(img, sil, right, cy, alpha)
            return
        s = scale / 1.22 * min(FIT_BIG[0] / self.c.cw, FIT_BIG[1] / self.c.ch)
        _, sil = self.c.get(ct, s)
        ax = cx if self.c.anchor == "bottom" else right
        if fade:
            self.put(img, sil, ax, cy=cy, alpha=alpha, fade=0.35)
        else:
            self.put(img, sil, ax, bottom=H + 12 + lift, alpha=alpha)

    def cap(self, img, txt, alpha=1.0, size=58):
        """caption at the bottom, or at the top when the arms come up from the bottom edge"""
        if not self.low:
            R.caption(img, txt, alpha, size)
            return
        if alpha <= 0:
            return
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        f = R.font(size)
        l, t, r, b = d.textbbox((0, 0), txt, font=f)
        tw, th, pad = r - l, b - t, 28
        x0, y1 = (W - tw) / 2 - pad, TOP_CAP
        y0 = y1 - th - 2 * pad
        d.rounded_rectangle([x0, y0, x0 + tw + 2 * pad, y1], radius=30, fill=(255, 255, 255, int(235 * alpha)))
        d.text((x0 + pad - l, y0 + pad - t), txt, font=f, fill=R.INK + (int(255 * alpha),))
        img.alpha_composite(layer)

    def labels(self, img):
        d = ImageDraw.Draw(img)
        if self.low:                     # caption sits at the top, so the labels go just under it
            d.line([(960, 250), (960, H - 40)], fill=(255, 255, 255), width=4)
            R.text_center(img, "shadow", 480, 245, 52, fill=(60, 60, 60))
            R.text_center(img, "hands", 1440, 245, 52, fill=(60, 60, 60))
            return
        d.line([(960, 130), (960, H - 230)], fill=(255, 255, 255), width=4)
        R.text_center(img, "shadow", 480, 90, 52, fill=(60, 60, 60))
        R.text_center(img, "hands", 1440, 90, 52, fill=(60, 60, 60))

    # ------------------------------------------------ scenes
    def s_slow(self, img, t):
        self.split(img, t - self.T["slow"][0])
        self.labels(img)

    def s_ask(self, img, t):
        t0, t1 = self.T["ask"]
        self.big(img, self.c.dur)
        R.text_center(img, "What animal do you have?", W / 2, 120, 88, stroke=6)
        left = t1 - t
        if left <= 3.0:
            n = max(1, int(math.ceil(left)))
            ph = left - (n - 1)
            s = 1.0 + 0.25 * ease((ph - 0.75) / 0.25) if ph > 0.75 else 1.0
            r = 92 * s
            cx, cy = 230, 330
            ImageDraw.Draw(img).ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255),
                                        outline=(255, 140, 60), width=10)
            R.text_center(img, str(n), cx, cy, int(120 * s), fill=(255, 110, 40))
        else:
            R.text_center(img, "?", 230, 330, int(220 * (1 + 0.06 * math.sin(t * 4))), fill=(255, 110, 40), stroke=8)

    def mouth_ct(self, t):
        """clip time inside the reveal: two mouth cycles at 2x, else the closed last frame"""
        m0, m1, _ = self.d["mouth"]
        for c in self.rev_cycles:
            if c <= t < c + self.cyc:
                return m0 + (t - c) * 2.0
        return self.c.dur

    def s_reveal(self, img, t):
        t0, _ = self.T["reveal"]
        u = t - t0
        move = ease((u - 2.4) / 0.8)
        self.big(img, self.mouth_ct(t), scale=1.22 - 0.42 * move, cy=H / 2 + 80 - 60 * move,
                 cx=W / 2 + (1460 - W / 2) * move)
        for w in self.woofs[:2]:
            if 0 <= t - w < 0.9:
                v = t - w
                pop = ease(v / 0.15)
                k = self.woofs.index(w)
                x, y = self.d.get("sound_pos", [(330, 260), (690, 260)])[k]
                R.text_center(img, self.d["sound_text"], x, y - 20 * v,
                              int(self.d.get("sound_size", 120) * (0.6 + 0.4 * pop)), fill=(255, 110, 40), stroke=8)
        if u > 2.5:
            a = ease((u - 2.5) / 0.6)
            card = R.photo_card(self.d["photo"], 760, 560)
            R.paste_center(img, card, 480, 520 + 40 * (1 - a), a)
        if u > 2.9:
            a = ease((u - 2.9) / 0.4)
            s = 1.0 + 0.15 * (1 - ease((u - 2.9) / 0.5))
            R.text_center(img, self.d["answer_text"], W / 2, 120, int(110 * s), fill=(220, 40, 60), stroke=8)
            R.caption(img, self.d["word"], a, size=90)

    def s_how(self, img, t):
        a = ease((t - self.T["how"][0]) / 0.4)
        R.text_center(img, "How can I make it?", W / 2, H / 2, int(120 * (0.8 + 0.2 * a)), stroke=8)

    def s_steps(self, img, t):
        S = self.T["steps"]
        i = max(k for k, (a, b) in enumerate(S) if t >= a - 1e-6)
        a, _ = S[i]
        cs, ce, _ = self.d["steps"][i]
        u = t - a
        ct = cs + min(max(u - 0.3, 0.0), ce - cs)
        self.split(img, ct)
        self.labels(img)
        d = ImageDraw.Draw(img)
        cy = 260 if self.low else 105          # under the top caption when the caption is at the top
        d.ellipse([60, cy - 55, 170, cy + 55], fill=(255, 110, 40))
        R.text_center(img, str(i + 1), 115, cy, 76, fill=(255, 255, 255))
        self.cap(img, self.d["captions"][i], ease(u / 0.4))
        for w in self.woofs[2:]:
            if 0 <= t - w < 0.9:
                sz = self.d.get("step_sound_size", 100)
                R.text_center(img, self.d["sound_text"], max(270, 40 + R.font(sz).getlength(self.d["sound_text"]) / 2),
                              (400 if self.low else 275) - 20 * (t - w), sz, fill=(255, 110, 40), stroke=8)

    def s_realtitle(self, img, t):
        a = ease((t - self.T["realtitle"][0]) / 0.4)
        R.text_center(img, "Real World", W / 2, H / 2, int(130 * (0.8 + 0.2 * a)), stroke=8)

    def s_real(self, img, t):
        S = self.T["real"]
        i = max(k for k, (a, b) in enumerate(S) if t >= a - 1e-6)
        if i % 2 == 0:
            card = R.photo_card(self.d["photo"], 1100, 760)
            R.paste_center(img, card, W / 2, H / 2 - 40)
        else:
            bob = math.sin(t * 2.2) * 6
            self.big(img, self.c.dur, scale=1.1, cy=H / 2 + 20 + bob, lift=bob)
        if self.low and i % 2 == 1:
            self.cap(img, self.d["word"], size=90)
        else:
            R.caption(img, self.d["word"], size=90)

    def s_end(self, img, t):
        u = t - self.T["end"][0]
        a = ease(u / 0.5)
        card = R.photo_card(self.d["photo"], 620, 440)
        R.paste_center(img, card, 520, 400, a)
        self.big(img, self.c.dur, scale=0.62, cy=400, alpha=a, cx=1440, fade=self.low)
        R.text_center(img, self.d["word"], W / 2, 760, int(170 * (0.8 + 0.2 * a)), fill=(220, 40, 60), stroke=10)
        lines = credit_lines_v2(self.d)
        y = H - 40 - 30 * len(lines)
        for ln in lines:
            R.text_center(img, ln, W / 2, y, 24, fill=(50, 70, 80), bold=False)
            y += 30

    # ------------------------------------------------ frame
    def scene(self, t):
        T = self.T
        for name, fn in (("slow", self.s_slow), ("ask", self.s_ask), ("reveal", self.s_reveal), ("how", self.s_how)):
            if t < T[name][1]:
                return fn
        if t < T["steps"][-1][1]:
            return self.s_steps
        if t < T["realtitle"][1]:
            return self.s_realtitle
        if t < T["real"][-1][1]:
            return self.s_real
        return self.s_end

    def cuts(self):
        T = self.T
        c = [T["slow"][1], T["ask"][1], T["reveal"][1], T["how"][1], T["steps"][-1][1], T["realtitle"][1]]
        c += [a for a, b in T["real"][1:]] + [T["real"][-1][1]]
        return c

    def frame(self, t):
        img = Image.new("RGBA", (W, H), BG + (255,))
        self.scene(t)(img, t)
        for b in self.cuts():
            if b <= t < b + 0.3:
                prev = Image.new("RGBA", (W, H), BG + (255,))
                self.scene(b - 1e-3)(prev, b - 1e-3)
                img = Image.blend(prev, img, ease((t - b) / 0.3))
        return img.convert("RGB")

    # ------------------------------------------------ audio
    def audio(self, path):
        sr = 48000
        n = int(round(self.dur * FPS)) * sr // FPS
        voice, sfx = np.zeros(n), np.zeros(n)

        def put(buf, x, t, gain_db=0.0):
            i = int(t * sr)
            x = x[: max(0, n - i)]
            buf[i:i + len(x)] += x * 10 ** (gain_db / 20)

        def load(p, rms_db):
            x, s = sf.read(p)
            if x.ndim > 1:
                x = x.mean(axis=1)
            assert s == sr, (p, s)
            act = x[np.abs(x) > 0.02 * np.abs(x).max()]
            return x * (10 ** (rms_db / 20) / np.sqrt(np.mean(act ** 2)))

        for t, k in self.voices:
            put(voice, load(A / "voice" / f"{k}.wav", -20), t)
        woof = load(A / "sfx" / self.d["sfx"], -20)
        for w in self.woofs:
            put(sfx, woof, w, -6)
        tt = np.arange(int(0.08 * sr)) / sr
        tick = np.sin(2 * np.pi * 1320 * tt) * np.exp(-tt * 40) * 0.12
        for k in (3, 2, 1):
            put(sfx, tick, self.T["ask"][1] - k)
        m, s = sf.read(R.MUSIC)
        if m.ndim > 1:
            m = m.mean(axis=1)
        if s != sr:
            m = np.interp(np.arange(0, len(m), s / sr), np.arange(len(m)), m)
        m = np.tile(m, int(np.ceil(n / len(m))) + 1)[:n]
        m = m / np.sqrt(np.mean(m ** 2)) * 10 ** (-20 / 20)
        env = np.full(n, 10 ** (-12 / 20))
        for t, k in self.voices:
            L = len(sf.read(A / "voice" / f"{k}.wav")[0])
            env[max(0, int((t - 0.25) * sr)):int(t * sr) + L + int(0.25 * sr)] = 10 ** (-18 / 20)
        env = np.convolve(env, np.ones(2400) / 2400, "same")
        fade = np.ones(n)
        fade[-int(1.5 * sr):] = np.linspace(1, 0, int(1.5 * sr))
        fade[:int(0.5 * sr)] = np.linspace(0, 1, int(0.5 * sr))
        mix = voice + sfx + m * env * fade
        sf.write(path, np.stack([mix, mix], axis=1).astype(np.float32), sr, subtype="FLOAT")


def credit_lines_v2(d):
    import json
    src = json.loads((A / "photos" / "sources.json").read_text(encoding="utf-8"))
    s = next((x for x in src if x["file"] == d["photo"]), None)
    ph = f"{s['author']} ({s['license']})" if s else ""
    return [f"Photo: Wikimedia Commons - {ph}  ·  Sound: BigSoundBank.com (CC0)  ·  Music: Mozart K. 545, public domain",
            "Hand video: AI-generated (Codex images + Kling)"]


def render(key, frames=None, version="v2"):
    f = Film(key)
    out = ROOT / "renders" / key
    out.mkdir(parents=True, exist_ok=True)
    if frames:
        q = ROOT / "qa" / f"{key}_v2"
        q.mkdir(parents=True, exist_ok=True)
        for t in frames:
            f.frame(t).save(q / f"t{t:06.2f}.png")
        print("frames ->", q, "| duration", round(f.dur, 2), "| woofs", [round(w, 2) for w in f.woofs])
        return
    nf = int(round(f.dur * FPS))
    print(f"{key}: {f.dur:.2f}s, {nf} frames")
    tmp = pathlib.Path("C:/Users/User/hand-shadow-work/render")
    tmp.mkdir(parents=True, exist_ok=True)
    silent = tmp / f"{key}_{version}_silent.mp4"
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                          "-pix_fmt", "yuv420p", str(silent)], stdin=subprocess.PIPE)
    for i in range(nf):
        p.stdin.write(f.frame(i / FPS).tobytes())
        if i % 300 == 0:
            print(" frame", i, flush=True)
    p.stdin.close()
    p.wait()
    wav = tmp / f"{key}_{version}_mix.wav"
    f.audio(wav)
    meas = subprocess.run(["ffmpeg", "-nostdin", "-i", str(wav), "-af", "ebur128", "-f", "null", "-"],
                          capture_output=True, encoding="utf-8", errors="replace").stderr
    I = float([l for l in meas.splitlines() if l.strip().startswith("I:")][-1].split()[1])
    gain = -16.0 - I
    o1080 = out / f"{key}_hand_shadow_{version}_1080p.mp4"
    o720 = out / f"{key}_hand_shadow_{version}_720p.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-i", str(silent), "-i", str(wav),
                    "-af", f"volume={gain:.2f}dB,alimiter=limit=0.89:level=false", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", str(o1080)], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-i", str(o1080), "-vf", "scale=1280:720",
                    "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-c:a", "copy", str(o720)], check=True)
    print("done:", o1080.name, o720.name, f"gain {gain:.1f} dB")


if __name__ == "__main__":
    fr = None
    if "--frames" in sys.argv:
        fr = [float(x) for x in sys.argv[sys.argv.index("--frames") + 1].split(",")]
    render(sys.argv[1], frames=fr)
