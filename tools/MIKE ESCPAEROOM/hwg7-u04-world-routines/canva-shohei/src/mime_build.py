"""Leo mime (RDQ-spec-leo-mime-9-20261205): join the 2 KIE segments of each action into one silent-acting clip, no text at all (1A).
0.5 s still at the start (the shared neutral pose), segment 1 + segment 2 (its first frame = segment 1's last frame, dropped), 1 s still at the end.
Soft synthesised marimba (leo_film.music) under it, a 'ding' when the mime ends (spec 3B). 4:3 1440x1080. No paid call.
python -X utf8 src/mime_build.py [key ...] [--res 480p]     -> clips/leo-mime/<n>_<key>.mp4  (480p trial -> leo-mime/trial/<key>_480p.mp4)
python -X utf8 src/mime_build.py --mix                       -> clips/leo-mime/mix_shuffled.mp4 + answers.txt (No. 1-9 cards, shuffled order)"""
import random, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
import leo_film as F

root = F.root
SRC = root / 'kie' / 'mime'
OUT = root / 'clips' / 'leo-mime'; OUT.mkdir(parents=True, exist_ok=True)
TRIAL = root / 'leo-mime' / 'trial'; TRIAL.mkdir(parents=True, exist_ok=True)
CHECK = root / 'leo-mime' / 'check'; CHECK.mkdir(parents=True, exist_ok=True)
CW, CH, FPS = 1440, 1080, 30
HEAD, TAIL = 0.5, 1.0
CUT2 = {'have_lunch': 2.6}
XFADE = {'go_home': 0.3}   # 12/05: go home segment 2 starts from the stage frame (not segment 1's last frame) -> 0.3 s crossfade at the join   # 12/05 take 2: a bowl appears in segment 2 at 2.8 s -> keep only the first 2.6 s
MUSIC_LUFS = -26
# teacher 12/05: the 3 meals + go to school / go home get a hint column on the right: Leo's clock time + a hint picture (kie/frames/icon_*.png)
HINT = {'have_breakfast': 'sunrise', 'go_to_school': 'school', 'have_lunch': 'noon', 'go_home': 'home', 'have_dinner': 'night'}
PX, PW, PY = 1100, 324, 40           # hint card top-right: x, width, top. 12/05 teacher: clock removed, picture only, enlarged to 300 px          # soft background (no voice in these clips); the ding sits about 8 dB above the music


def ff(*a): subprocess.run(['ffmpeg', '-y', '-v', 'error', *map(str, a)], check=True)


def probe_dur(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)], capture_output=True, text=True)
    return float(r.stdout.strip())


def write_wav(path, au):
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(F.SR); w.writeframes((np.clip(au, -0.98, 0.98) * 32767).astype('<i2').tobytes())


def soundtrack(dur, ding_at, td):
    """music normalised to MUSIC_LUFS, faded out over the tail; ding added after normalising so it stays clear"""
    mu = F.music(dur); fade = int(TAIL * F.SR); mu[-fade:] *= np.linspace(1, 0, fade)
    raw = Path(td) / 'mu.wav'; write_wav(raw, mu * 0.3)
    norm = Path(td) / 'mu_n.wav'; ff('-i', raw, '-af', f'loudnorm=I={MUSIC_LUFS}:TP=-6:LRA=7', '-ar', F.SR, '-ac', 1, norm)
    with wave.open(str(norm)) as w: a = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32767
    a = np.pad(a, (0, max(0, int(dur * F.SR) - len(a))))[:int(dur * F.SR)]
    peak = np.abs(a).max() or 0.1
    F.put(a, F.ding(1320, 0.9) * min(0.5, peak * 2.5), ding_at)
    out = Path(td) / 'au.wav'; write_wav(out, a); return out


