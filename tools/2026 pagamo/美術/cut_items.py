# 去白底：從邊緣往內填，再處理提把、圍巾等中間的洞；輸出 320×320 透明 webp
import sys, numpy as np
from pathlib import Path
from PIL import Image, ImageFilter
from scipy import ndimage as nd
raw, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
HOLES = {"bittermelon", "guava", "honey", "bucket", "scarf", "pack-medium", "monkeycard", "blessing", "sluice", "petals", "rice", "chest-closed", "chest-open", "pack-large"}
names = sorted({f.stem.replace("_v2", "") for f in raw.glob("*.png")})
for n in names:
    f = raw / f"{n}_v2.png"
    im = Image.open(f if f.exists() else raw / f"{n}.png").convert("RGB"); a = np.asarray(im).astype(int)
    white = a.min(2) >= 236
    lab, k = nd.label(white)
    edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    bg = np.isin(lab, list(edge))
    info = []
    if n in HOLES:
        area = nd.sum(white, lab, range(1, k + 1)); pure = nd.mean(a.min(2), lab, range(1, k + 1))
        for i in range(k):
            if i + 1 not in edge and area[i] > 250 and pure[i] > 251.5: bg |= lab == i + 1; info.append((int(area[i]), round(float(pure[i]), 1)))
    # 去掉主體以外的小雜點（保留水花等較大的塊）
    fl, m = nd.label(~bg); sz = nd.sum(~bg, fl, range(1, m + 1))
    keep = np.isin(fl, [i + 1 for i in range(m) if sz[i] > 60])
    al = Image.fromarray((nd.binary_erosion(keep, iterations=1) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.8))
    rgba = im.convert("RGBA"); rgba.putalpha(al)
    box = al.point(lambda v: 255 if v > 20 else 0).getbbox(); c = rgba.crop(box)
    s = 304 / max(c.size); c = c.resize((round(c.width * s), round(c.height * s)), Image.LANCZOS)
    o = Image.new("RGBA", (320, 320), (0, 0, 0, 0)); o.paste(c, ((320 - c.width) // 2, (320 - c.height) // 2))
    o.save(out / f"{n}.webp", quality=90, method=6); print(n, (out / f"{n}.webp").stat().st_size // 1024, "KB", info)
W = 260; s = Image.new("RGB", (8 * W, 3 * W), (40, 70, 110))
for k, n in enumerate(names): o = Image.open(out / f"{n}.webp").resize((W - 10, W - 10)); s.paste(o, (k % 8 * W + 5, k // 8 * W + 5), o)
s.save(raw.parent / "sheet_cut.png")
