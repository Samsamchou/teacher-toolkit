"""Opening slide map (teacher 11/29, suggestion 3): the site's world map with the six stations numbered 1-6 and a dashed route.
Uses the World Routines map (public/world-routines/art/world_map.jpg) and the same pin positions as the site (MAP_POS).
-> images/map.png"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
root = Path(__file__).resolve().parent
site = root.parents[2] / 'monster-in-my-mind-site' / 'public' / 'world-routines' / 'art' / 'world_map.jpg'
POS = [('Taiwan', 82.2, 43.1), ('Japan', 87.6, 34.7), ('Kenya', 57.6, 55.6), ('India', 69.3, 46.3), ('Singapore', 78.3, 55.3), ('Australia', 80.4, 74.6)]
FONT = Path('C:/Windows/Fonts')
im = Image.open(site).convert('RGB'); W, H = im.size
d = ImageDraw.Draw(im)
try: f = ImageFont.truetype(str(root.parents[2] / 'monster-in-my-mind-site' / 'public' / 'fonts' / 'ComicRelief-Bold.ttf'), int(H * 0.04))
except OSError: f = ImageFont.truetype(str(FONT / 'arialbd.ttf'), int(H * 0.04))
pts = [(x / 100 * W, y / 100 * H) for _, x, y in POS]
for (x1, y1), (x2, y2) in zip(pts, pts[1:]):   # dashed route
    n = 18
    for k in range(0, n, 2):
        a, b = k / n, (k + 1) / n
        d.line([(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a), (x1 + (x2 - x1) * b, y1 + (y2 - y1) * b)], fill=(226, 72, 61), width=max(4, W // 300))
r = H * 0.035
for i, ((name, _, _), (x, y)) in enumerate(zip(POS, pts)):
    d.ellipse([x - r, y - r, x + r, y + r], fill=(244, 183, 58), outline=(255, 255, 255), width=max(3, W // 400))
    d.text((x, y), str(i + 1), font=f, fill=(43, 33, 64), anchor='mm')
    d.text((x + r * 1.2, y + r * 1.4), name, font=f, fill=(43, 33, 64), anchor='lm', stroke_width=max(3, W // 500), stroke_fill=(255, 255, 255))
im.save(root / 'images' / 'map.png'); print(im.size)
