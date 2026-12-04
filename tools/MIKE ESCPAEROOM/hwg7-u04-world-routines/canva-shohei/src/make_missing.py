"""What is missing? videos (pages 11-17, RDQ 3C): the cycle of the other 8 routines, no empty slot (teacher 12/04); the 8 cells play their action
clips and float gently, the clock hands turn; 3-2-1 countdown with ticks over the clock, then at REVEAL a flip sound plays and the missing routine pops up in the centre.
python src/make_missing.py [page ...]   -> out/p<page>_missing_<key>.mp4 / p20_missing_two.mp4 (1920x1062, 13 s)"""
import json, subprocess, sys, tempfile, math
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
U = (root / 'src' / 'cycle.html').as_uri()
# (page, missing routine(s), start = which remaining routine sits top-left; RDQ 12/04 ①: never Get up first, a different start each page)
GAME = [(11, ['have_lunch'], 3), (12, ['go_home'], 5), (13, ['go_to_school'], 2), (14, ['do_homework'], 6), (15, ['take_a_shower'], 4),
        (16, ['go_to_bed'], 1), (17, ['have_dinner'], 5), (18, ['get_up'], 6), (19, ['have_breakfast'], 4), (20, ['have_breakfast', 'take_a_shower'], 3)]
K = 1.2                      # 1600x885 layout -> 1920x1062 video
DUR, REVEAL = 13.0, 10.0
MUSIC = root.parent / 'web' / 'music' / 'opening.mp3'
tmp = Path(tempfile.mkdtemp(prefix='miss-'))


def layer(pg, q, dest, clear=False, mode=8):
    pg.goto(f'{U}?mode={mode}&noimg=1&hands=0&hide=1&{q}'); pg.wait_for_timeout(400); pg.evaluate('document.fonts.ready')
    pg.locator('#s').screenshot(path=str(dest), omit_background=clear)
    return pg.evaluate('window.SLOTS')


def sound():
    """flip whoosh + two-note chime at REVEAL; quiet music bed under the whole clip (-18 dB style)."""
    fx = tmp / 'fx.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'anoisesrc=d=0.35:c=pink:a=0.5', '-f', 'lavfi', '-i', 'sine=f=1047:d=0.9',
                    '-f', 'lavfi', '-i', 'sine=f=1568:d=0.9', '-filter_complex',
                    '[0]highpass=f=900,afade=t=in:d=0.12,afade=t=out:st=0.15:d=0.2,volume=0.6[w];[1]afade=t=out:st=0.05:d=0.8,volume=0.35,adelay=200[a];'
                    '[2]afade=t=out:st=0.05:d=0.8,volume=0.3,adelay=330[b];[w][a][b]amix=inputs=3:normalize=0[o]', '-map', '[o]', '-ar', '48000', str(fx)], check=True)
    tick = tmp / 'tick.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=880:d=0.18', '-af', 'afade=t=out:st=0.02:d=0.16,volume=0.5', '-ar', '48000', str(tick)], check=True)
    mix = tmp / 'mix.wav'
    ticks = ''.join(f'[{2 + i}]adelay={int((REVEAL - 3 + i) * 1000)}|{int((REVEAL - 3 + i) * 1000)}[t{i}];' for i in range(3))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(MUSIC), '-i', str(fx), '-i', str(tick), '-i', str(tick), '-i', str(tick), '-filter_complex', ticks +
                    f'[0]atrim=0:{DUR},asetpts=PTS-STARTPTS,aresample=48000,volume=0.4,afade=t=in:d=0.8,afade=t=out:st={DUR - 1.2}:d=1.2[m];'
                    f'[1]adelay={int(REVEAL * 1000)}|{int(REVEAL * 1000)}[f];[m][f][t0][t1][t2]amix=inputs=5:normalize=0,atrim=0:{DUR}[o]',
                    '-map', '[o]', '-ar', '48000', str(mix)], check=True)
    return mix


