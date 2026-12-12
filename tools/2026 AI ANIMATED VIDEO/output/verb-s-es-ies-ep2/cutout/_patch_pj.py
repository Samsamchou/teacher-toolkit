"""紀錄：cast.py 加「睡衣 Ken」（kenpj，S8 晚安用；配色照起床鏡頭：深藍上衣、橘領、橘袖口、橘釦子，沒有護目鏡）。已執行過。"""
import pathlib, ast
p = pathlib.Path(__file__).with_name('cast.py'); s = p.read_text(encoding='utf-8')
if 'kenpj' not in s:
    a = "NAMES = dict("; assert s.count(a) == 1
    s = s.replace(a, "CAST['kenpj'] = dict(CAST['ken'], goggles=False, top='pajama', sleevec=None, cuffc=hexc('f28a2e'))\n" + a)
    a = "    elif top == 'cardigan':"; assert s.count(a) == 1
    s = s.replace(a, """    elif top == 'pajama':   # Ken 睡衣
        shade(c, lambda: torso_path(c, P, bot=hip + 22), sd, tc, darker(tc))
        c.new_path(); c.move_to(-20, sh - 18); c.curve_to(-12, sh + 8, 12, sh + 8, 20, sh - 18); stroke(c, 11); c.new_path(); c.move_to(-20, sh - 18); c.curve_to(-12, sh + 8, 12, sh + 8, 20, sh - 18); stroke(c, 7, hexc('f28a2e'))
        for y in (sh + 34, sh + 72, sh + 110): c.new_path(); c.arc(0, y, 5, 0, 6.3); fs(c, hexc('f28a2e'), 2)
""" + a)
    a = "    if d['top'] == 'tunic' and side < 0:"; assert s.count(a) == 1
    s = s.replace(a, """    if d.get('cuffc'):
        c.save(); c.translate(hx, hy); c.rotate(math.atan2(-(hx - ex), hy - ey)); rrect(c, -P['aw']*0.62, -P['hr'] - 10, P['aw']*1.24, 14, 4); fs(c, d['cuffc'], 2.4); c.restore()
""" + a)
    ast.parse(s); p.write_text(s, encoding='utf-8')
