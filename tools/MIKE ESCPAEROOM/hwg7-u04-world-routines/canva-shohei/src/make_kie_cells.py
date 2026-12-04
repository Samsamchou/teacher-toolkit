"""What is missing? big actions, step 3: KIE clip -> cells/<key>.mp4 (480x360, 3 s loop: 2.5 s of action that ends on the biggest moment,
then that moment holds 0.5 s -- RDQ ④) + cells/<key>.png (the held moment, for the cycle pictures) + sound-word marks (RING!, Zzz, steam, bubbles; Comic Relief).
The old site-footage cells are kept in cells/_site/.
python -X utf8 src/make_kie_cells.py [key ...]"""
import shutil, subprocess, sys, tempfile, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
root = Path(__file__).resolve().parents[1]
CELLS = root / 'cells'; OLD = CELLS / '_site'; OLD.mkdir(exist_ok=True)
FONT = root.parents[2] / 'monster-in-my-mind-site' / 'public' / 'world-routines' / 'fonts' / 'ComicRelief-Bold.ttf'
W, H = 480, 360
tmp = Path(tempfile.mkdtemp(prefix='kcell-'))
# key: (clip, start s of the 2.5 s window, peak p (held 0.5 s), marks, crop w:h:x:y in the 752x560 clip or None)
# marks: ('text', str, x, y, size, rot[, rgb]) | ('steam', x, y) | ('bubbles', x, y) -- x, y in the 480x360 cell
BLUE = (61, 90, 170)
CFG = {
    'get_up': ('get_up_1', 1.0, 3.5, [('text', 'RING!', 416, 156, 34, -10)], None),
    'have_breakfast': ('have_breakfast_1', 0.0, 1.2, [('steam', 345, 150)], None),
    'go_to_school': ('go_to_school_1', 1.0, 2.6, [], None),
    'have_lunch': ('have_lunch_1', 0.3, 1.6, [('steam', 196, 222)], None),
    'go_home': ('go_home_1', 0.5, 2.6, [], None),
    'do_homework': ('do_homework_1', 2.0, 4.2, [], None),
    'have_dinner': ('have_dinner_1', 2.3, 4.3, [], None),
    'take_a_shower': ('take_a_shower_1', 1.0, 3.0, [('bubbles', 300, 70), ('bubbles', 175, 95)], '400:300:176:0'),
    'go_to_bed': ('go_to_bed_1', 2.0, 4.5, [('text', 'Zzz', 300, 88, 44, 12, BLUE)], None),
}


def marks(key, items):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for m in items:
        if m[0] == 'text':
            _, s, x, y, size, rot, *c = m
            S = size * 4; t = Image.new('RGBA', (S, S), (0, 0, 0, 0)); td = ImageDraw.Draw(t)
            f = ImageFont.truetype(str(FONT), size)
            td.text((S / 2, S / 2), s, font=f, fill=(c[0] if c else (226, 72, 61)) + (255,), anchor='mm', stroke_width=5, stroke_fill=(255, 255, 255, 255))
            t = t.rotate(rot, resample=Image.BICUBIC)
            layer = Image.new('RGBA', (W, H), (0, 0, 0, 0)); layer.paste(t, (int(x - S / 2), int(y - S / 2)), t); im.alpha_composite(layer)
        elif m[0] == 'steam':
            _, x, y = m
            for i in range(3):
                ox = x + (i - 1) * 16; pts = [(ox + 6 * math.sin(k / 3), y - k * 4) for k in range(12)]
                d.line(pts, fill=(255, 255, 255, 230), width=5, joint='curve')
        elif m[0] == 'bubbles':
            _, x, y = m
            for i, (dx, dy, r) in enumerate([(0, 0, 11), (24, -20, 8), (-20, -30, 7), (12, -46, 10), (-6, -62, 6)]):
                d.ellipse([x + dx - r, y + dy - r, x + dx + r, y + dy + r], fill=(255, 255, 255, 90), outline=(120, 190, 235, 255), width=3)
    p = tmp / f'{key}_marks.png'; im.save(p); return p


def build(key):
    clip, s, pk, items, crop = CFG[key]
    src = root / 'kie' / 'clips' / f'{clip}.mp4'
    for ext in ('mp4', 'png'):
        f = CELLS / f'{key}.{ext}'
        if f.exists() and not (OLD / f.name).exists(): shutil.copy(f, OLD / f.name)
    mk = marks(key, items)
    base = (f'crop={crop},' if crop else '') + f'scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,fps=30'
    # 2.5 s of action from s; at the peak pk the picture holds 0.5 s (RDQ ④), then the action goes on; marks pop in with the action
    a, b = pk - s, s + 2.5 - pk
    seg = f'[0]{base},split[x][y];[x]trim=0:{a:.3f},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=0.5[p1];'
    seg += f'[y]trim={a:.3f}:2.5,setpts=PTS-STARTPTS[p2];[p1][p2]concat=n=2:v=1[v]' if b > 0.05 else '[y]nullsink;[p1]null[v]'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(s), '-t', '2.5', '-i', str(src), '-loop', '1', '-t', '3', '-i', str(mk), '-filter_complex',
                    f'{seg};[1]format=rgba,fade=t=in:st=0.6:d=0.3:alpha=1[m];[v][m]overlay=0:0,format=yuv420p,trim=0:3[o]',
                    '-map', '[o]', '-an', '-c:v', 'libx264', '-crf', '18', '-movflags', '+faststart', str(CELLS / f'{key}.mp4')], check=True)
    # the still = the held peak (with its marks) for the cycle pictures
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a + 0.25:.3f}', '-i', str(CELLS / f'{key}.mp4'), '-frames:v', '1', '-update', '1', str(CELLS / f'{key}.png')], check=True)
    return key


if __name__ == '__main__':
    for k in [k for k in CFG if not sys.argv[1:] or k in sys.argv[1:]]: print(build(k), flush=True)