def hands(r):
    """two transparent square images (minute, hour) of size 2r, pointing to 12, rotated in ffmpeg."""
    S = int(2 * r) // 2 * 2; c = S / 2; outs = []
    for name, ln, w, col in (('min', 0.72, 9, (31, 158, 143)), ('hour', 0.46, 13, (226, 72, 61))):
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        d.line([(c, c), (c, c - r * ln)], fill=col + (255,), width=w); d.ellipse([c - w / 2, c - r * ln - w / 2, c + w / 2, c - r * ln + w / 2], fill=col + (255,))
        d.ellipse([c - 12, c - 12, c + 12, c + 12], fill=(29, 43, 74, 255))
        f = tmp / f'hand_{name}.png'; im.save(f); outs.append(f)
    return S, outs


FONT = root.parents[2] / 'monster-in-my-mind-site' / 'public' / 'world-routines' / 'fonts' / 'ComicRelief-Bold.ttf'


def countdown(r):
    """3 transparent squares (2r) with a big red number on a white disc, laid over the clock in the last 3 s before REVEAL."""
    from PIL import ImageFont
    S = int(2 * r) // 2 * 2; outs = []
    f = ImageFont.truetype(str(FONT), int(S * 0.62))
    for n in (3, 2, 1):
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        d.ellipse([4, 4, S - 4, S - 4], fill=(255, 255, 255, 245), outline=(226, 72, 61, 255), width=14)
        d.text((S / 2, S / 2), str(n), font=f, fill=(226, 72, 61, 255), anchor='mm')
        p = tmp / f'cd_{n}.png'; im.save(p); outs.append(p)
    return S, outs


def mask(w, h, rad):
    f = tmp / f'mask_{w}x{h}.png'
    im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).rounded_rectangle([0, 0, w - 1, h - 1], rad, fill=255); im.save(f)
    return f


