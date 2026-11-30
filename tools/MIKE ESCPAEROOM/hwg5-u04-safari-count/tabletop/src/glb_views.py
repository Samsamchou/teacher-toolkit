"""Look at static / rest-pose GLB models on the PC: python glb_views.py out.jpg model.glb[:yaw] ...   (3 views each: front-left, side, front-right)"""
import sys, math; import numpy as np
from pathlib import Path
from PIL import Image
K = Path(__file__).resolve().parents[2] / 'kenya-film' / 'face_proj.py'
SRC = K.read_text(encoding='utf8').rsplit('main()', 1)[0].replace('Path(__file__)', 'K'); exec(SRC)
S = 420
def view(P, UV, I, T, yaw, pitch=12):
    a = math.radians(yaw); b = math.radians(pitch)
    X = P[:, 0] * math.cos(a) + P[:, 2] * math.sin(a); Zz = -P[:, 0] * math.sin(a) + P[:, 2] * math.cos(a); Y = P[:, 1] * math.cos(b) - Zz * math.sin(b); Zz = P[:, 1] * math.sin(b) + Zz * math.cos(b)
    r = max(np.ptp(X), np.ptp(Y)) * 0.54; XY = np.stack([(X - (X.max() + X.min()) / 2) / r * S / 2 + S / 2, S / 2 - (Y - (Y.max() + Y.min()) / 2) / r * S / 2], 1)
    Z = np.full((S, S), -1e9); C = np.full((S, S, 3), 225.0)
    for k, ys, xs, B in raster(XY, I, S):
        z = B @ Zz[I[k]]; w = z > Z[ys, xs]
        if not w.any(): continue
        ys, xs, B, z = ys[w], xs[w], B[w], z[w]; Z[ys, xs] = z; uv = B @ UV[I[k]]; C[ys, xs] = bil(T, uv[:, 0] * (T.shape[1] - 1), uv[:, 1] * (T.shape[0] - 1))
    return Image.fromarray(C.clip(0, 255).astype(np.uint8))
if __name__ == '__main__':
    out, ms = sys.argv[1], sys.argv[2:]; yaws = (0, 45, 90, 270, 315)
    W = Image.new('RGB', (S * len(yaws), S * len(ms)))
    for r, m in enumerate(ms):
        P, UV, I, tex = load(m); T = np.asarray(tex).astype(float); print(Path(m).stem, len(I))
        for c, y in enumerate(yaws): W.paste(view(P, UV, I, T, y), (c * S, r * S))
    W.save(out)
