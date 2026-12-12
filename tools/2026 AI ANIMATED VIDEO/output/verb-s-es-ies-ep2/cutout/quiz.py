"""第二集 ③ 一天時間軸＋④ 三選一 5 題（畫風 J）。python cutout/quiz.py [--stills [秒…]] [--nokara] [名稱] → renders/<名稱>.mp4＋-720p.mp4
時間軸：8 格（第 1 格＝標題＋Ken 人偶，後 7 格＝故事段鏡頭的小畫面＋時鐘＋片語）；還沒唸到的只有時鐘和問號，學生可以先猜。題目：倒數 4 秒，揭曉後唸整句。"""
import sys, os, re, math
import numpy as np, cairo
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import story as S
from story import E, K, L, W, H, FPS, SR, RED, NAVY, KARA, SHOT, SH2, ease, lerp, clamp, hexc, rrect, stroke, fs, clock, flame, load_line, put, SFX, music, frames_of, surf_at
BLUE, COUNT = hexc('2a6fd6'), 4
# 每格：片語＝[(字, 是不是紅色)…]；crop＝(x, y, 寬)，比例 1.7；tc＝從影片第幾秒開始播（最能看出動作的那段）
CELL = [dict(ph=[('get', 0), ('s', 1), (' up', 0)], crop=(300, 70, 1230), tc=1.3), dict(ph=[('go', 0), ('es', 1), (' to school', 0)], crop=(170, 190, 1330), tc=0.3, ck=(1, -1)),
        dict(ph=[('has', 1), (' lunch', 0)], crop=(420, 0, 1150), tc=0.0), dict(ph=[('go', 0), ('es', 1), (' home', 0)], crop=(450, 130, 1330), tc=2.2, ck=(1, -1)),
        dict(ph=[('do', 0), ('es', 1), (' his homework', 0)], crop=(330, 10, 1200), tc=0.5), dict(ph=[('has', 1), (' dinner', 0)], crop=(180, 80, 1560), tc=1.5, ck=(-1, 1)),
        dict(ph=[('take', 0), ('s', 1), (' a shower', 0)], crop=(400, 0, 1130), tc=0.3)]