def build(page, misses, start, pg, mix):
    """8 (or 7) cells, no empty slot (teacher 12/04); at REVEAL a veil comes down and the missing routine(s) pop up (1 card centre, 2 side by side)."""
    miss = ','.join(misses); md = 9 - len(misses)
    A, B = tmp / f'A_{page}.png', tmp / f'B_{page}.png'
    s = layer(pg, f'miss={miss}&start={start}', A, mode=md); cards = layer(pg, f'miss={miss}&start={start}&reveal=1', B, clear=True, mode=md)['cards']
    assert not set(misses) & {k for k, _, _ in s['slots']}, 'the answer is in the cells'
    cw, ch = s['cw'], s['ch']; iw, ih = round((cw - 12) * K) // 2 * 2, round((ch - 12) * K) // 2 * 2; bd = round(6 * K)   # white card border floats with the clip
    cx, cy, r = [v * K for v in s['clock']]
    S, (hm, hh) = hands(r * 0.98)
    mk = mask(iw + 2 * bd, ih + 2 * bd, round(24 * K))
    X0, Y0, W0, H0 = [round(v * K) for v in cards[0]]; rw, rh = (W0 - 2 * bd) // 2 * 2, (H0 - 2 * bd) // 2 * 2
    rmk = mask(rw, rh, round(18 * K))
    ins = ['-loop', '1', '-t', str(DUR), '-i', str(A), '-loop', '1', '-t', str(DUR), '-i', str(B), '-loop', '1', '-t', str(DUR), '-i', str(hm),
           '-loop', '1', '-t', str(DUR), '-i', str(hh), '-loop', '1', '-t', str(DUR), '-i', str(mk), '-loop', '1', '-t', str(DUR), '-i', str(rmk),
           '-stream_loop', '-1', '-t', str(DUR), '-i', str(root / 'cells' / f'{misses[0]}.mp4')]
    n0 = 7; keys = [k for k, _, _ in s['slots']]
    fc = ['[0]scale=1920:1062,format=rgba[bg0]', f'[4]format=gray,split={len(keys)}' + ''.join(f'[m{i}]' for i in range(len(keys)))]
    last = 'bg0'
    for i, (k, x, y) in enumerate(s['slots']):
        ins += ['-stream_loop', '-1', '-t', str(DUR), '-i', str(root / 'cells' / f'{k}.mp4')]
        X, Y = round(x * K), round(y * K)
        fc.append(f'[{n0 + i}]scale={iw}:{ih},setsar=1,fps=30,pad={iw + 2 * bd}:{ih + 2 * bd}:{bd}:{bd}:white,format=rgba[v{i}];[v{i}][m{i}]alphamerge[c{i}]')
        fc.append(f"[{last}][c{i}]overlay=x={X}:y='{Y}+5*sin(2*PI*t/2.6+{i * 0.7:.2f})'[o{i}]"); last = f'o{i}'
    o = f'{round(cx - S / 2)}:{round(cy - S / 2)}'
    fc.append(f"[2]format=rgba,rotate=a='2*PI*t/6':c=none:ow={S}:oh={S}[hm];[3]format=rgba,rotate=a='2*PI*t/72+1.2':c=none:ow={S}:oh={S}[hh]")
    CS, cds = countdown(r * 1.06); oc = f'{round(cx - CS / 2)}:{round(cy - CS / 2)}'
    for p in cds: ins += ['-loop', '1', '-t', str(DUR), '-i', str(p)]
    fc.append(f'[{last}][hh]overlay={o}[k1];[k1][hm]overlay={o}[k2a]')
    lastc = 'k2a'
    for i in range(3):
        a0 = REVEAL - 3 + i
        fc.append(f"[{n0 + len(keys) + i}]format=rgba[cd{i}];[{lastc}][cd{i}]overlay={oc}:enable='between(t,{a0},{a0 + 0.98})'[kc{i}]"); lastc = f'kc{i}'
    fc.append(f'[{lastc}]null[k2]')
    fc.append(f'[1]scale=1920:1062,format=rgba,fade=t=in:st={REVEAL}:d=0.45:alpha=1[veil];[k2][veil]overlay=0:0[k3]')
    na = n0 + len(keys) + 3          # extra answer clips (What are missing?) come after the countdown images
    for m in misses[1:]: ins += ['-stream_loop', '-1', '-t', str(DUR), '-i', str(root / 'cells' / f'{m}.mp4')]
    fc.append(f'[5]split={len(misses)}' + ''.join(f'[rm{i}]' for i in range(len(misses))))
    lastv = 'k3'
    for i, cd in enumerate(cards):
        X, Y = round(cd[0] * K), round(cd[1] * K); src = 6 if i == 0 else na + i - 1
        fc.append(f'[{src}]scale={rw}:{rh},setsar=1,fps=30,format=rgba[rv{i}];[rv{i}][rm{i}]alphamerge,fade=t=in:st={REVEAL + 0.2 + 0.25 * i}:d=0.45:alpha=1[ans{i}];'
                  f"[{lastv}][ans{i}]overlay=x={X + bd}:y={Y + bd}:enable='gte(t,{REVEAL})'[a{i}]"); lastv = f'a{i}'
    fc.append(f'[{lastv}]format=yuv420p[v]')
    name = misses[0] if len(misses) == 1 else 'two'
    dest = root / 'out' / f'p{page}_missing_{name}.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-i', str(mix), '-filter_complex', ';'.join(fc), '-map', '[v]', '-map', f'{na + len(misses) - 1}:a',
                    '-t', str(DUR), '-r', '30', '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(dest)], check=True)
    return dest


if __name__ == '__main__':
    want = sys.argv[1:]
    mix = sound()
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1700, 'height': 1000}, device_scale_factor=K)
        for page, ms, st in GAME:
            if want and str(page) not in want: continue
            print(build(page, ms, st, pg, mix).name, flush=True)
        b.close()
