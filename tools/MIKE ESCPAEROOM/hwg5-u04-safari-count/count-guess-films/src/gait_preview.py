"""Preview run_gait.py on the PC (no Blender): the skinned, textured model in 8 poses of one running cycle, side view,
plus a looping GIF and the stance sweep -> STRIDE (body travel per cycle while a planted foot stays put).
  python count-guess-films/src/gait_preview.py <model> [out_prefix]      (model = tabletop/models/<model>.glb)
Writes count-guess-films/qa/gait_<model>.png and .gif. ASCII only."""
import io, json, math, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, str(Path(__file__).parent))
import run_gait as G
R = Path(__file__).resolve().parents[2]
CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
MODEL = sys.argv[1]; M = G.MODELS[MODEL]
b = (R / "tabletop/models" / (MODEL + ".glb")).read_bytes(); n = struct.unpack("<I", b[12:16])[0]
j = json.loads(b[20:20 + n]); buf = b[20 + n + 8:]


def acc(i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; t = np.dtype(CT[a["componentType"]]); c = NC[a["type"]]
    off = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    if v.get("byteStride"):
        x = np.lib.stride_tricks.as_strided(np.frombuffer(buf, t, offset=off), (a["count"], c), (v["byteStride"], t.itemsize)).copy()
    else:
        x = np.frombuffer(buf, t, a["count"] * c, off).reshape(-1, c)
    if a.get("normalized") and t.kind == "u": x = x / np.iinfo(t).max
    return x


N = j["nodes"]; par = {c: i for i, x in enumerate(N) for c in x.get("children", [])}


def Lm(i):
    x = N[i]
    if "matrix" in x: return np.array(x["matrix"], float).reshape(4, 4).T     # 12/16 koala export: column-major matrices
    X, Y, Z, W = x.get("rotation", [0, 0, 0, 1])
    q = np.array([[1 - 2 * (Y * Y + Z * Z), 2 * (X * Y - Z * W), 2 * (X * Z + Y * W)],
                  [2 * (X * Y + Z * W), 1 - 2 * (X * X + Z * Z), 2 * (Y * Z - X * W)],
                  [2 * (X * Z - Y * W), 2 * (Y * Z + X * W), 1 - 2 * (X * X + Y * Y)]])
    m = np.eye(4); m[:3, :3] = q * np.array(x.get("scale", [1, 1, 1])); m[:3, 3] = x.get("translation", [0, 0, 0]); return m


def rest(i): return (rest(par[i]) @ Lm(i)) if i in par else Lm(i)


sk = j["skins"][0]; jt = sk["joints"]; ibm = acc(sk["inverseBindMatrices"]).astype(float).reshape(-1, 4, 4).transpose(0, 2, 1)
pr = j["meshes"][0]["primitives"][0]; at_ = pr["attributes"]
P = acc(at_["POSITION"]).astype(float); UV = acc(at_["TEXCOORD_0"]).astype(float)
J = acc(at_["JOINTS_0"]).astype(int); Wt = acc(at_["WEIGHTS_0"]).astype(float); I = acc(pr["indices"]).reshape(-1, 3).astype(int)
mi = j["materials"][pr.get("material", 0)]["pbrMetallicRoughness"]["baseColorTexture"]["index"]; im = j["images"][j["textures"][mi]["source"]]
v_ = j["bufferViews"][im["bufferView"]]; o_ = v_.get("byteOffset", 0)
TEX = np.asarray(Image.open(io.BytesIO(buf[o_:o_ + v_["byteLength"]])).convert("RGB").resize((1024, 1024))).astype(float)
leaf = {i: N[i]["name"].split(":")[-1] for i in jt}; ids = {v: k for k, v in leaf.items()}
a_ = math.radians(-M["yaw"]); Gm = np.eye(4); Gm[:3, :3] = [[math.cos(a_), 0, math.sin(a_)], [0, 1, 0], [-math.sin(a_), 0, math.cos(a_)]]
REST = {i: Gm @ rest(i) for i in jt}                                   # model turned to look along -x


SPL = G.splays(MODEL)


def _out_sign(leaf):
    legs = list(M["legs"].values()); zc = np.mean([REST[ids[b[-1]]][2, 3] for b in legs])
    b = next(b for b in legs if b[0] == leaf); return 1.0 if REST[ids[b[-1]]][2, 3] > zc else -1.0


def pose(ang, spl=True):
    out = {}

    def g(i):
        if i in out: return out[i]
        pa = par.get(i); up = (g(pa) @ np.linalg.inv(REST[pa])) if pa in REST else np.eye(4)
        Mx = up @ REST[i]; d = ang.get(leaf[i], 0)
        if d or (spl and leaf[i] in SPL):
            a = math.radians(d); c, s = math.cos(a), math.sin(a)
            R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])
            if spl and leaf[i] in SPL:                       # splay: about x (the body axis); foot moves away from the midline
                b_ = math.radians(-_out_sign(leaf[i]) * SPL[leaf[i]]); cb, sb = math.cos(b_), math.sin(b_)
                R = np.array([[1.0, 0, 0], [0, cb, -sb], [0, sb, cb]]) @ R
            Mx[:3, :3] = up[:3, :3] @ R @ REST[i][:3, :3]
        out[i] = Mx; return Mx
    for i in jt: g(i)
    return out


