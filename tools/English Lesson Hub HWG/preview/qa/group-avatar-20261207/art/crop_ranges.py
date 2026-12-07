# Cut busts from a sheet by x ranges, normalise jacket width (same rule as crop2.py).
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage
src, out, ranges = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
S, JACKET = 384, 0.50
im = np.array(Image.open(src).convert('RGBA'))
white = (im[:,:,:3] > 235).all(axis=2)
lab, n = ndimage.label(white)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))) - {0}
im[np.isin(lab, list(border)), 3] = 0
os.makedirs(out, exist_ok=True)
for name, x0, x1 in ranges:
    piece = im[:, x0:x1].copy(); alpha = piece[:,:,3] > 0
    ys = np.where(alpha.any(axis=1))[0]; piece = piece[ys[0]:ys[-1]+1]; alpha = piece[:,:,3] > 0
    xs = np.where(alpha.any(axis=0))[0]; piece = piece[:, xs[0]:xs[-1]+1]; alpha = piece[:,:,3] > 0
    h = piece.shape[0]; rows = alpha[int(h*0.93):int(h*0.98)]
    jw = np.median([np.where(r)[0][-1]-np.where(r)[0][0] for r in rows if r.any()])
    scale = S*JACKET/jw
    p = Image.fromarray(piece).resize((int(piece.shape[1]*scale), int(h*scale)), Image.LANCZOS)
    c = Image.new('RGBA', (S, S), (0,0,0,0)); c.paste(p, ((S-p.width)//2, S-p.height), p)
    c.save(f'{out}/{name}.png'); c.save(f'{out}/{name}.webp', quality=86, method=6)
    print(name, p.size, int(jw))
