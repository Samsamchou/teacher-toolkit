"""新 Ken 表情貼圖：正面投影法。
  python face_proj.py render  <glb> <out_dir>            → front.png（頭部正面正交圖，1024）＋ geo.npz
  python face_proj.py bake    <out_dir> <edited.png> <name>  → overlay_<name>.png（貼圖圖集上的透明疊圖，只含臉部改動）
臉在圖集上被切成很多小塊，不能直接改圖集；所以先把頭部正面畫成一張圖，
請模型在這張圖上改表情，再把改過的像素投影回圖集。
"""
import sys, json, struct, io
import numpy as np
from PIL import Image, ImageFilter

X0, X1, Y0, Y1, N = -0.25, 0.25, 0.52, 1.02, 1024   # 正面圖涵蓋範圍（公尺）與解析度

def load(glb):
    d = open(glb, 'rb').read()
    jl = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + jl]); b = d[20 + jl + 8:]
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a['componentType']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        st = bv.get('byteStride', 0)
        if st and st != np.dtype(dt).itemsize * n:
            raw = np.frombuffer(b, np.uint8, st * a['count'], off).reshape(a['count'], st)[:, :np.dtype(dt).itemsize * n]
            return np.frombuffer(raw.tobytes(), dt).reshape(a['count'], n)
        return np.frombuffer(b, dt, a['count'] * n, off).reshape(a['count'], n)
    p = j['meshes'][0]['primitives'][0]
    P = acc(p['attributes']['POSITION']).astype(np.float64)
    UV = acc(p['attributes']['TEXCOORD_0']).astype(np.float64)
    I = acc(p['indices']).reshape(-1, 3).astype(np.int64)
    si = j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
    bv = j['bufferViews'][j['images'][si]['bufferView']]
    o = bv.get('byteOffset', 0)
    tex = Image.open(io.BytesIO(b[o:o + bv['byteLength']])).convert('RGB')
    return P, UV, I, tex

def raster(A, tri_attr, size, depth=None):
    """A: (T,3,2) 像素座標；tri_attr: (T,3,k)。回傳 attr 圖、覆蓋遮罩。depth: (T,3) 大者在前。"""
    k = tri_attr.shape[2]
    out = np.zeros((size, size, k)); cov = np.zeros((size, size), bool)
    zb = np.full((size, size), -1e9)
    for t in range(A.shape[0]):
        a = A[t]
        x0 = max(int(np.floor(a[:, 0].min())), 0); x1 = min(int(np.ceil(a[:, 0].max())), size - 1)
        y0 = max(int(np.floor(a[:, 1].min())), 0); y1 = min(int(np.ceil(a[:, 1].max())), size - 1)
        if x1 < x0 or y1 < y0: continue
        d = (a[1, 1] - a[2, 1]) * (a[0, 0] - a[2, 0]) + (a[2, 0] - a[1, 0]) * (a[0, 1] - a[2, 1])
        if abs(d) < 1e-12: continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        w0 = ((a[1, 1] - a[2, 1]) * (xs - a[2, 0]) + (a[2, 0] - a[1, 0]) * (ys - a[2, 1])) / d
        w1 = ((a[2, 1] - a[0, 1]) * (xs - a[2, 0]) + (a[0, 0] - a[2, 0]) * (ys - a[2, 1])) / d
        w2 = 1 - w0 - w1
        m = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not m.any(): continue
        val = w0[..., None] * tri_attr[t, 0] + w1[..., None] * tri_attr[t, 1] + w2[..., None] * tri_attr[t, 2]
        sl = (slice(y0, y1 + 1), slice(x0, x1 + 1))
        if depth is not None:
            z = w0 * depth[t, 0] + w1 * depth[t, 1] + w2 * depth[t, 2]
            m &= z > zb[sl]
            zb[sl][m] = z[m]
        out[sl][m] = val[m]; cov[sl][m] = True
    return out, cov, zb

def to_px(P):
    return np.stack([(P[:, 0] - X0) / (X1 - X0) * N, (Y1 - P[:, 1]) / (Y1 - Y0) * N], 1)

