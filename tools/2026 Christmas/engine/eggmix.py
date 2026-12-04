"""eggmix.py — 彩蛋段落的聲音：配樂（eggmusic 程式編曲）＋音效＋Santa 台詞 → audio/mix/<scene>.wav（−16 LUFS）。
python -I eggmix.py eg13
timeline 的 egg.music：[{song: wish|deck|fanfare, t0, t1, layers, fade}]；egg.sfx：[{t, type: sleigh|drum|door|steps, n?, dur?}]。
沒有台詞的時候配樂是主角（比人聲平均低 4 dB）；Santa 說話時配樂比人聲低 18 dB（老師 11/20 規則），前後 0.3 秒淡入淡出。
"""
import json, pathlib, subprocess, sys
import numpy as np, soundfile as sf
from mix import SR, db, lufs, lowpass
import eggmusic as EM

ROOT = pathlib.Path(__file__).resolve().parents[1]
def main(name):
    tl = json.load(open(ROOT / 'timeline' / f'{name}.json', encoding='utf-8')); E = tl['egg']
    man = {m['id']: m for m in json.load(open(ROOT / 'audio' / 'lines' / 'manifest.json', encoding='utf-8'))}
    n = int(SR * tl['dur']); voice = np.zeros(n); music = np.zeros(n); fx = np.zeros(n); duck = np.ones(n)
    for c in tl['cues']:
        a, sr = sf.read(ROOT / 'audio' / 'lines' / f"{c['id']}.wav"); a = a.mean(1) if a.ndim > 1 else a; assert sr == SR
        i = int(c['start'] * SR); voice[i:i + len(a)] += a[:n - i]
        r = int(0.3 * SR); j = min(n, i + len(a)); duck[i:j] = 0; duck[max(0, i - r):i] = np.minimum(duck[max(0, i - r):i], np.linspace(1, 0, i - max(0, i - r))); duck[j:min(n, j + r)] = np.minimum(duck[j:min(n, j + r)], np.linspace(0, 1, min(n, j + r) - j))
    vr = np.sqrt(np.mean(voice[np.abs(voice) > 1e-3] ** 2)) if np.any(voice) else 0.1
    for m in E['music']:
        t0, t1 = m['t0'], m.get('t1', m['t0'] + 3)
        y = EM.fanfare() if m['song'] == 'fanfare' else getattr(EM, m['song'])(t1 - t0, m.get('layers', ['box', 'pad', 'bass']))
        y = y / (np.sqrt(np.mean(y[np.abs(y) > 1e-4] ** 2)) + 1e-9) * vr * db(m.get('db', -4))
        f = int(SR * m.get('fade', 0.05)); y[-f:] *= np.linspace(1, 0, f)
        i = int(t0 * SR); music[i:i + len(y)] += y[:n - i]
    music *= db(-18 + 4) + (1 - db(-18 + 4)) * duck   # 說話時壓到比人聲低 18 dB / duck under the voice
    for s in E.get('sfx', []):
        k = s['type']
        if k == 'sleigh':   # 門外雪橇鈴：一串、越來越近 / sleigh bells approaching
            d = s['dur']; steps = int(d * 6)
            for j in range(steps): EM.put(fx, EM.sleigh(a=vr * (0.6 + 1.6 * j / steps)), s['t'] + j / 6 + (0.04 if j % 2 else 0))
        elif k == 'drum':   # 倒數鼓：一個數字一下、越來越大聲 / one drum hit per number, getting louder
            g = s.get('g', 1.0); EM.put(fx, EM.tom(vr * 2.2 * g, 140) + np.pad(EM.kick(vr * 1.6 * g), (0, int(SR * 0.5) - int(SR * 0.35))), s['t'])
        elif k == 'door':
            m0 = int(SR * 0.5); t = np.arange(m0) / SR; x = np.random.default_rng(3).standard_normal(m0 + 60)
            y = (lowpass(x, 40)[:m0] * 3 * np.exp(-t * 6) + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 60) * 0.3) * vr * 3; EM.put(fx, y, s['t'])
    mix = voice + music + fx
    out = ROOT / 'audio' / 'mix'; out.mkdir(parents=True, exist_ok=True)
    raw = out / f'{name}_raw.wav'; sf.write(raw, mix / max(1, np.abs(mix).max() / 0.9), SR)
    g = -16 - lufs(raw); final = out / f'{name}.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', f'volume={g + 0.6:.2f}dB,alimiter=limit=0.94:attack=3:release=60:level=false', '-ar', str(SR), str(final)], check=True); raw.unlink()
    print(final, 'gain', round(g, 1), 'dB, LUFS ->', round(lufs(final), 1))
if __name__ == '__main__':
    main(sys.argv[1])
