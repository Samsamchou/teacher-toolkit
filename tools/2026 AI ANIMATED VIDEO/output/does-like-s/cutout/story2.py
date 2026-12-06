"""故事 2：圳寶喜歡馬嗎？— 畫風 J 剪紙人偶，7 句＋3 題三選一。共用 story1.py 的背景、字卡、字幕、測驗。
故事稿 v1（老師 12/06 通過）。全部程式動畫（Ken 摸馬、圳寶跑向斑馬、合照閃光）。
python cutout/story2.py [名稱] [--stills [秒…]] [--nokara]
"""
import sys, os, math, re, subprocess
import numpy as np, cairo, soundfile as sf
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import story1 as S
from story1 import K, L, E, hexc, rrect, fs, stroke, W, H, FPS, SR, GROUND, SC, COUNT, sprite, load_line, put, SFX, music, safari, word_card, karaoke, quiz, mouth, blink, walk_feet, win, float_hearts, no_mark, head_top
ease, lerp, clamp = E.ease, E.lerp, E.clamp
ROOT = os.path.join(HERE, '..')
LINES = ('C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07')
HORSE = (290, 360)        # 前面那匹馬：x、高（站在地上，面向右邊的 Ken）
ZB0, ZB1 = 1180, 1500     # 圳寶起點 → 跑到斑馬前


def build():
    T = {}; wt = lambda k, i, d=0.0: T[k]['words'][i][0] + d
    T['a0'] = 2.6
    T['C01'] = load_line('C01', T['a0'] + 0.6); T['C02'] = load_line('C02', T['C01']['t1'] + 0.6)
    T['C03'] = load_line('C03', T['C02']['t1'] + 0.6); T['C04'] = load_line('C04', T['C03']['t1'] + 0.7)
    T['run'] = (T['C04']['words'][1][0] - 0.1, T['C04']['t1'] + 0.3)
    T['C05'] = load_line('C05', T['run'][1] + 0.5); T['C06'] = load_line('C06', T['C05']['t1'] + 0.6)
    T['s1'] = T['C06']['t1'] + 0.9                                   # 斑馬區 → 合照
    T['C07'] = load_line('C07', T['s1'] + 0.9); T['g1'] = T['C07']['t1'] + 1.6
    QS = [dict(pre='Does Zun-Bo', post='horses?', ans=('like', ''), opts=['likes', 'like', 'likies'], voice='CQ1'),
          dict(pre='', post='Ken like zebras?', ans=('', 'Does'), opts=['Do', 'Is', 'Does'], voice='CQ2'),
          dict(pre='Yes, he', post='.', ans=('', 'does'), opts=['does', 'do', "doesn't"], voice='CQ3')]
    t = T['g1'] + 0.4; T['BQ0'] = load_line('BQ0', t + 0.5); T['quiz'] = []
    for i, q in enumerate(QS):
        q = dict(q); q['t0'] = t; q['c0'] = t + (1.7 if i == 0 else 1.0); q['rev'] = q['c0'] + COUNT
        q['line'] = load_line(q['voice'], q['rev'] + 0.35); q['t1'] = q['line']['t1'] + 1.3; t = q['t1']; T['quiz'].append(q)
    T['end'] = t + 0.6
    n = int(T['end']*SR) + 1; voice = np.zeros(n, np.float32)
    for k in LINES + ('BQ0',): put(voice, T[k]['audio'], T[k]['t0'])
    for q in T['quiz']: put(voice, q['line']['audio'], q['line']['t0'])
    T['env'] = L.envelope(voice, FPS); audio = voice.copy()
    put(audio, SFX['whoosh'](), 0.2); put(audio, SFX['whoosh'](), T['a0'] - 0.2); put(audio, SFX['whoosh'](), T['s1'] - 0.2)
    put(audio, SFX['ding'](), wt('C02', 3, 0.12)); put(audio, SFX['ding'](), wt('C03', 2, 0.12)); put(audio, SFX['ding'](), wt('C03', 4, 0.12))
    for j in range(int((T['run'][1] - T['run'][0])/0.3)): put(audio, SFX['pop']()*0.6, T['run'][0] + j*0.3)
    put(audio, SFX['ding'](), wt('C05', 0, 0.12)); put(audio, SFX['ding'](), wt('C06', 2, 0.12)); put(audio, SFX['ding'](), wt('C06', 4, 0.12))
    put(audio, SFX['whoosh'](), T['s1'] + 0.3); put(audio, SFX['pop'](), T['s1'] + 0.45)   # 合照快門
    for q in T['quiz']:
        put(audio, SFX['whoosh'](), q['t0'])
        for i in range(COUNT): put(audio, SFX['beep'](), q['c0'] + i)
        put(audio, SFX['ding'](), q['rev'])
    audio += music(n, T['env']); T['audio'] = np.clip(audio, -1, 1)
    return T


