"""extract_frames.py — 把剪影猜句動畫（0～act 秒）和默劇（1280×720、24 fps）切成 30 fps、1184×666 的 JPG，給 render_v1.py 用。
輸出 frames/clip-<key>/f0001.jpg…、frames/mime-<key>/f0001.jpg…；已存在就略過。"""
import subprocess, pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
CLIP = {'jogging': ('Q02_go-jogging', 10), 'music': ('Q05_listen-to-music', 10), 'baseball': ('Q01_play-baseball', 10),
        'basketball': ('Q06_play-basketball', 10), 'bike': ('Q04_ride-a-bike', 11), 'english': ('Q09_study-English', 10),
        'internet': ('Q07_surf-the-Internet', 10), 'tv': ('Q03_watch-TV', 10), 'camping': ('Q10_go-camping', 11),
        'games': ('Q08_play-online-games', 10), 'recorder': ('Q11_play-the-recorder', 11)}
GUESS = HERE.parent.parent / 'free-time-guess' / 'renders' / 'final'
MIME = HERE.parents[3] / '2026 REA Games' / '3D planet' / '資料' / 'freetime' / 'clues' / 'video' / 'final'
jobs = [(f'clip-{k}', GUESS / f'{n}.mp4', a) for k, (n, a) in CLIP.items()]
jobs += [(f'mime-{k}', MIME / f'{k}.mp4', None) for k in ('jogging', 'baseball', 'basketball', 'bike', 'camping', 'recorder', 'tv')]
for name, src, dur in jobs:
    out = HERE / 'frames' / name
    if out.exists() and any(out.iterdir()): continue
    out.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', str(src)] + (['-t', str(dur)] if dur else []) +
                   ['-vf', 'fps=30,scale=1184:666:flags=lanczos', '-q:v', '3', str(out / 'f%04d.jpg')], check=True)
    print(name, len(list(out.glob('*.jpg'))), flush=True)
