"""prep_terrain.py — dem.npy（20 m）→ 40 m 高度＋河床遮罩＋地點座標 → art/3d/terrain/terrain.npz（給 terrain.py 用）
用法：python -I src/prep_terrain.py <dem 資料夾>
河道：先填窪地（priority flood），再算 D8 流量累積，最大流量的路徑＝濁水溪主流；主流附近、高度只比主流高 8 m 內＝河床。
"""
import heapq
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

D = Path(sys.argv[1]); ROOT = Path(__file__).resolve().parents[1]; OUT = ROOT / "art" / "3d" / "terrain"; OUT.mkdir(parents=True, exist_ok=True)
meta = json.loads((D / "dem_meta.json").read_text(encoding="utf-8")); dem20 = np.load(D / "dem.npy")
dem = dem20.reshape(dem20.shape[0] // 2, 2, dem20.shape[1] // 2, 2).mean((1, 3)).astype(np.float32); RES = 40
NY, NX = dem.shape

# ---------- 填窪地 ----------
filled = dem.copy(); done = np.zeros_like(dem, bool); pq = []
for y in range(NY):
    for x in (0, NX - 1): heapq.heappush(pq, (float(dem[y, x]), y, x)); done[y, x] = True
for x in range(NX):
    for y in (0, NY - 1):
        if not done[y, x]: heapq.heappush(pq, (float(dem[y, x]), y, x)); done[y, x] = True
NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
while pq:
    z, y, x = heapq.heappop(pq)
    for dy, dx in NB:
        yy, xx = y + dy, x + dx
        if 0 <= yy < NY and 0 <= xx < NX and not done[yy, xx]:
            done[yy, xx] = True; filled[yy, xx] = max(filled[yy, xx], z + 1e-3); heapq.heappush(pq, (float(filled[yy, xx]), yy, xx))
# ---------- D8 ----------
pad = np.pad(filled, 1, constant_values=np.inf); best = np.full(dem.shape, np.inf); rcv = np.full(dem.shape, -1, np.int64)
idx = np.arange(NY * NX).reshape(NY, NX)
for k, (dy, dx) in enumerate(NB):
    nb = pad[1 + dy:1 + dy + NY, 1 + dx:1 + dx + NX]; drop = (filled - nb) / math.hypot(dy, dx)
    better = (drop > 0) & (-drop < best)
    yy, xx = np.indices(dem.shape); tgt = (yy + dy).clip(0, NY - 1) * NX + (xx + dx).clip(0, NX - 1)
    best = np.where(better, -drop, best); rcv = np.where(better, tgt, rcv)
order = np.argsort(-filled, axis=None); acc = np.ones(NY * NX); r = rcv.ravel()
for i in order:
    j = r[i]
    if j >= 0: acc[j] += acc[i]
acc = acc.reshape(NY, NX)
main = acc > acc.max() * 0.25                                   # 主流
lab_, n_ = ndimage.label(main, structure=np.ones((3, 3)))     # 只留最大的一條（濁水溪），北邊別的溪不要
main = lab_ == (1 + int(np.argmax(ndimage.sum(main, lab_, range(1, n_ + 1)))))
chan_z = np.where(main, filled, np.nan)
near = ndimage.distance_transform_edt(~main) * RES
# 每格對應最近主流格的高度
_, (iy, ix) = ndimage.distance_transform_edt(~main, return_indices=True)
bed = (near < 1400) & (dem < filled[iy, ix] + 8)
bed = ndimage.binary_opening(bed, iterations=2); bed = ndimage.binary_closing(bed, iterations=3)
lab, n = ndimage.label(bed); keep = np.isin(lab, [i for i in range(1, n + 1) if (main & (lab == i)).any()]); bed &= keep
print("主流格數", int(main.sum()), "河床格數", int(bed.sum()), f"河床比例 {bed.mean() * 100:.1f}%")

# ---------- 地點：經緯度 → TWD97 → 格子座標 ----------
A, F = 6378137.0, 1 / 298.257222101; E2 = F * (2 - F); K0, LON0, FE = 0.9999, math.radians(121), 250000.0


def tm_forward(lat, lon):
    phi, lam = math.radians(lat), math.radians(lon); ep2 = E2 / (1 - E2)
    N = A / math.sqrt(1 - E2 * math.sin(phi) ** 2); T = math.tan(phi) ** 2; C = ep2 * math.cos(phi) ** 2; Aa = (lam - LON0) * math.cos(phi)
    M = A * ((1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256) * phi - (3 * E2 / 8 + 3 * E2 ** 2 / 32 + 45 * E2 ** 3 / 1024) * math.sin(2 * phi)
             + (15 * E2 ** 2 / 256 + 45 * E2 ** 3 / 1024) * math.sin(4 * phi) - (35 * E2 ** 3 / 3072) * math.sin(6 * phi))
    x = FE + K0 * N * (Aa + (1 - T + C) * Aa ** 3 / 6 + (5 - 18 * T + T ** 2 + 72 * C - 58 * ep2) * Aa ** 5 / 120)
    y = K0 * (M + N * math.tan(phi) * (Aa ** 2 / 2 + (5 - T + 9 * C + 4 * C ** 2) * Aa ** 4 / 24 + (61 - 58 * T + T ** 2 + 600 * C - 330 * ep2) * Aa ** 6 / 720))
    return x, y


POI = {  # OSM Nominatim 2026-12-20（龍仔頭山為示意位置：鄉公所說「取水口北面」，沒有官方範圍圖）
    "二水車站": (23.81329, 120.61839), "光化村": (23.81370, 120.61684), "源泉車站": (23.79844, 120.64202),
    "林先生廟": (23.79927, 120.64521), "八堡圳a": (23.80046, 120.65047), "八堡圳b": (23.80076, 120.65916), "八堡圳c": (23.81317, 120.67370),
    "龍仔頭山（示意）": (23.8240, 120.6720), "集集攔河堰": (23.81819, 120.76336),
}
pois = {}
for k, (la, lo) in POI.items():
    x, y = tm_forward(la, lo); gx = (x - meta["x0"]) / RES; gy = (meta["y1"] - y) / RES
    pois[k] = [round(gx, 2), round(gy, 2), float(dem[int(np.clip(gy, 0, NY - 1)), int(np.clip(gx, 0, NX - 1))])]
    print(k, f"TWD97 {x:.0f},{y:.0f} → 格 {gx:.0f},{gy:.0f} 高 {pois[k][2]:.0f} m")
bedsoft = ndimage.gaussian_filter(bed.astype(np.float32), 1.6)                       # 12/20：河床邊緣不要鋸齒
wsoft = ndimage.gaussian_filter(ndimage.binary_dilation(main, iterations=1).astype(np.float32), 0.9)
np.savez_compressed(OUT / "terrain.npz", dem=dem, bed=bed, main=main, acc=acc.astype(np.float32), bedsoft=bedsoft, wsoft=wsoft)
(OUT / "terrain_meta.json").write_text(json.dumps(dict(res=RES, nx=NX, ny=NY, pois=pois, sources=meta["sources"]), ensure_ascii=False, indent=1), encoding="utf-8")
# 預覽
gy_, gx_ = np.gradient(dem, RES); shade = np.clip(0.6 + (-gx_ * .7 + gy_ * .7) * 4, 0, 1)
rgb = np.stack([0.45 * shade, 0.62 * shade, 0.35 * shade], -1); rgb[bed] = [0.72, 0.70, 0.66]; rgb[main] = [0.2, 0.45, 0.95]
im = Image.fromarray((rgb * 255).astype(np.uint8)).resize((NX * 2, NY * 2))
from PIL import ImageDraw, ImageFont  # noqa: E402
d = ImageDraw.Draw(im); f = ImageFont.truetype("C:/Windows/Fonts/msjh.ttc", 18)
for k, (gx, gy, _) in pois.items():
    d.ellipse((gx * 2 - 5, gy * 2 - 5, gx * 2 + 5, gy * 2 + 5), fill="red"); d.text((gx * 2 + 7, gy * 2 - 10), k, fill="white", font=f, stroke_width=2, stroke_fill="black")
im.save(OUT / "terrain_preview.png"); print("ok", NX, NY)
