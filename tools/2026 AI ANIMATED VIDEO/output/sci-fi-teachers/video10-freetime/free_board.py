"""free_board.py — 影片 10A／10B〈I ___ in my free time.〉的白板畫面（規格卡 rdq/RDQ-spec-video10-free-time-20261204.md）。
片語大卡（剪影截圖＋片語，課本紅線字母上色、正在講的字母發亮、a_e／i_e 弧線）、兩張例字卡、發音按鈕、
11 張片語總覽（接力亮）、句型列 I ___ in my free time.（片語金色彈出）、剪影片段、默劇、四選一。由 render_v1.py 呼叫：PB.init(globals())。
"""
import math, pathlib, re, sys
from PIL import Image, ImageDraw
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from script_v1 import PHRASES

R = None
def init(g):
    global R
    class NS: pass
    R = NS(); R.__dict__.update(g)

PH = {k: p for k, p, _, _ in PHRASES}; ZH = {k: z for k, _, z, _ in PHRASES}; KEYS = [k for k, *_ in PHRASES]
BY_PHRASE = {p.lower(): k for k, p, _, _ in PHRASES}
COL = {'紫': (190, 140, 255), '橘': (255, 150, 60), '藍': (90, 170, 255), '綠': (80, 220, 130)}
GOLD = (255, 205, 70)
IPA = {'short-a-1': '/æ/', 'short-e-1': '/ɛ/', 'short-i-1': '/ɪ/', 'short-o-1': '/ɑ/', 'short-u-1': '/ʌ/', 'ref-er-1': '/ɚ/',
       'En-us-A_upper': '/eɪ/', 'En-us-I': '/aɪ/', 'Close-mid_back_rounded_vowel': '/oʊ/', 'En-us-u': '/ju/',
       'Close_back_rounded_vowel': '/u/', 'Close_front_unrounded_vowel': '/i/', 'Mid-central_vowel': '/ə/', 'Open-mid_back_rounded_vowel': '/ɔ/'}
PW, PHH = 1184, 666; PY0 = 92   # 大畫面（剪影、默劇、四選一）和 family_board.paste_panel 同尺寸


def tagv(s, k):
    for p in (s['vis'] if s else '').split('；'):
        if p.startswith(k + ':'): return p[len(k) + 1:]
    return None
def tagall(s, k): return [p[len(k) + 1:] for p in (s['vis'] if s else '').split('；') if p.startswith(k + ':')]
def run_start(s, key_fn):
    v = key_fn(s); g0 = s
    for x in reversed([x for x in R.SEGS if x['t0'] < s['t0'] and x['sec'] == s['sec']]):
        if key_fn(x) == v: g0 = x
        else: break
    return g0


# ---------- 剪影截圖與畫格 ----------
_im = {}
def frames(name):
    k = ('list', name)
    if k not in _im: _im[k] = sorted((HERE / 'frames' / name).glob('f*.jpg'))
    return _im[k]
def frame_img(name, i):
    fs = frames(name)
    if not fs: return Image.new('RGB', (PW, PHH), (40, 60, 90))
    p = fs[max(0, min(len(fs) - 1, i))]
    if p not in _im:
        if len(_im) > 120: [_im.pop(x) for x in [x for x in _im if not isinstance(x, tuple)][:60]]
        _im[p] = Image.open(p).convert('RGB')
    return _im[p]
STILL_AT = .55   # 片語卡的剪影截圖：取動作段 55% 的那一格
def still(key, w, h):
    k = ('still', key, w, h)
    if k not in _im:
        fs = frames('clip-' + key)
        im = frame_img('clip-' + key, int(len(fs) * STILL_AT)).resize((w, h), Image.LANCZOS).convert('RGBA')
        m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), 22, fill=255); im.putalpha(m)
        _im[k] = im
    return _im[k]
def paste_still(L, d, key, cx, cy, w, h, k=1.0, border=None):
    if k <= .02: return
    sw, sh = max(4, round(w * k)), max(4, round(h * k))
    d.rounded_rectangle((cx - sw / 2 - 6, cy - sh / 2 - 6, cx + sw / 2 + 6, cy + sh / 2 + 6), 26, fill=(*(border or R.CYAN), 255))
    L.alpha_composite(still(key, sw, sh), (round(cx - sw / 2), round(cy - sh / 2)))
