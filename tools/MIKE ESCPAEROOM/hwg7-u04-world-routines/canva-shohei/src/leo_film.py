"""Leo's day film (RDQ-spec-leo-daily-routine-film-20261204): KIE clay shots + coded teaching layer.
1920x1080: the 4:3 shot is 1174x880 top-left; the right column carries the big clock and the digital time; a 200 px band along the
bottom carries the pattern on ONE line:  I ______ at ______.  -> the blanks fill in as Leo says them (verb phrase orange, time red).
Lead/follow lines are Comic Relief karaoke subtitles over the bottom of the shot.
python -X utf8 src/leo_film.py trial have_lunch      -> leo-day/trial_have_lunch_voiceB.mp4 (+ check sheet)
python -X utf8 src/leo_film.py film [listen] [only <seg> ...]  -> leo-day/seg/*.mp4 -> kie/clips/Leo_Day_I-at_v1[_listening].mp4
Voices: edge-tts with word boundaries (cached in leo-day/voice/<VOICE>/). No Colab, no paid call here."""
import asyncio, functools, json, math, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from leo_script import SCENES, MOM_LINES, OPENING, ENDING, QUIZ

root = Path(__file__).resolve().parents[1]
WORK = root / 'leo-day'; WORK.mkdir(exist_ok=True)
W, H, FPS, SR = 1920, 1080, 30, 48000
VW, VH = 1174, 880                          # shot area (4:3) top-left; right column 746 px; pattern band 200 px below (teacher 12/04: main sentence on ONE line)
FONT = 'C:/Users/User/AppData/Local/Microsoft/Windows/Fonts/ComicRelief-Bold.ttf'
VOICES = {'A': ('en-US-AnaNeural', '+0Hz', '-8%'), 'B': ('en-US-BrianNeural', '+35Hz', '-15%')}
MOM = ('en-US-JennyNeural', '+0Hz', '-12%')
VOICE = 'B'
ORANGE, RED, YELLOW, WHITE, INK = (255, 154, 31), (255, 75, 75), (255, 216, 74), (255, 255, 255), (40, 28, 20)
COL_BG, COL_EDGE = (250, 238, 214), (214, 170, 110)
SC = {s[0]: s for s in SCENES}
ORDER = [s[0] for s in SCENES]


@functools.lru_cache(None)
def font(size): return ImageFont.truetype(FONT, size)


# ---------- voice ----------
def tts(text, name, who=None):
    v = who or VOICES[VOICE]
    d = WORK / 'voice' / (VOICE if who is None else 'mom'); d.mkdir(parents=True, exist_ok=True)
    mp3, js = d / f'{name}.mp3', d / f'{name}.json'
    if not (mp3.exists() and js.exists() and json.loads(js.read_text(encoding='utf-8'))['text'] == text):
        import edge_tts

        async def go():
            com = edge_tts.Communicate(text, v[0], pitch=v[1], rate=v[2], boundary='WordBoundary'); words = []
            with open(mp3, 'wb') as f:
                async for ch in com.stream():
                    if ch['type'] == 'audio': f.write(ch['data'])
                    elif ch['type'] == 'WordBoundary': words.append([ch['text'], ch['offset'] / 1e7, (ch['offset'] + ch['duration']) / 1e7])
            js.write_text(json.dumps({'text': text, 'words': words}, ensure_ascii=False), encoding='utf-8')
        asyncio.run(go())
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(mp3), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                                     capture_output=True).stdout, np.float32).copy()
    return a, json.loads(js.read_text(encoding='utf-8'))['words']


def tokens(spoken, shown_time=None, spoken_time=None, words=None, dur=0.0):
    """display tokens [(text, t0, t1, kind)] ; the spoken time words collapse into one digit token (12:15)."""
    sp = spoken.split()
    n = len(sp)
    if words and len(words) == n: tm = [(w[1], w[2]) for w in words]
    else:                                     # boundary count differs (e.g. twenty-five): spread by letters
        L = np.cumsum([0] + [len(x) + 1 for x in sp]); t0 = words[0][1] if words else 0; t1 = words[-1][2] if words else dur
        tm = [(t0 + (t1 - t0) * L[i] / L[-1], t0 + (t1 - t0) * L[i + 1] / L[-1]) for i in range(n)]
    out, i = [], 0
    tw = spoken_time.split() if spoken_time else []
    while i < n:
        if tw and [x.strip('.,!?').lower() for x in sp[i:i + len(tw)]] == [x.lower() for x in tw]:
            tail = sp[i + len(tw) - 1][len(sp[i + len(tw) - 1].rstrip('.,!?')):]
            out.append([shown_time + tail, tm[i][0], tm[i + len(tw) - 1][1], 'time']); i += len(tw)
        else:
            out.append([sp[i], tm[i][0], tm[i][1], '']); i += 1
    return out


