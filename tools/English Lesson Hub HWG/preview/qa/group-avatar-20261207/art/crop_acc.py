import sys, os, numpy as np
from PIL import Image
from scipy import ndimage
src, out = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert('RGBA'))
white = (im[:,:,:3] > 232).all(axis=2)
lab, n = ndimage.label(white)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))) - {0}
bg = np.isin(lab, list(border))
im[bg, 3] = 0
blobs, m = ndimage.label(~bg)
objs = sorted([o for o in ndimage.find_objects(blobs) if (o[1].stop-o[1].start) > 120], key=lambda o: o[1].start)
os.makedirs(out, exist_ok=True)
names = ['a1-cap', 'a2-glasses', 'a3-crown', 'a4-headphones', 'a5-bow']
assert len(objs) == 5, len(objs)
for i, (ys, xs) in enumerate(objs):
    piece = im[ys, xs].copy()
    piece[blobs[ys, xs] == 0, 3] = 0
    if names[i] == 'a2-glasses':   # clear lenses: every near-white pixel becomes transparent
        w = (piece[:,:,:3] > 225).all(axis=2); piece[w, 3] = 0
    p = Image.fromarray(piece)
    p.save(f'{out}/a{i+1}.png'); p.save(f'{out}/a{i+1}.webp', quality=88, method=6)
    print(names[i], p.size)