def panel(L, im, k=1.0):
    """大畫面（1184×666，圓角、青色外框）。"""
    d = ImageDraw.Draw(L); P = im.convert('RGBA')
    if k < 1: P = P.resize((max(2, round(PW * (.9 + .1 * k))), max(2, round(PHH * (.9 + .1 * k)))))
    x0, y0 = 960 - P.width // 2, PY0 + (PHH - P.height) // 2
    d.rounded_rectangle((x0 - 6, y0 - 6, x0 + P.width + 6, y0 + P.height + 6), 34, fill=(*R.CYAN, 255))
    m = Image.new('L', P.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, P.width - 1, P.height - 1), 30, fill=255)
    P.putalpha(m); L.alpha_composite(P, (x0, y0)); return x0, y0


# ---------- 片語上色 ----------
def resolve(phrase, spec):
    """hi 規格 → (上色的字元位置, 變淡的位置, 弧線兩端)。go-o＝go 裡的 o；base-a_e＝base 的 a 和字尾 e（e 變淡、畫弧線）；ay＝片語裡的 ay。"""
    if '-' in spec:
        syl, let = spec.split('-', 1); b = phrase.find(syl)
        if b < 0: return [], [], None
        if '_' in let:   # magic e
            a = let.split('_')[0]; ia = b + syl.find(a); ie = b + len(syl) - 1
            return [ia], [ie], (ia, ie)
        i = b + syl.find(let); return list(range(i, i + len(let))), [], None
    i = phrase.find(spec); return (list(range(i, i + len(spec))) if i >= 0 else []), [], None


def his(s):
    out = []
    for p in tagall(s, 'hi'):
        spec, _, c = p.rpartition(':'); out.append((spec, COL.get(c, R.ORANGE)))
    return out


def active_spec(s, hl):
    """畫面說明「go 的 o 亮」「ay 亮」「ball 亮」「a 亮」→ 對應的 hi 規格（找不到回 None）。"""
    vis = s['vis'] if s else ''
    if '_e 弧線' in vis: return frozenset(spec for spec, _ in hl if '_e' in spec)   # magic e：ride、bike 一起亮
    m = re.search(r'([A-Za-z]+) 的 ([A-Za-z_]+) 亮', vis)
    if m:
        x, y = m.groups()
        for spec, _ in hl:
            if spec == f'{x}-{y}' or (spec.startswith(x + '-') and spec.split('-', 1)[1].replace('_e', '') == y): return frozenset([spec])
    for m in re.finditer(r'(?:^|；)([A-Za-z_]+) 亮', vis):
        tok = m.group(1)
        for spec, _ in hl:
            if spec == tok or spec.startswith(tok + '-') or spec.endswith('-' + tok): return frozenset([spec])
    return frozenset()


def last_active(s, hl):
    """這句沒寫「亮」時（例字、發音、留白），沿用同一段前面最近一次發亮的字母。"""
    a = active_spec(s, hl)
    if a or not s: return a
    for x in reversed([x for x in R.SEGS if x['t0'] < s['t0'] and x['sec'] == s['sec']]):
        a = active_spec(x, hl)
        if a: return a
    return None