def skin(po):
    Ms = np.stack([po[i] @ ibm[k] for k, i in enumerate(jt)]); Ph = np.c_[P, np.ones(len(P))]
    return sum((Ms[J[:, c]] @ Ph[:, :, None])[:, :3, 0] * Wt[:, c:c + 1] for c in range(4))


# same weight clean-up as run_gait.clean_weights (rest positions in model units)
_jw = {leaf[i]: REST[i][:3, 3] for i in jt}; _seg = {ids[l]: (np.array(A), np.array(B)) for l, A, B in G.leg_segments(MODEL, lambda q: tuple(_jw[q]))}   # 12/16: joints in the same (yawed) frame as PW
_jidx = {i: k for k, i in enumerate(jt)}; _removed = 0
PW = skin(pose({}, False))            # rest vertices in the skeleton's space (the koala mesh node is turned 90 deg: raw P is not)
for node, (A, B) in _seg.items():
    k = _jidx[node]; ab = B - A; L = ab @ ab
    t = np.zeros(len(PW)) if L < 1e-12 else np.clip((PW - A) @ ab / L, 0, 1)
    far = np.linalg.norm(A + t[:, None] * ab - PW, axis=1) > G.CLEAN_DIST
    for c in range(4):
        hit = (J[:, c] == k) & far & (Wt[:, c] > 0); _removed += int(hit.sum()); Wt[hit, c] = 0
if M.get("splay"):                       # same as run_gait.clean_weights: one leg per vertex
    _kids = {}
    for c_, p_ in par.items(): _kids.setdefault(p_, []).append(c_)
    def _sub(n_):
        o_ = {n_}; st_ = [n_]
        while st_:
            x_ = st_.pop()
            for c_ in _kids.get(x_, []): o_.add(c_); st_.append(c_)
        return o_
    _legk = {leg: np.array([k for k, i in enumerate(jt) if i in _sub(ids[bs[0]])]) for leg, bs in M["legs"].items()}
    _w = {leg: sum(np.isin(J[:, c], ks) * Wt[:, c] for c in range(4)) for leg, ks in _legk.items()}
    _legs = list(_w); _W = np.stack([_w[l] for l in _legs], 1); _top = _W.argmax(1); _ok = _W.max(1) >= 0.5
    for li, leg in enumerate(_legs):
        for other in _legs:
            if other == leg: continue
            for c in range(4):
                hit = _ok & (_top == li) & np.isin(J[:, c], _legk[other]) & (Wt[:, c] > 0); _removed += int(hit.sum()); Wt[hit, c] = 0
Wt = Wt / np.maximum(Wt.sum(1, keepdims=True), 1e-9)
print("removed far leg weights:", _removed)
FOOT = {leg: ids[bs[-1]] for leg, bs in M["legs"].items()}
SOLE = np.array([REST[FOOT[l]][1, 3] for l in FOOT]); FLOOR0 = SOLE.min(); SOLE -= FLOOR0          # same per-foot rest heights as apply()


def body(c):
    """posed vertices for cycle position c: pitched, lowest foot on y = 0, lifted in the flights"""
    ang, pitch = G.angles(MODEL, c); po = pose(ang); V = skin(po); a = math.radians(-pitch); ca, sa = math.cos(a), math.sin(a)
    rot = lambda Q: np.stack([Q[:, 0] * ca - Q[:, 1] * sa, Q[:, 0] * sa + Q[:, 1] * ca, Q[:, 2]], 1)
    V = rot(V); ft = rot(np.array([po[FOOT[l]][:3, 3] for l in FOOT])); ft[:, 1] -= SOLE
    hop = 0.035 * G.airborne(MODEL, c) / 0.05                        # 3.5 mm on a 5 cm animal
    V[:, 1] += FLOOR0 - ft[:, 1].min() + hop * (V[:, 1].max() - ft[:, 1].min()) * 0.05
    return V, ft


