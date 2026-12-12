"""第二集故事段 Ken's Day（畫風 J）：S0 開場（人偶）→ S1–S7 七個動作（問句＋問號時鐘 → KIE 鏡頭＋時鐘指到時間 → 回答）→ S8 晚安（人偶）。
  python cutout/story.py [--stills [秒…]] [--nokara] [名稱]   → renders/<名稱>.mp4＋-720p.mp4；--stills 只出 renders/story_check.jpg
共用元件在 common.py（第一集 story1.py 原檔）。英文稿：英文稿-draft-20261211.md。② 上學、⑥ 晚餐用 480p 放大版（老師 12/12 決定）。
座標：螢幕 1920×1080。SHOT 的 dy＝畫面往上移幾 px（腳不被字幕蓋到，底下用鏡射補）；clk／card＝時鐘、動詞卡的位置（不擋臉和動作）。
"""
import sys, os, math, json, subprocess, re, glob, tempfile
import numpy as np, cairo, soundfile as sf
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); sys.path.insert(0, HERE)
import cast as K, lipsync as L
import common as S1
from common import verb_card, SFX, tone, put, music, load_line, flame, to_img
from cast import E, hexc, rrect, poly, stroke, fs, LINE
W, H, FPS, SR = 1920, 1080, 30, L.SR
RED, NAVY, ORANGE = hexc('e8413c'), hexc('1d1240'), hexc('ffb347')
SUF = dict(gets='s', goes='es', does='es', takes='s', has='has')
ease, lerp, clamp = E.ease, E.lerp, E.clamp
TMP = os.path.join(tempfile.gettempdir(), 'verbs-ep2-story-frames'); KIE = os.path.join(ROOT, 'renders', 'kie')
KARA = '--nokara' not in sys.argv
THINK, FLY = 1.3, 0.8                                   # 問完停幾秒（學生想）、時鐘飛到角落的秒數
# hm＝時刻、day＝太陽或月亮、verb＝(字幹, 字尾)（has 用變身卡）、who＝誰回答
SHOT = [dict(key='getup', clip='getup_720p_1.mp4', n=1, hm=(6, 30), day=True, verb=('get', 's'), who='mom', dy=0, clk=(215, 190), card=(1640, 640)),
        dict(key='school', clip='school_480p_1.mp4', n=2, hm=(7, 30), day=True, verb=('go', 'es'), who='mom', dy=95, clk=(1700, 190), card=(1270, 150)),
        dict(key='lunch', clip='lunch_720p_1.mp4', n=3, hm=(12, 0), day=True, verb=('have', 'has'), who='shuiling', dy=22, clk=(1710, 190), card=(1385, 190), cs=112),
        dict(key='home', clip='home_720p_1.mp4', n=4, hm=(4, 0), day=True, verb=('go', 'es'), who='shuiling', dy=45, clk=(1700, 190), card=(1270, 150)),
        dict(key='homework', clip='homework_720p_1.mp4', n=5, hm=(5, 0), day=True, verb=('do', 'es'), who='mom', dy=0, clk=(1690, 530), card=(230, 640)),
        dict(key='dinner', clip='dinner_480p_2.mp4', n=6, hm=(6, 30), day=False, verb=('have', 'has'), who='mom', dy=0, clk=(150, 170), card=(1705, 88), cs=96),
        dict(key='shower', clip='shower_720p_1.mp4', n=7, hm=(8, 0), day=False, verb=('take', 's'), who='mom', dy=0, clk=(1745, 250), card=(960, 660))]
SH2 = 'shuiling_homework_720p_ep1.mp4'                  # S5 分割畫面右邊：第一集的水鈴寫功課鏡頭


