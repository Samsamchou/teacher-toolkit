# Cut sticker blobs out of a white sheet, normalise every bust to the same jacket width, bottom-aligned.
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage
src, out, prefix = sys.argv[1], sys.argv[2], sys.argv[3]
S, JACKET = 384, 0.50          # canvas size; jacket width as a share of the canvas
im = np.array(Image.open(src).convert('RGBA'))
white = (im[:,:,:3] > 235).all(axis=2)
lab, n = ndimage.label(white)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))) - {0}
bg = np.isin(lab, list(border))
im[bg, 3] = 0
fg = ~bg
fg = ndimage.binary_closing(fg, iterations=2)
blobs, m = ndimage.label(fg)
objs = [o for o in ndimage.find_objects(blobs) if (o[0].stop-o[0].start) > 120]
objs.sort(key=lambda o: (round(o[0].start/200), o[1].start))
os.makedirs(out, exist_ok=True)
for i, (ys, xs) in enumerate(objs, 1):
    piece = im[ys, xs].copy()
    mask = (blobs[ys, xs] > 0)
    piece[~mask, 3] = 0
    alpha = piece[:,:,3] > 0
    # jacket width = widest opaque span in the bottom 4 % of the bust (excluding the very last rows)
    h = piece.shape[0]; rows = alpha[int(h*0.93):int(h*0.98)]
    spans = [np.where(r)[0] for r in rows if r.any()]
    jw = np.median([s[-1]-s[0] for s in spans])
    scale = S*JACKET / jw
    p = Image.fromarray(piece).resize((max(1,int(piece.shape[1]*scale)), max(1,int(h*scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (S, S), (0,0,0,0))
    canvas.paste(p, ((S-p.width)//2, S-p.height), p)
    canvas.save(f'{out}/{prefix}{i}.png'); canvas.save(f'{out}/{prefix}{i}.webp', quality=86, method=6)
    print(prefix+str(i), piece.shape[:2], 'jacket', int(jw), 'scaled', p.size)
