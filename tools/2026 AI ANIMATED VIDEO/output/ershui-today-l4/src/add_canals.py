"""add_canals.py — 把 OSM（Nominatim 2026-12-20 抓的）北岸聯絡渠道、八堡圳、八堡一圳、八堡二圳線段轉成格子座標，寫進 terrain_meta.json 的 canals。
資料 © OpenStreetMap contributors（ODbL）。只收 waterway=canal/ditch 的 LineString。
"""
import json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
ROOT = Path(__file__).resolve().parents[1]; T = ROOT / "art" / "3d" / "terrain"
meta = json.loads((T / "terrain_meta.json").read_text(encoding="utf-8")); src = json.loads((T / "canal_osm_nominatim_20261220.json").read_text(encoding="utf-8"))
A, F = 6378137.0, 1 / 298.257222101; E2 = F * (2 - F); K0, LON0, FE = 0.9999, math.radians(121), 250000.0
def tm(lat, lon):
    phi, lam = math.radians(lat), math.radians(lon); ep2 = E2 / (1 - E2)
    N = A / math.sqrt(1 - E2 * math.sin(phi) ** 2); Tt = math.tan(phi) ** 2; C = ep2 * math.cos(phi) ** 2; Aa = (lam - LON0) * math.cos(phi)
    M = A * ((1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256) * phi - (3 * E2 / 8 + 3 * E2 ** 2 / 32 + 45 * E2 ** 3 / 1024) * math.sin(2 * phi) + (15 * E2 ** 2 / 256 + 45 * E2 ** 3 / 1024) * math.sin(4 * phi) - (35 * E2 ** 3 / 3072) * math.sin(6 * phi))
    x = FE + K0 * N * (Aa + (1 - Tt + C) * Aa ** 3 / 6 + (5 - 18 * Tt + Tt ** 2 + 72 * C - 58 * ep2) * Aa ** 5 / 120)
    y = K0 * (M + N * math.tan(phi) * (Aa ** 2 / 2 + (5 - Tt + 9 * C + 4 * C ** 2) * Aa ** 4 / 24 + (61 - 58 * Tt + Tt ** 2 + 600 * C - 330 * ep2) * Aa ** 6 / 720))
    return x, y
X0, Y1, RES = 205000, 2647000, meta["res"]
GROUP = {"北岸聯絡渠道": "北岸聯絡渠道", "八堡圳": "八堡圳", "八堡一圳": "八堡一圳", "八堡二圳": "八堡二圳"}
canals = {g: [] for g in GROUP.values()}; seen = set()
for q, items in src.items():
    for it in items:
        name = it["display_name"].split(",")[0].strip()
        if name not in GROUP or it.get("type") not in ("canal", "ditch") or it["geojson"]["type"] != "LineString": continue
        if (it["osm_type"], it["osm_id"]) in seen: continue
        seen.add((it["osm_type"], it["osm_id"]))
        pts = []
        for lon, lat in it["geojson"]["coordinates"]:
            x, y = tm(lat, lon); pts.append([round((x - X0) / RES, 2), round((Y1 - y) / RES, 2)])
        if any(0 <= p[0] < meta["nx"] and 0 <= p[1] < meta["ny"] for p in pts): canals[GROUP[name]].append(pts)
for g, v in canals.items(): print(g, len(v), "段")
meta["canals"] = canals; meta["canal_source"] = "© OpenStreetMap contributors（ODbL），Nominatim 2026-12-20"
(T / "terrain_meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
im = Image.open(T / "terrain_preview.png").convert("RGB"); d = ImageDraw.Draw(im)
COL = {"北岸聯絡渠道": (255, 80, 200), "八堡圳": (255, 230, 0), "八堡一圳": (0, 255, 255), "八堡二圳": (255, 140, 0)}
for g, segs in canals.items():
    for s in segs: d.line([(p[0] * 2, p[1] * 2) for p in s], fill=COL[g], width=4)
im.save(T / "terrain_preview_canals.png"); print("ok")