def sparkle(c, x, y, r, t):
    for i in range(3):
        a = t*3 + i*2.1; px, py = x + math.cos(a)*r*1.6, y + math.sin(a)*r*0.8; k = 0.6 + 0.4*math.sin(t*9 + i)
        c.save(); c.translate(px, py); c.scale(k, k); c.move_to(0, -18); c.line_to(5, -5); c.line_to(18, 0); c.line_to(5, 5); c.line_to(0, 18); c.line_to(-5, 5); c.line_to(-18, 0); c.line_to(-5, -5); c.close_path()
        fs(c, hexc('ffe14d'), 2.4); c.restore()

LEFT = S.LEFT

def field(c, t, T):
    """C01–C06：馬和斑馬區。Ken 看馬、Shuiling 指斑馬 → Ken 摸馬（兩人點頭）→ 攤手問（Shuiling 歪頭想）
    → No, he doesn't.：圳寶皺眉搖頭雙手 ✗、Ken 驚訝 → He likes zebras.：圳寶眼睛發亮 → 跑向斑馬（兩人拍手）
    → 圳寶回頭攤手問 → Yes, he does!：Ken 比愛心＋飄愛心、圳寶點頭 → Ken 揮手。"""
    c1, c2, c3, c4, c5, c6 = (T[k] for k in ('C01', 'C02', 'C03', 'C04', 'C05', 'C06')); safari(c, t, 'lion')
    for x, h in ((1640, 270), (1850, 250)): sprite(c, 'zebra', x, 600 + math.sin(t*2 + x)*3, h)
    hx, hh = HORSE; sprite(c, 'horse', hx, GROUND + 4, hh)
    w2, w3, w6 = c2['words'], c3['words'], c6['words']
    no_a, no_b = w3[0][0] - 0.1, w3[3][0] - 0.05; sad = no_a <= t < no_b
    yes_a, yes_b = w6[0][0] - 0.1, w6[3][0] - 0.05; love = yes_a <= t < yes_b
    r0, r1 = T['run']; kr = clamp((t - r0)/(r1 - r0)); running = 0 < kr < 1; cheer_run = r0 <= t < r1 + 0.3
    # Ken
    kx = 540; pet = c2['t0'] - 0.3 <= t < w2[3][0] - 0.2; kh = None
    if pet:
        st = math.sin((t - c2['t0'])*4)*14; kh = {-1: ((hx + hh*0.14 - kx)/SC, (- hh*0.62 + st)/SC)}
    sp = L.speaking(c2['track'], t)
    if love: kp, ke = 'heart', 'excited'
    elif t >= yes_b: kp, ke = 'wave', 'excited'
    elif cheer_run: kp, ke = 'clap', 'excited'
    elif sad: kp, ke = 'idle', 'surprised'
    elif w2[3][0] - 0.2 <= t < c2['t1'] + 0.2: kp, ke = 'present', 'happy'
    elif t < c2['t0'] - 0.3: kp, ke = 'idle', 'lookl'
    elif L.speaking(c5['track'], t) or c5['t0'] - 0.2 <= t < c6['t0']: kp, ke = 'idle', 'lookr'
    else: kp, ke = 'idle', 'happy'
    K.draw(c, 'ken', t=t, pose=kp, expr=ke, mouth=0 if (sad and not sp) else mouth(T, ('C02',), t), blink=blink(t), x=kx, y=GROUND, scale=SC, hands=kh)
    if yes_a <= t < yes_b + 0.6: float_hearts(c, kx, GROUND + head_top('ken', SC) - 10, t, alpha=win(t, yes_a, yes_b + 0.6, 0.25))
    # Shuiling
    s_sp = L.speaking(c3['track'], t) or L.speaking(c6['track'], t)
    if L.speaking(c6['track'], t): spp, se, sh_ = 'idle', 'happy', {-1: LEFT}
    elif s_sp: spp, se, sh_ = 'present', 'happy', None
    elif cheer_run: spp, se, sh_ = 'clap', 'excited', None
    elif c1['words'][5][0] - 0.2 <= t < c1['t1'] + 0.3: spp, se, sh_ = 'point', 'excited', None
    elif w2[3][0] - 0.2 <= t < c3['t0']: spp, se, sh_ = 'chin', 'ponder', None
    elif c5['t0'] - 0.2 <= t < c6['t0']: spp, se, sh_ = 'chin', 'ponder', None
    else: spp, se, sh_ = 'idle', 'happy', None
    K.draw(c, 'shuiling', t=t, pose=spp, expr=se, hands=sh_, mouth=mouth(T, ('C03', 'C06'), t), blink=blink(t, 0.7), x=860, y=GROUND, scale=SC*0.98,
           nod=win(t, w2[0][0], w2[3][0] - 0.2))
    # 圳寶
    zx = lerp(ZB0, ZB1, ease(kr)); hop = -30*abs(math.sin((t - r0)*10)) if running else 0
    shine = no_b <= t < r0
    if sad: zp, ze, zh = 'cross', 'upset', None
    elif shine: zp, ze, zh = 'cheer', 'excited', None
    elif running: zp, ze, zh = 'idle', 'excited', None
    elif L.speaking(c5['track'], t): zp, ze, zh = 'idle', 'happy', {-1: (-160, -260)}
    else: zp, ze, zh = 'idle', 'happy', None
    K.draw(c, 'zunbo', t=t, pose=zp, expr=ze, hands=zh, mouth=mouth(T, ('C05',), t), blink=blink(t, 1.3), x=zx, y=GROUND + hop, scale=SC,
           shake=win(t, no_a + 0.1, no_b - 0.1, 0.2), nod=max(win(t, w2[0][0], w2[3][0] - 0.2), win(t, yes_a, yes_b + 0.3)))
    if sad: no_mark(c, zx + 150, GROUND + head_top('zunbo', SC) + 30, 50, alpha=win(t, no_a, no_b, 0.15))
    if shine: sparkle(c, zx + 10, GROUND - 330*SC, 40, t)
    if running: E.bigword(c, t, r0 + 0.1, 1720, 330, 'Run!', 100, col=(1, 0.8, 0.3))
    if w2[0][0] - 0.3 <= t < w2[3][0] - 0.2: word_card(c, t, w2[0][0], 1100, 210, [('I ', 'blue'), ('like', 'navy'), (' horses.', 'navy')], 96)
    if w2[3][0] - 0.3 <= t < c3['t0'] - 0.2: word_card(c, t, w2[3][0], 1100, 210, [('Does', 'red'), (' Zun-Bo', 'blue'), (' like', 'navy'), (' horses?', 'navy')], 86)
    if w3[1][0] - 0.3 <= t < w3[3][0] - 0.1: word_card(c, t, w3[1][0], 760, 210, [('No, ', 'navy'), ('he ', 'blue'), ("doesn't.", 'red')], 96)
    if w3[3][0] - 0.3 <= t < r0: word_card(c, t, w3[3][0], 760, 210, [('He ', 'blue'), ('like', 'navy'), ('s', 'red'), (' zebras.', 'navy')], 96, flame_on=2)
    if c5['words'][0][0] - 0.3 <= t < c6['t0'] - 0.2: word_card(c, t, c5['words'][0][0], 800, 210, [('Does', 'red'), (' Ken', 'blue'), (' like', 'navy'), (' zebras?', 'navy')], 86)
    if w6[1][0] - 0.3 <= t < w6[3][0] - 0.1: word_card(c, t, w6[1][0], 1150, 210, [('Yes, ', 'navy'), ('he ', 'blue'), ('does!', 'red')], 96)
    if w6[3][0] - 0.3 <= t: word_card(c, t, w6[3][0], 960, 210, [('He ', 'blue'), ('like', 'navy'), ('s', 'red'), (' horses and zebras.', 'navy')], 78, flame_on=2)

