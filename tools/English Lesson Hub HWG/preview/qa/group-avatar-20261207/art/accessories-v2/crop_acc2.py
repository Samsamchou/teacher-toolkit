# Cut accessories by x ranges (keeps a halo and its sparkles together); optional: clear enclosed white.
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage
src, out, spec = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
im = np.array(Image.open(src).convert('RGBA'))
white = (im[:,:,:3] > 232).all(axis=2)
lab, n = ndimage.label(white)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))) - {0}
im[np.isin(lab, list(border)), 3] = 0
os.makedirs(out, exist_ok=True)
for name, x0, x1, clear_holes in spec:
    piece = im[:, x0:x1].copy()
    if clear_holes:
        w = (piece[:,:,:3] > 225).all(axis=2); piece[w, 3] = 0
    a = piece[:,:,3] > 0
    ys = np.where(a.any(axis=1))[0]; xs = np.where(a.any(axis=0))[0]
    piece = piece[ys[0]:ys[-1]+1, xs[0]:xs[-1]+1]
    p = Image.fromarray(piece); p.save(f'{out}/{name}.png'); p.save(f'{out}/{name}.webp', quality=88, method=6)
    print(name, p.size)
