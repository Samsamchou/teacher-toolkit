"""eggmusic.py — 彩蛋配樂：程式編曲（公版老歌，老師 12/02 選 4A）。
〈We Wish You a Merry Christmas〉（英國傳統）、〈Deck the Halls〉（威爾斯傳統）、〈Jingle Bells〉（1857）。
Easter-egg music, arranged in code from public-domain carols. Instruments: music box, glockenspiel, plucked bass,
string pad, sleigh bells, drums, brass-like chord. Every function returns a mono float array at SR.
"""
import numpy as np
from mix import SR, bell, pluck, lowpass

rng = np.random.default_rng(11)
def mh(n):   # 'F#4' → Hz
    names = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}; k = names[n[0]]; i = 1
    if n[i] == '#': k += 1; i += 1
    elif n[i] == 'b': k -= 1; i += 1
    return 440 * 2 ** ((k + 12 * (int(n[i:]) - 4) - 9) / 12)
def put(out, s, t):
    i = int(t * SR)
    if i < len(out) and i + len(s) > 0: out[max(0, i):i + len(s)] += s[max(0, -i):len(out) - i]

# ---------- 旋律（拍數；四分音符＝1）/ melodies in beats ----------
WISH = [('D4', 1), ('G4', 1), ('G4', .5), ('A4', .5), ('G4', .5), ('F#4', .5), ('E4', 1), ('E4', 1), ('E4', 1), ('A4', 1), ('A4', .5), ('B4', .5), ('A4', .5), ('G4', .5),
        ('F#4', 1), ('D4', 1), ('D4', 1), ('B4', 1), ('B4', .5), ('C5', .5), ('B4', .5), ('A4', .5), ('G4', 1), ('E4', 1), ('D4', .5), ('D4', .5), ('E4', 1), ('A4', 1), ('F#4', 1), ('G4', 2)]   # 12/03 核對：最後一小節 2 拍（弱起 1 拍＋2 拍＝一小節）/ verified: the last bar has 2 beats
WISH_CH = ['G', 'C', 'A', 'D', 'B7', 'Em', 'C D7', 'G']   # 12/03 兩位代理人對公版樂譜核對：第 5–7 小節 B7｜Em｜C→D7 / verified against published harmonisations
_L1 = [('D5', 1.5), ('C5', .5), ('B4', 1), ('A4', 1), ('G4', 1), ('A4', 1), ('B4', 1), ('G4', 1), ('A4', .5), ('B4', .5), ('C5', .5), ('A4', .5), ('B4', 1.5), ('A4', .5), ('G4', 1), ('F#4', 1), ('G4', 2)]
_L3 = [('A4', 1.5), ('B4', .5), ('C5', 1), ('A4', 1), ('B4', 1.5), ('C5', .5), ('D5', 1), ('A4', 1), ('B4', .5), ('C#5', .5), ('D5', 1), ('E5', .5), ('F#5', .5), ('G5', 1), ('F#5', 1), ('E5', 1), ('D5', 2)]
_L4 = [('D5', 1.5), ('C5', .5), ('B4', 1), ('A4', 1), ('G4', 1), ('A4', 1), ('B4', 1), ('G4', 1), ('E5', .5), ('E5', .5), ('E5', .5), ('E5', .5), ('D5', 1.5), ('C5', .5), ('B4', 1), ('A4', 1), ('G4', 2)]
DECK = _L1 + _L1 + _L3 + _L4
DECK_CH = ['G', 'G', 'D7 G', 'G'] * 2 + ['D', 'G', 'G A7', 'D'] + ['G', 'G', 'C G', 'G']   # 12/03 核對：一小節兩個和弦＝前兩拍、後兩拍 / two chords in a bar = beats 1–2 and 3–4
CHORD = {'G': ['G2', 'B3', 'D4', 'G4'], 'C': ['C3', 'C4', 'E4', 'G4'], 'D': ['D3', 'A3', 'D4', 'F#4'], 'A': ['A2', 'A3', 'C#4', 'E4'], 'Em': ['E3', 'B3', 'E4', 'G4'],
         'B7': ['B2', 'A3', 'D#4', 'F#4'], 'D7': ['D3', 'C4', 'F#4', 'A4'], 'A7': ['A2', 'G3', 'C#4', 'E4']}
