"""本機減面（只用 numpy／scipy，不裝新工具）：Tripo 原始檔約 200 萬面 → 約 10 萬面，貼圖和 UV 保留。
做法：把頂點依小格子合併；同一格只有一個位置（不會裂縫），UV 依「格子＋UV 島」分開平均（貼圖不會糊在一起）。
用法：python scripts/slim_glb.py <name> [格數，預設 150]   models/raw/<name>.glb → models/<name>.glb"""
import json, struct, sys
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

R = Path(__file__).resolve().parents[1] / "models"
T = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; N = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def main(name, cells):
    b = (R / "raw" / f"{name}.glb").read_bytes(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
    assert len(j["meshes"]) == 1 and len(j["meshes"][0]["primitives"]) == 1, "one mesh expected"
    pr = j["meshes"][0]["primitives"][0]

    def acc(i):
        a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; k = N[a["type"]]; assert v.get("byteStride", 0) in (0, k * T[a["componentType"]]().nbytes)
        return np.frombuffer(B, T[a["componentType"]], a["count"] * k, v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, k)
    P = acc(pr["attributes"]["POSITION"]).astype(np.float64); U = acc(pr["attributes"]["TEXCOORD_0"]).astype(np.float64); F = acc(pr["indices"]).reshape(-1, 3).astype(np.int64)
    e = np.concatenate([F[:, :2], F[:, 1:]]); isl = connected_components(coo_matrix((np.ones(len(e), np.int8), (e[:, 0], e[:, 1])), shape=(len(P), len(P))), directed=False)[1].astype(np.int64)
    size = (P.max(0) - P.min(0)).max() / cells; q = np.floor((P - P.min(0)) / size).astype(np.int64); cell = q[:, 0] + q[:, 1] * 4096 + q[:, 2] * 4096 * 4096
    cu, ci = np.unique(cell, return_inverse=True); mean = lambda X, g, m: np.stack([np.bincount(g, X[:, k], m) for k in range(X.shape[1])], 1) / np.bincount(g, minlength=m)[:, None]
    CP = mean(P, ci, len(cu)); vk, vi = np.unique(ci * (isl.max() + 1) + isl, return_inverse=True); vc = np.zeros(len(vk), np.int64); vc[vi] = ci; VU = mean(U, vi, len(vk))
    C = ci[F]; ok = (C[:, 0] != C[:, 1]) & (C[:, 1] != C[:, 2]) & (C[:, 0] != C[:, 2]); G = vi[F[ok]]; Cg = np.sort(vc[G], 1)
    _, first = np.unique(Cg[:, 0] * len(cu) ** 2 + Cg[:, 1] * len(cu) + Cg[:, 2], return_index=True) if len(cu) < 2e6 else (0, np.arange(len(G))); G = G[np.sort(first)]
    rn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])                                          # 法線用原始 200 萬面算，同一格共用
    CN = np.stack([np.bincount(ci[F].ravel(), np.repeat(rn[:, k], 3), len(cu)) for k in range(3)], 1); CN /= np.maximum(np.linalg.norm(CN, axis=1), 1e-12)[:, None]
    g = vc[G]; fn = np.cross(CP[g[:, 1]] - CP[g[:, 0]], CP[g[:, 2]] - CP[g[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1), 1e-12)[:, None]; mn = CN[g].sum(1); mn /= np.maximum(np.linalg.norm(mn, axis=1), 1e-12)[:, None]
    dot = (fn * mn).sum(1); flip = dot < 0; G[flip] = G[flip][:, ::-1]; print("  翻正的面", int(flip.sum()), "側立的面", int((np.abs(dot) < 0.3).sum()))      # 朝反方向的小面會變成黑點
    # 平均 UV 有時會落到貼圖別的地方（小黑點）→ UV 拉得太長的面，改用「最接近該面中心的原始頂點」的顏色
    W = CP[vc[G]]; E3 = np.linalg.norm(W - np.roll(W, 1, 1), axis=2); EU = np.linalg.norm(VU[G] - np.roll(VU[G], 1, 1), axis=2); r = EU / np.maximum(E3, 1e-9); r = r.max(1); bad = r > 2.5 * np.median(r)
    near = cKDTree(P).query(W[bad].mean(1))[1]; gc = vc[G]; uv = VU[G]; uv[bad] = U[near][:, None, :]
    key = np.concatenate([gc.reshape(-1, 1), np.round(uv.reshape(-1, 2) * 65536)], 1).astype(np.int64); _, first, G2 = np.unique(key, axis=0, return_index=True, return_inverse=True); G2 = G2.reshape(-1, 3); print("  修正的面", int(bad.sum()))
    vcell, vuv = gc.reshape(-1)[first], uv.reshape(-1, 2)[first]
    arr = [CP[vcell].astype("<f4"), CN[vcell].astype("<f4"), vuv.astype("<f4"), G2.astype("<u4").reshape(-1, 1)]
    out, views, accs = bytearray(), [], []

    def add(raw, **kw):
        while len(out) % 4: out.append(0)
        views.append(dict(buffer=0, byteOffset=len(out), byteLength=len(raw), **kw)); out.extend(raw); return len(views) - 1
    for a, (ct, ty, tg) in zip(arr, ((5126, "VEC3", 34962), (5126, "VEC3", 34962), (5126, "VEC2", 34962), (5125, "SCALAR", 34963))):
        d = dict(bufferView=add(a.tobytes(), target=tg), componentType=ct, count=len(a), type=ty)
        if not accs: d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        accs.append(d)
    for im in j.get("images", []):
        v = j["bufferViews"][im["bufferView"]]; o = v.get("byteOffset", 0); im["bufferView"] = add(B[o:o + v["byteLength"]])
    pr["attributes"] = dict(POSITION=0, NORMAL=1, TEXCOORD_0=2); pr["indices"] = 3
    while len(out) % 4: out.append(0)
    j["accessors"], j["bufferViews"], j["buffers"] = accs, views, [dict(byteLength=len(out))]; J = json.dumps(j, separators=(",", ":")).encode(); J += b" " * (-len(J) % 4)
    (R / f"{name}.glb").write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(J) + len(out)) + struct.pack("<I4s", len(J), b"JSON") + J + struct.pack("<I4s", len(out), b"BIN\0") + out)
    print(f"{name}: {len(F)} → {len(G2)} 面，{len(b) / 1e6:.1f} → {(28 + len(J) + len(out)) / 1e6:.1f} MB，UV 島 {isl.max() + 1}", [i.get("mimeType") for i in j.get("images", [])])


if __name__ == "__main__":
    main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 150)
