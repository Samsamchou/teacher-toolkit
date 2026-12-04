# Overview sheet of every 3D power-card face (same layout as cardFaceTexture in src/game3d/card-kit.js).
# Run: python scripts/preview-card-faces.py qa/power-card-art-20261127/all-card-faces.png
import sys
from PIL import Image, ImageDraw, ImageFont

FONT = 'public/spin/fonts/ComicRelief-Bold.ttf'
font = lambda size: ImageFont.truetype(FONT, size)
# (game, id, name, line, colour, dark, picture) — names/lines/colours as in the game files and src/game3d/card-art.mjs.
CARDS = [
    ('Bowling', 'hit-or-miss', 'HIT OR MISS', 'Half chance: all pins!', '#19b951', '#065f32', 'hit-or-miss'),
    ('Bowling', 'extra-shot', 'EXTRA SHOT', '2 more rolls!', '#30a9e8', '#075c9a', 'bowling-extra-shot'),
    ('Bowling', 'no-shot', 'NO SHOT', 'Lose this roll.', '#eb4e70', '#821341', 'no-shot'),
    ('Bowling', 'lose-points', 'LOSE POINTS', 'Lose 3 or 5 points.', '#93c625', '#536a0e', 'lose-points'),
    ('Bowling', 'double-points', 'DOUBLE POINTS', 'Your score × 2!', '#f7b42e', '#9b4d08', 'double-points'),
    ('Bowling', 'swap-points', 'SWAP POINTS', 'Trade scores!', '#a865ea', '#5917a0', 'swap-points'),
    ('Basketball', 'extra-shot', 'EXTRA SHOT', '2 more shots!', '#30a9e8', '#075c9a', 'basketball-extra-shot'),
    ('Basketball', 'double-points', 'DOUBLE POINTS', 'Your score × 2!', '#f7b42e', '#9b4d08', 'double-points'),
    ('Basketball', 'swap-points', 'SWAP POINTS', 'Trade scores!', '#a865ea', '#5917a0', 'swap-points'),
    ('Basketball', 'slam-dunk', 'SLAM DUNK', 'Always in! +3', '#ff6a1f', '#8f2a05', 'slam-dunk'),
    ('Basketball', 'steal', 'STEAL', 'Take 2 points!', '#22b8a7', '#0b5f57', 'steal'),
    ('Basketball', 'hit-or-miss', 'HIT OR MISS', 'Half chance: +4!', '#19b951', '#065f32', 'hit-or-miss'),
]


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def face(name, line, colour, dark, picture):
    card = Image.new('RGBA', (512, 720), (0, 0, 0, 0))
    g = ImageDraw.Draw(card)
    g.rounded_rectangle((8, 8, 504, 712), 54, fill='white')
    g.rounded_rectangle((26, 26, 486, 694), 40, fill=dark)
    a, b = rgb(colour), rgb(dark)
    grad = Image.new('RGBA', (424, 632))
    gd = ImageDraw.Draw(grad)
    for y in range(632):
        t = y / 631
        gd.line((0, y, 424, y), fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,))
    mask = Image.new('L', (424, 632), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 423, 631), 30, fill=255)
    card.paste(grad, (44, 44), mask)
    g = ImageDraw.Draw(card)
    g.text((256, 86), 'POWER UP', font=font(40), fill='white', anchor='mm')
    window = Image.new('RGBA', (512, 720), (0, 0, 0, 0))
    ImageDraw.Draw(window).rounded_rectangle((62, 116, 450, 464), 28, fill=(255, 255, 255, 128), outline=(255, 255, 255, 217), width=5)
    card = Image.alpha_composite(card, window)
    art = Image.open(f'public/cards/{picture}.png').convert('RGBA')
    art.thumbnail((332, 332))
    card.alpha_composite(art, (256 - art.width // 2, 290 - art.height // 2))
    g = ImageDraw.Draw(card)
    g.rounded_rectangle((52, 482, 460, 666), 28, fill='#190a3a', outline='white', width=6)
    g.text((256, 536), name, font=font(46 if len(name) > 11 else 54), fill='#ffe21f', anchor='mm')
    g.text((256, 612), line, font=font(36 if len(line) > 18 else 42), fill='white', anchor='mm')
    return card


def main(target):
    scale, gap = 0.5, 18
    w, h = int(512 * scale), int(720 * scale)
    sheet = Image.new('RGB', (6 * (w + gap) + gap, 2 * (h + gap + 40) + gap), (40, 16, 70))
    d = ImageDraw.Draw(sheet)
    for i, (game, _id, name, line, colour, dark, picture) in enumerate(CARDS):
        x, y = gap + (i % 6) * (w + gap), gap + (i // 6) * (h + gap + 40)
        if i % 6 == 0:
            d.text((x, y), game, font=font(28), fill='white')
        card = face(name, line, colour, dark, picture).resize((w, h), Image.LANCZOS)
        sheet.paste(card, (x, y + 40), card)
    sheet.save(target)
    print(target)


if __name__ == '__main__':
    main(sys.argv[1])
