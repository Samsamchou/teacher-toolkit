"""故事 1：Shuiling 喜歡獅子嗎？— 畫風 J 剪紙人偶（Ken、Shuiling、Zun-Bo），7 句＋3 題三選一。
故事稿 v1（老師 12/06 通過，朋友＝Ken）；引擎從 verb-s-es-ies/cutout/story1.py 改（參考檔 _verbs_story1_ref.py）。
全部程式動畫（揮手、小跳人偶做得到，不用 KIE）。字幕照這支片的破例：46 px、底邊 60 px。
python cutout/story1.py [名稱] [--stills [秒…]] [--nokara]
顏色：likes 的 s、Does／does／doesn't 紅（小火苗）；名詞複數 s 藍綠＋小雪花；主詞藍。
"""
import sys, os, math, json, subprocess, re
import numpy as np, cairo, soundfile as sf
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); sys.path.insert(0, HERE)
import cast as K, lipsync as L
from cast import E, hexc, rrect, poly, stroke, fs
W, H, FPS, SR = 1920, 1080, 30, L.SR
GROUND, SC = 860, 1.1
RED = hexc('e8413c'); NAVY = hexc('1d1240'); BLUE = hexc('2a6fd6'); CYAN = hexc('2bb7b0'); CYAN_K = hexc('7ff3e6')
REDW = {'does', 'doesnt'}; SUF = dict(likes='s'); PLW = {'lions', 'monkeys', 'horses', 'zebras', 'animals'}; SUBW = {'she', 'he', 'ken', 'shuiling', 'zunbo', 'i', 'they'}
ease, lerp, clamp = E.ease, E.lerp, E.clamp
COUNT = 4
KSIZE, KBOT = 46, 60          # 字幕字級、底邊（老師 12/05：這支片破例）


# ---------- 圖片 ----------
_img = {}
def sprite(c, name, x, y, h, rot=0.0, alpha=1.0, flip=False, anchor='bottom'):
    if name not in _img:
        im = Image.open(os.path.join(ROOT, 'assets', name + '_cut.png')).convert('RGBA'); im.thumbnail((700, 700)); a = np.array(im).astype(np.float32); a[..., :3] *= a[..., 3:4]/255
        b = np.ascontiguousarray(a[..., [2, 1, 0, 3]].astype(np.uint8)); _img[name] = (cairo.ImageSurface.create_for_data(memoryview(b), cairo.FORMAT_ARGB32, im.width, im.height, im.width*4), im.size, b)
    s, (w, hh), _ = _img[name]; k = h/hh
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(-k if flip else k, k); c.set_source_surface(s, -w/2, -hh if anchor == 'bottom' else -hh/2); c.paint_with_alpha(alpha); c.restore()


# ---------- 聲音 ----------
def load_line(lid, t0):
    base = os.path.join(ROOT, 'audio', 'story', lid); ph = json.load(open(base + '_phones.json')); a, _ = sf.read(base + '.wav')
    words = {}
    for p in ph:
        w = words.setdefault(p['wi'], [p['t0'] + t0, p['t1'] + t0, p['word']]); w[1] = p['t1'] + t0
    man = {m['id']: m for m in json.load(open(os.path.join(ROOT, 'audio', 'story', 'manifest.json'), encoding='utf-8'))}[lid]
    return dict(id=lid, who=man['who'], text=man['text'], audio=a.astype(np.float32), t0=t0, t1=t0 + len(a)/SR, words=[tuple(words[k]) for k in sorted(words)], track=L.build_track(ph, t0))

def tone(freqs, dur, decay, amp=0.2):
    tt = np.arange(int(dur*SR))/SR; return (sum(a*np.sin(2*np.pi*f*tt) for f, a in freqs)*np.exp(-tt*decay)*amp).astype(np.float32)
SFX = dict(
    ding=lambda: tone([(1318, 0.5), (2637, 0.3), (1976, 0.2)], 0.9, 5.5, 0.22),
    beep=lambda: tone([(880, 1.0)], 0.12, 8, 0.12),
    pop=lambda: tone([(520, 0.7), (780, 0.3)], 0.14, 26, 0.2),
    boing=lambda: (np.sin(2*np.pi*np.cumsum(np.linspace(220, 520, int(0.25*SR)))/SR)*np.exp(-np.arange(int(0.25*SR))/SR*10)*0.18).astype(np.float32),
    whoosh=lambda: (np.convolve(np.random.RandomState(5).randn(int(0.4*SR)), np.ones(24)/24, 'same')*np.sin(np.linspace(0, np.pi, int(0.4*SR)))**2*0.5).astype(np.float32),
)
def put(audio, a, t):
    s = int(t*SR); n = len(audio)
    if 0 <= s < n: audio[s:s + len(a)] += a[:n - s]

