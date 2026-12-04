# Ball-player cut-outs for 3D Baseball: pose sheets on flat magenta -> one transparent PNG per pose, plus a mask of the
# team-colour areas (cap, jersey, socks) so the game can repaint them for each team.
# Input: sheet1-v1.png (left-handed batter: ready, swing), sheet4-v1.png (right-handed batter: readyR, swingR), sheet2-v1.png (stand, catch, throw), sheet3-v1.png (run, cheer, sad) made with
# Codex CLI (prompts beside them in generated-images/baseball-characters-20261128/).
# Run: python scripts/prepare-baseball-players.py [folder with the sheets]
import hashlib
import importlib.util
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "baseball3d" / "players"
SHEETS = {"sheet1-v1.png": ["ready", "swing"], "sheet4-v1.png": ["swingR", "readyR"], "sheet2-v1.png": ["stand", "catch", "throw"], "sheet3-v1.png": ["run", "cheer", "sad"],
          "sheet5-v1.png": ["swing", "swingR"]}  # corrected follow-through finish (replaces the swings of sheets 1 and 4)
SCALE = 0.72  # sheets are about 1750 px wide; figures come out about 400 px tall

spec = importlib.util.spec_from_file_location("card_art", ROOT / "scripts" / "prepare-card-art.py")
card_art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(card_art)


def team_mask(rgba):
    """Saturated red areas that are clothing: big red shapes, not the small mouth inside the face."""
    r, g, b, a = [rgba[..., i].astype("float32") for i in range(4)]
    red = (a > 128) & (r > 150) & (g < r * 0.42) & (b < r * 0.42)
    loose = (a > 40) & (r > 110) & (r > g * 1.6) & (r > b * 1.6) & (g < 130)
    skin = (a > 128) & (r > 200) & (g > 150) & (g < 235) & (b > 90) & (b < 200)
    labels, count = ndimage.label(red)
    keep = np.zeros_like(red)
    figure = (a > 128).sum()
    for index in range(1, count + 1):
        part = labels == index
        if part.sum() < figure * 0.0006:
            continue
        ring = ndimage.binary_dilation(part, iterations=14) & ~part
        mouth = part.sum() < figure * 0.02 and (ring & skin).sum() / max(1, ring.sum()) > 0.4
        if not mouth:
            keep |= part
    keep = ndimage.binary_dilation(keep, iterations=3) & (loose | keep)  # soft edges of the red shapes
    return ndimage.binary_closing(keep, iterations=1)


def main(folder):
    folder = Path(folder)
    OUT.mkdir(parents=True, exist_ok=True)
    record = {"generated": "scripts/prepare-baseball-players.py", "source": "generated-images/baseball-characters-20261128", "poses": {}}
    for sheet, names in SHEETS.items():
        picture = card_art.cut_out(Image.open(folder / sheet))
        alpha = np.asarray(picture.getchannel("A")) > 40
        labels, count = ndimage.label(ndimage.binary_closing(alpha, iterations=3))
        sizes = ndimage.sum(np.ones_like(labels), labels, range(1, count + 1))
        biggest = sorted(np.argsort(sizes)[::-1][: len(names)] + 1, key=lambda i: ndimage.center_of_mass(labels == i)[1])
        for name, index in zip(names, biggest):
            ys, xs = np.where(labels == index)
            box = (max(0, xs.min() - 4), max(0, ys.min() - 4), min(picture.width, xs.max() + 5), min(picture.height, ys.max() + 5))
            figure = picture.crop(box)
            only = Image.fromarray(((labels == index)[box[1]:box[3], box[0]:box[2]] * 255).astype("uint8")).resize(figure.size)
            data = np.asarray(figure).copy()
            data[..., 3] = np.minimum(data[..., 3], np.asarray(only))  # drop bits of neighbouring figures
            mask = team_mask(data)
            size = (round(figure.width * SCALE), round(figure.height * SCALE))
            Image.fromarray(data, "RGBA").resize(size, Image.LANCZOS).save(OUT / f"{name}.png", optimize=True)
            Image.fromarray((mask * 255).astype("uint8")).resize(size, Image.LANCZOS).save(OUT / f"{name}-mask.png", optimize=True)
            record["poses"][name] = {"w": size[0], "h": size[1], "sha256": hashlib.sha256((OUT / f"{name}.png").read_bytes()).hexdigest(),
                                     "maskSha256": hashlib.sha256((OUT / f"{name}-mask.png").read_bytes()).hexdigest()}
            print(name, size, (OUT / f"{name}.png").stat().st_size, (OUT / f"{name}-mask.png").stat().st_size)
    (OUT / "manifest.json").write_text(json.dumps(record, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ROOT / "generated-images" / "baseball-characters-20261128")