def draw(V, S=420, scale=330, ox=None, oy=None, bg=(236, 236, 230)):
    X = V[:, 0]; Y = V[:, 1]; Zz = V[:, 2]
    ox = S / 2 if ox is None else ox; oy = S - 40 if oy is None else oy
    XY = np.stack([ox + X * scale, oy - Y * scale], 1)
    Z = np.full((S, S), -1e9); C = np.full((S, S, 3), bg, float)
    for k, (a, b_, c) in enumerate(I):
        p = XY[[a, b_, c]]
        lo = np.maximum(np.floor(p.min(0)).astype(int), 0); hi = np.minimum(np.ceil(p.max(0)).astype(int), S - 1)
        if (hi < lo).any(): continue
        ys, xs = np.mgrid[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1]; ys = ys.ravel(); xs = xs.ravel()
        d = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
        if abs(d) < 1e-12: continue
        l0 = ((p[1, 1] - p[2, 1]) * (xs - p[2, 0]) + (p[2, 0] - p[1, 0]) * (ys - p[2, 1])) / d
        l1 = ((p[2, 1] - p[0, 1]) * (xs - p[2, 0]) + (p[0, 0] - p[2, 0]) * (ys - p[2, 1])) / d
        B = np.stack([l0, l1, 1 - l0 - l1], 1); ok = (B >= -0.02).all(1)
        if not ok.any(): continue
        ys, xs, B = ys[ok], xs[ok], B[ok]; z = B @ Zz[[a, b_, c]]; w = z > Z[ys, xs]
        if not w.any(): continue
        ys, xs, B, z = ys[w], xs[w], B[w], z[w]; Z[ys, xs] = z; uv = B @ UV[[a, b_, c]]
        tx = np.clip(uv[:, 0] * 1023, 0, 1023).astype(int); ty = np.clip(uv[:, 1] * 1023, 0, 1023).astype(int)
        nrm = np.cross(V[b_] - V[a], V[c] - V[a]); sh = 0.55 + 0.45 * abs(nrm[2]) / (np.linalg.norm(nrm) + 1e-9)
        C[ys, xs] = TEX[ty, tx] * sh
    im = Image.fromarray(C.clip(0, 255).astype(np.uint8)); dr = ImageDraw.Draw(im)
    dr.line([(0, oy), (S, oy)], fill=(150, 110, 60), width=2)
    return im


if __name__ == "__main__":
    out = R / "count-guess-films" / "qa"; out.mkdir(parents=True, exist_ok=True)
    g = M["gait"]; S = 420
    sheet = Image.new("RGB", (S * 4, S * 2 + 30), "white"); dr = ImageDraw.Draw(sheet)
    for f in range(8):
        c = f / 8; V, ft = body(c)
        im = draw(V); d2 = ImageDraw.Draw(im)
        down = [l for l in g["OFF"] if ((c - g["OFF"][l]) % 1.0) < g["ST"]]
        d2.text((8, 8), "c=%.3f  on ground: %s" % (c, " ".join(down) or "none (flying)"), fill="black")
        sheet.paste(im, ((f % 4) * S, (f // 4) * S + 30))
    dr.text((8, 8), "%s  gait=%s  (head to the left, feet on the brown line)" % (MODEL, "bound" if g in (G.BOUND, G.BOUND_B) else ("amble" if g is G.AMBLE else ("walk" if g is G.WALK else "gallop"))), fill="black")
    sheet.save(out / ("gait_%s.png" % MODEL))
    frames = []
    for f in range(16):
        V, _ = body(f / 16); frames.append(draw(V, S=360, scale=290).convert("P", palette=Image.ADAPTIVE))
    frames[0].save(out / ("gait_%s.gif" % MODEL), save_all=True, append_images=frames[1:], duration=70, loop=0)
    for leg, bs in M["legs"].items():           # stance: the planted foot moves backward under the body = the stride
        q = np.array([pose(G.angles(MODEL, g["OFF"][leg] + u)[0])[ids[bs[-1]]][:3, 3] for u in np.linspace(0, g["ST"], 8)])
        print(leg, "stride", round((q[-1, 0] - q[0, 0]) / g["ST"], 3), "foot x", q[:, 0].round(2), "y", q[:, 1].round(3))
