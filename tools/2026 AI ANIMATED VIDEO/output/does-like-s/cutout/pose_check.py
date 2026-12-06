"""姿勢檢查圖：三人 × （開心比愛心＋飄愛心、不開心皺眉＋雙手交叉＋搖頭）。python cutout/pose_check.py"""
import os, sys, math, cairo
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import story1 as S
from story1 import K, E, hexc, W, H
E.FONT = 'Comic Relief'
def float_hearts(c, x, y, t, k=1.0):
    for i in range(3):
        ph = (t*0.9 + i/3) % 1; K.heart_shape(c, x + (i - 1)*60 + math.sin(ph*6 + i)*14, y - ph*150, 22*(0.6 + 0.6*ph)*k, lw=3)
def no_mark(c, x, y, s):
    c.new_path(); c.arc(x, y, s, 0, 6.3); c.set_source_rgba(*hexc('8a94a6')); c.fill_preserve(); S.stroke(c, 4)
    for a in (1, -1): c.move_to(x - s*0.45, y - a*s*0.45); c.line_to(x + s*0.45, y + a*s*0.45); c.set_line_cap(1); S.stroke(c, s*0.22, hexc('ffffff'))
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(surf); S.safari(c, 1.0, 'none')
GY, SC = 980, 0.95
top = dict(ken=-404 - 64*1.2, shuiling=-404 - 64*1.4, zunbo=-440 - 150)
for col, (nm, sc) in enumerate((('shuiling', SC*0.98), ('ken', SC), ('zunbo', SC))):
    for row, mode in enumerate(('yes', 'no')):
        x = 330 + col*640 + row*0 + (-150 if row == 0 else 150); t = 1.3 + col
        if mode == 'yes':
            K.draw(c, nm, t=t, pose='heart', expr='excited', mouth='X', x=x, y=GY, scale=sc); float_hearts(c, x, GY + top[nm]*sc - 20, t)
        else:
            K.draw(c, nm, t=t, pose='cross', expr='upset', mouth='X', x=x, y=GY, scale=sc, shake=1.0); no_mark(c, x + 120, GY + top[nm]*sc + 10, 34)
        E.text_c(c, ('Yes ♥' if mode == 'yes' else 'No ✗'), x, 80 if False else 60 + 0*row, 1, (0, 0, 0))
for col, nm in enumerate(('Shuiling', 'Ken', 'Zun-Bo')): E.text_c(c, nm, 330 + col*640, 90, 56, hexc('1d1240'))
surf.write_to_png(os.path.join(HERE, '..', 'renders', 'pose_check_v1.png')); print('ok')