# ---------- sound effects (synthesised) ----------
def tick(f=1900, d=0.035):
    t = np.arange(int(SR * d)) / SR
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 90) * 0.35).astype(np.float32)


def ding(f=1320, d=0.9):
    t = np.arange(int(SR * d)) / SR
    return ((np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.01 * t)) * np.exp(-t * 5) * 0.22).astype(np.float32)


def put(buf, a, t, g=1.0):
    i = int(t * SR); a = a[:max(0, len(buf) - i)]
    buf[i:i + len(a)] += a * g


# ---------- drawing ----------
def clock_img(hours, size=400):
    return _clock(None if hours is None else round(hours % 12, 3), size)


@functools.lru_cache(64)
def _clock(hours, size):
    """hours as a float (12.25 = 12:15), None = no hands. 3x supersampled."""
    S = size * 3; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = S / 2; r = S / 2 - 12
    d.ellipse([c - r, c - r, c + r, c + r], fill=(255, 252, 244), outline=(58, 120, 180), width=30)
    f = font(int(S * 0.105))
    for k in range(1, 13):
        a = math.radians(k * 30 - 90); x, y = c + math.cos(a) * r * 0.76, c + math.sin(a) * r * 0.76
        d.text((x, y), str(k), font=f, fill=INK, anchor='mm')
    for k in range(60):
        a = math.radians(k * 6 - 90); r0 = r * (0.90 if k % 5 == 0 else 0.94)
        d.line([c + math.cos(a) * r0, c + math.sin(a) * r0, c + math.cos(a) * r * 0.965, c + math.sin(a) * r * 0.965], fill=(120, 110, 100), width=9 if k % 5 == 0 else 4)
    if hours is None: return im.resize((size, size), Image.LANCZOS)
    mins = (hours * 60) % 60
    for ang, ln, wd, col in ((hours % 12 * 30 - 90, 0.47, 30, INK), (mins * 6 - 90, 0.70, 20, (230, 70, 60))):
        a = math.radians(ang)
        d.line([c - math.cos(a) * r * 0.08, c - math.sin(a) * r * 0.08, c + math.cos(a) * r * ln, c + math.sin(a) * r * ln], fill=col, width=wd)
        d.ellipse([c + math.cos(a) * r * ln - wd / 2, c + math.sin(a) * r * ln - wd / 2, c + math.cos(a) * r * ln + wd / 2, c + math.sin(a) * r * ln + wd / 2], fill=col)
    d.ellipse([c - 26, c - 26, c + 26, c + 26], fill=INK)
    return im.resize((size, size), Image.LANCZOS)


def hours_of(tm, pm):
    h, m = map(int, tm.split(':')); return (h % 12) + (12 if pm else 0) + m / 60


PM = {'get_up': 0, 'have_breakfast': 0, 'go_to_school': 0, 'have_lunch': 1, 'go_home': 1, 'do_homework': 1, 'have_dinner': 1, 'take_a_shower': 1, 'go_to_bed': 1}
PART = {'get_up': 'MORNING', 'have_breakfast': 'MORNING', 'go_to_school': 'MORNING', 'have_lunch': 'AFTERNOON', 'go_home': 'AFTERNOON',
        'do_homework': 'EVENING', 'have_dinner': 'EVENING', 'take_a_shower': 'EVENING', 'go_to_bed': 'NIGHT'}


def ease(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)


def pop(x): x = min(1, max(0, x)); return 1 + 0.35 * math.sin(x * math.pi) * (1 - x)   # little overshoot


def text_c(d, xy, s, f, fill, stroke=0, sfill=INK, anchor='mm'):
    d.text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sfill)