def color_phrase(d, phrase, cx, cy, size, hl, active=None, t=0.0, k=1.0, maxw=820, split=0.0):
    """片語上色＋底線；active 的字母放大發光；magic e 畫弧線、e 變淡。split＞0 時音節之間拉開（分開再合起）。"""
    f = R.font(R.F_EN, size)
    while d.textlength(phrase, font=f) > maxw and size > 36: size -= 4; f = R.font(R.F_EN, size)
    cols = [None] * len(phrase); fade = set(); arcs = []; act = set()
    for spec, c in hl:
        idx, fd, arc = resolve(phrase, spec)
        for i in idx: cols[i] = c
        for i in fd: cols[i] = c; fade.add(i)
        if arc: arcs.append((arc, c))
        if active and spec in active: act.update(idx + fd)
    gaps = [0.0] * len(phrase)
    if split > 0:
        syl = {'jogging': [3], 'listen': [3], 'music': [2], 'baseball': [4], 'basketball': [3, 6], 'English': [3], 'Internet': [2, 5]}
        for w, cuts in syl.items():
            b = phrase.find(w)
            if b >= 0:
                for c in cuts: gaps[b + c] = 34 * split
    widths = [d.textlength(ch, font=f) for ch in phrase]
    x = cx - (sum(widths) + sum(gaps)) / 2; xs = []
    pulse = .5 + .5 * math.sin(2 * math.pi * t / .9)
    for j, ch in enumerate(phrase):
        x += gaps[j]; xs.append(x)
        col = cols[j] or R.WHITE; a = int(255 * k * (.45 if j in fade else 1))
        if j in act:   # 發亮：字母後面一圈光暈＋上下輕跳
            g = 10 + 6 * pulse; bb = d.textbbox((x, cy - size * .62), ch, font=f)
            d.rounded_rectangle((bb[0] - g, bb[1] - g, bb[2] + g, bb[3] + g), 16, fill=(*col, int(70 + 60 * pulse)))
        dy = -8 * pulse if j in act else 0
        d.text((x, cy - size * .62 + dy), ch, font=f, fill=(*col, a), stroke_width=4, stroke_fill=(*R.NAVY, a))
        if cols[j] and j not in fade: d.rectangle((x, cy + size * .45, x + widths[j], cy + size * .45 + 7), fill=(*col, a))
        x += widths[j]
    for (ia, ie), c in arcs:   # a_e／i_e：字母上方弧線
        x0 = xs[ia] + widths[ia] / 2; x1 = xs[ie] + widths[ie] / 2; top = cy - size * .62 - 6
        d.arc((x0, top - 46, x1, top + 34), 200, 340, fill=(*c, int(255 * k)), width=7)
    return size


def gloss_chip(d, zh, cy, k):
    if k <= 0: return
    gw = max(150, d.textlength(zh, font=R.font(R.F_ZH, 50)) / 2 + 38)
    d.rounded_rectangle((R.CX - gw, cy - 36 * k, R.CX + gw, cy + 36 * k), 26, fill=(*R.ORANGE, 235))
    R.text_center(d, zh, R.CX, cy, R.font(R.F_ZH, 50 * k or 1), (*R.WHITE, 255))


def gloss_start(s, zh):
    g0 = s
    for x in reversed([x for x in R.SEGS if x['t0'] < s['t0'] and x['sec'] == s['sec']]):
        if f'「{zh}」' in x['vis']: g0 = x
        else: break
    return g0


# ---------- 片語大卡 ----------
def phrase_card(L, d, t, s, key, hl):
    g0 = run_start(s, lambda x: tagv(x, 'phrase'))
    k = R.back(R.prog(t, g0['t0'], .4))
    d.rounded_rectangle((R.CX - 430, 95, R.CX + 430, 720), 34, fill=(10, 20, 45, int(225 * min(1, k))), outline=(*R.CYAN, 255), width=5)
    paste_still(L, d, key, R.CX, 275, 600, 338, k)
    if k > .3:
        sp = 0.0
        if '分開再合起' in s['vis']:   # 前 45% 拉開音節，之後合起來
            p = R.clamp((t - s['t0']) / max(.1, s['t1'] - s['t0']))
            sp = 1.0 if p < .45 else max(0.0, 1 - (p - .45) / .12)
        color_phrase(d, PH[key], R.CX, 535, 96, hl, last_active(s, hl), t, 1.0, 820, sp)
        zh = re.findall('「(.+?)」', s['vis'])
        if zh: gloss_chip(d, zh[-1], 652, R.back(R.prog(t, gloss_start(s, zh[-1])['t0'], .35)))


def ex_cards(L, d, t, s, key, words, hl):
    """例字：上方片語（上色），下面兩張例字卡（圖＋字，同樣的字母上色）。"""
    g0 = run_start(s, lambda x: tagv(x, 'ex'))
    d.rounded_rectangle((R.CX - 430, 95, R.CX + 430, 720), 34, fill=(10, 20, 45, 235), outline=(*R.CYAN, 255), width=5)
    act = last_active(s, hl)
    color_phrase(d, PH[key], R.CX, 168, 76, hl, act, t)
    spec = sorted(act)[0] if act else (hl[0][0] if hl else '')
    let = spec.split('-', 1)[1] if '-' in spec else spec; col = dict(hl).get(spec, R.ORANGE)
    for i, ew in enumerate(words):
        cx = R.CX + (-1 if i == 0 else 1) * 205; kk = R.back(R.prog(t, g0['t0'] + .5 * i, .35))
        if kk <= .02: continue
        d.rounded_rectangle((cx - 185, 250, cx + 185, 690), 30, fill=(20, 32, 64, 255), outline=(*R.ORANGE, 255), width=5)
        R.paste_art(L, 'ex-' + ew, cx, 420, 290, 290, kk)
        if kk > .3:
            if '_e' in let: ehl = [(f'{ew}-{let}', col)]
            elif ew in ('happy', 'baby'): ehl = [(f'{ew}-y', col)]
            else: ehl = [(f'{ew}-{let.lower()}', col)] if let.lower() in ew else []
            color_phrase(d, ew, cx, 625, 76, ehl, None, t, 1.0, 340)


