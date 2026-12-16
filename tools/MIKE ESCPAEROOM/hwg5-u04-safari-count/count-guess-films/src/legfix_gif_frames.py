"""frames for the teacher's check GIF: side view + 3/4 view from above, 32 steps of one cycle; marks same-side leg contact.
usage: gif_frames.py <model> <before|after> <out.npz>"""
import sys, io, contextlib, math
model, mode, out = sys.argv[1:4]
sys.path.insert(0, r"G:/我的雲端硬碟/teacher-toolkit/tools/MIKE ESCPAEROOM/hwg5-u04-safari-count/count-guess-films/src")
import run_gait as G
if mode == "before": G.MODELS[model] = dict(G.MODELS[model], splay={})
sys.argv = ["x", model]
import numpy as np
with contextlib.redirect_stdout(io.StringIO()):
    import gait_preview as P
from scipy.spatial import cKDTree
kids = {}
for c, p in P.par.items(): kids.setdefault(p, []).append(c)
def sub(n):
    o = {n}; st = [n]
    while st:
        x = st.pop()
        for c in kids.get(x, []): o.add(c); st.append(c)
    return o
node_of = {k: i for k, i in enumerate(P.jt)}; lab = np.full(len(P.J), "", object)
for leg, bs in P.M["legs"].items():
    s = sub(P.ids[bs[min(2, len(bs) - 1)]]); ks = [k for k, n in node_of.items() if n in s]
    frac = sum((P.J[:, c][:, None] == np.array(ks)[None, :]).any(1) * P.Wt[:, c] for c in range(4)); lab[frac >= 0.8] = leg
lab[P.Wt.sum(1) < 0.5] = ""
V0, _ = P.body(0.0); L = V0[:, 0].max() - V0[:, 0].min(); lab[V0[:, 1] > V0[:, 1].min() + 0.4 * (V0[:, 1].max() - V0[:, 1].min())] = ""
sc = 300 / L
ya, pa = math.radians(35), math.radians(32)
side, q34, hit = [], [], []
for f in range(32):
    V, _ = P.body(f / 32)
    h = False
    for a, b in (("FL", "HL"), ("FR", "HR")):
        if cKDTree(V[lab == b]).query(V[lab == a])[0].min() / L < 0.008: h = True
    hit.append(h)
    side.append(np.asarray(P.draw(V, S=380, scale=sc)))
    x, y, z = V[:, 0], V[:, 1] - V[:, 1].min(), V[:, 2]
    x1 = x * math.cos(ya) + z * math.sin(ya); z1 = -x * math.sin(ya) + z * math.cos(ya)          # turn
    y2 = y * math.cos(pa) - z1 * math.sin(pa); z2 = y * math.sin(pa) + z1 * math.cos(pa)          # look down
    W = np.stack([x1, y2, z2], 1); q34.append(np.asarray(P.draw(W, S=380, scale=sc, oy=300)))
np.savez_compressed(out, side=np.array(side), q34=np.array(q34), hit=np.array(hit))
print(model, mode, "contact frames", int(sum(hit)), "/ 32")
