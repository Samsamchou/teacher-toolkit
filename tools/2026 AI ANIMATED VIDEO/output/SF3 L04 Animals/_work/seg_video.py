"""Kling clip (white background) -> per-frame hand masks with temporal smoothing.

usage: python seg_video.py <animal> [--holes N]  (keep enclosed white holes >= N px, e.g. rabbit eye)
reads  C:/Users/User/hand-shadow-work/kling/<animal>/f0001.png ... (ffmpeg -i clip f%04d.png)
writes C:/Users/User/hand-shadow-work/kling/<animal>/masks.npy  (uint8 0/255, frames x H x W)
       ../qa/<animal>_v2/seg_check.jpg (silhouette sheet, every 0.5 s)
"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from mask import hand_mask  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
BG = (172, 226, 236)


def main(animal, hole_min=None):
    wd = pathlib.Path(f"C:/Users/User/hand-shadow-work/kling/{animal}")
    fs = sorted(wd.glob("f*.png"))
    raw = np.stack([np.asarray(hand_mask(Image.open(f).convert("RGB"), hole_min), dtype=np.uint8) > 0 for f in fs])
    # temporal smoothing: weighted mean of t-1, t, t+1, then a light spatial blur, threshold 0.5
    r = raw.astype(np.float32)
    sm = r.copy()
    sm[1:-1] = 0.25 * r[:-2] + 0.5 * r[1:-1] + 0.25 * r[2:]
    out = np.empty_like(raw, dtype=np.uint8)
    for i in range(len(sm)):
        b = ndimage.gaussian_filter(sm[i], 1.2)
        m = b > 0.5
        m = ndimage.binary_fill_holes(m) if False else m  # keep the mouth gap open (no hole filling)
        out[i] = m * 255
    np.save(wd / "masks.npy", out)
    # flicker metric: changed pixels between frames, raw vs smoothed
    d_raw = [(raw[i] != raw[i - 1]).mean() for i in range(1, len(raw))]
    d_sm = [(out[i] != out[i - 1]).mean() for i in range(1, len(out))]
    print(f"{len(fs)} frames; mean change/frame raw {np.mean(d_raw)*100:.3f}% -> smooth {np.mean(d_sm)*100:.3f}%")
    # check sheet every 0.5 s (24 fps -> every 12 frames)
    q = ROOT / "qa" / f"{animal}_v2"
    q.mkdir(parents=True, exist_ok=True)
    idx = list(range(0, len(out), 12))
    tw, th = 320, int(320 * out.shape[1] / out.shape[2])
    cols = 7
    sheet = Image.new("RGB", (cols * tw * 2, ((len(idx) + cols - 1) // cols) * (th + 4)), "white")
    for k, i in enumerate(idx):
        x, y = (k % cols) * tw * 2, (k // cols) * (th + 4)
        sil = Image.new("RGB", (out.shape[2], out.shape[1]), BG)
        sil.paste((0, 0, 0), mask=Image.fromarray(out[i]))
        sheet.paste(sil.resize((tw, th)), (x, y))
        sheet.paste(Image.open(fs[i]).convert("RGB").resize((tw, th)), (x + tw, y))
        ImageDraw.Draw(sheet).text((x + 4, y + 2), f"{i / 24:.1f}s", fill=(200, 0, 0))
    sheet.save(q / "seg_check.jpg", quality=88)
    print("sheet ->", q / "seg_check.jpg")


if __name__ == "__main__":
    hm = int(sys.argv[sys.argv.index("--holes") + 1]) if "--holes" in sys.argv else None
    main(sys.argv[1], hm)
