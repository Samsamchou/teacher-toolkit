"""Leg clearance over one gait cycle (48 steps): front lower leg vs hind lower leg (same side, crossed), and lower legs vs
the torso. usage: leg_clash.py <model> [splayH] [splayF]  (overrides MODELS[model]["splay"] for a search)"""
import sys, json, io, contextlib
model = sys.argv[1]; over = sys.argv[2:]
sys.path.insert(0, r"G:/我的雲端硬碟/teacher-toolkit/tools/MIKE ESCPAEROOM/hwg5-u04-safari-count/count-guess-films/src")
import run_gait as G
if over: G.MODELS[model]["splay"] = {"H": float(over[0]), "F": float(over[1]) if len(over) > 1 else 0.0}
sys.argv = ["x", model]
import numpy as np
with contextlib.redirect_stdout(io.StringIO()):
    import gait_preview as P
from scipy.spatial import cKDTree
M = P.M; dom = P.J[np.arange(len(P.J)), P.Wt.argmax(1)]; node_of = {k: i for k, i in enumerate(P.jt)}
kids = {}
for c, p in P.par.items(): kids.setdefault(p, []).append(c)
def sub(n):
    out = {n}; st = [n]
    while st:
        x = st.pop()
        for c in kids.get(x, []): out.add(c); st.append(c)
    return out
lab = np.full(len(P.J), "", object); legall = set()
for leg, bs in M["legs"].items():
    s = sub(P.ids[bs[min(2, len(bs) - 1)]]); legall |= sub(P.ids[bs[0]])
    ks = [k for k, n in node_of.items() if n in s]
    frac = sum((P.J[:, c][:, None] == np.array(ks)[None, :]).any(1) * P.Wt[:, c] for c in range(4))
    lab[frac >= 0.8] = leg                                           # >= 80 % of the weight on this lower leg
torso = np.array([node_of[k] not in legall for k in dom]) & (P.Wt.sum(1) >= 0.5)
lab[P.Wt.sum(1) < 0.5] = ""
V0, _ = P.body(0.0); L = V0[:, 0].max() - V0[:, 0].min()
H0 = V0[:, 1].min() + 0.40 * (V0[:, 1].max() - V0[:, 1].min()); lab[V0[:, 1] > H0] = ""
torso &= V0[:, 1] > V0[:, 1].min() + 0.30 * (V0[:, 1].max() - V0[:, 1].min())        # belly / chest, not the paws
res = {}; T = 0.008
pairs = (("FL", "HL"), ("FR", "HR"), ("FL", "HR"), ("FR", "HL"), ("FL", "FR"), ("HL", "HR"))
worst = {a + "-" + b: [9, None, 0] for a, b in pairs}; body = [9, None, 0]
for c in np.linspace(0, 1, 48, endpoint=False):
    V, _ = P.body(c); tt = cKDTree(V[torso])
    for a, b in pairs:
        A = V[lab == a]; B = V[lab == b]; d = cKDTree(B).query(A)[0].min() / L; w = worst[a + "-" + b]
        if d < w[0]: w[0], w[1] = d, round(c, 3)
        if d < T: w[2] += 1
    d = tt.query(V[lab != ""])[0].min() / L
    if d < body[0]: body[0], body[1] = d, round(c, 3)
    if d < T * 0.5: body[2] += 1
out = {k: "min %.2f%% @%s hit %d" % (v[0] * 100, v[1], v[2]) for k, v in worst.items()}
out["legs-torso"] = "min %.2f%% @%s hit %d" % (body[0] * 100, body[1], body[2])
print(model, json.dumps(M.get("splay", {})), json.dumps(out))