# ---------- 影片 ----------
def frames_of(clip):
    src = os.path.join(KIE, clip); od = os.path.join(TMP, os.path.splitext(clip)[0]); os.makedirs(od, exist_ok=True); fl = sorted(glob.glob(os.path.join(od, 'f_*.png')))
    if not fl or os.path.getmtime(fl[0]) < os.path.getmtime(src):
        for f in fl: os.remove(f)
        vf = f'fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}' + (',unsharp=5:5:0.6' if '480p' in clip else '')
        subprocess.run(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-i', src, '-vf', vf, os.path.join(od, 'f_%04d.png')], check=True); fl = sorted(glob.glob(os.path.join(od, 'f_*.png')))
    return fl
_c = {}
def surf_at(files, tc):
    f = files[max(0, min(len(files) - 1, int(tc*FPS + 1e-6)))]
    if f not in _c:
        if len(_c) > 6: _c.pop(next(iter(_c)))
        _c[f] = cairo.ImageSurface.create_from_png(f)
    return _c[f]
def draw_clip(c, s, tc, zoom=1.0, cx=W/2, cy=H/2):
    sf_ = surf_at(s['files'], tc); dy = s['dy']; c.save(); c.translate(W/2, H/2); c.scale(zoom, zoom); c.translate(-cx, -cy - dy)
    c.set_source_surface(sf_, 0, 0); c.paint()
    if dy or zoom > 1:                                                      # 往上移後底下露出的一條：把最下面 100 px 的地面往下拉長（不用鏡射，草地邊線才不會變尖角）
        y0 = H - 100; c.save(); c.rectangle(0, y0, W, 100 + dy + 70); c.clip(); c.translate(0, y0); c.scale(1, (100 + dy + 70)/100); c.translate(0, -y0); c.set_source_surface(sf_, 0, 0); c.get_source().set_extend(cairo.EXTEND_PAD); c.paint(); c.restore()
    c.restore()


# ---------- 時鐘 ----------
def clock(c, t, x, y, r, hours, k=1.0, day=True, label=None, q=False):
    if k <= 0: return
    c.save(); c.translate(x, y); c.scale(E.S(k), E.S(k))
    c.new_path(); c.arc(7, 10, r*1.05, 0, 6.3); c.set_source_rgba(0, 0, 0, 0.28); c.fill()
    c.new_path(); c.arc(0, 0, r, 0, 6.3); c.set_source_rgba(*hexc('fffaf0')); c.fill_preserve(); stroke(c, r*0.1, NAVY)
    for i in range(12):
        a = i/12*2*math.pi; c.new_path(); c.arc(math.sin(a)*r*0.8, -math.cos(a)*r*0.8, r*(0.035 if i % 3 else 0.06), 0, 6.3); c.set_source_rgba(*NAVY); c.fill()
    if q: E.text_c(c, '?', 0, r*0.42, r*1.25, RED)
    else:
        for a, ln, w, col in ((hours/12*2*math.pi, 0.48, 0.1, NAVY), ((hours % 1)*2*math.pi, 0.72, 0.065, RED)): c.move_to(0, 0); c.line_to(math.sin(a)*r*ln, -math.cos(a)*r*ln); stroke(c, r*w, col)
        c.new_path(); c.arc(0, 0, r*0.07, 0, 6.3); c.set_source_rgba(*NAVY); c.fill()
        bx, by = r*0.84, -r*0.84                                             # 右上角：太陽（白天）／月亮（晚上）
        if day:
            for i in range(8): a = i/8*2*math.pi + t; c.move_to(bx + math.cos(a)*r*0.28, by + math.sin(a)*r*0.28); c.line_to(bx + math.cos(a)*r*0.37, by + math.sin(a)*r*0.37); stroke(c, r*0.05, hexc('ff9a3c'))
            c.new_path(); c.arc(bx, by, r*0.23, 0, 6.3); fs(c, hexc('ffc93c'), 3)
        else:
            c.new_path(); c.arc(bx, by, r*0.31, 0, 6.3); fs(c, hexc('2a2560'), 3); c.new_path(); c.arc(bx, by, r*0.21, 0, 6.3); c.set_source_rgba(*hexc('ffe48a')); c.fill(); c.new_path(); c.arc(bx + r*0.1, by - r*0.06, r*0.18, 0, 6.3); c.set_source_rgba(*hexc('2a2560')); c.fill()
    c.restore()
    if label and label[1] > 0:
        s = E.S(label[1]); c.save(); c.translate(x, y + r + 46); c.scale(s, s); E.font(c, 66); w = c.text_extents(label[0]).x_advance + 44
        rrect(c, -w/2, -40, w, 80, 24); fs(c, NAVY, 3); E.text_c(c, label[0], 0, 23, 66, (1, 1, 1)); c.restore()


# ---------- 字 ----------
def words_row(c, seg, t, size, y, rows=1, box=True):
    """卡拉 OK 一行：唸到變黃、動詞字尾永遠紅色。回傳每個字的 (x, 寬)。"""
    E.font(c, size); ws = seg['text'].split(); sp = c.text_extents('a b').x_advance - c.text_extents('ab').x_advance; wd = [c.text_extents(w).x_advance for w in ws]; tot = sum(wd) + sp*(len(ws) - 1); x = W/2 - tot/2
    if box: rrect(c, x - size*0.62, y - size*1.2, tot + size*1.24, size*1.62, size*0.32); c.set_source_rgba(0.1, 0.07, 0.1, 0.82); c.fill()
    out = []
    for i, w in enumerate(ws):
        on = i < len(seg['words']) and t >= seg['words'][i][0]; col = hexc('ffd84a') if on else (1, 1, 1, 1); suf = SUF.get(re.sub(r'[^A-Za-z]', '', w).lower()); m = re.match(r"([A-Za-z']+)(.*)", w)
        c.move_to(x, y)
        if suf and m:
            c.set_source_rgba(*col); c.show_text(m.group(1)[:-len(suf)]); c.set_source_rgba(*hexc('ff6a5c')); c.show_text(suf); c.set_source_rgba(*col); c.show_text(m.group(2))
        else: c.set_source_rgba(*col); c.show_text(w)
        out.append((x, wd[i])); x += wd[i] + sp
    return out
def karaoke(c, t, seg):
    if seg and seg['t0'] - 0.15 <= t <= seg['t1'] + 0.45: words_row(c, seg, t, 58, H - 84 - 28)       # 底邊離畫面底 ≥84
def has_card(c, t, t0, x, y, size=130):
    """have 變身 → 紅色 has（和講解段的魔法雪人一致：整個字換掉，不是加 s）。"""
    ta = t0 - 0.55
    if t < ta: return
    k = E.pop(t, ta); hit = t0 + 0.1; E.font(c, size); w = c.text_extents('have').x_advance + 110; h = size*1.5
    c.save(); c.translate(x, y); c.rotate(-0.03); c.scale(E.S(k), E.S(k))
    rrect(c, -w/2 + 10, -h/2 + 12, w, h, 36); c.set_source_rgba(0, 0, 0, 0.28); c.fill(); rrect(c, -w/2, -h/2, w, h, 36); fs(c, hexc('fffaf0'), 7)
    if t < hit: E.text_c(c, 'have', 0, size*0.34, size, NAVY)
    else:
        p = clamp((t - hit)/0.7); sc = E.S(E.pop(t, hit, 0.4))*(1 + 0.25*(1 - p)); c.save(); c.scale(sc, sc); E.font(c, size); tw = c.text_extents('has').x_advance; c.move_to(-tw/2, size*0.34); c.text_path('has'); c.set_source_rgba(*RED); c.fill(); c.restore()
        if p < 1:
            rs = np.random.RandomState(4)
            for i in range(16):
                a = rs.rand()*6.28; d = size*(0.3 + 1.5*ease(p))*(0.6 + 0.5*rs.rand()); c.new_path(); c.arc(math.cos(a)*d*1.25, math.sin(a)*d*0.8, size*(0.2 + 0.12*rs.rand())*(1 - 0.5*p), 0, 6.3); c.set_source_rgba(*(hexc('fff2c0') if i % 3 else hexc('e6dcff'))[:3], 0.85*(1 - p)); c.fill()
    c.restore()
def talker(c, t, seg, env, who, x=150, y=900, r=112):
    """左下角圓框：回答的人（媽媽／水鈴）對嘴說話。"""
    a, b = seg['t0'] - 0.45, seg['t1'] + 0.7
    if not a <= t <= b: return
    k = E.pop(t, a)*(1 - ease((t - (b - 0.22))/0.22)); d = K.CAST[who]; P = d['P']; sc = (0.94 if who == 'mom' else 0.80)*r/P['R']*0.62; on = L.speaking(seg['track'], t)
    c.save(); c.translate(x, y); c.scale(E.S(k), E.S(k)); c.new_path(); c.arc(5, 8, r + 4, 0, 6.3); c.set_source_rgba(0, 0, 0, 0.3); c.fill()
    c.new_path(); c.arc(0, 0, r, 0, 6.3); c.set_source_rgba(*hexc('fff0d2' if who == 'mom' else 'dff1ff')); c.fill_preserve(); c.save(); c.clip()
    K.draw(c, who, t=t, pose='idle', expr='happy', mouth=L.mouth_at(seg['track'], env, t) if on else 'X', blink=(t % 3.1 < 0.12) and not on, x=0, y=(-P['hy'])*sc + (8 if who == 'mom' else 26), scale=sc); c.restore()
    c.new_path(); c.arc(0, 0, r, 0, 6.3); stroke(c, 9, ORANGE); c.restore()


def name_tag(c, t, t0, x, y, s): c.save(); c.translate(x, y); c.scale(1.5, 1.5); E.tag(c, t, t0, 0, 0, s, None, rot=-0.03); c.restore()


# ---------- 時間軸 ----------
def build():
    T = {}; T['S00'] = load_line('S00', 3.0); t = T['S00']['t1'] + 1.5; T['shots'] = []; hprev = 6.0
    for s0 in SHOT:
        s = dict(s0); n = s['n']; s['files'] = frames_of(s['clip']); d = len(s['files'])/FPS; s['t0'] = t
        q = s['q'] = load_line(f'S{n}Q', t + 0.7); s['c0'] = q['t1'] + THINK; a = s['a'] = load_line(f'S{n}A', s['c0'] + FLY + 0.5)
        s['vt'] = a['words'][1][0]; s['t1'] = max(s['c0'] + d, a['t1'] + 1.5); s['d'] = d
        h = s['hm'][0] + s['hm'][1]/60; s['h1'] = h; s['h0'] = h - 1.5
        if n == 2:                                                            # She goes to school, too.：同一鏡再播一次，鏡頭推近到水鈴
            s['b0'] = s['t1']; s['b'] = load_line('S2B', s['b0'] + 0.9); s['t1'] = s['b']['t1'] + 1.4
        if n == 5:                                                            # 左 Ken、右水鈴一起寫功課
            s['b0'] = s['t1']; s['b'] = load_line('S5B', s['b0'] + 0.9); s['t1'] = s['b']['t1'] + 1.6; s['files2'] = frames_of(SH2)
        T['shots'].append(s); t = s['t1']
    T['e0'] = t; T['S80'] = load_line('S80', t + 1.3); T['end'] = T['S80']['t1'] + 2.6
    lines = [T['S00'], T['S80']] + [x for s in T['shots'] for x in (s['q'], s['a'], s.get('b')) if x]; T['lines'] = lines
    n = int(T['end']*SR) + 1; voice = np.zeros(n, np.float32)
    for ln in lines: put(voice, ln['audio'], ln['t0'])
    T['env'] = L.envelope(voice, FPS); au = voice.copy()
    put(au, SFX['whoosh'](), 0.2); put(au, SFX['ding'](), 1.0)
    rs = np.random.RandomState(8)
    for s in T['shots']:
        put(au, SFX['whoosh']()*0.6, s['t0'] - 0.1); put(au, SFX['pop'](), s['t0'] + 0.35); put(au, SFX['ding']()*0.6, s['q']['words'][2][0])
        for i in range(3): put(au, SFX['beep']()*0.55, s['q']['t1'] + 0.2 + i*0.4)
        put(au, SFX['whoosh']()*0.7, s['c0'] + 0.1); put(au, SFX['ding'](), s['c0'] + FLY); put(au, SFX['ding'](), s['vt'] + 0.12)
        if 'b' in s: put(au, SFX['whoosh']()*0.6, s['b0'] - 0.1); put(au, SFX['ding'](), s['b']['words'][1][0] + 0.12)
        if s['key'] == 'shower':                                              # 水聲：柔和的雜訊，頭尾淡入淡出
            m = int((s['t1'] - s['c0'])*SR); w = np.convolve(rs.randn(m), np.ones(5)/5, 'same'); w *= np.minimum(1, np.arange(m)/SR/0.4)*np.minimum(1, (m - np.arange(m))/SR/0.4)*0.02; put(au, w.astype(np.float32), s['c0'])
    au += music(n, T['env']); T['audio'] = np.clip(au, -1, 1); return T


# ---------- 場景 ----------
def day_sky(c, t, p, sun=True):
    """開場背景：p 0→1 天空從早上走到晚上，太陽下山、月亮升起。"""
    stops = [(0, 'ffcf8a', 'fff0cf'), (0.3, '7fc0ee', 'dff1fb'), (0.6, '6fb0ea', 'e2f2fa'), (0.8, 'f39a5c', 'ffd9a0'), (1.0, '1d2250', '4a4486')]
    for (a, t1, b1), (b, t2, b2) in zip(stops, stops[1:]):
        if p <= b: k = clamp((p - a)/(b - a)); top = [lerp(x, y, k) for x, y in zip(hexc(t1), hexc(t2))]; bot = [lerp(x, y, k) for x, y in zip(hexc(b1), hexc(b2))]; break
    g = cairo.LinearGradient(0, 0, 0, 760); g.add_color_stop_rgba(0, *top); g.add_color_stop_rgba(1, *bot); c.rectangle(0, 0, W, H); c.set_source(g); c.fill()
    if p > 0.82: E.stars(c, 0.8*(p - 0.82)/0.18)
    def arc(q): return lerp(150, 1770, q), 620 - 470*math.sin(math.pi*q)
    x, y = arc(clamp(p/0.85)); y += 500*max(0, p - 0.72)/0.28
    if not sun: y = -400
    for i in range(12): a = i*math.pi/6 + t*0.3; c.move_to(x + 96*math.cos(a), y + 96*math.sin(a)); c.line_to(x + 124*math.cos(a), y + 124*math.sin(a)); stroke(c, 8, hexc('ffd24a'))
    c.new_path(); c.arc(x, y, 76, 0, 6.3); fs(c, hexc('ffd24a'), 3)
    if p > 0.8:
        my = lerp(760, 190, ease((p - 0.8)/0.2)); c.push_group(); c.new_path(); c.arc(1500, my, 72, 0, 6.3); c.set_source_rgba(*hexc('ffe9a0')); c.fill(); c.set_operator(cairo.OPERATOR_DEST_OUT); c.new_path(); c.arc(1532, my - 20, 62, 0, 6.3); c.set_source_rgba(0, 0, 0, 1); c.fill(); c.set_operator(cairo.OPERATOR_OVER); c.pop_group_to_source(); c.paint()
    if sun: E.cloud(c, 300 + t*6, 180, 1.2, (1, 1, 1, 0.75*(1 - 0.7*clamp((p - 0.8)*5)))); E.cloud(c, 1250 + t*4, 250, 1.0, (1, 1, 1, 0.7*(1 - 0.7*clamp((p - 0.8)*5))))   # 題目頁（sun=False）不畫雲：會飄到標題和時鐘後面，方角底像白色方塊
    dk = 1 - 0.5*clamp((p - 0.75)/0.25); cl = lambda h: tuple(v*dk for v in hexc(h)[:3]) + (1,)
    for i in range(-1, 8): x = i*300; c.new_path(); c.move_to(x - 270, 700); c.curve_to(x - 120, 520 - 40*(i % 2), x + 120, 520 - 40*(i % 2), x + 270, 700); c.close_path(); fs(c, cl('8fb98a' if i % 2 else '9fc695'), 2.6)
    for x, col in ((250, 'd9604e'), (1560, '4f78c4'), (1740, 'e08a3c')):     # 小房子
        c.rectangle(x - 70, 600, 140, 110); fs(c, cl('f6ead6'), 3); poly(c, [(x - 90, 602), (x, 530), (x + 90, 602)]); fs(c, cl(col), 3); c.rectangle(x - 20, 640, 40, 40); fs(c, hexc('ffe48a') if p > 0.78 else cl('9fd0ec'), 2.6)
    g = cairo.LinearGradient(0, 690, 0, H); g.add_color_stop_rgba(0, *cl('86bd68')); g.add_color_stop_rgba(1, *cl('5f9a4a')); c.rectangle(0, 690, W, H); c.set_source(g); c.fill(); c.move_to(0, 690); c.line_to(W, 690); stroke(c, 3)

def intro(c, t, T):
    s = T['S00']; w = s['words']; tday = w[3][0]; p = 0.06 + 0.2*clamp(t/tday) + 0.74*ease((t - tday)/max(0.1, s['t1'] + 0.9 - tday)); day_sky(c, t, clamp(p))
    if t < 2.4:
        c.rectangle(0, 0, W, H); c.set_source_rgba(0.12, 0.08, 0.3, 0.55*(1 - ease((t - 2.1)/0.3))); c.fill()
        k = 1 - ease((t - 2.1)/0.3)
        if k > 0: c.push_group(); E.bigword(c, t, 0.2, W/2, 420, "Ken's Day", 190); clock(c, t, W/2, 690, 120, 6.5 + t*2.2, E.pop(t, 0.9), True); c.pop_group_to_source(); c.paint_with_alpha(k)
        return
    k = E.pop(t, 2.4, 0.4); on = L.speaking(s['track'], t); hi = t < w[2][0] + 0.2; pose = 'wave' if hi else ('present' if t >= tday - 0.1 else 'idle')
    c.save(); c.translate(960, 850); c.save(); c.scale(1, 0.16); c.new_path(); c.arc(0, 0, 150, 0, 6.3); c.restore(); c.set_source_rgba(0, 0, 0, 0.22); c.fill(); c.restore()
    K.draw(c, 'ken', t=t, pose=pose, expr='happy', mouth=L.mouth_at(s['track'], T['env'], t) if on else 'X', blink=(t % 3.3 < 0.12) and not on, x=960, y=lerp(1400, 850, clamp(k)) , scale=1.42)
    if w[2][0] <= t < tday + 0.2: name_tag(c, t, w[2][0], 1270, 330, 'Ken')

_bg = {}
def night(c, t, T):
    if 'n' not in _bg:
        im = Image.open(os.path.join(ROOT, 'assets', 'bg_bedroom_night.png')).convert('RGB'); r = max(W/im.width, H/im.height); im = im.resize((round(im.width*r), round(im.height*r)), Image.LANCZOS).crop((0, 0, W, H))
        b = np.ascontiguousarray(np.dstack([np.array(im)[..., ::-1], np.full((H, W), 255, np.uint8)])); _bg['n'] = cairo.ImageSurface.create_for_data(memoryview(b), cairo.FORMAT_ARGB32, W, H, W*4); _bg['b'] = b
    c.set_source_surface(_bg['n'], 0, 0); c.paint(); s = T['S80']; on = L.speaking(s['track'], t)
    K.draw(c, 'kenpj', t=t, pose='wave' if s['t0'] - 0.5 <= t <= s['t1'] + 0.9 else 'idle', expr='happy', mouth=L.mouth_at(s['track'], T['env'], t) if on else 'X', blink=(t % 2.9 < 0.14) and not on, x=1180, y=1330, scale=2.1)
    dk = ease((t - (T['end'] - 1.3))/0.9)                                    # 關燈
    if dk > 0: c.rectangle(0, 0, W, H); c.set_source_rgba(0.04, 0.04, 0.16, 0.96*dk); c.fill()

def half(c, files, tc, x0, sx, fill_y=None):
    """分割畫面的一半：把影片從 sx 起裁 960 寬畫到 x0。fill_y＝這一列以下補桌子的素色（遮掉桌下的凳子和腳）。"""
    im = surf_at(files, tc); c.save(); c.rectangle(x0, 0, W/2, H); c.clip(); c.set_source_surface(im, x0 - sx, 0); c.paint()
    if fill_y: d = im.get_data(); o = (fill_y + 6)*im.get_stride() + (int(sx) + 40)*4; c.set_source_rgb(d[o + 2]/255, d[o + 1]/255, d[o]/255); c.rectangle(x0, fill_y, W/2, H); c.fill()
    c.restore()

def shot(c, s, t, T):
    tc = t - s['c0']; env = T['env']; lab = f"{s['hm'][0]}:{s['hm'][1]:02d}"; sb = 'b' in s and t >= s['b0']
    if sb and s['n'] == 2: kz = ease((t - s['b0'])/0.9); draw_clip(c, s, (t - s['b0'])*0.95, 1 + 0.2*kz, lerp(W/2, 850, kz), lerp(H/2, 582, kz))
    elif sb:
        tb = t - s['b0']; half(c, s['files'], tb, 0, 480); half(c, s['files2'], tb + 0.2, W/2, 580, 888); c.rectangle(W/2 - 7, 0, 14, H); c.set_source_rgba(*hexc('fffaf0')); c.fill()
    else: draw_clip(c, s, max(0, tc)*s['d']/max(s['d'], (s.get('b0') or s['t1']) - s['c0']))
    E.vignette(c, 0.18)
    # 問句階段：畫面變暗＋大問句＋問號時鐘
    kq = 1 - ease((t - s['c0'])/0.45)
    if kq > 0: c.rectangle(0, 0, W, H); c.set_source_rgba(0.1, 0.06, 0.26, 0.52*kq); c.fill()
    kf = ease((t - s['c0'])/FLY); landed = t >= s['c0'] + FLY
    qx, qy, qr = 960, (720 if KARA else 560), (150 if KARA else 210); cx, cy = s['clk']
    if sb and s['n'] == 5: cx, cy = 960, 190
    if sb and s['n'] == 2: cx, cy = 1700, 190
    r = lerp(qr, 118, kf); ku = clamp((t - s['c0'])/FLY); x, y = lerp(qx, cx, ease(ku/0.62)), lerp(qy, cy, ease((ku - 0.32)/0.68))
    clock(c, t, x, y, r, lerp(s['h0'], s['h1'], ease((t - s['c0'])/FLY)), E.pop(t, s['t0'] + 0.35)*(1 + (0.03*math.sin(t*7) if kf <= 0 else 0)), s['day'], (lab, E.pop(t, s['c0'] + FLY)) if landed else None, q=kf < 0.08)
    if KARA and kq > 0 and t >= s['t0'] + 0.35:
        c.push_group(); E.font(c, 88); size = min(88, 88*1560/c.text_extents(s['q']['text']).x_advance); pos = words_row(c, s['q'], t, size, 420); dx, dw = pos[2]
        if t >= s['q']['words'][2][0]: kk = E.pop(t, s['q']['words'][2][0]); flame(c, dx + dw*0.75, 420 - size*1.55, 120*max(0.01, kk), rot=0.1*math.sin(t*9))
        c.pop_group_to_source(); c.paint_with_alpha(kq)
    # 動詞字卡
    tend = s.get('b0', s['t1'])
    def card(vt, pos):
        if s['verb'][1] == 'has': has_card(c, t, vt, *pos, s.get('cs', 130))
        else: verb_card(c, t, vt, *pos, *s['verb'], 125)
    if not sb and t >= s['vt'] - 0.6: card(s['vt'], s['card'])
    if sb: card(s['b']['words'][1][0], (1340, 150) if s['n'] == 2 else (1670, 130))
    if sb and s['n'] == 2: name_tag(c, t, s['b']['words'][0][0] - 0.1, 1250, 560, 'Shuiling')
    if sb and s['n'] == 5: name_tag(c, t, s['b0'] + 0.25, 150, 75, 'Ken'); name_tag(c, t, s['b']['words'][0][0] - 0.1, 1690, 290, 'Shuiling')
    talker(c, t, s['a'], env, s['who'])

def frame(c, t, T):
    X = 0.35; sh = T['shots']; b0 = sh[0]['t0']
    if t < b0: intro(c, t, T)
    elif t < T['e0']:
        i = next(k for k, s in enumerate(sh) if t < s['t1']); s = sh[i]; shot(c, s, t, T)
        if t < s['t0'] + X:
            c.push_group(); intro(c, b0 - 0.01, T) if i == 0 else shot(c, sh[i - 1], s['t0'] - 0.01, T); c.pop_group_to_source(); c.paint_with_alpha(1 - (t - s['t0'])/X)
        if 'b' in s and s['b0'] <= t < s['b0'] + X: c.push_group(); shot(c, s, s['b0'] - 0.01, T); c.pop_group_to_source(); c.paint_with_alpha(1 - (t - s['b0'])/X)
    else:
        night(c, t, T)
        if t < T['e0'] + X: c.push_group(); shot(c, sh[-1], T['e0'] - 0.01, T); c.pop_group_to_source(); c.paint_with_alpha(1 - (t - T['e0'])/X)
    if KARA: karaoke(c, t, next((x for x in T['lines'] if not x['id'].endswith('Q') and x['t0'] - 0.15 <= t <= x['t1'] + 0.45), None))


def render(T, frame, name):
    od = os.path.join(ROOT, 'renders'); surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    nf = int(T['end']*FPS); wav = os.path.join(od, name + '.wav'); sf.write(wav, T['audio'], SR)
    r = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-i', wav, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]); gain = -16.0 - I; print('loudness', I, 'gain', round(gain, 1)); mp4 = os.path.join(od, name + '.mp4')
    p = subprocess.Popen(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', wav, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.95:level=false,apad', '-t', f'{nf/FPS:.4f}',
                          '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', mp4], stdin=subprocess.PIPE)
    for n in range(nf):
        c = cairo.Context(surf); frame(c, n/FPS, T); surf.flush(); p.stdin.write(bytes(surf.get_data()))
        if n % 300 == 0: print('frame', n, '/', nf, flush=True)
    p.stdin.close(); p.wait(); os.remove(wav)
    subprocess.run(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-i', mp4, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'copy', mp4[:-4] + '-720p.mp4'], check=True); print('ok', mp4)

def stills(T, frame, ts, out):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); cols = min(4, len(ts)); rows = math.ceil(len(ts)/cols); sheet = Image.new('RGB', (640*cols, 360*rows))
    for i, t in enumerate(ts): c = cairo.Context(surf); frame(c, t, T); surf.flush(); sheet.paste(to_img(surf).resize((640, 360), Image.LANCZOS), ((i % cols)*640, (i//cols)*360))
    sheet.save(os.path.join(ROOT, 'renders', out), quality=88); print('stills', [round(x, 2) for x in ts])


if __name__ == '__main__':
    E.FONT = 'Comic Relief'; od = os.path.join(ROOT, 'renders'); T = build(); name = next((a for a in sys.argv[1:] if not a.startswith('--') and not re.match(r'^[\d.]+$', a)), 'story-trial-v1')
    for s in T['shots']: print(s['key'], *(f"{k}={s[k]:.2f}" for k in ('t0', 'c0', 'b0', 't1') if k in s), f"影片 {s['d']:.2f}s 播放倍率 {s['d']/max(s['d'], s.get('b0', s['t1']) - s['c0']):.2f}")
    print('end', round(T['end'], 2))
    if '--stills' in sys.argv:
        ts = [float(a) for a in sys.argv[sys.argv.index('--stills') + 1:] if re.match(r'^[\d.]+$', a)]
        if not ts:
            ts = [1.5, T['S00']['t0'] + 0.5, T['S00']['t1'], T['S00']['t1'] + 1.3]
            for s in T['shots']: ts += [s['q']['t1'], s['c0'] + 0.4, s['vt'] + 0.5, s.get('b0', s['t1']) - 0.4] + ([s['b0'] + 1.6, s['b']['t1']] if 'b' in s else [])
            ts += [T['S80']['t0'] + 0.4, T['end'] - 0.8]
        stills(T, frame, ts, 'story_check.jpg'); sys.exit()
    render(T, frame, name)
