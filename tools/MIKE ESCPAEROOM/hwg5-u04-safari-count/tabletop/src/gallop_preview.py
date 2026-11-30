"""Preview gallop.py on the PC (no Blender): 8 poses of the skinned zebra from the side + stance sweep -> STRIDE."""
import json, math, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, str(Path(__file__).parent))
import gallop as G
R = Path(__file__).resolve().parents[1]
b = (R / "models/kenya_zebra_walk.glb").read_bytes(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); buf = b[20 + n + 8:]
CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def acc(i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]
    return np.frombuffer(buf, CT[a["componentType"]], a["count"] * NC[a["type"]], v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, NC[a["type"]])


N = j["nodes"]; par = {c: i for i, x in enumerate(N) for c in x.get("children", [])}


def L(i):
    x = N[i]; X, Y, Z, W = x.get("rotation", [0, 0, 0, 1])
    q = np.array([[1 - 2 * (Y * Y + Z * Z), 2 * (X * Y - Z * W), 2 * (X * Z + Y * W)],
                  [2 * (X * Y + Z * W), 1 - 2 * (X * X + Z * Z), 2 * (Y * Z - X * W)],
                  [2 * (X * Z - Y * W), 2 * (Y * Z + X * W), 1 - 2 * (X * X + Y * Y)]])
    m = np.eye(4); m[:3, :3] = q * np.array(x.get("scale", [1, 1, 1])); m[:3, 3] = x.get("translation", [0, 0, 0]); return m


def rest(i): return (rest(par[i]) @ L(i)) if i in par else L(i)


sk = j["skins"][0]; jt = sk["joints"]; ibm = acc(sk["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
pr = j["meshes"][0]["primitives"][0]; at = pr["attributes"]
P, J, W, I = acc(at["POSITION"]), acc(at["JOINTS_0"]).astype(int), acc(at["WEIGHTS_0"]).astype(float), acc(pr["indices"]).reshape(-1, 3)
leaf = {i: N[i]["name"].split(":")[-1] for i in jt}; ids = {v: k for k, v in leaf.items()}
REST = {i: rest(i) for i in jt}


def pose(ang):
    out = {}

    def g(i):
        if i in out: return out[i]
        pa = par.get(i); up = (g(pa) @ np.linalg.inv(REST[pa])) if pa in REST else np.eye(4)
        M = up @ REST[i]
        d = ang.get(leaf[i], 0)
        if d:
            a = math.radians(d); c, s = math.cos(a), math.sin(a)
            M[:3, :3] = up[:3, :3] @ np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]]) @ REST[i][:3, :3]
        out[i] = M; return M
    for i in jt: g(i)
    return out


def skin(po):
    Ms = np.stack([po[i] @ ibm[k] for k, i in enumerate(jt)]); Ph = np.c_[P, np.ones(len(P))]
    return sum((Ms[J[:, c]] @ Ph[:, :, None])[:, :3, 0] * W[:, c:c + 1] for c in range(4))


S = Image.new("RGB", (1600, 900), "white"); D = ImageDraw.Draw(S)
for f in range(8):
    c = f / 8; ang, pitch = G.angles(c); po = pose(ang); V = skin(po); a = math.radians(-pitch); ca, sa = math.cos(a), math.sin(a)
    rot = lambda Q: np.stack([Q[:, 0] * ca - Q[:, 1] * sa, Q[:, 0] * sa + Q[:, 1] * ca, Q[:, 2]], 1)
    V = rot(V); hf = rot(np.array([po[ids[q[-1]]][:3, 3] for q in G.LEGS.values()])); V[:, 1] += 0.04 - hf[:, 1].min() + 0.06 * G.airborne(c)
    ox, oy, s = (f % 4) * 400 + 200, (f // 4) * 450 + 420, 360
    tri = V[I]; nz = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); sh = 0.35 + 0.65 * np.abs(nz[:, 2]) / (np.linalg.norm(nz, axis=1) + 1e-9)
    for q in np.argsort(tri[:, :, 2].mean(1)):
        D.polygon([(ox + x * s, oy - y * s) for x, y, _ in tri[q]], fill=(int(220 * sh[q]),) * 3)
    D.line([(ox - 190, oy), (ox + 190, oy)], fill="red"); D.text((ox - 180, oy - 400), "c=%.3f pitch=%.1f" % (c, pitch), fill="black")
S.save(R / "work/gallop.png")
for leg, B in G.LEGS.items():
    q = np.array([pose(G.angles(G.OFF[leg] + u)[0])[ids[B[-1]]][:3, 3] for u in np.linspace(0, G.ST, 8)])
    print(leg, "stride", round((q[-1, 0] - q[0, 0]) / G.ST, 3), "hoof x", q[:, 0].round(2), "y", q[:, 1].round(3))
