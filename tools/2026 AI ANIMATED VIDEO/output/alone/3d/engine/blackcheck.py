"""blackcheck.py — 逐格找「純黑方塊」（光照算出 NaN 被光暈擴成黑塊；11/28 棉被邊角踩到）。
每格縮成 192×108，純黑（RGB 都 < 4）超過 1% 就列出來。夜景底色不是純黑，所以正常畫面不會被抓到。
用法: python -I blackcheck.py <影片.mp4> [fps=24]
"""
import subprocess, sys
import numpy as np
f = sys.argv[1]; fps = float(sys.argv[2]) if len(sys.argv) > 2 else 24
W, H = 192, 108
p = subprocess.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
n = 0; bad = []
while True:
    b = p.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    a = np.frombuffer(b, np.uint8).reshape(H, W, 3)
    k = (a.max(axis=2) < 4).mean()
    if k > .01: bad.append((n, round(n / fps, 2), round(float(k), 3)))
    n += 1
print(f, 'frames', n, 'bad', len(bad))
for x in bad[:60]: print('  frame %d  t=%.2f  black=%.3f' % x)
