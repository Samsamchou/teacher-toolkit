# Power-card pictures for the 3D games: flat magenta background -> transparent PNG, trimmed and resized to 512 px.
# Input: card-<id>.png files generated with Codex CLI (see generated-images/power-cards-20261127/record.json).
# Run: python scripts/prepare-card-art.py <folder with card-*.png> [id ...]
import hashlib
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "cards"
SIZE = 512


def cut_out(image):
    """Same keying as prepare-basketball-hold.py: remove near-pure magenta areas, clean the white border's fringe."""
    rgb = np.asarray(image.convert("RGB")).astype("float32")
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    distance = np.sqrt((255 - r) ** 2 + g ** 2 + (255 - b) ** 2)
    labels, count = ndimage.label(distance < 60)
    sizes = ndimage.sum(np.ones_like(labels), labels, range(1, count + 1))
    background = np.isin(labels, [i + 1 for i, size in enumerate(sizes) if size > 200])
    fringe = ndimage.binary_dilation(background, iterations=2) & ~background
    alpha = np.where(background, 0.0, 1.0)
    alpha = np.where(fringe, np.clip((distance - 70) / 110, 0, 1), alpha)
    g = np.where(fringe, np.maximum(g, np.maximum(r, b) - 12), g)
    result = Image.fromarray(np.dstack([r, g, b, alpha * 255]).astype("uint8"), "RGBA")
    result.putalpha(result.getchannel("A").filter(ImageFilter.GaussianBlur(0.5)))
    return result


def main(folder, ids):
    folder = Path(folder)
    OUT.mkdir(parents=True, exist_ok=True)
    files = [folder / f"card-{i}.png" for i in ids] if ids else sorted(folder.glob("card-*.png"))
    for source in files:
        picture = cut_out(Image.open(source))
        picture = picture.crop(picture.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox())
        scale = SIZE / max(picture.size)
        picture = picture.resize((round(picture.width * scale), round(picture.height * scale)), Image.LANCZOS)
        square = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        square.alpha_composite(picture, ((SIZE - picture.width) // 2, (SIZE - picture.height) // 2))
        target = OUT / source.name.replace("card-", "")
        square.save(target, optimize=True)
        print(target.name, target.stat().st_size, hashlib.sha256(target.read_bytes()).hexdigest())


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