def music(n, env_voice):
    wav = os.path.join(ROOT, 'audio', 'story', '_bgm.wav')
    if not os.path.exists(wav): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(ROOT, 'sfx', 'bgm.mp3'), '-ac', '1', '-ar', str(SR), wav], check=True)
    a, _ = sf.read(wav); a = np.tile(a, int(n/len(a)) + 2)[:n].astype(np.float32)
    a *= 0.030/max(1e-6, float(np.sqrt(np.mean(a**2))))
    env = np.interp(np.arange(n)/SR, np.arange(len(env_voice))/FPS, np.minimum(1.0, env_voice*3))
    k = int(0.35*SR); env = np.convolve(env, np.ones(k)/k, mode='same'); a *= (1 - 0.4*np.clip(env*1.6, 0, 1))
    f = int(0.6*SR); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f); return a


# ---------- 背景：野生動物園 ----------
def acacia(c, x, y, s, col='5f8f3e'):
    c.move_to(x - 8*s, y); c.line_to(x - 5*s, y - 120*s); c.line_to(x - 40*s, y - 170*s); c.move_to(x - 5*s, y - 120*s); c.line_to(x + 45*s, y - 175*s); stroke(c, 12*s, hexc('7a5232'))
    c.save(); c.translate(x, y - 185*s); c.scale(1, 0.32); c.new_path(); c.arc(0, 0, 130*s, 0, 6.3); c.restore(); fs(c, hexc(col), 2.6)

def safari(c, t, kind):
    g = cairo.LinearGradient(0, 0, 0, 620)
    for k, col in ((0, '7ec4ef'), (0.7, 'cfe9f5'), (1, 'f6e7c6')): g.add_color_stop_rgba(k, *hexc(col))
    c.rectangle(-500, -300, W + 1000, 1000); c.set_source(g); c.fill()
    c.new_path(); c.arc(1660, 150, 66, 0, 6.3); c.set_source_rgba(*hexc('ffe27a')); c.fill()
    E.cloud(c, 260 + t*5, 140, 1.0, (1, 1, 1, 0.85)); E.cloud(c, 1100 + t*3.5, 100, 1.2, (1, 1, 1, 0.8))
    poly(c, [(-500, 600), (300, 520), (800, 570), (1300, 500), (2400, 590), (2400, 640), (-500, 640)]); fs(c, hexc('c9b27a'), 2.4)   # 遠方山丘
    for x, s in ((120, 0.8), (520, 0.6), (1420, 0.7), (1820, 0.9)): acacia(c, x, 610, s)
    g = cairo.LinearGradient(0, 600, 0, H); g.add_color_stop_rgba(0, *hexc('d9c27a')); g.add_color_stop_rgba(1, *hexc('b89a52'))
    c.rectangle(-500, 600, W + 1000, 700); c.set_source(g); c.fill(); c.move_to(-500, 600); c.line_to(W + 500, 600); stroke(c, 3)
    for i in range(40):   # 草叢
        x = (i*97) % 2300 - 200; y = 640 + (i*53) % 200
        for d in (-1, 0, 1): c.move_to(x + d*8, y); c.line_to(x + d*14, y - 22); stroke(c, 3, hexc('8a9a3e'))
    if kind == 'gate':
        for x in (560, 1360): rrect(c, x - 40, 260, 80, 380, 10); fs(c, hexc('a8743e'), 3)
        rrect(c, 500, 200, 920, 130, 24); fs(c, hexc('f2d27a'), 4); E.text_c(c, 'SAFARI PARK', 960, 290, 92, NAVY)
        for x in (560, 1360): c.new_path(); c.arc(x, 200, 28, 0, 6.3); fs(c, hexc('e8413c'), 3)
    if kind in ('lion', 'monkey'):   # 木頭圍欄（動物在圍欄後面）
        c.rectangle(-500, 560, W + 1000, 22); fs(c, hexc('b07a44'), 2.6); c.rectangle(-500, 610, W + 1000, 22); fs(c, hexc('b07a44'), 2.6)
        for x in range(-480, W + 500, 120): c.rectangle(x, 530, 22, 130); fs(c, hexc('9a6634'), 2.4)
    if kind == 'monkey':
        c.move_to(1500, 600); c.line_to(1490, 250); stroke(c, 40, hexc('7a5232'))
        c.move_to(1490, 330); c.line_to(1700, 280); stroke(c, 18, hexc('7a5232'))
        for dx, dy, r in ((-110, 230, 150), (90, 190, 170), (260, 260, 130)): c.new_path(); c.arc(1490 + dx, dy, r, 0, 6.3); fs(c, hexc('4f8f4a'), 2.6)


# ---------- 字卡與字幕 ----------
def flake(c, x, y, r, alpha=1.0):
    c.save(); c.translate(x, y)
    for col, lw in ((NAVY, r*0.34), (CYAN_K, r*0.17)):
        for i in range(6):
            a = i*math.pi/3; c.move_to(0, 0); c.line_to(r*math.sin(a), -r*math.cos(a)); c.set_line_cap(1); stroke(c, lw, col[:3] + (alpha,))
    c.restore()