# 〈Jingle Bells〉副歌（Pierpont 1857，現代通行版），G 大調 4/4；12/03 兩位代理人核對音符和和弦都正確 / the chorus, verified
_J1 = [('B4', 1), ('B4', 1), ('B4', 2), ('B4', 1), ('B4', 1), ('B4', 2), ('B4', 1), ('D5', 1), ('G4', 1.5), ('A4', .5), ('B4', 4)]
_J2 = [('C5', 1), ('C5', 1), ('C5', 1.5), ('C5', .5), ('C5', 1), ('B4', 1), ('B4', 1), ('B4', .5), ('B4', .5), ('B4', 1), ('A4', 1), ('A4', 1), ('B4', 1), ('A4', 2), ('D5', 2)]
_J4 = [('C5', 1), ('C5', 1), ('C5', 1.5), ('C5', .5), ('C5', 1), ('B4', 1), ('B4', 1), ('B4', .5), ('B4', .5), ('D5', 1), ('D5', 1), ('C5', 1), ('A4', 1), ('G4', 4)]
JINGLE = _J1 + _J2 + _J1 + _J4
JINGLE_CH = ['G', 'G', 'G', 'G', 'C', 'G', 'A', 'D', 'G', 'G', 'G', 'G', 'C', 'G', 'D', 'G']

# ---------- 樂器 / instruments ----------
def glock(f, d=0.8, a=0.16):
    t = np.arange(int(SR * d)) / SR; return a * np.exp(-t * 7) * np.minimum(1, t / 0.002) * (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 14))
def pad(fs, d, a=0.05):
    t = np.arange(int(SR * d)) / SR; env = np.minimum(1, t / 0.35) * np.minimum(1, (d - t) / 0.3); s = np.zeros_like(t)
    for f in fs:
        for det in (0.997, 1.0, 1.003): s += np.sin(2 * np.pi * f * det * t) + 0.3 * np.sin(4 * np.pi * f * det * t)
    return a * env * s / max(1, len(fs))
def brass(fs, d, a=0.09):
    t = np.arange(int(SR * d)) / SR; env = np.minimum(1, t / 0.03) * np.exp(-t * 0.8) * np.minimum(1, (d - t) / 0.15); s = np.zeros_like(t)
    for f in fs:
        for h in range(1, 7): s += np.sin(2 * np.pi * f * h * t) / h
    return a * env * s / len(fs)
def sleigh(d=0.18, a=0.12):
    n = int(SR * d); x = rng.standard_normal(n + 40); y = x[:n] - lowpass(x, 8)[:n]; t = np.arange(n) / SR
    ring = sum(np.sin(2 * np.pi * f * t) for f in (5200, 6300, 7400)) * 0.3
    return a * (y * 0.6 + ring) * np.exp(-t * 22)
def kick(a=0.5):
    t = np.arange(int(SR * 0.35)) / SR; f = 110 * np.exp(-t * 18) + 45; return a * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
def snare(a=0.25):
    n = int(SR * 0.22); t = np.arange(n) / SR; x = rng.standard_normal(n + 10); return a * (x[:n] - lowpass(x, 6)[:n] * 0.5) * np.exp(-t * 18) + a * 0.5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25)
def tom(a=0.45, f0=150):
    t = np.arange(int(SR * 0.5)) / SR; f = f0 * np.exp(-t * 4) + f0 * 0.6; return a * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6)
