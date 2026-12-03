"""Mouth textures for a rigged felt character (no Blender, no credits).
  python face_proj.py front <model.glb> <name> [y0 y1 [xc]]     -> mouths/<name>/front.png (orthographic front view of the face, 1024 px) + proj.npz
  python face_proj.py back  <name> <variant.png> <out.jpg> cx cy rx ry [base]  -> paste the variant's mouth ellipse (front-view pixels) back into the base colour texture
  python face_proj.py flat <model.glb> <name> cx cy rx ry [cx cy rx ry ...]   -> mouths/<name>_normal.jpg: no engraved eyes / smile line in the normal map there
The variants must come from an image model (Codex), never drawn by code."""
import io, json, os, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
H = Path(__file__).resolve().parent
CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
N = 1024


def load(p):
    b = Path(p).read_bytes(); n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n]); buf = b[20 + n + 8:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]); c = NC[a['type']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(buf, t, a['count'] * c, off).reshape(-1, c) if not v.get('byteStride') else \
            np.lib.stride_tricks.as_strided(np.frombuffer(buf, t, offset=off), (a['count'], c), (v['byteStride'], t.itemsize)).copy()
    pr = j['meshes'][0]['primitives'][0]; at = pr['attributes']
    P, UV, I = acc(at['POSITION']).astype(float), acc(at['TEXCOORD_0']).astype(float), acc(pr['indices']).reshape(-1, 3).astype(int)
    r = os.environ.get('FACE_ROT')                                   # grammar film: felt Ken faces +x / -x in the GLB -> turn so the face looks along +z
    if r == '+x': P = np.stack([-P[:, 2], P[:, 1], P[:, 0]], 1)
    elif r == '-x': P = np.stack([P[:, 2], P[:, 1], -P[:, 0]], 1)
    m = j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']; im = j['images'][j['textures'][m]['source']]
    v = j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0)
    tex = Image.open(io.BytesIO(buf[o:o + v['byteLength']])).convert('RGB')
    return P, UV, I, tex


def raster(XY, I, n):
    """yield (face index, ys, xs, barycentric) for every triangle."""
    for k, (a, b, c) in enumerate(I):
        p = XY[[a, b, c]]
        lo = np.maximum(np.floor(p.min(0)).astype(int), 0); hi = np.minimum(np.ceil(p.max(0)).astype(int), n - 1)
        if (hi < lo).any(): continue
        ys, xs = np.mgrid[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1]; ys = ys.ravel(); xs = xs.ravel()
        d = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
        if abs(d) < 1e-12: continue
        l0 = ((p[1, 1] - p[2, 1]) * (xs - p[2, 0]) + (p[2, 0] - p[1, 0]) * (ys - p[2, 1])) / d
        l1 = ((p[2, 1] - p[0, 1]) * (xs - p[2, 0]) + (p[0, 0] - p[2, 0]) * (ys - p[2, 1])) / d
        B = np.stack([l0, l1, 1 - l0 - l1], 1); ok = (B >= -0.02).all(1)
        if ok.any(): yield k, ys[ok], xs[ok], B[ok]


def bil(img, x, y):
    h, w = img.shape[:2]; x = np.clip(x, 0, w - 1.001); y = np.clip(y, 0, h - 1.001); x0 = x.astype(int); y0 = y.astype(int)
    fx = (x - x0)[:, None]; fy = (y - y0)[:, None]
    return img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy


def front_xy(P, y0, y1):
    s = (N - 1) / (y1 - y0); xc = 0.0
    return np.stack([(P[:, 0] - xc) * s + (N - 1) / 2, (y1 - P[:, 1]) * s], 1)