def column(im, label, hrs, time_text, show_time):
    """right column: label, big clock (hours hrs, None = no hands), digital time or '?' (scale show_time 0..1+)"""
    d = ImageDraw.Draw(im)
    d.rectangle([VW, 0, W, VH], fill=COL_BG); d.rectangle([VW, 0, VW + 8, VH], fill=COL_EDGE)
    cx = VW + (W - VW) // 2 + 4
    text_c(d, (cx, 50), "Leo's Day", font(52), (58, 120, 180))
    text_c(d, (cx, 108), label, font(34), (150, 120, 90))
    ck = clock_img(hrs, 540); im.paste(ck, (cx - 270, 140), ck)
    if show_time > 0 and time_text:
        text_c(d, (cx, 782), time_text, font(int(150 * pop(show_time))), RED, 6, (255, 255, 255))


def band(im, t, verb, shown, tI, tV, tAt, tT, tEnd):
    """pattern band: I ______ at ______.  One line. Blanks fill when spoken; the word being said gets an underline bar."""
    d = ImageDraw.Draw(im)
    d.rectangle([0, VH, W, H], fill=(255, 250, 238)); d.rectangle([0, VH, W, VH + 8], fill=COL_EDGE)
    size = 112
    parts = [('I', INK, tI, tV), (verb, ORANGE, tV, tAt), ('at', INK, tAt, tT), (shown + '.', RED, tT, tEnd)]
    while True:
        f = font(size); sp = d.textlength(' ', font=f) * 1.25; ws = [d.textlength(s, font=f) for s, *_ in parts]; total = sum(ws) + sp * 3
        if total <= W - 160 or size <= 60: break
        size -= 4
    x = W / 2 - total / 2; base = VH + 122
    for k, (s, col, a, b) in enumerate(parts):
        blank = col != INK and t < a
        if blank: d.rounded_rectangle([x + 6, base + 2, x + ws[k] - 6, base + 12], 5, fill=(150, 130, 110))
        else:
            sc = 1 + (pop((t - a) / 0.35) - 1) * 0.4 if col != INK else 1.0   # small pop: the word must stay inside its slot
            ff = font(int(size * sc)) if sc != 1.0 else f
            d.text((x + ws[k] / 2, base), s, font=ff, fill=col, anchor='ms')
            if a - 0.03 <= t < b: d.rounded_rectangle([x, base + 16, x + ws[k], base + 28], 6, fill=col)
        x += ws[k] + sp


