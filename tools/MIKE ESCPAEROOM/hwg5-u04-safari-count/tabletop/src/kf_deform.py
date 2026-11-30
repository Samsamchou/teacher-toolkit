"""Kenya film: new poses of models we already own, made on the PC (no Tripo credits, no Blender).
  python kf_deform.py lion [texture.png]   -> kenya-film/models/kf_lion_sleep.glb  (neck bent down, head on the front legs; optional closed-eye texture)
  python kf_deform.py baboon               -> kenya-film/models/kf_baboon_0..5.glb (one forearm lifted from the knee to the mouth, 6 steps)"""
import io, json, math, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).resolve().parents[1]; OUT = R.parent / 'kenya-film' / 'models'
CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}


def ss(x, a, b):
    k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)


class Glb:
    def __init__(self, p):
        b = Path(p).read_bytes(); n = struct.unpack('<I', b[12:16])[0]; self.j = json.loads(b[20:20 + n]); self.buf = bytearray(b[20 + n + 8:])
        self.pr = self.j['meshes'][0]['primitives'][0]

    def view(self, i):
        a = self.j['accessors'][i]; v = self.j['bufferViews'][a['bufferView']]; c = NC[a['type']]; assert not v.get('byteStride')
        return np.frombuffer(self.buf, CT[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c), a, v.get('byteOffset', 0) + a.get('byteOffset', 0)

    def put(self, i, x):
        old, a, o = self.view(i); d = x.astype(old.dtype).tobytes(); self.buf[o:o + len(d)] = d
        if 'min' in a: a['min'] = x.min(0).tolist(); a['max'] = x.max(0).tolist()

    def texture(self, img):
        m = self.j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']; im = self.j['images'][self.j['textures'][m]['source']]
        bio = io.BytesIO(); img.convert('RGB').save(bio, 'JPEG', quality=94); d = bio.getvalue(); d += b'\0' * (-len(d) % 4)
        while len(self.buf) % 4: self.buf.append(0)
        self.j['bufferViews'].append({'buffer': 0, 'byteOffset': len(self.buf), 'byteLength': len(d)}); self.buf += d
        im['bufferView'] = len(self.j['bufferViews']) - 1; im['mimeType'] = 'image/jpeg'

    def set_new(self, i, x, target):
        a = self.j['accessors'][i]; d = np.ascontiguousarray(x.astype(CT[a['componentType']])).tobytes(); d += b'\0' * (-len(d) % 4)
        while len(self.buf) % 4: self.buf.append(0)
        self.j['bufferViews'].append({'buffer': 0, 'byteOffset': len(self.buf), 'byteLength': len(d), 'target': target}); self.buf += d
        a['bufferView'] = len(self.j['bufferViews']) - 1; a['byteOffset'] = 0; a['count'] = len(x) if a['type'] != 'SCALAR' else x.size
        if 'min' in a: a['min'] = np.atleast_1d(x.min(0)).tolist(); a['max'] = np.atleast_1d(x.max(0)).tolist()

    def save(self, p):
        self.j['buffers'][0]['byteLength'] = len(self.buf); s = json.dumps(self.j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
        b = bytes(self.buf) + b'\0' * (-len(self.buf) % 4)
        Path(p).write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(b)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(b), b'BIN\0') + b); print(Path(p).name)


def rot_xy(V, piv, deg):
    """clockwise in the side view (x right, y up): x' = x c + y s, y' = -x s + y c; deg per vertex"""
    a = np.radians(deg); c, s = np.cos(a), np.sin(a); x, y = V[:, 0] - piv[0], V[:, 1] - piv[1]
    return np.stack([piv[0] + x * c + y * s, piv[1] - x * s + y * c, V[:, 2]], 1)


def lion(tex=None):
    g = Glb(R / 'models/japan_lion_lying.glb'); P = g.view(g.pr['attributes']['POSITION'])[0].astype(float); Nn = g.view(g.pr['attributes']['NORMAL'])[0].astype(float)
    piv = (0.09, 0.22); s = (P[:, 0] - piv[0]) * 0.68 + (P[:, 1] - piv[1]) * 0.73
    w = ss(s, -0.04, 0.14) * ss(P[:, 1] + 0.25 * np.maximum(0, P[:, 0] - 0.2), 0.12, 0.23)
    g.put(g.pr['attributes']['POSITION'], rot_xy(P, piv, 52 * w)); g.put(g.pr['attributes']['NORMAL'], rot_xy(Nn, (0, 0), 52 * w))
    if tex: g.texture(Image.open(tex))
    g.save(OUT / 'kf_lion_sleep.glb')


