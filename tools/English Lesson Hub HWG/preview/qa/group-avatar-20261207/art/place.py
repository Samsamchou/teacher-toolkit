# Mirror of the CSS placement: accessory width = head% * scale, x centred,
# y: top = (anchor[ref] + offset)%, then shifted up by originY * accessory height.
import json, sys
from PIL import Image, ImageDraw
A = json.load(open(sys.argv[1], encoding='utf-8'))
chars, acc, cutdir, out = A['chars'], A['acc'], A['cutdir'], A['out']
N = 220
W = Image.new('RGBA', ((len(acc)+1)*N, len(chars)*N), (40,40,70,255)); d = ImageDraw.Draw(W)
for r, (name, an) in enumerate(chars.items()):
    base = Image.open(f'{cutdir}/{name}.png').resize((N-20, N-20))
    for c in range(len(acc)+1):
        x, y = c*N+10, r*N+10
        d.ellipse((x, y, x+N-20, y+N-20), fill='#7cc8ff')
        W.paste(base, (x, y), base)
        if c == 0: continue
        a = acc[c-1]; im = Image.open(f"{A['accdir']}/a{c}.png")
        aw = (N-20) * an['head'] / 100 * a['scale']; ah = aw * im.height / im.width
        cy = (N-20) * (an[a['ref']] + a['offset']) / 100 - a['originY'] * ah
        im = im.resize((int(aw), int(ah)))
        W.paste(im, (int(x + (N-20)/2 - aw/2), int(y + cy)), im)
W.save(out)
