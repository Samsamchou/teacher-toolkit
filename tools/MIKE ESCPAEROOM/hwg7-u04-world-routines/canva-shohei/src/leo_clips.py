"""9 short Leo clips for slides (RDQ-spec-canva-p2-6-leo-clips-20261204): 4:3 1440x1080, the action first (~2.5 s), then Leo says
'I ___ at ___.' with a Comic Relief karaoke subtitle (verb phrase orange, time red), 8-10 s. Same shots, voice and cut points as leo_film.py.
python -X utf8 src/leo_clips.py [key ...]  -> clips/leo/<n>_<key>.mp4 + leo-day/check/clip_<key>.jpg   (no paid call)"""
import subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
import leo_film as F

CW, CH = 1440, 1080
OUT = F.root / 'clips' / 'leo'; OUT.mkdir(parents=True, exist_ok=True)
CHECK = F.WORK / 'check'; CHECK.mkdir(exist_ok=True)
T_MAIN = 2.5          # the action plays alone first
MIN_DUR = 8.5


def karaoke(im, toks, tl, verb):
    d = ImageDraw.Draw(im); size = 92; words = [x[0] for x in toks]
    while True:
        f = F.font(size); sp = d.textlength(' ', font=f); ws = [d.textlength(w, font=f) for w in words]; total = sum(ws) + sp * (len(ws) - 1)
        if total <= CW - 140 or size <= 50: break
        size -= 3
    vw = verb.split(); plain = [w.strip('.,!?').lower() for w in words]
    vset = next((set(range(i, i + len(vw))) for i in range(len(plain)) if plain[i:i + len(vw)] == vw), set())
    x = CW / 2 - total / 2; base = CH - 112          # bottom of the letters stays >= 84 px above the frame edge (subtitles raised 56 px rule)
    st = max(5, size // 11)
    for i, (w, a, b, kind) in enumerate(toks):
        said = tl >= a - 0.03; now = a - 0.03 <= tl < b + 0.10
        col = F.RED if kind == 'time' else F.ORANGE if i in vset else (F.YELLOW if said else F.WHITE)
        d.text((x, base), w, font=f, fill=col, anchor='ls', stroke_width=st, stroke_fill=F.INK)
        if now: d.rounded_rectangle([x, base + 14, x + ws[i], base + 25], 5, fill=col, outline=F.INK, width=2)
        x += ws[i] + sp


def make(key, idx):
    _, shown, spoken_t, _, main, _, verb = F.SC[key]
    aM, wM = F.tts(main, f'{key}_main')                       # same cached voice as the film (Brian +35Hz -15%)
    kM = F.tokens(main, shown, spoken_t, wM, len(aM) / F.SR)
    dur = max(MIN_DUR, T_MAIN + len(aM) / F.SR + 1.8); n = int(round(dur * F.FPS)); dur = n / F.FPS
    F.VW, F.VH = CW, CH                                       # Shot reads these module globals
    sh = F.Shot(key, n, min(1.6, max(1.0, (dur - 0.6) / 5.0)), 0.2)
    au = np.zeros(int(dur * F.SR), np.float32); F.put(au, aM, T_MAIN)
    meas = au[au != 0]; rms = np.sqrt(np.mean(meas ** 2)) if len(meas) else 1
    au = np.clip(au * (0.16 / rms), -0.98, 0.98)               # roughly -16 LUFS speech; checked below with ebur128
    dest = OUT / f'{idx}_{key}.mp4'
    with tempfile.TemporaryDirectory() as td:
        wav = Path(td) / 'a.wav'
        with wave.open(str(wav), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(F.SR); w.writeframes((au * 32767).astype('<i2').tobytes())
        p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{CW}x{CH}', '-r', str(F.FPS), '-i', '-',
                              '-i', str(wav), '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
                              '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-shortest', '-movflags', '+faststart', str(dest)], stdin=subprocess.PIPE)
        sheet = []
        for i in range(n):
            t = i / F.FPS; im = Image.new('RGB', (CW, CH)); sh.paste(im, i)
            if T_MAIN - 0.15 <= t: karaoke(im, kM, t - T_MAIN, verb)
            p.stdin.write(im.tobytes())
            if i in {int(n * k / 6) for k in range(6)}: sheet.append(im.resize((480, 360)))
        p.stdin.close(); p.wait()
    s = Image.new('RGB', (480 * len(sheet), 360))
    for k, im in enumerate(sheet): s.paste(im, (480 * k, 0))
    s.save(CHECK / f'clip_{key}.jpg', quality=85)
    print(dest.name, f'{dur:.1f}s', flush=True)


if __name__ == '__main__':
    keys = sys.argv[1:] or F.ORDER
    for k in keys: make(k, F.ORDER.index(k) + 1)
