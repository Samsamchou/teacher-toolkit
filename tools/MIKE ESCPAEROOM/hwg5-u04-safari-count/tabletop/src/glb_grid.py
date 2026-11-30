"""Orthographic view of a GLB with a coordinate grid: python glb_grid.py out.png model.glb <side|front(-x)|back(+x)> h0 h1 y0 y1"""
import sys; sys.path.insert(0, __file__.rsplit('glb_grid', 1)[0] or '.')
from glb_views import *
from PIL import ImageDraw
out, m, kind = sys.argv[1:4]; x0, x1, y0, y1 = map(float, sys.argv[4:8])
P, UV, I, tex = load(m); T = np.asarray(tex).astype(float)
h, d = {'side': (P[:, 0], P[:, 2]), 'front': (P[:, 2], -P[:, 0]), 'back': (-P[:, 2], P[:, 0]), 'top': (P[:, 0], P[:, 1])}[kind]
v = P[:, 1] if kind != 'top' else -P[:, 2]
n = 900; XY = np.stack([(h - x0) / (x1 - x0) * n, (y1 - v) / (y1 - y0) * n], 1); Z = np.full((n, n), -1e9); C = np.full((n, n, 3), 225.)
for k, ys, xs, B in raster(XY, I, n):
    z = B @ d[I[k]]; w = z > Z[ys, xs]
    if not w.any(): continue
    ys, xs, B, z = ys[w], xs[w], B[w], z[w]; Z[ys, xs] = z; uv = B @ UV[I[k]]; C[ys, xs] = bil(T, uv[:, 0] * (T.shape[1] - 1), uv[:, 1] * (T.shape[0] - 1))
im = Image.fromarray(C.astype(np.uint8)); D = ImageDraw.Draw(im)
for q in np.arange(math.ceil(x0 / .05) * .05, x1, .05): X = (q - x0) / (x1 - x0) * n; D.line([(X, 0), (X, n)], fill=(255, 0, 0)); D.text((X + 2, 2), '%.2f' % q, fill=(0, 0, 0))
for q in np.arange(math.ceil(y0 / .05) * .05, y1, .05): Y = (y1 - q) / (y1 - y0) * n; D.line([(0, Y), (n, Y)], fill=(0, 0, 255)); D.text((2, Y + 2), '%.2f' % q, fill=(0, 0, 0))
im.save(out)