def sound_label(s):
    """發音按鈕旁邊（和字幕）：正在講的字母＋音標，例如 o  /oʊ/。"""
    hl = his(s); a = last_active(s, hl); a = sorted(a)[0] if a else None; ipa = IPA.get(s.get('clip'), '')
    let = (a.split('-', 1)[1] if a and '-' in a else a) or ''
    return f'{let}  {ipa}'.strip()


def sound_button(d, t, s, cx, cy):
    k = int((t - s['t0']) * 30); env = s['env'][min(k, len(s['env']) - 1)]; r = 54 + 8 * env
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(*R.CYAN, 245), outline=(*R.WHITE, 255), width=4)
    d.polygon([(cx - 26, cy - 12), (cx - 10, cy - 12), (cx + 10, cy - 28), (cx + 10, cy + 28), (cx - 10, cy + 12), (cx - 26, cy + 12)], fill=(*R.INK, 255))
    R.text_center(d, sound_label(s), cx + 190, cy, R.font(R.F_IPA, 54), (*R.ORANGE, 255), 3, (*R.NAVY, 255))


# ---------- 11 張片語總覽 ----------
def all_grid(L, d, t, s, t_in, lit=None):
    rows = [KEYS[0:4], KEYS[4:8], KEYS[8:11]]
    for r, row in enumerate(rows):
        for c, key in enumerate(row):
            i = r * 4 + c; n = len(row)
            cx = R.CX + (c - (n - 1) / 2) * 212; cy = 175 + r * 205
            kk = R.back(R.prog(t, t_in + .06 * i, .3)); on = lit == key
            paste_still(L, d, key, cx, cy - 22, 190, 107, kk * (1.1 if on else 1), R.ORANGE if on else R.CYAN)
            if kk > .5:
                p = PH[key]; f = R.font(R.F_EN, 27 if not on else 30)
                while d.textlength(p, font=f) > 200 and f.size > 18: f = R.font(R.F_EN, f.size - 1)
                R.text_center(d, p, cx, cy + 62, f, (*(R.ORANGE if on else R.WHITE), 255), 3, (*R.NAVY, 255))


def three_cards(L, d, t, s, keys):
    g0 = run_start(s, lambda x: tuple(tagall(x, 'phrase')))
    for i, key in enumerate(keys):
        cx = R.CX + (i - 1) * 285; kk = R.back(R.prog(t, g0['t0'] + .3 * i, .35))
        paste_still(L, d, key, cx, 330, 260, 146, kk)
        if kk > .5:   # 2026-12-05：標籤縮到卡片寬，避免 play online games／play the recorder 黏在一起、蓋到老師
            f = R.font(R.F_EN, 34)
            while d.textlength(PH[key], font=f) > 250 and f.size > 20: f = R.font(R.F_EN, f.size - 1)
            R.text_center(d, PH[key], cx, 450, f, (*R.WHITE, 255), 3, (*R.NAVY, 255))
    if 'More' not in s['vis']:
        R.text_center(d, '+3', R.CX, 170, R.font(R.F_EN, 90 * R.back(R.prog(t, g0['t0'], .35)) or 1), (*R.ORANGE, 255), 5, (*R.NAVY, 255))


