"""prep_dem.py — 把內政部 20 m DEM（彰化縣分幅，TWD97 TM2）＋Copernicus GLO-30（經緯度）拼成二水一帶的高度圖。
用法：python -I src/prep_dem.py <內政部 zip> <GLO-30 tif> <輸出資料夾>
輸出：dem.npy（公尺，float32，第 0 列＝北邊）、dem_meta.json、dem_preview.png（陰影圖＋來源分布，給人看）
範圍：TWD97 x 205000–231000、y 2625000–2647000（約 26 × 22 km：八卦台地南緣、二水、濁水溪、往東到集集攔河堰）
"""
import json
import math
import sys
import zipfile
from pathlib import Path

import numpy as np
import tifffile
from PIL import Image

ZIP, TIF, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]); OUT.mkdir(parents=True, exist_ok=True)
X0, X1, Y0, Y1, RES = 205000, 231000, 2625000, 2647000, 20
NX, NY = (X1 - X0) // RES, (Y1 - Y0) // RES
dem = np.full((NY, NX), np.nan, np.float32)      # 列 0 = 北（Y1）
src = np.zeros((NY, NX), np.uint8)

# ---------- 1. 內政部 XYZ 分幅 ----------
z = zipfile.ZipFile(ZIP); used = 0
for h in [n for n in z.namelist() if n.endswith(".hdr")]:
    L = z.read(h).decode("latin-1").splitlines()
    try: bx0, by0, bx1, by1 = (float(L[i]) for i in range(11, 15))
    except Exception: continue
    if bx1 < X0 or bx0 > X1 or by1 < Y0 or by0 > Y1: continue
    a = np.loadtxt(z.open(h[:-4] + ".grd"), dtype=np.float64)
    if a.ndim != 2 or a.shape[1] != 3: continue
    a = a[a[:, 2] > -900]
    ix = np.round((a[:, 0] - X0) / RES).astype(int); iy = np.round((Y1 - a[:, 1]) / RES).astype(int)
    ok = (ix >= 0) & (ix < NX) & (iy >= 0) & (iy < NY)
    dem[iy[ok], ix[ok]] = a[ok, 2]; src[iy[ok], ix[ok]] = 1; used += 1
print("內政部分幅用到", used, "幅；覆蓋", f"{np.isfinite(dem).mean() * 100:.1f}%")

# ---------- 2. GLO-30 補空白（TWD97 → 經緯度：GRS80 橫麥卡托反算） ----------
A, F = 6378137.0, 1 / 298.257222101; E2 = F * (2 - F); K0, LON0, FE = 0.9999, math.radians(121), 250000.0


def tm_inverse(x, y):
    e1 = (1 - np.sqrt(1 - E2)) / (1 + np.sqrt(1 - E2)); ep2 = E2 / (1 - E2)
    M = y / K0; mu = M / (A * (1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256))
    p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * np.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * np.sin(4 * mu) \
        + (151 * e1 ** 3 / 96) * np.sin(6 * mu) + (1097 * e1 ** 4 / 512) * np.sin(8 * mu)
    C1 = ep2 * np.cos(p1) ** 2; T1 = np.tan(p1) ** 2; N1 = A / np.sqrt(1 - E2 * np.sin(p1) ** 2)
    R1 = A * (1 - E2) / (1 - E2 * np.sin(p1) ** 2) ** 1.5; D = (x - FE) / (N1 * K0)
    lat = p1 - (N1 * np.tan(p1) / R1) * (D ** 2 / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 ** 2 - 9 * ep2) * D ** 4 / 24
                                          + (61 + 90 * T1 + 298 * C1 + 45 * T1 ** 2 - 252 * ep2 - 3 * C1 ** 2) * D ** 6 / 720)
    lon = LON0 + (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 ** 2 + 8 * ep2 + 24 * T1 ** 2) * D ** 5 / 120) / np.cos(p1)
    return np.degrees(lat), np.degrees(lon)


g = tifffile.imread(TIF).astype(np.float32)      # 3600×3600，列 0 = 北緯 24°
xs = X0 + (np.arange(NX) + .5) * RES; ys = Y1 - (np.arange(NY) + .5) * RES
XX, YY = np.meshgrid(xs, ys); lat, lon = tm_inverse(XX, YY)
r = (24 - lat) * 3600 - .5; c = (lon - 120) * 3600 - .5
r0, c0 = np.floor(r).astype(int), np.floor(c).astype(int); fr, fc = r - r0, c - c0
r0 = r0.clip(0, 3598); c0 = c0.clip(0, 3598)
gv = (g[r0, c0] * (1 - fr) * (1 - fc) + g[r0 + 1, c0] * fr * (1 - fc) + g[r0, c0 + 1] * (1 - fr) * fc + g[r0 + 1, c0 + 1] * fr * fc)
# 兩份資料在重疊區的平均差（GLO-30 是地表模型，含樹和房子）→ 補的時候扣掉
both = np.isfinite(dem); off = float(np.median(gv[both] - dem[both])) if both.any() else 0.0
miss = ~both; dem[miss] = gv[miss] - off; src[miss] = 2
# 接縫：內政部邊緣 6 格內和 GLO 混合，避免台階
from scipy import ndimage  # noqa: E402
dist = ndimage.distance_transform_edt(both).astype(np.float32); wgt = np.clip(dist / 6, 0, 1)
dem = np.where(both, dem * wgt + (gv - off) * (1 - wgt), dem)
dem = ndimage.gaussian_filter(dem, 0.8)
print(f"GLO-30 補 {miss.mean() * 100:.1f}%（扣掉平均差 {off:.1f} m）；高度 {np.nanmin(dem):.0f}–{np.nanmax(dem):.0f} m")

np.save(OUT / "dem.npy", dem.astype(np.float32))
meta = dict(x0=X0, x1=X1, y0=Y0, y1=Y1, res=RES, nx=NX, ny=NY, zmin=float(dem.min()), zmax=float(dem.max()), glo_offset=off,
            sources=["內政部 20 公尺網格數值地形模型（政府資料開放授權第1版）", "Copernicus GLO-30 DEM © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA"])
(OUT / "dem_meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
# 預覽：陰影＋高度上色，GLO 補的地方偏紫
gy, gx = np.gradient(dem, RES); shade = np.clip(0.6 + (-gx * .7 + gy * .7) * 4, 0, 1)
t = np.clip((dem - dem.min()) / (dem.max() - dem.min() + 1e-6), 0, 1) ** .5
rgb = np.stack([0.35 + 0.5 * t, 0.55 + 0.3 * t, 0.30 + 0.2 * t], -1) * shade[..., None]
rgb[src == 2] = rgb[src == 2] * [1.0, .85, 1.15]
Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(OUT / "dem_preview.png")
print("ok", NX, NY)