def subtitle(im, toks, tl, main=False, verb=None):
    """karaoke line centred in the shot area; tl = time since the line's audio started"""
    d = ImageDraw.Draw(im); size = 84 if main else 68
    words = [x[0] for x in toks]
    while True:
        f = font(size); sp = d.textlength(' ', font=f); ws = [d.textlength(w, font=f) for w in words]; total = sum(ws) + sp * (len(ws) - 1)
        if total <= VW - 120 or size <= 44: break
        size -= 3
    vset = set()
    if verb:
        vw = verb.split(); plain = [w.strip('.,!?').lower() for w in words]
        for i in range(len(plain)):
            if plain[i:i + len(vw)] == vw: vset = set(range(i, i + len(vw))); break
    x = VW / 2 - total / 2; base = VH - 44   # over the bottom of the shot; the band below keeps it far from the frame edge
    st = max(5, size // 11)
    for i, (w, a, b, kind) in enumerate(toks):
        said = tl >= a - 0.03; now = a - 0.03 <= tl < b + 0.10
        col = RED if (main and kind == 'time') else ORANGE if i in vset else (YELLOW if said else WHITE)
        d.text((x, base), w, font=f, fill=col, anchor='ls', stroke_width=st, stroke_fill=INK)
        if now: d.rounded_rectangle([x, base + 12, x + ws[i], base + 22], 5, fill=col, outline=INK, width=2)
        x += ws[i] + sp


# ---------- shots ----------
LISTEN = False                                   # listening version: no karaoke subtitles, the band keeps its blanks
STANDIN = {'hello': 'go_to_school', 'good_night': 'go_to_bed'}
INF = 1e9
CUT = {'go_home': 3.5, 'do_homework': 3.3}  # seconds of the source to use (go_home: stop while he still faces us; do_homework: before the notebook with scribbles is lifted)


def shot_path(key):
    for p in sorted((root / 'kie' / 'clips720').glob(f'{key}_*.mp4'), reverse=True): return p
    q = root / 'kie' / 'clips' / f'{key}_1.mp4'
    return q if q.exists() else shot_path(STANDIN[key])


class Shot:
    """VW x VH frames: first frame frozen for lead_in s, then the shot at 1/slow speed (motion-interpolated), then the last frame held with a slow push-in."""
    def __init__(self, key, n, slow, lead_in):
        vf = (f"setpts={slow}*PTS,minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,"
              f"scale={VW}:{VH}:flags=lanczos,setsar=1,format=rgb24")
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-t', str(CUT.get(key, 99)), '-i', str(shot_path(key)), '-vf', vf, '-f', 'rawvideo', '-'], capture_output=True).stdout
        self.fr = np.frombuffer(raw, np.uint8).reshape(-1, VH, VW, 3); self.k0 = int(lead_in * FPS); self.n = n; self.used = len(self.fr) + self.k0

    def paste(self, im, i):
        f = self.fr[min(len(self.fr) - 1, max(0, i - self.k0))]; hold = i - self.used
        if hold > 0:
            z = 1 + 0.03 * ease(hold / max(1, self.n - self.used)); pim = Image.fromarray(f).resize((int(VW * z), int(VH * z)), Image.BILINEAR)
            ox, oy = (pim.width - VW) // 2, (pim.height - VH) // 2; im.paste(pim.crop((ox, oy, ox + VW, oy + VH)), (0, 0))
        else: im.paste(Image.fromarray(f), (0, 0))


def main_times(kM, tM, verb):
    v_i = next((i for i, x in enumerate(kM) if x[0].strip('.,!?').lower() == verb.split()[0]), 1)
    t_i = next(i for i, x in enumerate(kM) if x[3] == 'time')
    return tM + kM[0][1], tM + kM[v_i][1], tM + kM[t_i - 1][1], tM + kM[t_i][1]


def spin_sound(au, t0, d):
    for k in range(12): put(au, tick(1900 if k % 2 == 0 else 1500), t0 + 0.06 + d * ease(k / 11) * 0.92)
    put(au, ding(), t0 + d)


def badge(im, left):
    """countdown badge, top-right of the shot: ring + number (5..1)"""
    d = ImageDraw.Draw(im); cx, cy, r = VW - 110, 110, 78; num = max(1, math.ceil(left))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 252, 244), outline=INK, width=6)
    d.arc([cx - r + 12, cy - r + 12, cx + r - 12, cy + r - 12], -90, -90 + 360 * (left / 5), fill=ORANGE, width=16)
    text_c(d, (cx, cy + 2), str(num), font(92), INK)


def label_bar(im, s, col=ORANGE):
    d = ImageDraw.Draw(im); f = font(76); w = d.textlength(s, font=f)
    d.rounded_rectangle([VW / 2 - w / 2 - 36, VH - 132, VW / 2 + w / 2 + 36, VH - 28], 30, fill=(255, 252, 244), outline=INK, width=6)
    text_c(d, (VW / 2, VH - 80), s, f, col)


def question_band(im, q, verb):
    d = ImageDraw.Draw(im)
    d.rectangle([0, VH, W, H], fill=(255, 250, 238)); d.rectangle([0, VH, W, VH + 8], fill=COL_EDGE)
    size = 104; a, b = q.split(verb)
    while True:
        f = font(size); ws = [d.textlength(s, font=f) for s in (a, verb, b)]
        if sum(ws) <= W - 160 or size <= 60: break
        size -= 4
    x = W / 2 - sum(ws) / 2
    for s, w, col in zip((a, verb, b), ws, (INK, ORANGE, INK)):
        d.text((x, VH + 122), s, font=f, fill=col, anchor='ls'); x += w