# ---------- 句型列 ----------
SENT_L, SENT_R = 'I ', ' in my free time.'
def sentence(d, t, s, cy, fill, size=70, k=1.0, boxes=False):
    """I ___ in my free time.：fill 空白＝底線（可閃）；有片語時片語金色彈出。"""
    first = run_start(s, lambda x: tagv(x, 'sent'))
    pop = R.back(R.prog(t, first['t0'] + (.25 if s['kind'] == 'say' else 0), .35)) if fill else 1.0
    f = R.font(R.F_EN, size); mid = fill or '______'
    maxw = 1040 if R.side_k(t) < .9 else 760   # 老師全身在兩側時句子不能超出中間白板
    while d.textlength(SENT_L + mid + SENT_R, font=f) > maxw and size > 36: size -= 2; f = R.font(R.F_EN, size)
    wl, wm, wr = (d.textlength(x, font=f) for x in (SENT_L, mid, SENT_R)); tot = wl + wm + wr
    bw = tot / 2 + 50
    d.rounded_rectangle((R.CX - bw, cy - size * .75, R.CX + bw, cy + size * .75), 30, fill=(10, 20, 45, int(225 * k)), outline=(*R.CYAN, int(255 * k)), width=4)
    x = R.CX - tot / 2; y = cy - size * .62
    d.text((x, y), SENT_L, font=f, fill=(*R.WHITE, 255), stroke_width=3, stroke_fill=(*R.NAVY, 255))
    if fill:
        fm = R.font(R.F_EN, size * max(.05, pop)); wm2 = d.textlength(mid, font=fm)
        d.text((x + wl + (wm - wm2) / 2, cy - size * max(.05, pop) * .62), mid, font=fm, fill=(*GOLD, 255), stroke_width=3, stroke_fill=(*R.NAVY, 255))
    else:
        flash = '底線閃一下' in s['vis'] and (int((t - s['t0']) * 4) % 2 == 0)
        col = R.ORANGE if flash else R.WHITE
        d.text((x + wl, y), mid, font=f, fill=(*col, 255), stroke_width=3, stroke_fill=(*R.NAVY, 255))
    d.text((x + wl + wm, y), SENT_R, font=f, fill=(*R.WHITE, 255), stroke_width=3, stroke_fill=(*R.NAVY, 255))
    if boxes:   # I＝我、my＝我的：框起來＋中文
        kb = R.back(R.prog(t, s['t0'] + .3, .35))
        wi = d.textlength('I', font=f); xmy = x + wl + wm + d.textlength(' in ', font=f); wmy = d.textlength('my', font=f)
        for bx, bwid, zh in ((x, wi, '我'), (xmy, wmy, '我的')):
            if kb <= 0: continue
            d.rounded_rectangle((bx - 10, cy - size * .7, bx + bwid + 10, cy + size * .62), 14, outline=(*R.ORANGE, 255), width=6)
            cw = max(60, d.textlength(zh, font=R.font(R.F_ZH, 44)) / 2 + 24); zx = bx + bwid / 2; zy = cy + size * .75 + 52
            d.rounded_rectangle((zx - cw, zy - 32 * kb, zx + cw, zy + 32 * kb), 22, fill=(*R.ORANGE, 235))
            R.text_center(d, zh, zx, zy, R.font(R.F_ZH, 44 * kb or 1), (*R.WHITE, 255))


# ---------- 四選一 ----------
def choice_grid(L, d, t, s, opts):
    """2×2：每格剪影截圖＋A–D＋片語；畫面說明有「X 亮」時答案發亮、其他變暗。"""
    g0 = run_start(s, lambda x: tagv(x, 'choice'))
    m = re.search(r'([ABCD]) 亮', s['vis']); ans = 'ABCD'.index(m.group(1)) if m else None
    for i, p in enumerate(opts):
        key = BY_PHRASE[p.lower()]; r, c = divmod(i, 2)
        cx = R.CX + (c - .5) * 590; cy = 243 + r * 330
        kk = R.back(R.prog(t, g0['t0'] + .15 * i, .3))
        if kk <= .02: continue
        on = ans == i; dim = ans is not None and not on
        bw, bh = 560 * min(kk, 1.05), 310 * min(kk, 1.05)
        if on: bw, bh = bw * (1 + .03 * math.sin(2 * math.pi * t / .8)), bh * (1 + .03 * math.sin(2 * math.pi * t / .8))
        d.rounded_rectangle((cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2), 30, fill=(10, 20, 45, 235),
                            outline=(*(GOLD if on else R.CYAN), 255), width=8 if on else 4)
        if kk > .4:
            paste_still(L, d, key, cx, cy - 34, 380, 214, 1.0, GOLD if on else R.CYAN)
            R.text_center(d, p, cx, cy + 115, R.font(R.F_EN, 44), (*(GOLD if on else R.WHITE), 255), 3, (*R.NAVY, 255))
            bx, by = cx - bw / 2 + 40, cy - bh / 2 + 40
            d.ellipse((bx - 30, by - 30, bx + 30, by + 30), fill=(*(GOLD if on else R.ORANGE), 255), outline=(*R.WHITE, 255), width=3)
            R.text_center(d, 'ABCD'[i], bx, by, R.font(R.F_EN, 40), (*R.NAVY, 255))
        if dim:   # ImageDraw 在 RGBA 上會直接蓋掉像素 → 另做一層半透明再疊上去
            ov = Image.new('RGBA', L.size, (0, 0, 0, 0))
            ImageDraw.Draw(ov).rounded_rectangle((cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2), 30, fill=(5, 10, 25, 165)); L.alpha_composite(ov)


