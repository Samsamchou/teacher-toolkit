"""Puzzle cards (cards.html), opening / guess / pass slides (src/slide.html) and the route map -> slides/<n>-<id>-<k>-<name>.jpg (1920x1080, upload ready).
python build_slides.py [cards|map|open|pass ...]   also writes check_*.jpg contact sheets and cut-outs of the pupils (green key)."""
import json, sys
from pathlib import Path
from urllib.parse import quote
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent
ST = json.loads((root / 'demo.json').read_text(encoding='utf-8'))['stations']
SL = root / 'slides'
what = set(sys.argv[1:]) or {'cards', 'map', 'open', 'pass'}
POS = {'japan': (87.6, 34.7), 'usa': (19.5, 34.7), 'uk': (43.5, 26), 'spain': (43.5, 35.5), 'singapore': (78.3, 55.3), 'australia': (80.4, 74.6)}


def cut(i):
    """green-screen key: alpha from green excess, despill, crop to the pupil."""
    im = np.asarray(Image.open(root / 'images' / f'pupil-{i}.png').convert('RGB')).astype(float)
    ex = im[..., 1] - np.maximum(im[..., 0], im[..., 2])
    a = np.clip(1 - (ex - 25) / 70, 0, 1)
    im[..., 1] = np.minimum(im[..., 1], np.maximum(im[..., 0], im[..., 2]) + 4)
    o = Image.fromarray(np.dstack([im, a * 255]).astype('uint8'), 'RGBA')
    o.crop(Image.fromarray(((a > .3) * 255).astype('uint8')).getbbox()).save(root / 'images' / f'cut-{i}.png')


def sheet(files, dest, cols=2, w=800):
    ims = [Image.open(f).convert('RGB').resize((w, w * 9 // 16)) for f in files]
    S = Image.new('RGB', (cols * w, -(-len(ims) // cols) * (w * 9 // 16)), 'white')
    for k, im in enumerate(ims): S.paste(im, (k % cols * w, k // cols * (w * 9 // 16)))
    S.save(dest, quality=88)


with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1600, 'height': 900}, device_scale_factor=1.2)
    if 'cards' in what:
        u = (root.parent / 'puzzles' / 'src' / 'cards.html').as_uri()
        fs = []
        for n, s in enumerate(ST, 1):
            for k, st in ((2, 'puzzle'), (3, 'hint1'), (4, 'hint2'), (6, 'answer')):
                f = SL / f"{n}-{s['id']}-{k}-{st}.jpg"
                pg.goto(f"{u}?type={s['puzzle']}&ans={s['code']}&stage={st}")
                if s['puzzle'] == 'seg': pg.add_style_tag(content='#body>div{zoom:.98!important}')   # key table must not touch the code boxes
                if s['puzzle'] == 'homo': pg.evaluate("document.getElementById('inst').innerHTML = document.getElementById('inst').innerHTML.replace('第一個字', '其中一個字')")   # 8 = 喇叭 uses its 2nd character
                pg.wait_for_timeout(400)
                pg.screenshot(path=str(f), type='jpeg', quality=92); fs.append(f)
        sheet(fs, root / 'check_cards.jpg', 4, 600)
    pg = b.new_page(viewport={'width': 1920, 'height': 1080})
    u = (root / 'src' / 'slide.html').as_uri()

    def shot(kind, s, n, f):
        pg.goto(f"{u}?kind={kind}&d={quote(json.dumps({**s, 'n': n}))}"); pg.wait_for_timeout(600)
        pg.evaluate('document.fonts.ready'); pg.screenshot(path=str(f), type='jpeg', quality=92)
    if 'open' in what:
        shot('title', ST[0], 0, SL / '0-title.jpg')
        fs = []
        for n, s in enumerate(ST, 1):
            if not (root / 'images' / f"pupil-{s['id']}.png").exists(): continue
            cut(s['id'])
            for k, kd in ((1, 'open'), (5, 'guess')):
                f = SL / f"{n}-{s['id']}-{k}-{kd}.jpg"; shot(kd, s, n, f); fs.append(f)
        sheet(fs, root / 'check_open.jpg')
    if 'pass' in what:
        fs = []
        for n, s in enumerate(ST, 1):
            if not (root / 'images' / f"scene-{s['id']}.png").exists(): continue
            f = SL / f"{n}-{s['id']}-8-pass.jpg"; shot('pass', s, n, f); fs.append(f)
        sheet(fs, root / 'check_pass.jpg')
    b.close()
if 'map' in what:
    im = Image.open(root.parent / 'web' / 'art' / 'world_map.jpg').convert('RGB').resize((1920, 1080), Image.LANCZOS)
    W, H = im.size; d = ImageDraw.Draw(im)
    f = ImageFont.truetype(str(root.parents[2] / 'monster-in-my-mind-site' / 'public' / 'world-routines' / 'fonts' / 'ComicRelief-Bold.ttf'), 46)
    pts = [(POS[s['id']][0] / 100 * W, POS[s['id']][1] / 100 * H) for s in ST]
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        for k in range(0, 24, 2):
            d.line([(x1 + (x2 - x1) * k / 24, y1 + (y2 - y1) * k / 24), (x1 + (x2 - x1) * (k + 1) / 24, y1 + (y2 - y1) * (k + 1) / 24)], fill=(226, 72, 61), width=7)
    for n, (s, (x, y)) in enumerate(zip(ST, pts), 1):
        r = 38
        d.ellipse([x - r, y - r, x + r, y + r], fill=(244, 183, 58), outline='white', width=5)
        d.text((x, y), str(n), font=f, fill=(43, 33, 64), anchor='mm')
        d.text((x + (r + 10 if s['id'] != 'japan' else 0), y + (6 if s['id'] != 'japan' else -r - 28)), s['country'].replace('the ', ''), font=f, fill=(43, 33, 64), anchor='lm' if s['id'] != 'japan' else 'mm', stroke_width=5, stroke_fill='white')
    im.save(SL / '0-map.jpg', quality=92)
print('done', sorted(what))