def photo(c, t, T):
    """C07：三人和馬、斑馬合照（They like animals — They 不加 s）。"""
    c7 = T['C07']; safari(c, t, 'none')
    sprite(c, 'horse', 260, GROUND + 4, 340); sprite(c, 'zebra', 1660, GROUND + 4, 350, flip=True)
    for nm, x, off in (('ken', 580, 0.0), ('shuiling', 920, 0.7), ('zunbo', 1260, 1.3)):
        K.draw(c, nm, t=t, pose='cheer', expr='excited', mouth='X', blink=blink(t, off), x=x, y=GROUND, scale=SC*(0.98 if nm == 'shuiling' else 1))
    if c7['words'][0][0] - 0.3 <= t: word_card(c, t, c7['words'][0][0], 960, 190, [('They ', 'blue'), ('like', 'navy'), (' animals.', 'navy')], 96)
    fl = t - T['s1'] - 0.45                         # 快門閃光＋相框
    if 0 <= fl < 0.5: c.rectangle(0, 0, W, H); c.set_source_rgba(1, 1, 1, 0.85*(1 - fl/0.5)); c.fill()
    if fl >= 0:
        c.rectangle(0, 0, W, H); c.rectangle(W - 40, 40, -(W - 80), H - 80); c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.set_source_rgba(1, 1, 1, 0.95); c.fill(); c.set_fill_rule(cairo.FILL_RULE_WINDING)

