"""mix2d.py — 2D 朗讀版一頁（一句）的聲音：規格卡 rdq/RDQ-spec-christmas-2d-readtwice-20261203.md
  第一次播放：3D 版原配音（audio/lines/Lxx.wav）在 SEG.p1 開始；配樂比人聲低 18 dB（每秒 RMS）
  Your turn：叮一聲；第二次播放：沒有配音，配樂＝人聲音量的 1/4（共用規則 6.4「無配音段 1/4」）
  整頁量一次響度 → 同一個增益 → alimiter（不用 loudnorm，§13.1）→ −16 LUFS
用法：python -X utf8 -I mix2d.py L01 [L11 ...]  → audio/mix2d/L01.wav（長度＝頁面長度）
時間表和 read2d.html 一樣：lead 0.5、play1＝配音長＋0.4、Your turn 0.8、play2＝配音長×1.5。
"""
import json, pathlib, subprocess, sys
import numpy as np, soundfile as sf
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from mix import musicbox, sfx, lufs, db, SR, ROOT

LEAD, GAP, YT, SLOW = 0.5, 0.4, 0.8, 1.5
UNDER_VOICE_DB = -18          # 說話時配樂比人聲低 18 dB / music under the voice
SILENT_RATIO = 0.25           # 沒配音時配樂＝人聲音量的 1/4 / music in the voiceless replay
DING_DB = -14

def seg(dur):
    p1 = LEAD; yt = p1 + dur + GAP; p2 = yt + YT; end = p2 + dur * SLOW
    return dict(lead=0.0, p1=p1, yt=yt, p2=p2, end=end)

def ramp(n, a, b, k0, k1):
    """k0→k1 的音量曲線，在樣本 a 到 b 之間平滑過渡 / gain curve from k0 to k1 between samples a and b"""
    g = np.full(n, float(k0)); a = max(0, a); b = min(n, max(b, a + 1))
    x = np.linspace(0, 1, b - a); g[a:b] = k0 + (k1 - k0) * (0.5 - 0.5 * np.cos(np.pi * x)); g[b:] = k1; return g

def page(pid, music_offset=0.0):
    man = {m['id']: m for m in json.load(open(ROOT / 'audio' / 'lines' / 'manifest.json', encoding='utf-8'))}
    M = man[pid]; S = seg(M['dur']); n = int(round(S['end'] * SR))
    v, sr = sf.read(ROOT / 'audio' / 'lines' / f'{pid}.wav'); assert sr == SR
    if v.ndim > 1: v = v.mean(1)
    voice = np.zeros(n); i = int(S['p1'] * SR); voice[i:i + len(v)] += v[:n - i]
    sec = [voice[k:k + SR] for k in range(0, n, SR)]
    # 說話那幾秒的 RMS 中位數＝人聲音量 / median RMS of the voiced seconds = voice level
    loud = [np.sqrt(np.mean(x ** 2)) for x in sec if len(x) and np.sqrt(np.mean(x ** 2)) > 0.01]
    vr = float(np.median(loud))
    m = musicbox(S['end'] + music_offset)[int(music_offset * SR):][:n]
    m = np.pad(m, (0, n - len(m))); mr = np.sqrt(np.mean(m[int(1.5 * SR):max(int(1.5 * SR) + 1, n - int(1.5 * SR))] ** 2)) + 1e-9
    m = m / mr                                                     # 配樂 RMS＝1 / music at unit RMS
    k_voice, k_silent = vr * db(UNDER_VOICE_DB), vr * SILENT_RATIO
    spk = [k for k in range(int(S['p1']) + 1, int(S['yt'])) if np.sqrt(np.mean(voice[k * SR:(k + 1) * SR] ** 2)) > 0.01]
    rms = lambda x: np.sqrt(np.mean(x ** 2)) + 1e-12
    a2, b2 = int((S['p2'] + 0.3) * SR), int((S['end'] - 0.2) * SR)
    for _ in range(4):   # 用每秒 RMS 校正到 −18 dB 和 1/4 / correct to the per-second targets
        g = ramp(n, int((S['p2'] - 0.4) * SR), int((S['p2'] + 0.2) * SR), k_voice, k_silent); music = m * g
        under = np.mean([20 * np.log10(rms(music[k * SR:(k + 1) * SR]) / rms(voice[k * SR:(k + 1) * SR])) for k in spk])
        ratio = rms(music[a2:b2]) / vr
        k_voice *= db(UNDER_VOICE_DB - under); k_silent *= SILENT_RATIO / ratio
    g = ramp(n, int((S['p2'] - 0.4) * SR), int((S['p2'] + 0.2) * SR), k_voice, k_silent); music = m * g
    fx = np.zeros(n); d = sfx('ding'); d = d / (np.sqrt(np.mean(d[:int(0.3 * SR)] ** 2)) + 1e-9) * vr * db(DING_DB + 6)
    j = int((S['yt'] + 0.02) * SR); fx[j:j + len(d)] += d[:n - j]
    mix = voice + music + fx
    out = ROOT / 'audio' / 'mix2d'; out.mkdir(parents=True, exist_ok=True)
    raw = out / f'{pid}_raw.wav'; sf.write(raw, mix / max(1, np.abs(mix).max() / 0.9), SR)
    gain = -16 - lufs(raw); final = out / f'{pid}.wav'
    for _ in range(3):   # 量寫出來的檔案，差超過 0.3 dB 就補（§13.2a）/ measure the written file and correct
        subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-i', str(raw), '-af', f'volume={gain:.2f}dB,alimiter=limit=0.94:attack=3:release=60:level=false',
                        '-ar', str(SR), str(final)], check=True)
        err = -16 - lufs(final)
        if abs(err) <= 0.3: break
        gain += err
    raw.unlink()
    # 檢查：每秒 RMS（說話秒的配樂比人聲、第二次播放配樂比人聲）/ per-second RMS check
    vs = voice * db(gain); ms = music * db(gain)
    under = [20 * np.log10(np.sqrt(np.mean(ms[k * SR:(k + 1) * SR] ** 2)) / np.sqrt(np.mean(vs[k * SR:(k + 1) * SR] ** 2))) for k in spk]
    p2 = ms[int((S['p2'] + 0.3) * SR):int((S['end'] - 0.2) * SR)]; ratio = np.sqrt(np.mean(p2 ** 2)) / (vr * db(gain))
    print(f"{pid}: {S['end']:.2f}s  增益 {gain:+.1f} dB → {lufs(final):.1f} LUFS；說話時配樂比人聲 {np.mean(under):.1f} dB（{len(under)} 秒）；第二次播放配樂＝人聲 {ratio:.2f} 倍")
    return final, S

if __name__ == '__main__':
    for pid in sys.argv[1:]: page(pid)
