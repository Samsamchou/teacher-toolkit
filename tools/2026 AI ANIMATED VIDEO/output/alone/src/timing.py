"""timing.py — 〈Alone〉32 句句首（兩次 Whisper 逐字時間人工對出），輸出 data/lines.json，
並在每句 40% 處從原 MV 抽一格（frames/Lxx.jpg），做成 frames/contact-*.jpg。
check：asr＝逐字時間對上；est＝辨識不穩，依另一段副歌的間隔或段落位置推估（做試片時要聽校）。
用法: python -I src/timing.py
"""
import json, pathlib, subprocess, sys
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(__file__).resolve().parents[1]
MV = str(root.parents[1] / '資料' / 'Alan Walker - Alone' / 'Alan Walker - Alone.mp4')
lyr = [l for l in (root / 'sources' / 'lyrics.txt').read_text(encoding='utf-8').splitlines() if l.strip()]
V1, C1, P1, V2, C2, P2 = 'Verse 1', 'Chorus 1', 'Post-Chorus 1', 'Verse 2', 'Chorus 2', 'Post-Chorus 2'
# (句首, 句尾或 None＝下一句句首, 段落, check)
T = [
 (4.00, 9.6, V1, 'asr'), (9.90, 12.5, V1, 'asr'), (12.70, 19.8, V1, 'asr'), (20.50, 22.6, V1, 'asr'),
 (22.80, None, C1, 'asr'), (26.80, None, C1, 'asr'), (28.70, None, C1, 'asr'), (31.10, None, C1, 'asr'),
 (33.70, 36.5, C1, 'asr'), (36.70, None, C1, 'asr'), (38.56, None, C1, 'asr'), (41.10, 44.5, C1, 'est'),
 (50.50, 54.5, P1, 'asr'), (60.30, 64.5, P1, 'asr'),
 (68.74, 71.6, V2, 'asr'), (72.50, 74.6, V2, 'est'), (75.50, 80.8, V2, 'asr'), (82.50, 84.6, V2, 'est'),
 (94.80, None, C2, 'asr'), (98.55, None, C2, 'asr'), (100.45, None, C2, 'asr'), (102.90, None, C2, 'asr'),
 (105.40, None, C2, 'est'), (108.20, None, C2, 'asr'), (110.38, None, C2, 'asr'), (112.90, 116.4, C2, 'asr'),
 (122.20, 126.4, P2, 'asr'), (132.10, 136.0, P2, 'asr'),
 (136.14, None, P2, 'asr'), (141.26, 145.6, P2, 'est'), (145.86, None, P2, 'asr'), (150.90, 155.5, P2, 'est'),
]
assert len(T) == len(lyr) == 32, (len(T), len(lyr))
lines = []
for i, (s, e, sec, c) in enumerate(T):
    lines.append({'n': i + 1, 'start': s, 'end': e if e else T[i + 1][0], 'section': sec, 'check': c, 'text': lyr[i]})
extra = [('intro', 1.5), ('drop1-a', 46.5), ('drop1-b', 57), ('drop1-c', 66), ('inst2-a', 87), ('inst2-b', 91),
         ('drop2-a', 119), ('drop2-b', 129), ('outro-a', 158), ('outro-b', 162)]
(root / 'data' / 'lines.json').write_text(json.dumps({'lines': lines, 'extra': extra}, ensure_ascii=False, indent=1), encoding='utf-8')
fr = root / 'frames'; fr.mkdir(exist_ok=True)
shots = [(f"L{l['n']:02d}", l['start'] + 0.4 * (l['end'] - l['start'])) for l in lines] + extra
for name, t in shots:
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{t:.2f}', '-i', MV, '-frames:v', '1', '-vf', 'scale=480:-1', str(fr / f'{name}.jpg')], check=True)
from PIL import Image, ImageDraw, ImageFont
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 22)
for k in range(0, len(shots), 24):
    sheet = Image.new('RGB', (480 * 6, 270 * 4), 'black')
    for j, (n, t) in enumerate(shots[k:k + 24]):
        im = Image.open(fr / f'{n}.jpg').convert('RGB'); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, 190, 30], fill='black'); d.text((6, 3), f'{n} {t:.1f}s', fill='yellow', font=font)
        sheet.paste(im, ((j % 6) * 480, (j // 6) * 270))
    sheet.save(fr / f'contact-{k // 24 + 1}.jpg', quality=85)
print('ok', len(lines), 'lines,', len(shots), 'frames')