CW, CH, TW, TH = 430, 384, 400, 235
POS = [(255 + 470*(i % 4), 222 + 424*(i//4)) for i in range(8)]
QS = [dict(pre='He', post='up at six thirty.', ans=('get', 's'), opts=['getes', 'gets', 'get'], voice='Q1', pic=0),
      dict(pre='He', post='to school at seven thirty.', ans=('go', 'es'), opts=['gos', 'go', 'goes'], voice='Q2', pic=1),
      dict(pre='He', post='lunch at twelve.', ans=('', 'has'), opts=['has', 'haves', 'have'], voice='Q3', pic=2),
      dict(pre='She', post='her homework at five.', ans=('do', 'es'), opts=['dos', 'does', 'do'], voice='Q4', pic='s'),
      dict(pre='What time does he', post='a shower?', ans=('take', ''), opts=['takes', 'takees', 'take'], voice='S7Q', pic=6)]

def build():
    T = dict(lines=[]); t = 0.8; T['tl'] = [load_line('T0', t)]; t = T['tl'][0]['t1'] + 0.9
    for i in range(1, 8): ln = load_line(f'T{i}', t); T['tl'].append(ln); t = ln['t1'] + 0.95
    T['q0'] = t + 2.0; t = T['q0'] + 0.3; T['lines'] = list(T['tl']); T['quiz'] = []
    for i, q0 in enumerate(QS):
        q = dict(q0, t0=t)
        if i == 0: T['Q0'] = load_line('Q0', t + 0.5); T['lines'].append(T['Q0'])
        q['c0'] = (T['Q0']['t1'] + 1.0) if i == 0 else t + 2.0; q['rev'] = q['c0'] + COUNT; q['line'] = load_line(q['voice'], q['rev'] + 0.6); q['t1'] = q['line']['t1'] + 1.6; t = q['t1']; T['quiz'].append(q); T['lines'].append(q['line'])
    T['end'] = t + 0.4; n = int(T['end']*SR) + 1; voice = np.zeros(n, np.float32)
    for ln in T['lines']: put(voice, ln['audio'], ln['t0'])
    T['env'] = L.envelope(voice, FPS); au = voice.copy(); put(au, SFX['whoosh'](), 0.1)
    for ln in T['tl'][1:]: put(au, SFX['pop'](), ln['t0'] - 0.1); put(au, SFX['ding']()*0.6, ln['words'][1][0] + 0.12)
    for q in T['quiz']:
        put(au, SFX['whoosh']()*0.6, q['t0'])
        for k in range(COUNT): put(au, SFX['beep'](), q['c0'] + k)
        put(au, SFX['ding'](), q['rev'])
    au += music(n, T['env']); T['audio'] = np.clip(au, -1, 1); T['fr'] = [frames_of(s['clip']) for s in SHOT]; T['frs'] = frames_of(SH2); return T

def pic(c, files, tc, crop, x, y, w, h, r=18):
    """影片的一塊畫成圓角小圖，中心 (x, y)。"""
    cx, cy, cw = crop; k = w/cw; c.save(); rrect(c, x - w/2, y - h/2, w, h, r); c.clip(); c.translate(x - w/2, y - h/2); c.scale(k, k); c.set_source_surface(surf_at(files, min(tc, len(files)/FPS - 0.05)), -cx, -cy); c.get_source().set_filter(cairo.FILTER_GOOD); c.paint(); c.restore()
    rrect(c, x - w/2, y - h/2, w, h, r); stroke(c, 4, NAVY)

def rich(c, parts, x, y, size, maxw, col, red):
    E.font(c, size); tot = sum(c.text_extents(s).x_advance for s, _ in parts)
    if tot > maxw: size *= maxw/tot; E.font(c, size); tot = sum(c.text_extents(s).x_advance for s, _ in parts)
    x -= tot/2
    for s, r in parts: c.move_to(x, y); c.set_source_rgba(*(red if r else col)); c.show_text(s); x += c.text_extents(s).x_advance

def arrow(c, pts, on):
    col = hexc('ff9a3c') if on else hexc('c9bfae'); c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; stroke(c, 9, col)
    (x0, y0), (x1, y1) = pts[-2], pts[-1]; a = math.atan2(y1 - y0, x1 - x0); c.move_to(x1 + 12*math.cos(a), y1 + 12*math.sin(a)); [c.line_to(x1 + 15*math.cos(a + s*2.2), y1 + 15*math.sin(a + s*2.2)) for s in (1, -1)]; c.close_path(); c.set_source_rgba(*col); c.fill()

def timeline(c, t, T):
    g = cairo.LinearGradient(0, 0, W, H)
    for k, h in ((0, 'fff0cf'), (0.5, 'd9eefb'), (1, 'b9b4ea')): g.add_color_stop_rgba(k, *hexc(h))
    c.set_source(g); c.paint(); tl = T['tl']; cur = max([i for i, ln in enumerate(tl) if t >= ln['t0'] - 0.15], default=0)
    for i in range(1, 8):
        (x, y), (px, py) = POS[i], POS[i - 1]; on = i <= cur
        if i == 1: continue
        if y == py: arrow(c, [(px + CW/2 + 3, y), (x - CW/2 - 16, y)], on)
        else: m = (y + py)/2; arrow(c, [(px, py + CH/2 + 4), (px, m), (x, m), (x, y - CH/2 - 12)], on)
    # 第 1 格：標題＋Ken
    x, y = POS[0]; s = tl[0]; k = E.pop(t, 0.15); on = L.speaking(s['track'], t); c.save(); c.translate(x, y); c.scale(E.S(k), E.S(k)); rrect(c, -CW/2, -CH/2, CW, CH, 30); fs(c, hexc('ffe9b8'), 5)
    c.save(); rrect(c, -CW/2 + 3, -CH/2 + 3, CW - 6, CH - 6, 28); c.clip(); K.draw(c, 'ken', t=t, pose='wave' if t < tl[1]['t0'] else 'idle', expr='happy', mouth='X', blink=(t % 3.2 < 0.12), x=0, y=395, scale=1.02); c.restore()
    E.text_c(c, "Ken's Day", 0, -118, 74, NAVY); c.restore()
    for i in sorted(range(1, 8), key=lambda i: i == cur):                    # 正在唸的最後畫（放大時蓋在上面）
        d, s0 = CELL[i - 1], SHOT[i - 1]; x, y = POS[i]; ln = tl[i]; ka = E.pop(t, 0.3 + i*0.07); lit = t >= ln['t0'] - 0.15; kl = E.pop(t, ln['t0'] - 0.15) if lit else 0
        nxt = tl[i + 1]['t0'] - 0.3 if i < 7 else ln['t1'] + 0.7; z = 1 + 0.07*ease((t - ln['t0'] + 0.15)/0.25)*(1 - ease((t - nxt)/0.25)); h = s0['hm'][0] + s0['hm'][1]/60; lab = f"{s0['hm'][0]}:{s0['hm'][1]:02d}"; day = s0['day']
        c.save(); c.translate(x, y); c.scale(E.S(ka)*z, E.S(ka)*z); rrect(c, -CW/2 + 7, -CH/2 + 10, CW, CH, 30); c.set_source_rgba(0, 0, 0, 0.2); c.fill()
        rrect(c, -CW/2, -CH/2, CW, CH, 30); fs(c, (hexc('fffaf0') if day else hexc('2c2763')) if lit else hexc('efe8da'), 5)
        if z > 1.02: rrect(c, -CW/2, -CH/2, CW, CH, 30); stroke(c, 12, hexc('ff9a3c'))
        ty = -CH/2 + 15 + TH/2
        if lit:
            c.save(); c.translate(0, ty); c.scale(E.S(min(1, kl)), E.S(min(1, kl))); pic(c, T['fr'][i - 1], d['tc'] + max(0, min(t, nxt + 0.2) - ln['t0'] + 0.15), d['crop'], 0, 0, TW, TH); c.restore()
            sx, sy = d.get('ck', (-1, -1)); clock(c, t, sx*(CW/2 - 66), -CH/2 + 62 if sy < 0 else ty + TH/2 - 34, 50, h, 1, day)
            c.save(); rrect(c, CW/2 - 140, ty + TH/2 - 52, 122, 50, 14); fs(c, NAVY, 2); E.text_c(c, lab, CW/2 - 79, ty + TH/2 - 13, 40, (1, 1, 1)); c.restore()
            rich(c, d['ph'], 0, CH/2 - 42, 58, CW - 14, NAVY if day else (1, 1, 1, 1), RED if day else hexc('ff7d6e'))
        else: clock(c, t, 0, ty + 8, 88, h, 1, day); E.text_c(c, lab, 0, CH/2 - 42, 58, NAVY)
        c.restore()

def quiz(c, t, T, q, idx):
    S.day_sky(c, t, 0.3, sun=False); c.rectangle(0, 0, W, H); c.set_source_rgba(1, 1, 1, 0.62); c.fill(); rev = t >= q['rev']; kr = E.pop(t, q['rev']) if rev else 0
    k0 = E.pop(t, q['t0'] + 0.15); E.bigword(c, t, q['t0'] + 0.1, W/2, 150, 'Which word?', 100, col=(0.95, 0.5, 0.1)); E.text_c(c, f'{idx + 1} / 5', 1810, 75, 46, (0.2, 0.2, 0.3))
    # 左上：小畫面提示；右上：時鐘（第 5 題問幾點，所以是問號）
    c.save(); c.translate(300, 165); c.scale(E.S(k0), E.S(k0)); sh = q['pic'] == 's'; d = dict(crop=(420, 0, 1250), tc=0.3) if sh else CELL[q['pic']]; fl = T['frs'] if sh else T['fr'][q['pic']]; dur = len(fl)/FPS - d['tc'] - 0.1
    pic(c, fl, d['tc'] + min(dur, max(0, t - q['t0'])*0.8), d['crop'], 0, 0, 425, 250, 22); c.restore()
    s0 = SHOT[4 if sh else q['pic']]; ask = idx == 4
    clock(c, t, 1560, 165, 108, s0['hm'][0] + s0['hm'][1]/60, k0, s0['day'], q=ask)
    size = 104
    while True:
        E.font(c, size); sp = c.text_extents('a b').x_advance - c.text_extents('ab').x_advance; wpre, wpost = c.text_extents(q['pre']).x_advance, c.text_extents(q['post']).x_advance; wans = c.text_extents(''.join(q['ans'])).x_advance; wb = max(wans, size*2.5) + 24; tot = wpre + sp + wb + sp + wpost; cw = tot + 130
        if cw <= W - 100 or size <= 60: break
        size -= 2
    by = size*0.35; c.save(); c.translate(W/2, 440); c.scale(E.S(k0), E.S(k0)); rrect(c, -cw/2 + 8, -105 + 12, cw, 210, 36); c.set_source_rgba(0, 0, 0, 0.2); c.fill(); rrect(c, -cw/2, -105, cw, 210, 36); fs(c, hexc('fffaf0'), 6); x = -tot/2
    for w in q['pre'].split():                                              # 主詞藍色；第 5 題揭曉後 does 的 es 變紅＋小火苗（火已經在 does 身上，後面用原形）
        ad = c.text_extents(w).x_advance; c.move_to(x, by)
        if w == 'does' and rev: c.set_source_rgba(*NAVY); c.show_text('do'); c.set_source_rgba(*RED); c.show_text('es'); flame(c, x + ad*0.72, by - size*1.28, 96*max(0.01, kr), rot=0.1*math.sin(t*9)); E.font(c, size)
        else: c.set_source_rgba(*(BLUE if w.lower() in ('he', 'she') else NAVY)); c.show_text(w)
        x += ad + sp
    c.move_to(x + 4, by + 22); c.line_to(x + wb - 4, by + 22); stroke(c, 8, NAVY)
    if rev: c.save(); c.translate(x + wb/2, by); c.scale(E.S(kr), E.S(kr)); c.move_to(-wans/2, 0); c.set_source_rgba(*(NAVY if q['ans'][1] else hexc('1f8a3a'))); c.show_text(q['ans'][0]); c.set_source_rgba(*RED); c.show_text(q['ans'][1]); c.restore()
    c.move_to(x + wb + sp, by); c.set_source_rgba(*NAVY); c.show_text(q['post']); c.restore(); correct = ''.join(q['ans'])
    for i, o in enumerate(q['opts']):
        ko = E.pop(t, q['t0'] + 0.45 + i*0.12); ok = o == correct
        if ko <= 0: continue
        c.save(); c.translate(480 + i*480, 700 + math.sin(t*2.4 + i)*5); z = E.S(ko)*(1 + 0.08*kr if rev and ok else 1); c.scale(z, z); rrect(c, -199, -70, 410, 160, 78); c.set_source_rgba(0, 0, 0, 0.2); c.fill(); rrect(c, -205, -80, 410, 160, 78); c.set_source_rgba(*hexc('e9ffe6' if rev and ok else 'fffaf0')); c.fill_preserve(); stroke(c, 8 if rev and ok else 5, hexc('2fa84a' if rev and ok else 'f2a03a'))
        E.text_c(c, o, 0, 30, 88, NAVY)
        if rev and not ok: rrect(c, -210, -85, 420, 170, 80); c.set_source_rgba(1, 1, 1, 0.7); c.fill()
        if rev and ok: c.move_to(140, -100); c.line_to(168, -68); c.line_to(222, -136); stroke(c, 15, hexc('2fa84a'))
        c.restore()
    if q['c0'] <= t < q['rev']:
        el = t - q['c0']; c.new_path(); c.arc(W/2, 900, 70, 0, 6.3); c.set_source_rgba(0.1, 0.07, 0.2, 0.78); c.fill(); c.new_path(); c.arc(W/2, 900, 70, -math.pi/2, -math.pi/2 + 2*math.pi*(1 - el/COUNT)); stroke(c, 15, hexc('ffb02e')); E.text_c(c, str(COUNT - int(el)), W/2, 930, 84, (1, 1, 1))

def frame(c, t, T):
    X = 0.35
    if t < T['q0']:
        timeline(c, t, T)
        if KARA: S.karaoke(c, t, next((x for x in T['tl'] if x['t0'] - 0.15 <= t <= x['t1'] + 0.45), None))
        return
    i = next((k for k, q in enumerate(T['quiz']) if t < q['t1']), 4); quiz(c, t, T, T['quiz'][i], i)
    if t < T['q0'] + X: c.push_group(); timeline(c, T['q0'] - 0.01, T); c.pop_group_to_source(); c.paint_with_alpha(1 - (t - T['q0'])/X)

if __name__ == '__main__':
    T = build(); name = next((a for a in sys.argv[1:] if not a.startswith('--') and not re.match(r'^[\d.]+$', a)), 'quiz-trial-v1'); print('timeline', [(round(x['t0'], 2)) for x in T['tl']], 'q0', round(T['q0'], 2), [(round(q['t0'], 2), round(q['rev'], 2), round(q['t1'], 2)) for q in T['quiz']], 'end', round(T['end'], 2))
    if '--stills' in sys.argv:
        ts = [float(a) for a in sys.argv[sys.argv.index('--stills') + 1:] if re.match(r'^[\d.]+$', a)] or [1.2] + [x['words'][1][0] + 0.5 for x in T['tl'][1:]] + [T['q0'] - 0.3] + [v for q in T['quiz'] for v in (q['c0'] + 1.5, q['rev'] + 1.5)]
        S.stills(T, frame, ts, 'quiz_check.jpg'); sys.exit()
    S.render(T, frame, name)