def win(t, a, b, r=0.15):
    """在 [a, b) 之間 0→1→0（頭尾 r 秒漸變）。"""
    return clamp(min((t - a)/r, (b - t)/r))

def float_hearts(c, x, y, t, alpha=1.0):
    """頭上往上飄的 3 顆小愛心（肯定回答）。"""
    for i in range(3):
        ph = (t*0.9 + i/3) % 1; a = alpha*min(1, (1 - ph)*3)
        c.push_group(); K.heart_shape(c, x + (i - 1)*60 + math.sin(ph*6 + i)*14, y - ph*150, 22*(0.6 + 0.6*ph), lw=3); c.pop_group_to_source(); c.paint_with_alpha(a)

def no_mark(c, x, y, s, alpha=1.0):
    """灰色圓底白 ✗（否定回答）。"""
    c.push_group(); c.new_path(); c.arc(x, y, s, 0, 6.3); c.set_source_rgba(*hexc('8a94a6')); c.fill_preserve(); stroke(c, 4)
    for a in (1, -1): c.move_to(x - s*0.45, y - a*s*0.45); c.line_to(x + s*0.45, y + a*s*0.45); c.set_line_cap(1); stroke(c, s*0.22, hexc('ffffff'))
    c.pop_group_to_source(); c.paint_with_alpha(alpha)

def answer_icon(c, word, x, y, s):
    """does → 紅心；doesn't → 灰色 ✗。"""
    core = re.sub(r"[^A-Za-z']", '', word)          # 只認小寫的 does／doesn't（問句開頭的 Does 不加）
    if core == 'does': K.heart_shape(c, x, y, s, lw=4)
    elif core == "doesn't": no_mark(c, x, y, s)

def head_top(nm, sc):
    return {'ken': -404 - 64*1.25, 'shuiling': -404 - 64*1.4, 'zunbo': -440 - 145}[nm]*sc

_fl = {}
def flame(c, x, y, h, alpha=1.0):
    sprite(c, 'flame', x, y, h, alpha=alpha, anchor='center')

def word_card(c, t, t0, x, y, parts, size=120, flame_on=None):
    """字卡：parts＝[(字, 顏色)]；flame_on＝第幾段要飛來小火苗（likes 的 s）。"""
    ta = t0 - 0.3
    if t < ta: return
    k = E.pop(t, ta); E.font(c, size); ws = [c.text_extents(p).x_advance for p, _ in parts]; tot = sum(ws); w = tot + 130; h = size*1.5
    c.save(); c.translate(x, y); c.rotate(-0.03); c.scale(E.S(k), E.S(k))
    rrect(c, -w/2 + 10, -h/2 + 12, w, h, 36); c.set_source_rgba(0, 0, 0, 0.28); c.fill(); rrect(c, -w/2, -h/2, w, h, 36); fs(c, hexc('fffaf0'), 7)
    xx = -tot/2; hit = t0 + 0.12
    for i, ((p, col), wi) in enumerate(zip(parts, ws)):
        red = col == 'red'
        if red:
            pulse = max(0.0, 1 - (t - hit)/0.7) if t >= hit else 0
            g = cairo.RadialGradient(xx + wi/2, -size*0.05, 5, xx + wi/2, -size*0.05, size*(0.9 + 0.5*pulse)); g.add_color_stop_rgba(0, 1, 0.45, 0.2, 0.25 + 0.5*pulse); g.add_color_stop_rgba(1, 1, 0.45, 0.2, 0)
            c.set_source(g); c.rectangle(xx - size, -size*1.6, wi + 2*size, size*3); c.fill()
        c.move_to(xx, size*0.34); c.set_line_width(size*0.12); c.set_line_join(1); c.text_path(p)
        c.set_source_rgba(1, 1, 1, 1); c.stroke_preserve(); c.set_source_rgba(*(RED if red else BLUE if col == 'blue' else NAVY)); c.fill()
        if flame_on == i and ta + 0.05 <= t < hit + 0.25:
            kf = ease((t - ta - 0.05)/(hit - ta - 0.05)); fx = lerp(w/2 + 260, xx + wi/2, kf); fy = lerp(-h/2 - 220, -size*0.3, kf) - 60*math.sin(kf*math.pi)
            flame(c, fx, fy, lerp(170, 110, kf), alpha=1 - clamp((t - hit)/0.25))
        xx += wi
    for p, col in parts:
        if t >= hit and re.sub(r"[^A-Za-z']", '', p) in ('does', "doesn't"): answer_icon(c, p, w/2 - 6, -h/2 + 4, size*0.34)
    c.restore()