# ---------- segments: each returns (n frames, draw(i) -> Image, audio) ----------
def scene(key, prev_key=None):
    _, shown, spoken_t, lead, main, follow, verb = SC[key]
    who = MOM if MOM_LINES.get(key) == 'lead' else None
    aL, wL = tts(lead, f'{key}_lead', who); aM, wM = tts(main, f'{key}_main'); aF, wF = tts(follow, f'{key}_follow')
    T_SPIN, T_L = 1.4, 1.9
    tL = T_L; tM = tL + len(aL) / SR + 0.45; tF = tM + len(aM) / SR + 0.55; dur = tF + len(aF) / SR + 1.0
    n = int(round(dur * FPS)); dur = n / FPS
    kL = tokens(lead, shown, spoken_t, wL, len(aL) / SR); kM = tokens(main, shown, spoken_t, wM, len(aM) / SR); kF = tokens(follow, shown, spoken_t, wF, len(aF) / SR)
    au = np.zeros(int(dur * SR) + SR, np.float32)
    h1 = hours_of(shown, PM[key]); h0 = hours_of(SC[prev_key][1], PM[prev_key]) if prev_key else h1 - 1.0
    spin_sound(au, 0.02, T_SPIN); put(au, aL, tL); put(au, aM, tM); put(au, aF, tF)
    sh = Shot(key, n, min(1.6, max(1.0, (dur - T_L - 0.6) / 5.0)), T_L)
    tI, tV, tAt, tT = main_times(kM, tM, verb) if not LISTEN else (INF,) * 4

    def draw(i):
        t = i / FPS; im = Image.new('RGB', (W, H)); sh.paste(im, i)
        column(im, PART[key], h0 + (h1 - h0) * ease(t / T_SPIN), shown, (t - T_SPIN) / 0.4)
        band(im, t, verb, shown, tI, tV, tAt, tT, tM + len(aM) / SR + 0.15)
        if not LISTEN:
            for toks, t0, a in ((kL, tL, aL), (kF, tF, aF)):          # the main line lives in the band, not as a subtitle
                if t0 - 0.15 <= t < t0 + len(a) / SR + 0.35: subtitle(im, toks, t - t0)
        return im
    return n, draw, au[:int(dur * SR)]


def talk(name, key, lines, h_from, h_to, label, who=None):
    """opening / ending: the shot + plain lines, the band shows the empty pattern, the clock sweeps h_from -> h_to"""
    t = 0.8; parts = []
    for k, s in enumerate(lines):
        a, w = tts(s, f'{name}_{k}', who); parts.append((t, a, tokens(s, None, None, w, len(a) / SR))); t += len(a) / SR + 0.5
    dur = t + 0.7; n = int(round(dur * FPS)); dur = n / FPS
    au = np.zeros(int(dur * SR) + SR, np.float32)
    for t0, a, _ in parts: put(au, a, t0)
    sh = Shot(key, n, min(1.6, max(1.0, (dur - 0.9) / 5.0)), 0.3)

    def draw(i):
        t = i / FPS; im = Image.new('RGB', (W, H)); sh.paste(im, i)
        column(im, label, h_from + (h_to - h_from) * ease(t / (dur - 0.4)), None, 0)
        band(im, t, 'have lunch', '12:15', INF, INF, INF, INF, INF)
        if not LISTEN:
            for t0, a, toks in parts:
                if t0 - 0.15 <= t < t0 + len(a) / SR + 0.35: subtitle(im, toks, t - t0)
        return im
    return n, draw, au[:int(dur * SR)]


def your_turn(key, prev_key=None):
    _, shown, spoken_t, lead, main, follow, verb = SC[key]
    aM, wM = tts(main, f'{key}_main'); kM = tokens(main, shown, spoken_t, wM, len(aM) / SR)
    T_SPIN = 0.8; tM = 1.2; tY = tM + len(aM) / SR + 0.5; dur = tY + 5.3; n = int(round(dur * FPS)); dur = n / FPS
    au = np.zeros(int(dur * SR) + SR, np.float32)
    h1 = hours_of(shown, PM[key]); h0 = hours_of(SC[prev_key][1], PM[prev_key]) if prev_key else h1 - 1.0
    spin_sound(au, 0.02, T_SPIN); put(au, aM, tM)
    put(au, ding(990, 0.5), tY - 0.25); put(au, ding(1320, 0.7), tY - 0.08)
    for k in range(1, 5): put(au, tick(1200, 0.05), tY + k, 0.8)
    put(au, ding(1760, 0.6), tY + 5.0)
    sh = Shot(key, n, 1.5, 0.6)
    tI, tV, tAt, tT = main_times(kM, tM, verb) if not LISTEN else (INF,) * 4

    def draw(i):
        t = i / FPS; im = Image.new('RGB', (W, H)); sh.paste(im, i)
        column(im, PART[key], h0 + (h1 - h0) * ease(t / T_SPIN), shown, (t - T_SPIN) / 0.4)
        band(im, t, verb, shown, tI, tV, tAt, tT, tM + len(aM) / SR + 0.15)
        if tY - 0.1 <= t < tY + 5.0: label_bar(im, 'Your turn!'); badge(im, tY + 5.0 - max(t, tY))
        return im
    return n, draw, au[:int(dur * SR)]


