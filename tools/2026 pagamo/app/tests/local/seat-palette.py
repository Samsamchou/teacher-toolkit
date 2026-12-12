# 30 座號色最佳化：避開草地綠、水的藍綠、淺藍；色盲模擬（Machado 2009 全強度）下也盡量拉開；字卡對比 >= 4.5
# 用法：先把起點座標存成 JSON（[[座號,q,r],...]，從 functions/shared/world.js 的 SPAWNS 匯出），再 python seat-palette.py spawns.json > palette.json
# 需要 numpy、scikit-image。結果貼到 site/src/map/colors.js 的 SEAT。
import json, sys, itertools, random
import numpy as np
from skimage.color import rgb2lab, deltaE_ciede2000

random.seed(7); np.random.seed(7)
PROT = np.array([[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]])
DEUT = np.array([[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]])
TRIT = np.array([[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]])

def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def unlin(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def sim(rgb, M): return unlin(lin(rgb) @ M.T)
def lab(rgb): return rgb2lab(rgb.reshape(-1, 1, 3)).reshape(-1, 3)
def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
def lum(rgb): l = lin(rgb); return l @ np.array([0.2126, 0.7152, 0.0722])
DARK = lum(hexrgb("#2b1d0e"))
def contrast(rgb):
    L = lum(rgb); return np.maximum(1.05 / (L + 0.05), (L + 0.05) / (DARK + 0.05))

TERRAIN = ["#b4d06c", "#9fc45a", "#bdbb6c", "#aeb061", "#8bb554", "#79a74c", "#9dbf5d", "#86ac50", "#c9cf7c", "#b9c873", "#b2cb70",
           "#a2c062", "#b9ab87", "#dcc79c", "#b5a584", "#cdb78d", "#a3946f", "#7fb3a8", "#a9d0b8", "#3f9fc4", "#7fd0de", "#d8ccb0", "#cf8062"]
WATER = ["#3f9fc4", "#7fd0de", "#7fb3a8", "#a9d0b8"]

g = np.linspace(0, 1, 18)
cand = np.array(list(itertools.product(g, g, g)))
L = lab(cand); C = np.hypot(L[:, 1], L[:, 2]); H = (np.degrees(np.arctan2(L[:, 2], L[:, 1])) + 360) % 360
ok = (C >= 28) & (L[:, 0] >= 30) & (L[:, 0] <= 86) & ~((H > 95) & (H < 255)) & ~((H >= 255) & (H < 290) & (L[:, 0] > 50)) & (contrast(cand) >= 4.6)
ter = lab(np.array([hexrgb(t) for t in TERRAIN])); wat = lab(np.array([hexrgb(t) for t in WATER]))
for t in ter: ok &= deltaE_ciede2000(L, np.repeat(t[None], len(L), 0)) >= 14
for t in wat: ok &= deltaE_ciede2000(L, np.repeat(t[None], len(L), 0)) >= 22
cand = cand[ok]; print("candidates", len(cand), file=sys.stderr)
GR = hexrgb('#b4d06c'); views = [lab(cand), lab(sim(cand, DEUT)), lab(sim(cand, PROT)), lab(unlin(lin(cand) * 0.5 + lin(GR) * 0.5))]
N = len(cand)

def dmat(V):
    out = np.zeros((N, N), dtype=np.float32)
    for i in range(N): out[i] = deltaE_ciede2000(np.repeat(V[i][None], N, 0), V)
    return out
D = np.minimum.reduce([dmat(V) * w for V, w in zip(views, [0.8, 1, 1, 1.3])])  # 一般視覺要求更遠一點：除以 0.8
np.fill_diagonal(D, 0)
EYE = np.eye(30) * 1e9

def score(sel): s = D[np.ix_(sel, sel)] + EYE; return s.min()
best = None
for trial in range(40):
    sel = [random.randrange(N)]
    while len(sel) < 30:
        sel.append(int(np.argmax(D[sel].min(0) * (1 + 0.01 * np.random.rand(N)))))
    cur = score(sel)
    for _ in range(4000):
        i = random.randrange(30); j = random.randrange(N)
        if j in sel: continue
        t = sel.copy(); t[i] = j; s = score(t)
        if s >= cur: sel, cur = t, s
    if best is None or cur > best[0]: best = (cur, sel)
    print(trial, round(float(cur), 2), file=sys.stderr)
cur, sel = best
cols = cand[sel]

# 指派座號：地圖上起點靠近的座號，顏色差最大
sp = json.load(open(sys.argv[1]))
pos = {s: (q, r) for s, q, r in sp}
def hd(a, b): return (abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[0] + a[1] - b[0] - b[1])) / 2
pairs = [(a - 1, b - 1, hd(pos[a], pos[b])) for a in pos for b in pos if a < b and hd(pos[a], pos[b]) <= 12]
Dc = D[np.ix_(sel, sel)]
def acost(p): return min(Dc[p[a], p[b]] * (0.5 + d / 24) for a, b, d in pairs)
perm = list(range(30)); random.shuffle(perm); c = acost(perm)
for _ in range(60000):
    a, b = random.sample(range(30), 2); perm[a], perm[b] = perm[b], perm[a]; n = acost(perm)
    if n >= c: c = n
    else: perm[a], perm[b] = perm[b], perm[a]
hexes = ["#%02x%02x%02x" % tuple(int(round(v * 255)) for v in cols[perm[s]]) for s in range(30)]
print(json.dumps(hexes))
# 報告
rgb = np.array([hexrgb(h) for h in hexes])
for name, M in [("normal", None), ("deut", DEUT), ("prot", PROT), ("trit", TRIT)]:
    V = lab(rgb if M is None else sim(rgb, M)); best = []
    for i in range(30):
        for j in range(i + 1, 30): best.append((float(deltaE_ciede2000(V[i], V[j])), i + 1, j + 1))
    best.sort(); print(name, [(round(d, 1), a, b) for d, a, b in best[:4]], file=sys.stderr)
print("min contrast", round(float(contrast(rgb).min()), 2), file=sys.stderr)