def crash(a=0.22):
    n = int(SR * 2.5); t = np.arange(n) / SR; x = rng.standard_normal(n + 20); return a * (x[:n] - lowpass(x, 4)[:n]) * np.exp(-t * 1.6)

# ---------- 編曲 / arrangements ----------
def song(mel, chords, bpm, beats_per_bar, pickup, total, layers):
    """layers: set of 'box','glock','bass','pad','sleigh','drums'。歌曲從 0 秒開始，超過歌長就從頭接（循環）。"""
    beat = 60 / bpm; L = sum(d for _, d in mel); out = np.zeros(int(SR * (total + 3))); k = 0
    while k * L * beat < total:
        t0 = k * L * beat; b = 0.0
        for n, d in mel:
            if 'box' in layers: put(out, bell(mh(n) * 2, max(1.0, d * beat * 1.5), 0.2), t0 + b * beat)
            if 'glock' in layers: put(out, glock(mh(n) * 4, 0.7), t0 + b * beat)
            if 'hi' in layers: put(out, glock(mh(n) * 8, 0.5, 0.09), t0 + b * beat)
            b += d
        for i, chs in enumerate(chords):
          parts = chs.split(); first = (1 if beats_per_bar == 3 else 2) if len(parts) > 1 else beats_per_bar
          for pi, ch in enumerate(parts):
            nb = first if pi == 0 else beats_per_bar - first; cb = pickup + i * beats_per_bar + (0 if pi == 0 else first); tt = t0 + cb * beat; fs = [mh(x) for x in CHORD[ch]]
            if 'pad' in layers: put(out, pad(fs[1:], nb * beat + 0.2), tt)
            if 'brass' in layers: put(out, brass(fs, beat * 0.9, 0.07), tt)
            if 'bass' in layers:
                for j in range(0, nb, 2 if beats_per_bar == 4 else 3): put(out, pluck(fs[0], beat * 1.5, 0.24), tt + j * beat)
            if 'drums' in layers:
                for j in range(nb): jj = j + (0 if pi == 0 else first); put(out, kick(0.35) if jj == 0 else snare(0.12) if (beats_per_bar == 4 and jj % 2) or (beats_per_bar == 3 and jj > 0) else np.zeros(1), tt + j * beat)
            if 'sleigh' in layers:
                for j in range(nb * 2): put(out, sleigh(a=0.07 if j % 2 else 0.1), tt + j * beat / 2)
        k += 1
    return out[:int(SR * total)]
def wish(total, layers=('box', 'pad', 'bass', 'sleigh'), bpm=104): return song(WISH, WISH_CH, bpm, 3, 1, total, set(layers))
def deck(total, layers=('box', 'glock', 'pad', 'bass', 'sleigh', 'drums'), bpm=116): return song(DECK, DECK_CH, bpm, 4, 0, total, set(layers))
def jingle(total, layers=('box',), bpm=120): return song(JINGLE, JINGLE_CH, bpm, 4, 0, total, set(layers))
def layered(fn, total, gates, fade=0.5):
    """一層一層加上去：gates＝{layer: 開始秒數}；每層各算一軌，開始前靜音、0.5 秒淡入。/ stems switched on one by one."""
    out = np.zeros(int(SR * total))
    for layer, start in gates.items():
        y = fn(total, (layer,)); env = np.clip((np.arange(len(y)) / SR - start) / fade, 0, 1); out[:len(y)] += y * env
    return out
def fanfare():   # 門打開那一下：鼓＋鈸＋大和弦 / the door-opening hit
    out = np.zeros(int(SR * 3.0)); put(out, crash(0.25), 0); put(out, kick(0.6), 0); put(out, tom(0.4, 120), 0)
    put(out, brass([mh(x) for x in ['G3', 'B3', 'D4', 'G4', 'B4']], 2.6, 0.12), 0); put(out, glock(mh('G6'), 1.2, 0.2), 0); put(out, glock(mh('D6'), 1.2, 0.15), 0.08); return out