def karaoke(c, t, seg):
    """卡拉 OK：唸到的字變黃；likes 的 s、Does／does／doesn't 紅；名詞複數 s 藍綠。太長分兩行。"""
    if not seg or not (seg['t0'] - 0.15 <= t <= seg['t1'] + 0.35): return
    size = KSIZE; E.font(c, size); ws = seg['text'].split(); sp = c.text_extents('a b').x_advance - c.text_extents('ab').x_advance
    wd = [c.text_extents(w).x_advance for w in ws]; rows = [list(range(len(ws)))]
    if sum(wd) + sp*(len(ws) - 1) > W - 420:
        half = sum(wd)/2; acc = 0; k = 0
        while k < len(ws) - 1 and acc + wd[k] < half: acc += wd[k]; k += 1
        rows = [list(range(k)), list(range(k, len(ws)))]
    lh = size*1.45; yb = H - KBOT - 22
    for r, idx in enumerate(rows):
        tot = sum(wd[i] for i in idx) + sp*(len(idx) - 1); x = W/2 - tot/2; y = yb - (len(rows) - 1 - r)*lh
        rrect(c, x - 32, y - size - 10, tot + 64, size*1.58, 16); c.set_source_rgba(0.1, 0.07, 0.1, 0.8); c.fill()
        for i in idx:
            on = i < len(seg['words']) and t >= seg['words'][i][0]; col = hexc('ffd84a') if on else (1, 1, 1, 1)
            core = re.sub(r'[^A-Za-z]', '', ws[i]).lower(); m = re.match(r"([A-Za-z'\-]+)(.*)", ws[i]); body, tail = (m.group(1), m.group(2)) if m else (ws[i], '')
            c.move_to(x, y)
            if core in REDW: c.set_source_rgba(*hexc('ff6a5c')); c.show_text(body)
            elif core in SUF: c.set_source_rgba(*col); c.show_text(body[:-1]); c.set_source_rgba(*hexc('ff6a5c')); c.show_text(body[-1])
            elif core in PLW: c.set_source_rgba(*col); c.show_text(body[:-1]); c.set_source_rgba(*CYAN_K); c.show_text(body[-1])
            else: c.set_source_rgba(*(hexc('8fd0ff') if core in SUBW and not on else col)); c.show_text(body)
            c.set_source_rgba(*col); c.show_text(tail)
            x += wd[i] + sp