def main():
    if sys.argv[1] == 'front':
        glb, name = sys.argv[2], sys.argv[3]; P, UV, I, tex = load(glb)
        if len(sys.argv) > 6: P[:, 0] -= float(sys.argv[6])            # horizontal centre of the crop (animals)
        D = H / 'mouths' / name; D.mkdir(parents=True, exist_ok=True)
        h = P[:, 1].max(); y0, y1 = [float(v) for v in sys.argv[4:6]] if len(sys.argv) > 5 else (h * 0.5, h)
        XY = front_xy(P, y0, y1); T = np.asarray(tex).astype(float); W = np.array(tex.size) - 1
        Z = np.full((N, N), -1e9); C = np.full((N, N, 3), 200.0)
        for k, ys, xs, B in raster(XY, I, N):
            z = B @ P[I[k], 2]; w = z > Z[ys, xs]
            if not w.any(): continue
            ys, xs, B, z = ys[w], xs[w], B[w], z[w]; Z[ys, xs] = z
            uv = B @ UV[I[k]]; C[ys, xs] = bil(T, uv[:, 0] * W[0], uv[:, 1] * W[1])
        Image.fromarray(C.clip(0, 255).astype(np.uint8)).save(D / 'front.png'); tex.save(D / 'base.png')
        np.savez_compressed(D / 'proj.npz', P=P, UV=UV, I=I, Z=Z, y=np.array([y0, y1]))
        print(name, 'height', h, 'front z range', Z.max())
    elif sys.argv[1] == 'flat':
        name = sys.argv[3]; j = json.loads(Path(sys.argv[2]).read_bytes()[20:20 + struct.unpack('<I', Path(sys.argv[2]).read_bytes()[12:16])[0]])
        raw = Path(sys.argv[2]).read_bytes(); buf = raw[20 + struct.unpack('<I', raw[12:16])[0] + 8:]
        im = j['images'][j['textures'][j['materials'][0]['normalTexture']['index']]['source']]; v = j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0)
        nm = np.asarray(Image.open(io.BytesIO(buf[o:o + v['byteLength']])).convert('RGB')).astype(float).copy(); n = nm.shape[0]
        d = np.load(H / 'mouths' / name / 'proj.npz'); P, UV, I, Z = d['P'], d['UV'], d['I'], d['Z']; XY = front_xy(P, *d['y'])
        yy, xx = np.mgrid[:N, :N]; M = np.zeros((N, N)); e = [float(q) for q in sys.argv[4:]]
        for k in range(0, len(e), 4): M = np.maximum(M, np.clip((1 - np.sqrt(((xx - e[k]) / e[k + 2]) ** 2 + ((yy - e[k + 1]) / e[k + 3]) ** 2)) / 0.2, 0, 1))
        A = np.zeros((n, n)); c = XY[I]; ids = np.where((c.min(1) < N).all(1) & (c.max(1) > 0).all(1) & (P[I, 2].mean(1) > 0))[0]
        for k0, ys, xs, B in raster(UV * (n - 1), I[ids], n):
            f = I[ids[k0]]; p = B @ XY[f]; pi = np.clip(p.round().astype(int), 0, N - 1)
            A[ys, xs] = np.maximum(A[ys, xs], M[pi[:, 1], pi[:, 0]] * (B @ P[f, 2] > Z[pi[:, 1], pi[:, 0]] - 0.01))
        for _ in range(3): A = np.maximum.reduce([A] + [np.roll(A, q, (0, 1)) for q in ((0, 1), (0, -1), (1, 0), (-1, 0))])
        nm = nm * (1 - A[:, :, None]) + np.array([128, 128, 255.0]) * A[:, :, None]
        Image.fromarray(nm.clip(0, 255).astype(np.uint8)).save(H / 'mouths' / f'{name}_normal.jpg', quality=95); print('flat texels', int((A > 0).sum()))
    else:
        name, var, out = sys.argv[2:5]; cx, cy, rx, ry = [float(v) for v in sys.argv[5:9]]; D = H / 'mouths' / name
        d = np.load(D / 'proj.npz'); P, UV, I, Z = d['P'], d['UV'], d['I'], d['Z']; XY = front_xy(P, *d['y'])
        base = Image.open(sys.argv[9] if len(sys.argv) > 9 else D / 'base.png').convert('RGB'); B0 = np.asarray(base).astype(float).copy(); n = base.size[0]
        V = np.asarray(Image.open(var).convert('RGB').resize((N, N), Image.LANCZOS)).astype(float)
        F = np.asarray(Image.open(D / 'front.png')).astype(float)
        yy, xx = np.mgrid[:N, :N]; r = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
        M = np.clip((1.0 - r) / 0.25, 0, 1)                          # soft edge on the outer quarter
        ring = (r > 0.8) & (r < 1.1); off = (F[ring] - V[ring]).mean(0)   # match the skin colour around the mouth
        V = (V + off).clip(0, 255); print('skin offset', off.round(1))
        use = np.zeros(len(I), bool); inb = (M[np.clip(XY[:, 1], 0, N - 1).astype(int), np.clip(XY[:, 0], 0, N - 1).astype(int)] > 0)
        cxy = XY[I].mean(1); zc = P[I, 2].max(1)
        near = (np.abs(cxy[:, 0] - cx) < rx + 60) & (np.abs(cxy[:, 1] - cy) < ry + 60)
        A = np.zeros((n, n)); C = np.zeros((n, n, 3)); ids = np.where(near)[0]
        TXY = UV * (n - 1)
        for k0, ys, xs, B in raster(TXY, I[ids], n):
            f = I[ids[k0]]; p = B @ XY[f]; z = B @ P[f, 2]
            pi = np.clip(p.round().astype(int), 0, N - 1); vis = z > Z[pi[:, 1], pi[:, 0]] - 0.01
            a = bil(M[:, :, None], p[:, 0], p[:, 1])[:, 0] * vis; c = bil(V, p[:, 0], p[:, 1])
            w = a > A[ys, xs]; A[ys[w], xs[w]] = a[w]; C[ys[w], xs[w]] = c[w]
        cov = np.zeros((n, n), bool)                                 # gutter: grow painted texels outside the UV islands (no seam hairlines)
        for k0, ys, xs, B in raster(TXY, I, n): cov[ys, xs] = True
        for _ in range(4):
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                A2, C2 = np.roll(A, (dy, dx), (0, 1)), np.roll(C, (dy, dx), (0, 1)); g = ~cov & (A2 > A)
                A[g] = A2[g]; C[g] = C2[g]
        R = B0 * (1 - A[:, :, None]) + C * A[:, :, None]
        Image.fromarray(R.clip(0, 255).astype(np.uint8)).save(out, quality=95); print(out, 'texels', int((A > 0).sum()))


main()