def render(glb, out):
    P, UV, I, tex = load(glb)
    head = (P[I][:, :, 1].max(1) > Y0)
    I = I[head]
    px = to_px(P)
    uvimg, cov, zb = raster(px[I], UV[I], N, depth=P[I][:, :, 2])
    T = np.asarray(tex).astype(np.float64); H, W = T.shape[:2]
    u = np.clip(uvimg[..., 0] * W - 0.5, 0, W - 1.001); v = np.clip(uvimg[..., 1] * H - 0.5, 0, H - 1.001)
    u0 = u.astype(int); v0 = v.astype(int); fu = (u - u0)[..., None]; fv = (v - v0)[..., None]
    c = T[v0, u0] * (1 - fu) * (1 - fv) + T[v0, u0 + 1] * fu * (1 - fv) + T[v0 + 1, u0] * (1 - fu) * fv + T[v0 + 1, u0 + 1] * fu * fv
    c[~cov] = (200, 205, 215)
    Image.fromarray(c.astype(np.uint8)).save(out + '/front.png')
    np.savez_compressed(out + '/geo.npz', zb=zb, cov=cov)
    tex.save(out + '/base.png')
    print('front.png', cov.mean())

def bake(out, edited, name, glb):
    P, UV, I, tex = load(glb)
    g = np.load(out + '/geo.npz'); zb = g['zb']
    head = (P[I][:, :, 1].max(1) > Y0); I = I[head]
    W, H = tex.size
    # 圖集每個 texel 的 3D 位置
    uvpx = UV[I] * np.array([W, H])
    pos, cov, _ = raster(uvpx, P[I], W)
    fn = np.cross(P[I][:, 1] - P[I][:, 0], P[I][:, 2] - P[I][:, 0]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
    nz, _, _ = raster(uvpx, np.repeat(fn[:, None, 2:3], 3, 1), W)
    sx = (pos[..., 0] - X0) / (X1 - X0) * N; sy = (Y1 - pos[..., 1]) / (Y1 - Y0) * N
    xi = np.clip(sx.astype(int), 0, N - 1); yi = np.clip(sy.astype(int), 0, N - 1)
    # 只投影「正面看得到」的表面；緊鄰瀏海等遮擋邊緣的皮膚不投（AI 圖邊緣會差 1–2 像素，投了會沾到頭髮顏色）
    zmax = np.asarray(Image.fromarray(zb.astype(np.float32)).filter(ImageFilter.MaxFilter(5)))
    eye_band = (sy > 590) & (sy < 770)          # 眼睛一帶：側面的眼角也要蓋掉舊眼睛
    vis = cov & (nz[..., 0] > np.where(eye_band, 0.05, 0.3)) & (pos[..., 2] > zb[yi, xi] - 0.008) & (zmax[yi, xi] - pos[..., 2] < 0.015)
    orig = np.asarray(Image.open(out + '/front.png').convert('RGB')).astype(np.float64)
    ed = np.asarray(Image.open(edited).convert('RGB').resize((N, N), Image.LANCZOS)).astype(np.float64)
    mask = np.asarray(Image.open(out + '/mask.png').convert('L').resize((N, N))).astype(np.float64) / 255
    a = mask[yi, xi] * vis
    new = ed[yi, xi] * (a[..., None] > 0)
    # 補洞：(1) 眼皮摺痕等正面看不到、但就在表面下方一點點的 texel（不補會留下舊眼線細線）
    #       (2) 圖集小塊邊緣往外 4 個 texel（不補接縫會露舊顏色）。顏色用旁邊已投影的 texel 平均。
    hole = cov & (a <= 0) & (mask[yi, xi] > 0.5) & (zb[yi, xi] - pos[..., 2] < 0.02) & (zmax[yi, xi] - pos[..., 2] < 0.02)
    target = hole | ~cov
    src = a > 0.5
    for it in range(10):
        acc = np.zeros_like(new); cnt = np.zeros_like(a)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                f = np.roll(np.roll(src, dy, 0), dx, 1)
                acc += np.roll(np.roll(new, dy, 0), dx, 1) * f[..., None]; cnt += f
        grow = target & ~src & (cnt > 0) & (hole | (it < 4))
        new[grow] = acc[grow] / cnt[grow][:, None]; a[grow] = 1.0
        src = src | grow
    new = new * (a[..., None] > 0)
    Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(out + '/_alpha_%s.png' % name)
    rgba = np.dstack([new, a * 255]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(out + '/overlay_%s.png' % name)
    base = np.asarray(tex).astype(np.float64)
    comp = base * (1 - a[..., None]) + new * a[..., None]
    Image.fromarray(comp.astype(np.uint8)).save(out + '/base_%s.png' % name)
    print(name, 'texels', int((a > 0.5).sum()))

if __name__ == '__main__':
    if sys.argv[1] == 'render': render(sys.argv[2], sys.argv[3])
    else: bake(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