# ---------- 時間軸 ----------
def build():
    T = {}; wt = lambda k, i, d=0.0: T[k]['words'][i][0] + d
    T['a0'] = 2.6
    T['B01'] = load_line('B01', T['a0'] + 0.5); T['s1'] = T['B01']['t1'] + 0.9                 # 大門 → 獅子區
    T['B02'] = load_line('B02', T['s1'] + 0.6); T['B03'] = load_line('B03', T['B02']['t1'] + 0.6)
    T['B04'] = load_line('B04', T['B03']['t1'] + 0.6); T['s2'] = T['B04']['t1'] + 0.9             # 獅子區 → 猴子區
    T['B05'] = load_line('B05', T['s2'] + 0.6); T['B06'] = load_line('B06', T['B05']['t1'] + 0.7)
    T['B07'] = load_line('B07', T['B06']['t1'] + 0.6); T['g1'] = T['B07']['t1'] + 1.6
    QS = [dict(pre='', post='Shuiling like lions?', ans=('', 'Does'), opts=['Does', 'Do', 'Is'], voice='BQ1'),
          dict(pre='No, she', post='.', ans=('', "doesn't"), opts=["don't", "doesn't", "isn't"], voice='BQ2'),
          dict(pre='She', post='monkeys.', ans=('like', 's'), opts=['like', 'likies', 'likes'], voice='BQ3')]
    t = T['g1'] + 0.4; T['BQ0'] = load_line('BQ0', t + 0.5); T['quiz'] = []
    for i, q in enumerate(QS):
        q = dict(q); q['t0'] = t; q['c0'] = t + (1.7 if i == 0 else 1.0); q['rev'] = q['c0'] + COUNT
        q['line'] = load_line(q['voice'], q['rev'] + 0.35); q['line']['id'] = f'Q{i}'; q['t1'] = q['line']['t1'] + 1.3; t = q['t1']; T['quiz'].append(q)
    T['end'] = t + 0.6
    n = int(T['end']*SR) + 1; voice = np.zeros(n, np.float32)
    for k in ('B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'BQ0'): put(voice, T[k]['audio'], T[k]['t0'])
    for q in T['quiz']: put(voice, q['line']['audio'], q['line']['t0'])
    T['env'] = L.envelope(voice, FPS); audio = voice.copy()
    put(audio, SFX['whoosh'](), 0.2); put(audio, SFX['whoosh'](), T['s1'] - 0.2); put(audio, SFX['whoosh'](), T['s2'] - 0.2)
    put(audio, SFX['pop'](), wt('B02', 1)); put(audio, SFX['ding'](), wt('B03', 0, 0.12)); put(audio, SFX['ding'](), wt('B04', 2, 0.12)); put(audio, SFX['ding'](), wt('B04', 4, 0.12))
    put(audio, SFX['pop'](), wt('B05', 1)); put(audio, SFX['pop'](), wt('B05', 6)); put(audio, SFX['ding'](), wt('B06', 0, 0.12)); put(audio, SFX['ding'](), wt('B07', 2, 0.12)); put(audio, SFX['ding'](), wt('B07', 4, 0.12))
    for j in range(3): put(audio, SFX['boing'](), wt('B07', 4) + 0.4 + j*0.42)
    for q in T['quiz']:
        put(audio, SFX['whoosh'](), q['t0'])
        for i in range(COUNT): put(audio, SFX['beep'](), q['c0'] + i)
        put(audio, SFX['ding'](), q['rev'])
    audio += music(n, T['env']); T['audio'] = np.clip(audio, -1, 1)
    return T


# ---------- 場景 ----------
def mouth(T, keys, t):
    for k in keys:
        tr = T[k]['track']
        if L.speaking(tr, t): return L.mouth_at(tr, T['env'], t)
    return 'X'
def blink(t, off=0.0): return ((t + off) % 3.4) < 0.12
def walk_feet(t): return {s: (s*10 + 30*math.sin(t*8 + (0 if s < 0 else math.pi)), -14 - 22*max(0.0, math.cos(t*8 + (0 if s < 0 else math.pi)))) for s in (-1, 1)}

def gate(c, t, T):
    """B01：三人從左邊走進大門。"""
    safari(c, t, 'gate'); kin = clamp((t - T['a0'])/3.2); walking = kin < 1
    for i, (nm, x1, off) in enumerate((('ken', 700, 0.0), ('shuiling', 960, 0.4), ('zunbo', 1220, 0.8))):
        x = lerp(x1 - 1100, x1, ease(kin)); bob = -6*abs(math.sin(t*8)) if walking else 0
        if nm == 'zunbo': K.draw(c, nm, t=t, pose='wave' if not walking else 'idle', expr='happy', mouth='X', blink=blink(t, off), x=x, y=GROUND + bob, scale=SC)
        else: K.draw(c, nm, t=t, pose='wave' if not walking else 'idle', expr='happy', mouth='X', blink=blink(t, off), x=x, y=GROUND + bob, scale=SC, feet=walk_feet(t + off) if walking else None)

LEFT = (-103, -239)          # KID 用左手「攤手」指向左邊的人（present 的鏡像）

def lions(c, t, T):
    """B02–B04：獅子區。Ken 跳起來指獅子 → 攤手問圳寶（Shuiling 歪頭想）→ No, she doesn't.：Shuiling 皺眉搖頭雙手 ✗、Ken 驚訝
    → She likes monkeys.：Shuiling 轉回開心歡呼、Ken 點頭。"""
    b2, b3, b4 = T['B02'], T['B03'], T['B04']; safari(c, t, 'lion')
    for x, h, fl in ((1430, 250, True), (1680, 280, True)): sprite(c, 'lion', x, 600 + math.sin(t*2 + x)*3, h, flip=fl)
    w4 = b4['words']; no_a, no_b = w4[0][0] - 0.1, w4[3][0] - 0.05; sad = no_a <= t < no_b; glad = t >= no_b
    hop = -46*math.sin(clamp((t - b2['t0'] + 0.05)/0.45)*math.pi)          # Look! 跳一下
    sp = L.speaking(b2['track'], t) or L.speaking(b3['track'], t)
    if t < b3['t0']: kp, ke, kh = 'point', 'excited', None
    elif t < b4['t0']: kp, ke, kh = 'idle', 'lookl', {-1: LEFT}
    elif sad: kp, ke, kh = 'idle', 'surprised', None
    else: kp, ke, kh = 'idle', 'happy', None
    K.draw(c, 'ken', t=t, pose=kp, expr=ke, mouth=0 if (sad and not sp) else mouth(T, ('B02', 'B03'), t), blink=blink(t), x=930, y=GROUND + hop, scale=SC, hands=kh, nod=win(t, no_b, b4['t1'] + 0.4))
    if t < b3['t0']: sp_, se = 'idle', 'lookr'
    elif t < no_a: sp_, se = 'chin', 'ponder'
    elif sad: sp_, se = 'cross', 'upset'
    else: sp_, se = 'cheer', 'excited'
    sc_ = SC*0.98; K.draw(c, 'shuiling', t=t, pose=sp_, expr=se, mouth='X', blink=blink(t, 0.7), x=260, y=GROUND, scale=sc_, shake=win(t, no_a + 0.1, no_b - 0.1, 0.2))
    if sad: no_mark(c, 260 + 150, GROUND + head_top('shuiling', sc_) + 10, 50, alpha=win(t, no_a, no_b, 0.15))
    K.draw(c, 'zunbo', t=t, pose='idle', expr='happy', mouth=mouth(T, ('B04',), t), blink=blink(t, 1.3), x=560, y=GROUND, scale=SC,
           hands={-1: (-160, -260)} if L.speaking(b4['track'], t) else None, nod=win(t, b2['words'][3][0], b2['t1'] + 0.2))
    if b2['words'][3][0] <= t < b3['t0'] - 0.2: word_card(c, t, b2['words'][3][0], 1180, 230, [('I ', 'blue'), ('like', 'navy'), (' lions', 'navy')], 96)
    if b3['words'][0][0] - 0.3 <= t < b4['t0'] - 0.2: word_card(c, t, b3['words'][0][0], 1180, 230, [('Does', 'red'), (' Shuiling', 'blue'), (' like', 'navy'), (' lions?', 'navy')], 86)
    if w4[2][0] - 0.3 <= t < w4[3][0] - 0.1: word_card(c, t, w4[2][0], 1180, 230, [('No, ', 'navy'), ('she ', 'blue'), ("doesn't.", 'red')], 96)
    if w4[4][0] - 0.3 <= t: word_card(c, t, w4[4][0], 1180, 230, [('She ', 'blue'), ('like', 'navy'), ('s', 'red'), (' monkeys.', 'navy')], 96, flame_on=2)

def monkeys(c, t, T):
    """B05–B07：猴子區。Shuiling 用力揮手、猴子也揮手、Ken 和圳寶拍手 → Ken 問（Shuiling 歪頭想）
    → Yes, he does.：圳寶比愛心＋飄愛心、Ken 點頭 → He likes monkeys, too!：圳寶學猴子跳、Ken 拍手。"""
    b5, b6, b7 = T['B05'], T['B06'], T['B07']; safari(c, t, 'monkey')
    w5, w7 = b5['words'], b7['words']
    mw = t >= w5[6][0]   # A monkey waves, too!
    sprite(c, 'monkey', 1640, 300 + math.sin(t*2)*4, 170, rot=(0.18*math.sin(t*9) if mw and t < b6['t0'] else 0.0))
    sprite(c, 'monkey', 1400, 600, 210, flip=True)
    clap5 = w5[6][0] <= t < b5['t1'] + 0.4
    yes_a, yes_b = w7[0][0] - 0.1, w7[3][0] - 0.05; love = yes_a <= t < yes_b
    jump = yes_b <= t < T['g1'] - 0.2
    hop = -38*abs(math.sin((t - yes_b)*7)) if jump else 0
    if L.speaking(b7['track'], t): sp_, se, sh_ = 'idle', 'happy', {-1: LEFT}
    elif w5[1][0] <= t < b6['t0']: sp_, se, sh_ = 'wave', 'excited', None
    elif b6['t0'] <= t < b7['t0']: sp_, se, sh_ = 'chin', 'ponder', None
    else: sp_, se, sh_ = 'idle', 'excited' if jump else 'happy', None
    K.draw(c, 'shuiling', t=t, pose=sp_, expr=se, hands=sh_, mouth=mouth(T, ('B07',), t), blink=blink(t, 0.7), x=980, y=GROUND, scale=SC*0.98)
    kp = 'clap' if (clap5 or (jump and t > yes_b + 0.4)) else 'present' if L.speaking(b6['track'], t) else 'idle'
    K.draw(c, 'ken', t=t, pose=kp, expr='excited' if kp == 'clap' else 'happy', mouth=mouth(T, ('B06',), t), blink=blink(t), x=380, y=GROUND, scale=SC, nod=win(t, yes_a, yes_b + 0.3))
    zp = 'heart' if love else 'cheer' if jump else 'clap' if clap5 else 'idle'
    K.draw(c, 'zunbo', t=t, pose=zp, expr='excited' if zp != 'idle' else 'happy', mouth='X', blink=blink(t, 1.3), x=660, y=GROUND + hop, scale=SC)
    if yes_a <= t < yes_b + 0.6: float_hearts(c, 660, GROUND + head_top('zunbo', SC) - 10, t, alpha=win(t, yes_a, yes_b + 0.6, 0.25))
    if w5[1][0] - 0.3 <= t < b6['t0'] - 0.2: E.bigword(c, t, w5[6][0], 1350, 170, 'Hi!', 110, col=(1, 0.85, 0.3)) if mw else None
    if b6['words'][0][0] - 0.3 <= t < b7['t0'] - 0.2: word_card(c, t, b6['words'][0][0], 1100, 200, [('Does', 'red'), (' Zun-Bo', 'blue'), (' like', 'navy'), (' monkeys?', 'navy')], 86)
    if w7[2][0] - 0.3 <= t < w7[3][0] - 0.1: word_card(c, t, w7[2][0], 1200, 200, [('Yes, ', 'navy'), ('he ', 'blue'), ('does.', 'red')], 96)
    if w7[4][0] - 0.3 <= t: word_card(c, t, w7[4][0], 1100, 200, [('He ', 'blue'), ('like', 'navy'), ('s', 'red'), (' monkeys', 'navy')], 96, flame_on=2)

def quiz(c, t, T, q, idx, bg='lion'):
    safari(c, t, bg); c.rectangle(0, 0, W, H); c.set_source_rgba(1, 1, 1, 0.6); c.fill()
    rev = t >= q['rev']; kr = E.pop(t, q['rev']) if rev else 0
    E.bigword(c, t, q['t0'] + 0.1, W/2, 130, 'Which word?', 96, col=(1, 0.72, 0.2)); E.text_c(c, f'{idx + 1} / 3', 1790, 90, 40, (0.2, 0.2, 0.3))
    size = 100; E.font(c, size); sp = c.text_extents('a b').x_advance - c.text_extents('ab').x_advance
    wpre = c.text_extents(q['pre']).x_advance if q['pre'] else -sp; wpost = c.text_extents(q['post']).x_advance; wans = c.text_extents(q['ans'][0] + q['ans'][1]).x_advance; wb = max(wans, 300) + 30
    tot = wpre + sp + wb + (0 if q['post'] in '.?' else sp) + wpost; cw = tot + 160; k0 = E.pop(t, q['t0'] + 0.2)
    c.save(); c.translate(W/2, 400); c.scale(E.S(k0), E.S(k0))
    rrect(c, -cw/2 + 8, -130 + 12, cw, 260, 36); c.set_source_rgba(0, 0, 0, 0.2); c.fill(); rrect(c, -cw/2, -130, cw, 260, 36); fs(c, hexc('fffaf0'), 6)
    x = -tot/2
    if q['pre']:
        pre = q['pre'].split(' '); c.move_to(x, 36)
        for j, wd_ in enumerate(pre): cw_ = re.sub(r'[^A-Za-z]', '', wd_).lower(); c.set_source_rgba(*(RED if cw_ in REDW else BLUE if cw_ in SUBW else NAVY)); c.show_text(wd_ + (' ' if j < len(pre) - 1 else ''))
        x += wpre + sp
    else: x += wpre + sp
    c.move_to(x + 6, 62); c.line_to(x + wb - 6, 62); stroke(c, 8, NAVY)
    if rev:
        c.save(); c.translate(x + wb/2, 36); c.scale(E.S(kr), E.S(kr)); c.move_to(-wans/2, 0); c.set_source_rgba(*NAVY); c.show_text(q['ans'][0]); c.set_source_rgba(*RED); c.show_text(q['ans'][1]); c.restore()
    x += wb + (0 if q['post'] in '.?' else sp); c.move_to(x, 36)
    for j, wd_ in enumerate(q['post'].split(' ')):
        core = re.sub(r'[^A-Za-z]', '', wd_).lower()
        if core in PLW: m = re.match(r'([A-Za-z]+)(.*)', wd_); c.set_source_rgba(*NAVY); c.show_text(m.group(1)[:-1]); c.set_source_rgba(*CYAN); c.show_text('s'); c.set_source_rgba(*NAVY); c.show_text(m.group(2))
        else: c.set_source_rgba(*(BLUE if core in SUBW else NAVY)); c.show_text(wd_)
        c.show_text(' ')
    c.restore()
    correct = q['ans'][0] + q['ans'][1]
    for i, o in enumerate(q['opts']):
        ko = E.pop(t, q['t0'] + 0.45 + i*0.12); ox = 520 + i*440; oy = 690 + math.sin(t*2.4 + i)*6; ok = (o == correct)
        if ko <= 0: continue
        c.save(); c.translate(ox, oy); s = E.S(ko)*(1 + 0.08*kr if rev and ok else 1); c.scale(s, s)
        rrect(c, -185 + 6, -70 + 10, 370, 140, 70); c.set_source_rgba(0, 0, 0, 0.2); c.fill()
        rrect(c, -185, -70, 370, 140, 70); c.set_source_rgba(*(hexc('e9ffe6') if rev and ok else hexc('fffaf0'))); c.fill_preserve(); stroke(c, 8 if rev and ok else 5, hexc('2fa84a') if rev and ok else hexc('f2a03a'))
        E.text_c(c, o, 0, 26, 72, hexc('1d1240'))
        if rev and not ok: rrect(c, -190, -75, 380, 150, 72); c.set_source_rgba(1, 1, 1, 0.68); c.fill()
        if rev and ok: c.move_to(120, -92); c.line_to(146, -62); c.line_to(196, -124); stroke(c, 14, hexc('2fa84a')); answer_icon(c, o, -170, -70, 34)
        c.restore()
    if q['c0'] <= t < q['rev']:
        el = t - q['c0']; left = COUNT - int(el); c.new_path(); c.arc(W/2, 880, 62, 0, 6.3); c.set_source_rgba(0.1, 0.07, 0.2, 0.75); c.fill()
        c.new_path(); c.arc(W/2, 880, 62, -math.pi/2, -math.pi/2 + 2*math.pi*(1 - el/COUNT)); stroke(c, 14, hexc('ffb02e')); E.text_c(c, str(left), W/2, 906, 76, (1, 1, 1))

def frame(c, t, T):
    X = 0.35
    if t < T['a0']:
        safari(c, t, 'none'); c.rectangle(0, 0, W, H); c.set_source_rgba(0.12, 0.08, 0.3, 0.55); c.fill()
        E.bigword(c, t, 0.2, W/2, 360, 'Story 1', 190); word_card(c, t, 1.0, W/2, 640, [('Does', 'red'), (' she', 'blue'), (' like', 'navy'), (' ...?', 'navy')], 110)
    elif t < T['s1']: gate(c, t, T)
    elif t < T['s2']:
        lions(c, t, T)
        if t < T['s1'] + X: c.push_group(); gate(c, T['s1'] - 0.01, T); c.pop_group_to_source(); c.paint_with_alpha(1 - (t - T['s1'])/X)
    elif t < T['g1']:
        monkeys(c, t, T)
        if t < T['s2'] + X: c.push_group(); lions(c, T['s2'] - 0.01, T); c.pop_group_to_source(); c.paint_with_alpha(1 - (t - T['s2'])/X)
    else:
        i = next((k for k, q in enumerate(T['quiz']) if t < q['t1']), len(T['quiz']) - 1); quiz(c, t, T, T['quiz'][i], i)
    if T['a0'] <= t < T['g1']: E.vignette(c, 0.25)
    cur = next((T[k] for k in ('B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07') if T[k]['t0'] - 0.15 <= t <= T[k]['t1'] + 0.35), None)
    if '--nokara' not in sys.argv: karaoke(c, t, cur)


def to_img(surf): return Image.frombuffer('RGBA', (W, H), bytes(surf.get_data()), 'raw', 'BGRA', 0, 1).convert('RGB')

if __name__ == '__main__':
    E.FONT = 'Comic Relief'; od = os.path.join(ROOT, 'renders'); T = build(); name = next((a for a in sys.argv[1:] if not a.startswith('--') and not re.match(r'^[\d.]+$', a)), 'story1-trial-v1')
    print({k: (round(T[k]['t0'], 2), round(T[k]['t1'], 2)) for k in ('B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07')}, 'end', round(T['end'], 2))
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    if '--stills' in sys.argv:
        q = T['quiz']
        ts = [1.6, T['B01']['t0'] + 1.0, T['B01']['t1'], T['B02']['t0'] + 1.2, T['B03']['t0'] + 1.0, T['B04']['t0'] + 1.0, T['B04']['t1'] - 0.2, T['B05']['t0'] + 1.5,
              T['B05']['t1'] - 0.3, T['B06']['t0'] + 0.8, T['B07']['t0'] + 0.8, T['B07']['t1'] + 0.6, q[0]['c0'] + 1.5, q[0]['rev'] + 1.0, q[1]['rev'] + 1.0, q[2]['rev'] + 1.0]
        ts = [float(a) for a in sys.argv[sys.argv.index('--stills') + 1:] if re.match(r'^[\d.]+$', a)] or ts
        cols = 4 if len(ts) > 6 else len(ts); rows = math.ceil(len(ts)/cols); sheet = Image.new('RGB', (640*cols, 360*rows))
        for i, t in enumerate(ts):
            c = cairo.Context(surf); frame(c, t, T); surf.flush(); sheet.paste(to_img(surf).resize((640, 360), Image.LANCZOS), ((i % cols)*640, (i//cols)*360))
        out = os.path.join(od, 'story1_check.jpg'); sheet.save(out, quality=88); print('ok stills', out, [round(x, 2) for x in ts]); sys.exit()
    wav = os.path.join(od, name + '.wav'); sf.write(wav, T['audio'], SR)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', wav, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]); gain = -16.0 - I; print('loudness', I, 'gain', round(gain, 1))
    mp4 = os.path.join(od, name + '.mp4')
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', wav,
                          '-af', f'volume={gain:.2f}dB,alimiter=limit=0.95:level=false', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-shortest', mp4], stdin=subprocess.PIPE)
    for n in range(int(T['end']*FPS)):
        c = cairo.Context(surf); frame(c, n/FPS, T); surf.flush(); p.stdin.write(bytes(surf.get_data()))
    p.stdin.close(); p.wait(); os.remove(wav); print('ok', mp4)