def badge(name, size):
    im = Image.open(root / 'kie' / 'frames' / f'icon_{name}.png').convert('RGB'); w, h = im.size; m = min(w, h)
    im = im.crop(((w - m) // 2, (h - m) // 2, (w + m) // 2, (h + m) // 2)).resize((size * 3, size * 3), Image.LANCZOS)
    mask = Image.new('L', im.size, 0); ImageDraw.Draw(mask).ellipse([18, 18, size * 3 - 18, size * 3 - 18], fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.paste(im, (0, 0), mask)
    ImageDraw.Draw(out).ellipse([18, 18, size * 3 - 18, size * 3 - 18], outline=(58, 120, 180), width=30)
    return out.resize((size, size), Image.LANCZOS)


def hint_panel(key, path):
    im = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    cs = PW - 24
    d.rounded_rectangle([PX, PY, PX + PW, PY + PW], 40, fill=(255, 250, 236, 235), outline=(120, 90, 60, 255), width=5)
    im.alpha_composite(badge(HINT[key], cs), (PX + 12, PY + 12))
    im.save(path)


def clip(key, res, dest):
    s1, s2 = SRC / f'{key}_{res}_s1.mp4', SRC / f'{key}_{res}_s2.mp4'
    cut = f':end={CUT2[key]}' if key in CUT2 else ''
    vf = f'scale={CW}:{CH}:force_original_aspect_ratio=increase,crop={CW}:{CH},setsar=1,fps={FPS}'
    with tempfile.TemporaryDirectory() as td:
        v = Path(td) / 'v.mp4'
        hint = []
        if key in HINT:
            pan = Path(td) / 'p.png'; hint_panel(key, pan); hint = ['-loop', 1, '-i', pan]
        if key in XFADE:
            x = XFADE[key]; off = probe_dur(s1) - x
            join = f'[0:v]{vf},settb=AVTB[a];[1:v]{vf}{cut.replace(":end", ",trim=end")},setpts=PTS-STARTPTS,settb=AVTB[b];[a][b]xfade=transition=fade:duration={x}:offset={off:.3f},'
        else:
            join = f'[0:v]{vf}[a];[1:v]{vf},trim=start_frame=1{cut},setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0,'
        ff('-i', s1, '-i', s2, *hint, '-filter_complex',
           join +
           f'tpad=start_duration={HEAD}:start_mode=clone:stop_duration={TAIL}:stop_mode=clone' + ('[v0];[2:v]format=rgba,fade=t=in:st=0.15:d=0.4:alpha=1[p];[v0][p]overlay=0:0:shortest=1[v]' if hint else '[v]'),
           '-map', '[v]', '-c:v', 'libx264', '-crf', 18, '-preset', 'medium', '-pix_fmt', 'yuv420p', v)
        dur = probe_dur(v)
        au = soundtrack(dur, dur - TAIL, td)
        ff('-i', v, '-i', au, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ac', 2, '-shortest',
           '-movflags', '+faststart', dest)
    sheet(dest, CHECK / f'{dest.stem}.jpg')
    print(dest.relative_to(root), f'{dur:.1f}s', flush=True)


def sheet(mp4, jpg, n=8):
    d = probe_dur(mp4); ims = []
    with tempfile.TemporaryDirectory() as td:
        for k in range(n):
            p = Path(td) / f'{k}.png'; ff('-ss', f'{d * (k + 0.5) / n:.2f}', '-i', mp4, '-frames:v', 1, '-update', 1, p)
            ims.append(Image.open(p).convert('RGB').resize((360, 270)))
    s = Image.new('RGB', (360 * 4, 270 * 2))
    for k, im in enumerate(ims): s.paste(im, (360 * (k % 4), 270 * (k // 4)))
    s.save(jpg, quality=85)


def number_card(i, path, secs=2.5):
    im = Image.new('RGB', (CW, CH), (24, 60, 44)); d = ImageDraw.Draw(im)
    F.text_c(d, (CW / 2, CH / 2), f'No. {i}', F.font(260), F.YELLOW, stroke=10)
    png = path.with_suffix('.png'); im.save(png)
    with tempfile.TemporaryDirectory() as td:
        au = np.zeros(int(secs * F.SR), np.float32); F.put(au, F.ding(990, 0.6) * 0.25, 0.1)
        w = Path(td) / 'a.wav'; write_wav(w, au)
        ff('-loop', 1, '-framerate', FPS, '-i', png, '-i', w, '-t', secs, '-c:v', 'libx264', '-crf', 18, '-pix_fmt', 'yuv420p',
           '-c:a', 'aac', '-b:a', '160k', '-ac', 2, '-shortest', path)
    png.unlink()


def mix(seed=20261205):
    keys = list(F.ORDER); random.Random(seed).shuffle(keys)
    with tempfile.TemporaryDirectory() as td:
        parts = []
        for i, k in enumerate(keys, 1):
            c = Path(td) / f'n{i}.mp4'; number_card(i, c); parts += [c, OUT / f'{F.ORDER.index(k) + 1}_{k}.mp4']
        lst = Path(td) / 'l.txt'; lst.write_text(''.join(f"file '{p.as_posix()}'\n" for p in parts), encoding='utf-8')
        dest = OUT / 'mix_shuffled.mp4'
        ff('-f', 'concat', '-safe', 0, '-i', lst, '-c:v', 'libx264', '-crf', 19, '-pix_fmt', 'yuv420p', '-r', FPS, '-c:a', 'aac', '-b:a', '160k',
           '-ar', 48000, '-ac', 2, '-movflags', '+faststart', dest)
    (OUT / 'answers.txt').write_text('Leo 默劇合輯 mix_shuffled.mp4 答案\n' + ''.join(f'No. {i}  {k.replace("_", " ")}\n' for i, k in enumerate(keys, 1)),
                                     encoding='utf-8')
    print(dest.relative_to(root), f'{probe_dur(dest):.1f}s', flush=True)


if __name__ == '__main__':
    args = sys.argv[1:]
    if '--mix' in args: mix(); sys.exit()
    res = '720p'
    if '--res' in args: i = args.index('--res'); res = args[i + 1]; del args[i:i + 2]
    for k in args or F.ORDER:
        dest = TRIAL / f'{k}_{res}.mp4' if res != '720p' else OUT / f'{F.ORDER.index(k) + 1}_{k}.mp4'
        clip(k, res, dest)
