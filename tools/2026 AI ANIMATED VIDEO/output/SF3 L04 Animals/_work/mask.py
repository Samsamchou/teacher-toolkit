"""Hand photo on white background -> alpha mask (silhouette) + cut-out hand.

usage: python mask.py in.png [in2.png ...]
writes <name>_mask.png (L, 255 = hand), <name>_cut.png (RGBA) and <name>_sil.png (black on light blue preview)
next to ../assets/masks/
"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent / "assets" / "masks"
BG = (172, 226, 236)


def hand_mask(img, hole_min=None):
    """hole_min: also treat enclosed white areas larger than this many pixels as background
    (rabbit eye, frog mouth); None = only border-connected background"""
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    mn = a.min(axis=2)
    mx = a.max(axis=2)
    # background = bright and nearly grey
    bgish = (mn > 222) & ((mx - mn) < 22)
    # connected to the border only (white highlights on skin stay hand)
    lab, _ = ndimage.label(bgish)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    if hole_min:
        sizes = ndimage.sum(bgish, lab, range(1, lab.max() + 1))
        big = [i + 1 for i, v in enumerate(sizes) if v >= hole_min]
        bg |= np.isin(lab, big)
    hand = ~bg
    hand = ndimage.binary_opening(hand, iterations=2)
    # keep the largest components (hands touching the right edge)
    lab, n = ndimage.label(hand)
    if n > 1:
        sizes = ndimage.sum(hand, lab, range(1, n + 1))
        keep = [i + 1 for i, s in enumerate(sizes) if s > 0.02 * sizes.max()]
        hand = np.isin(lab, keep)
    m = Image.fromarray((hand * 255).astype(np.uint8))
    # smooth the edge a little
    m = m.filter(ImageFilter.GaussianBlur(1.6)).point(lambda v: 255 if v > 127 else 0)
    return m


def main(paths):
    OUT.mkdir(parents=True, exist_ok=True)
    for p in paths:
        p = pathlib.Path(p)
        img = Image.open(p).convert("RGB")
        m = hand_mask(img)
        m.save(OUT / f"{p.stem}_mask.png")
        cut = img.copy()
        cut.putalpha(m.filter(ImageFilter.GaussianBlur(0.8)))
        cut.save(OUT / f"{p.stem}_cut.png")
        prev = Image.new("RGB", img.size, BG)
        prev.paste((0, 0, 0), mask=m)
        prev.save(OUT / f"{p.stem}_sil.png")
        print(p.stem, "hand px:", int(np.asarray(m).astype(bool).sum()))


if __name__ == "__main__":
    main(sys.argv[1:])