# ---------- 剪影片段／默劇 ----------
def clip_frame(s_clip, t):
    i = int((t - s_clip['t0']) * 30); return frame_img('clip-' + s_clip['key'], i)


def board_v10(L, d, t):
    s = R.last_seg(t) or R.SEGS[0]; cur = R.seg_at(t); sec = s['sec']; vis = s['vis']
    turn = cur is not None and cur['kind'] == 'turn'
    first_part = vis.split('；')[0]
    # 開場第一句前後：標題
    if sec == '01-open' and not first_part.startswith('all'):
        k = R.back(R.prog(t, s['t0']))
        if R.PART == 'A':
            R.text_center(d, 'Free Time', R.CX, 330, R.font(R.F_EN, 120 * k or 1), (*R.CYAN, 255), 5, (*R.NAVY, 255))
            R.text_center(d, '11 activities', R.CX, 480, R.font(R.F_EN, 66 * R.back(R.prog(t, s['t0'] + .3)) or 1), (*R.WHITE, 255), 4, (*R.NAVY, 255))
        else:
            R.text_center(d, 'What do you do', R.CX, 300, R.font(R.F_EN, 84 * k or 1), (*R.CYAN, 255), 5, (*R.NAVY, 255))
            R.text_center(d, 'in your free time?', R.CX, 410, R.font(R.F_EN, 84 * k or 1), (*R.CYAN, 255), 5, (*R.NAVY, 255))
            R.text_center(d, 'I ___ in my free time.', R.CX, 560, R.font(R.F_EN, 66 * R.back(R.prog(t, s['t0'] + .3)) or 1), (*GOLD, 255), 4, (*R.NAVY, 255))
        return
    if any(p.startswith('all') for p in vis.split('；')):
        g0 = run_start(s, lambda x: x['vis'].split('；')[0].startswith('all'))
        lit = None
        if s['who'] == 'relay':
            w = (R.relay_word(s, t) or '').strip(',!. ').lower(); lit = BY_PHRASE.get(w)
        all_grid(L, d, t, s, g0['t0'], lit)
        sent = tagv(s, 'sent')
        if sent is not None:   # Now you：總覽變暗，句型列放中間
            ov = Image.new('RGBA', L.size, (0, 0, 0, 0)); ImageDraw.Draw(ov).rounded_rectangle((R.CX - 440, 60, R.CX + 440, 720), 30, fill=(5, 10, 25, 205))
            L.alpha_composite(ov); sentence(d, t, s, 412, sent, 64)   # 2026-12-05：412＝蓋住第二排標籤（400 時標籤下半截露出來）
        if turn: R.your_turn(d, t, cur, -300)
        return
    clip = tagv(s, 'clip'); mime = tagv(s, 'mime'); ch = tagv(s, 'choice'); sent = tagv(s, 'sent')
    if clip is not None and clip.split('（')[0] in PH:   # 剪影練習：大畫面，播完停在最後一格
        key = clip.split('（')[0]
        sc = next(x for x in R.SEGS if x['kind'] == 'clip' and x['key'] == key and x['t0'] <= s['t0'] + .01 and x['sec'] == sec)
        im = clip_frame(sc, min(t, sc['t1'] - .04))
        panel(L, im, R.clamp((t - sc['t0'] + .3) / .4))
        if s['kind'] != 'clip' and sent is not None:
            sentence(d, t, s, 680, sent, 66)
        if turn:
            n = 3 - int((t - cur['t0']) / max(.1, (cur['t1'] - cur['t0']) / 3))
            if 1 <= n <= 3:
                q = (t - cur['t0']) % ((cur['t1'] - cur['t0']) / 3) / ((cur['t1'] - cur['t0']) / 3)
                R.text_center(d, str(n), R.CX + 470, 170, R.font(R.F_EN, 130 * (1.15 - .25 * q)), (*R.ORANGE, 255), 6, (*R.NAVY, 255))
        return
    if mime is not None:
        sm = next(x for x in R.SEGS if x['kind'] == 'mime' and x['t0'] <= s['t0'] + .01 and x['sec'] == sec and x['key'] == mime)
        panel(L, frame_img('mime-' + mime, int((min(t, sm['t1'] - .04) - sm['t0']) * 30)), R.clamp((t - sm['t0'] + .3) / .4))
        return
    if ch:
        choice_grid(L, d, t, s, ch.split('|'))
        if turn: R.your_turn(d, t, cur, -300)
        return
    if sent is not None:
        ph = tagv(s, 'phrase') or BY_PHRASE.get(sent.lower())
        boxed = '框起來' in vis
        if sec == '04-quiz' or sec == '05-end' or sec == '02-sent':
            if ph:
                g0 = run_start(s, lambda x: tagv(x, 'sent'))
                paste_still(L, d, ph, R.CX, 290, 640, 360, R.back(R.prog(t, g0['t0'], .35)))
                sentence(d, t, s, 600, sent, 70, boxes=boxed)
            elif 'clip 示範框' in vis:
                k = R.back(R.prog(t, s['t0'], .35))
                d.rounded_rectangle((R.CX - 320 * k, 290 - 180 * k, R.CX + 320 * k, 290 + 180 * k), 26, outline=(*R.CYAN, 255), width=6)
                R.text_center(d, '?', R.CX, 290, R.font(R.F_EN, 160 * k or 1), (*R.ORANGE, 255), 5, (*R.NAVY, 255))
                sentence(d, t, s, 600, sent, 70)
            else:
                sentence(d, t, s, 400, sent, 74, boxes=boxed)
        if turn: R.your_turn(d, t, cur, 90 if not ph else -300)
        return
    phrases = tagall(s, 'phrase')
    if len(phrases) > 1:
        three_cards(L, d, t, s, phrases)
        return
    if phrases:
        key = phrases[0]; hl = his(s); ex = tagv(s, 'ex')
        if ex: ex_cards(L, d, t, s, key, ex.split(','), hl)
        else: phrase_card(L, d, t, s, key, hl)
        if cur and cur['kind'] == 'sound': sound_button(d, t, cur, R.CX - 190, 652)
        if turn: R.your_turn(d, t, cur, 90)
        return
    c = R.tags(s).get('card')
    if c:
        if re.fullmatch(r'Q\d', c):
            k = R.back(R.prog(t, s['t0'], .35))
            R.text_center(d, f'Number {c[1:]}', R.CX, 360, R.font(R.F_EN, 120 * k or 1), (*R.ORANGE, 255), 6, (*R.NAVY, 255))
            R.text_center(d, 'Watch the mime!', R.CX, 500, R.font(R.F_EN, 60 * k or 1), (*R.WHITE, 255), 4, (*R.NAVY, 255))
        elif c == 'Game time!':
            k = R.back(R.prog(t, s['t0'], .35))
            R.text_center(d, 'Game time!', R.CX, 330, R.font(R.F_EN, 120 * k or 1), (*R.ORANGE, 255), 6, (*R.NAVY, 255))
            # 2026-12-05：Comic Relief 沒有 → 字形（會變方塊）→ 箭頭用多邊形畫
            f = R.font(R.F_EN, 52 * k or 1); parts = ['Watch', 'A, B, C, D', 'say it!']; gap = 90 * k
            ws = [d.textlength(x, font=f) for x in parts]; x = R.CX - (sum(ws) + gap * 2) / 2
            for i, (ptxt, pw) in enumerate(zip(parts, ws)):
                R.text_center(d, ptxt, x + pw / 2, 490, f, (*R.WHITE, 255), 4, (*R.NAVY, 255)); x += pw
                if i < 2 and k > .3:
                    ax = x + gap / 2; a = 22 * k
                    d.polygon([(ax - a, 490 - a * .45), (ax + a * .2, 490 - a * .45), (ax + a * .2, 490 - a), (ax + a * 1.1, 490), (ax + a * .2, 490 + a), (ax + a * .2, 490 + a * .45), (ax - a, 490 + a * .45)], fill=(*R.ORANGE, 255), outline=(*R.NAVY, 255))
                    x += gap
        else:
            R.card(d, t, s, 400)
    if turn: R.your_turn(d, t, cur, 90)
