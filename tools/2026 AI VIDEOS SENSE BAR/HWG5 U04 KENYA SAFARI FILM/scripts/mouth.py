"""Put an open / half mouth (Codex picture, same angle) onto a head that is almost still in a finished clip.
Only a small feathered ellipse around the mouth is replaced; the head is followed with a template match, colours are matched
to the ring around the mouth, and open / half / closed follow the loudness of the approved voice. Frames are 1920x1080 RGB.
"""
from pathlib import Path
import numpy as np
from PIL import Image

FILM = Path(__file__).resolve().parents[1]
M = FILM / "work" / "mouth"
BW, BH = 720, 405                      # crop box size in 1080p
#        box origin (1080p), mouth centre, ellipse radii, tracking box (in box coordinates), patch scale
CFG = {
    "S09": dict(o=(1035, 45), c=(355, 333), r=(52, 38), tr=(300, 268, 400, 318), k=1.0, half_r=0.86),
    "S13": dict(o=(90, 150), c=(436, 311), r=(30, 25), tr=(310, 140, 480, 205), k=1.25),
    "S17": dict(o=(945, 75), c=(318, 249), r=(28, 23), tr=(270, 160, 400, 235), k=1.25, half_r=0.75),
}


def gray(a):
    return a.astype(np.float32).mean(axis=2)


def best_shift(ref, img, box, R):
    """Integer shift (dx, dy) that moves box of ref onto img, plus its error."""
    x0, y0, x1, y1 = box
    t = ref[y0:y1, x0:x1]
    best = (1e18, 0, 0)
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            ya, xa = y0 + dy, x0 + dx
            if ya < 0 or xa < 0 or ya + t.shape[0] > img.shape[0] or xa + t.shape[1] > img.shape[1]:
                continue
            e = float(((img[ya:ya + t.shape[0], xa:xa + t.shape[1]] - t) ** 2).mean())
            if e < best[0]:
                best = (e, dx, dy)
    return best[1], best[2], best[0]


class Mouth:
    def __init__(self, shot, wave, sr, at, fps, words):
        self.c = CFG[shot]
        base = np.asarray(Image.open(M / f"{shot}_base.png").convert("RGB").resize((BW, BH), Image.LANCZOS))
        self.gb = gray(base)
        self.patch = {}
        cx, cy = self.c["c"]; rx, ry = self.c["r"]; k = self.c["k"]
        for n in ("open", "half"):
            im = np.asarray(Image.open(M / f"{shot}_{n}.png").convert("RGB").resize((BW, BH), Image.LANCZOS)).astype(np.float32)
            dx, dy, err = best_shift(self.gb, gray(im), self.c["tr"], 12)  # where the edited picture put the same head
            print(shot, n, "shift", dx, dy, "err", round(err, 1))
            w, h = rx + 14, ry + 14
            y0, x0 = cy + dy, cx + dx
            hw, hh = int(round(w / k)), int(round(h / k))
            p = Image.fromarray(im[y0 - hh:y0 + hh, x0 - hw:x0 + hw].astype(np.uint8)).resize((2 * w, 2 * h), Image.LANCZOS)
            self.patch[n] = np.asarray(p).astype(np.float32)
        yy, xx = np.mgrid[-(ry + 14):ry + 14, -(rx + 14):rx + 14]
        d = np.sqrt((xx / rx) ** 2 + (yy / ry) ** 2)
        q = self.c.get("half_r", 1.0)                   # the half mouth needs a smaller ellipse (no shade around it)
        self.a = {"open": np.clip((1.12 - d) / 0.24, 0, 1)[..., None].astype(np.float32),
                  "half": np.clip((1.12 - d / q) / 0.24, 0, 1)[..., None].astype(np.float32)}
        self.ring = {"open": (d > 0.95) & (d < 1.15), "half": (d / q > 0.95) & (d / q < 1.2)}
        # loudness per frame -> shape
        hop = sr // fps
        n = int(len(wave) / hop) + 1
        e = np.array([np.sqrt(np.mean(wave[i * hop:(i + 1) * hop] ** 2)) if i * hop < len(wave) else 0 for i in range(n)])
        e = e / (e.max() + 1e-9)
        s = np.zeros(n, int)
        for wd in words:                                # mouth moves in every word: half, open on the loudest part, half
            i0, i1 = int(round(wd["s"] * fps)), max(int(round(wd["e"] * fps)), int(round(wd["s"] * fps)) + 3)
            i1 = min(i1, n)
            s[i0:i1] = 1
            if i1 > i0:
                pk = i0 + int(np.argmax(e[i0:i1])); ln = max(3, int((i1 - i0) * 0.55))
                q0 = max(i0, min(pk - ln // 2, i1 - ln)); s[q0:min(i1, q0 + ln)] = 2
        self.s, self.f0 = s, int(round(at * fps))

    def apply(self, frame, i):
        j = i - self.f0
        if j < 0 or j >= len(self.s) or self.s[j] == 0:
            return frame
        name = "open" if self.s[j] == 2 else "half"
        ox, oy = self.c["o"]
        a = np.asarray(frame).copy()
        sub = a[oy:oy + BH, ox:ox + BW]
        dx, dy, _ = best_shift(self.gb, gray(sub), self.c["tr"], 14)
        cx, cy = self.c["c"][0] + dx, self.c["c"][1] + dy
        al, rg = self.a[name], self.ring[name]
        h, w = al.shape[0] // 2, al.shape[1] // 2
        roi = sub[cy - h:cy + h, cx - w:cx + w].astype(np.float32)
        p = self.patch[name]
        p = p + (np.median(roi[rg], axis=0) - np.median(p[rg], axis=0))
        sub[cy - h:cy + h, cx - w:cx + w] = np.clip(roi * (1 - al) + p * al, 0, 255).astype(np.uint8)
        return Image.fromarray(a)