def quiz(key, num):
    _, shown, spoken_t, lead, main, follow, verb = SC[key]
    q = 'What time do you ' + main.split(' at ')[0][2:] + '?'
    aQ, _ = tts(q[:-1] + ', Leo?', f'quiz_{key}', MOM); aM, wM = tts(main, f'{key}_main'); kM = tokens(main, shown, spoken_t, wM, len(aM) / SR)
    tQ = 0.7; tC = tQ + len(aQ) / SR + 0.4; tS = tC + 5.0; T_SPIN = 0.9; tM = tS + T_SPIN + 0.5; dur = tM + len(aM) / SR + 1.6
    n = int(round(dur * FPS)); dur = n / FPS
    au = np.zeros(int(dur * SR) + SR, np.float32); put(au, aQ, tQ)
    for k in range(5): put(au, tick(1200, 0.05), tC + k, 0.8)
    spin_sound(au, tS, T_SPIN); put(au, aM, tM)
    sh = Shot(key, n, 1.5, 0.5); h1 = hours_of(shown, PM[key])
    tI, tV, tAt, tT = main_times(kM, tM, verb) if not LISTEN else (INF,) * 4

    def draw(i):
        t = i / FPS; im = Image.new('RGB', (W, H)); sh.paste(im, i)
        if t < tS:
            column(im, f'QUIZ {num}', None, '?', 1.0); question_band(im, q, verb)
            if t >= tC: badge(im, tS - t)
        else:
            column(im, f'QUIZ {num}', h1 - 1 + ease((t - tS) / T_SPIN), shown, (t - tS - T_SPIN) / 0.4)
            band(im, t, verb, shown, tI, tV, tAt, tT, tM + len(aM) / SR + 0.15)
        return im
    return n, draw, au[:int(dur * SR)]


def card(name, title, sub, say, who=None):
    a, _ = tts(say, name, who); dur = max(2.6, 0.5 + len(a) / SR + 0.7); n = int(round(dur * FPS)); dur = n / FPS
    au = np.zeros(int(dur * SR) + SR, np.float32); put(au, ding(1320, 0.7), 0.1); put(au, a, 0.5)

    def draw(i):
        t = i / FPS; im = Image.new('RGB', (W, H), COL_BG); d = ImageDraw.Draw(im)
        d.rounded_rectangle([60, 60, W - 60, H - 60], 60, outline=COL_EDGE, width=14)
        text_c(d, (W / 2, 430), title, font(int(210 * pop(t / 0.5))), ORANGE, 10, (255, 255, 255))
        text_c(d, (W / 2, 660), sub, font(84), INK)
        return im
    return n, draw, au[:int(dur * SR)]


def write(seg, dest, sheet=None):
    n, draw, audio = seg; dest.parent.mkdir(parents=True, exist_ok=True)
    wav = dest.with_suffix('.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', str(wav)],
                   input=np.clip(audio, -1, 1).astype(np.float32).tobytes(), check=True)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', str(wav),
                          '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'pcm_s16le', '-ar', str(SR), '-shortest', str(dest)], stdin=subprocess.PIPE)
    picks = {int(n * (k + 0.5) / 6): k for k in range(6)}; thumbs = [None] * 6
    for i in range(n):
        im = draw(i); p.stdin.write(im.tobytes())
        if i in picks: thumbs[picks[i]] = im.resize((480, 270), Image.LANCZOS)
    p.stdin.close(); p.wait(); wav.unlink()
    if sheet:
        s = Image.new('RGB', (6 * 480, 270))
        for k, th in enumerate(thumbs): s.paste(th, (k * 480, 0))
        sheet.parent.mkdir(parents=True, exist_ok=True); s.save(sheet, quality=85)
    return n / FPS