def baboon():
    G0 = Glb(R / 'models/kenya_baboon_sit.glb'); P = G0.view(G0.pr['attributes']['POSITION'])[0].astype(float); Nn = G0.view(G0.pr['attributes']['NORMAL'])[0].astype(float)
    I = G0.view(G0.pr['indices'])[0].reshape(-1, 3).astype(int)
    # forearm capsule (elbow, wrist, knuckles, finger tips), side z > 0
    pts = [((0.055, 0.615), 0.052), ((-0.06, 0.635), 0.036), ((-0.125, 0.618), 0.034), ((-0.155, 0.588), 0.036), ((-0.172, 0.535), 0.040)]
    d = np.full(len(P), 9.0)
    for (a, ra), (b, rb) in zip(pts, pts[1:]):
        a, b = np.array(a), np.array(b); q = P[:, :2] - a; k = np.clip((q @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
        d = np.minimum(d, np.linalg.norm(q - k[:, None] * (b - a), axis=1) / (ra + (rb - ra) * k))
    cand = (d < 1.0) & (P[:, 2] > 0.04)
    # keep what is connected (welded) to the wrist inside the capsule
    key = np.unique(np.round(P, 5), axis=0, return_inverse=True)[1].ravel(); n = key.max() + 1
    ck = np.zeros(n, bool); ck[key[cand]] = True
    E = np.concatenate([key[I[:, [0, 1]]], key[I[:, [1, 2]]], key[I[:, [2, 0]]]]); E = E[ck[E[:, 0]] & ck[E[:, 1]]]
    seed = key[np.where(cand & (P[:, 0] < -0.10) & (P[:, 1] > 0.62))[0]]; on = np.zeros(n, bool); on[seed] = True
    for _ in range(400):
        m = on.copy(); m[E[on[E[:, 0]], 1]] = True; m[E[on[E[:, 1]], 0]] = True
        if (m == on).all(): break
        on = m
    arm = on[key]; print('forearm vertices', int(arm.sum()), 'z', P[arm, 2].min().round(3), P[arm, 2].max().round(3), 'of candidates', int(cand.sum()))
    w = arm * ss(-P[:, 0], -0.075, 0.0)                      # 0 at the elbow -> 1 along the forearm
    reach = np.clip((0.06 - P[:, 0]) / 0.22, 0, 1)
    zc = P[arm & (P[:, 0] < -0.1), 2].mean(); print('hand z', zc.round(3))
    def moved(u, ww):
        Q = rot_xy(P, (0.055, 0.615), 62 * u * ww); Q[:, 2] -= ww * reach * u * (zc - 0.035); return Q
    # triangles that bridge the hand and the knee would become a stretched web: each becomes two copies, one stays on the knee, one goes with the arm
    F = moved(1, w); L0 = np.linalg.norm(P[I] - P[I[:, [1, 2, 0]]], axis=2); L1 = np.linalg.norm(F[I] - F[I[:, [1, 2, 0]]], axis=2)
    web = (L1 / (L0 + 1e-6) > 2.2).any(1) & (L1.max(1) > 0.012); print('bridge triangles', int(web.sum()))
    wi = I[web]; m = len(P); ext = wi.ravel(); U = G0.view(G0.pr['attributes']['TEXCOORD_0'])[0]
    I2 = np.concatenate([I[~web], np.arange(m, m + len(ext)).reshape(-1, 3), np.arange(m + len(ext), m + 2 * len(ext)).reshape(-1, 3)])
    wt = np.repeat(w[wi].max(1), 3)
    # fur-coloured fillers behind the two holes: a ball inside the knee and a capsule inside the forearm (moves with it)
    def ball(c, r, n=14):
        v = [(math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)) for a in np.linspace(0, math.pi, n) for b in np.linspace(0, 2 * math.pi, n, endpoint=False)]
        t = [q for i in range(n - 1) for k in range(n) for q in ((i * n + k, i * n + (k + 1) % n, (i + 1) * n + k), (i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))]
        v = np.array(v); return np.array(c) + v * np.array(r), v, np.array(t)
    fur_uv = U[np.argmin(np.linalg.norm(P - np.array([-0.02, 0.50, 0.19]), axis=1))]
    FV, FN, FT, FW = [], [], [], []
    for c, r, mv in [((-0.095, 0.545, 0.145), (0.052, 0.050, 0.040), 0)] + [((0.045 - 0.018 * q, 0.618 + 0.001 * q, 0.168 - 0.003 * q), (0.034, 0.028 - 0.0012 * q, 0.026 - 0.001 * q), 1) for q in range(9)]:
        v, nn, t = ball(c, r); FT.append(t + sum(map(len, FV))); FV.append(v); FN.append(nn); FW.append(np.full(len(v), float(mv)))
    FV, FN, FT, FW = np.concatenate(FV), np.concatenate(FN), np.concatenate(FT), np.concatenate(FW); FW *= ss(-FV[:, 0], -0.075, 0.0)
    fr_ = np.clip((0.06 - FV[:, 0]) / 0.22, 0, 1); I2 = np.concatenate([I2, FT + m + 2 * len(ext)])
    print('attributes', list(G0.pr['attributes']))
    for k in range(6):
        u = k / 5; g = Glb(R / 'models/kenya_baboon_sit.glb'); Q = moved(u, w); Nm = rot_xy(Nn, (0, 0), 62 * u * w)
        Pe = P[ext]; a_ = rot_xy(Pe, (0.055, 0.615), 62 * u * wt); a_[:, 2] -= wt * reach[ext] * u * (zc - 0.035)
        Q2 = np.concatenate([Q, Pe, a_]); N2 = np.concatenate([Nm, Nn[ext], rot_xy(Nn[ext], (0, 0), 62 * u * wt)])
        fq = rot_xy(FV, (0.055, 0.615), 62 * u * FW); fq[:, 2] -= FW * fr_ * u * (zc - 0.035)
        Q2 = np.concatenate([Q2, fq]); N2 = np.concatenate([N2, rot_xy(FN, (0, 0), 62 * u * FW)]); U2 = np.concatenate([U, U[ext], U[ext], np.repeat(fur_uv[None], len(FV), 0)])
        at = g.pr['attributes']
        g.set_new(at['POSITION'], Q2, 34962); g.set_new(at['NORMAL'], N2, 34962); g.set_new(at['TEXCOORD_0'], U2, 34962); g.set_new(g.pr['indices'], I2.reshape(-1, 1), 34963)
        for q in [x for x in at if x not in ('POSITION', 'NORMAL', 'TEXCOORD_0')]: del at[q]
        g.save(OUT / f'kf_baboon_{k}.glb')
        h = Q[arm & (P[:, 0] < -0.12)].mean(0); print('  step', k, 'hand centre', h.round(3))


{'lion': lion, 'baboon': baboon}[sys.argv[1]](*sys.argv[2:])
