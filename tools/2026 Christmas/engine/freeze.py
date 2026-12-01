"""freeze.py — 停格檢查：timeline 裡每段 Seedance 在成片要真的在動；其他停格也列出來。
Every timeline clip must really move in the render; other freezes are listed too.
  python -X utf8 freeze.py s05:../renders/s05-v6.mp4 …
比對方法：成片每 0.5 秒抽格，和原影片同一時刻的格子比（縮小、只比上半部避開字幕）。
"""
import json, pathlib, re, subprocess, sys
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[1]
W, H = 96, 54
def grab(f, t):
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{t:.3f}', '-i', str(f), '-frames:v', '1', '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    return np.frombuffer(r, np.uint8).reshape(H, W).astype(float)[:38] if len(r) == W * H else None
bad = 0
for it in sys.argv[1:]:
    n, f = it.split(':', 1); tl = json.load(open(ROOT / 'timeline' / f'{n}.json', encoding='utf-8'))
    for c in tl.get('clips', []):
        src = ROOT / c['file']; ts = np.arange(0.2, c['dur'] - 0.1, 0.5 if c['dur'] > 2 else 0.25)
        A = [grab(f, c['t'] + x) for x in ts]; B = [grab(src, (c.get('from') or 0) + x) for x in ts]
        same = np.mean([abs(a - b).mean() for a, b in zip(A, B) if a is not None and b is not None])
        move = np.mean([abs(A[i] - A[i - 1]).mean() for i in range(1, len(A))]); mvs = np.mean([abs(B[i] - B[i - 1]).mean() for i in range(1, len(B))])
        ok = move > 0.5 * mvs and same < 8; bad += not ok
        print(n, c['file'], f'動量 成片 {move:.2f}／原片 {mvs:.2f}，和原片差 {same:.2f}', 'OK' if ok else '** 停格或不同步 **')
    out = subprocess.run(['ffmpeg', '-nostdin', '-i', f, '-vf', 'freezedetect=n=0.003:d=0.8', '-an', '-f', 'null', '-'], capture_output=True).stderr.decode('utf-8', 'ignore')
    fr = [(float(a), float(b)) for a, b in re.findall(r'freeze_start: ([\d.]+).*?freeze_duration: ([\d.]+)', out, re.S)]
    if fr: print(n, '畫面停住 >=0.8 秒：', [f'{a:.1f}（{d:.1f}s）' for a, d in fr])
sys.exit(1 if bad else 0)