def frame(c, t, T):
    X = 0.35
    if t < T['a0']:
        safari(c, t, 'none'); c.rectangle(0, 0, W, H); c.set_source_rgba(0.12, 0.08, 0.3, 0.55); c.fill()
        E.bigword(c, t, 0.2, W/2, 360, 'Story 2', 190); word_card(c, t, 1.0, W/2, 640, [('Does', 'red'), (' he', 'blue'), (' like', 'navy'), (' ...?', 'navy')], 110)
    elif t < T['s1']:
        field(c, t, T)
        if t < T['a0'] + X:
            c.push_group(); frame(c, T['a0'] - 0.01, T); c.pop_group_to_source(); c.paint_with_alpha(1 - (t - T['a0'])/X)
    elif t < T['g1']:
        photo(c, t, T)
        if t < T['s1'] + X: c.push_group(); field(c, T['s1'] - 0.01, T); c.pop_group_to_source(); c.paint_with_alpha(1 - (t - T['s1'])/X)
    else:
        i = next((k for k, q in enumerate(T['quiz']) if t < q['t1']), len(T['quiz']) - 1); quiz(c, t, T, T['quiz'][i], i)
    if T['a0'] <= t < T['g1']: E.vignette(c, 0.25)
    cur = next((T[k] for k in LINES if T[k]['t0'] - 0.15 <= t <= T[k]['t1'] + 0.35), None)
    if '--nokara' not in sys.argv: karaoke(c, t, cur)


if __name__ == '__main__':
    E.FONT = 'Comic Relief'; od = os.path.join(ROOT, 'renders'); T = build(); name = next((a for a in sys.argv[1:] if not a.startswith('--') and not re.match(r'^[\d.]+$', a)), 'story2-trial-v1')
    print({k: (round(T[k]['t0'], 2), round(T[k]['t1'], 2)) for k in LINES}, 'run', [round(x, 2) for x in T['run']], 'end', round(T['end'], 2))
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    if '--stills' in sys.argv:
        q = T['quiz']
        ts = [1.6, T['C01']['t0'] + 1.2, T['C02']['t0'] + 0.8, T['C02']['words'][4][0], T['C03']['words'][1][0] + 0.3, T['C03']['words'][4][0] + 0.4, (T['run'][0] + T['run'][1])/2, T['C05']['t0'] + 0.8,
              T['C06']['words'][2][0] + 0.2, T['C06']['words'][5][0], T['s1'] + 0.55, T['C07']['words'][2][0] + 0.4, q[0]['c0'] + 1.5, q[0]['rev'] + 1.0, q[1]['rev'] + 1.0, q[2]['rev'] + 1.0]
        ts = [float(a) for a in sys.argv[sys.argv.index('--stills') + 1:] if re.match(r'^[\d.]+$', a)] or ts
        cols = 4 if len(ts) > 6 else len(ts); rows = math.ceil(len(ts)/cols); sheet = Image.new('RGB', (640*cols, 360*rows))
        for i, t in enumerate(ts):
            c = cairo.Context(surf); frame(c, t, T); surf.flush(); sheet.paste(S.to_img(surf).resize((640, 360), Image.LANCZOS), ((i % cols)*640, (i//cols)*360))
        out = os.path.join(od, 'story2_check.jpg'); sheet.save(out, quality=88); print('ok stills', out, [round(x, 2) for x in ts]); sys.exit()
    wav = os.path.join(od, name + '.wav'); sf.write(wav, T['audio'], SR)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', wav, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]); gain = -16.0 - I; print('loudness', I, 'gain', round(gain, 1))
    mp4 = os.path.join(od, name + '.mp4')
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', wav,
                          '-af', f'volume={gain:.2f}dB,alimiter=limit=0.95:level=false', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-shortest', mp4], stdin=subprocess.PIPE)
    for n in range(int(T['end']*FPS)):
        c = cairo.Context(surf); frame(c, n/FPS, T); surf.flush(); p.stdin.write(bytes(surf.get_data()))
    p.stdin.close(); p.wait(); os.remove(wav); print('ok', mp4)