def music(dur):
    """soft marimba-like loop, 96 BPM, C-Am-F-G; synthesised, free"""
    beat = 60 / 96; out = np.zeros(int(dur * SR) + SR, np.float32)
    chords = [(261.6, 329.6, 392.0), (220.0, 261.6, 329.6), (174.6, 220.0, 261.6), (196.0, 246.9, 293.7)]
    pat = [0, 1, 2, 1, 0, 2, 1, 2]

    def note(f, d=0.9):
        t = np.arange(int(SR * d)) / SR
        return ((np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 18)) * np.exp(-t * 5.5)).astype(np.float32)
    t = 0.0; k = 0
    while t < dur:
        ch = chords[(k // 8) % 4]; put(out, note(ch[pat[k % 8]] * (2 if k % 8 in (2, 5) else 1)), t, 0.5)
        if k % 8 == 0: put(out, note(ch[0] / 2, 1.6), t, 0.6)
        t += beat / 2; k += 1
    return out[:int(dur * SR)]


def film(only=None):
    tag = '_listen' if LISTEN else ''
    segs = [('00_opening', lambda: talk('opening', 'hello', OPENING, -6.75, 5.25, 'GOOD MORNING'))]
    for k, key in enumerate(ORDER): segs.append((f'1{k}_{key}', lambda key=key, k=k: scene(key, ORDER[k - 1] if k else None)))
    segs.append(('20_ending', lambda: talk('ending', 'good_night', ENDING, 21.5, 21.5, 'NIGHT')))
    segs.append(('30_card_turn', lambda: card('card_turn', 'Your turn!', 'Say it with Leo.', "Now it's your turn! Say it with Leo.", MOM)))
    for k, key in enumerate(ORDER): segs.append((f'4{k}_turn_{key}', lambda key=key, k=k: your_turn(key, ORDER[k - 1] if k else None)))
    segs.append(('50_card_quiz', lambda: card('card_quiz', 'Quiz time!', 'Listen and answer.', 'Quiz time! Listen and answer.', MOM)))
    for k, key in enumerate(QUIZ): segs.append((f'6{k}_quiz_{key}', lambda key=key, k=k: quiz(key, k + 1)))
    segs.append(('70_card_bye', lambda: card('card_bye', 'Great job!', 'Bye-bye!', 'Great job! Bye-bye!')))
    files = []
    for name, make in segs:
        dest = WORK / 'seg' / f'{name}{tag}.mp4'; files.append(dest)
        if only is not None and name not in only and not any(o in name for o in only):
            if dest.exists(): continue
        elif only is None and dest.exists(): continue
        d = write(make(), dest, WORK / 'check' / f'{name}{tag}.jpg'); print(f'{name}{tag} {d:.1f}s', flush=True)
    # assemble: concat, add music, one fixed gain to -16 LUFS
    lst = WORK / 'seg' / f'_list{tag}.txt'; lst.write_text(''.join(f"file '{f.name}'\n" for f in files), encoding='utf-8')
    cat = WORK / 'seg' / f'_cat{tag}.mkv'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst.name, '-c', 'copy', cat.name], check=True, cwd=lst.parent)
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(cat), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).copy()
    m = music(len(a) / SR); fade = int(SR * 2); m[:fade] *= np.linspace(0, 1, fade); m[-fade:] *= np.linspace(1, 0, fade)
    mix = a + m[:len(a)] * 0.045                      # music far under the voice (about -18 dB below it)
    wav = WORK / 'seg' / f'_mix{tag}.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', str(wav)], input=mix.astype(np.float32).tobytes(), check=True)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(wav), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    lufs = float(r.rsplit('I:', 1)[1].split('LUFS')[0]); gain = -16.0 - lufs
    out = root / 'kie' / 'clips' / ('Leo_Day_I-at_v1_listening.mp4' if LISTEN else 'Leo_Day_I-at_v1.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(cat), '-i', str(wav), '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                    '-af', f'volume={gain:.2f}dB,alimiter=limit=0.89', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', str(out)], check=True)
    print(out, f'{len(a) / SR:.1f}s  measured {lufs:.1f} LUFS, gain {gain:+.1f} dB', flush=True)


if __name__ == '__main__':
    args = sys.argv[1:]; mode = args[0]
    if mode == 'trial':
        key = args[1]
        if len(args) > 2: VOICE = args[2]
        prev = ORDER[ORDER.index(key) - 1] if ORDER.index(key) else None
        dest = WORK / f'trial_{key}_voice{VOICE}.mp4'
        print(dest, write(scene(key, prev), dest, WORK / f'trial_{key}_check.jpg'))
    elif mode == 'film':
        LISTEN = 'listen' in args
        only = args[args.index('only') + 1:] if 'only' in args else None
        film(only)
