"""eggfull.py — 整段彩蛋的聲音（一條連續的配樂＋音效＋Santa 台詞）→ audio/mix/egg_full.wav（−16 LUFS），並把四段無聲影片接起來配上聲音。
python -X utf8 eggfull.py            # 用 renders/egA-silent.mp4、egB-silent.mp4、egC-silent.mp4、eg13-silent.mp4（實際長度）
段落：egA（北極 E01–E03）→ egB（校園 E04–E12）→ egC（進群育館）→ eg13（群育館 E13–E16）。
配樂：egA＋egB＋egC 一條〈Jingle Bells〉：開頭只有音樂盒，第 1–7 棵樹亮的時候各加一種樂器（鐘琴、低音、雪橇鈴、弦樂墊、鼓、銅管、高音鐘琴），
每棵樹亮「叮」一聲；冰門、隧道用 whoosh／sparkle；eg13 照 timeline/eg13.json 的 egg.music／egg.sfx（We Wish You → 倒數 → 門開 → Deck the Halls）。
沒有台詞時配樂是主角（比人聲平均低 4 dB）；Santa 說話時配樂比人聲低 18 dB。
"""
import json, pathlib, subprocess, sys
import numpy as np, soundfile as sf
from mix import SR, db, lufs, lowpass, sfx
import eggmusic as EM

ROOT = pathlib.Path(__file__).resolve().parents[1]; REN = ROOT / 'renders'
LIGHT = [9.53, 14.84, 20.16, 25.47, 30.78, 36.09, 41.41]   # egB 每棵樹亮的時間（scenes/egB.js 的 debug）/ tree light times in egB
SEGS = ['egA', 'egB', 'egC', 'eg13']
TRIM = {'egB': 53.5}   # 校園段最後兩人停在石階前、鏡頭不動 1.3 秒（停格）→ 剪掉 / cut the static last second of egB

def vdur(f):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=nb_read_frames,r_frame_rate', '-of', 'json', str(f)], capture_output=True, text=True)
    s = json.loads(r.stdout)['streams'][0]; a, b = s['r_frame_rate'].split('/'); return int(s['nb_read_frames']) / (int(a) / int(b))

def main():
    for s, k in TRIM.items():   # 先把要剪的段重新輸出（整格數）/ re-encode the trimmed segments first
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(REN / f'{s}-silent.mp4'), '-frames:v', str(round(k * 24)), '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', str(REN / f'{s}-trim.mp4')], check=True)
    src = {s: REN / (f'{s}-trim.mp4' if s in TRIM else f'{s}-silent.mp4') for s in SEGS}
    D = {s: vdur(src[s]) for s in SEGS}; off = {}; t = 0.0
    for s in SEGS: off[s] = t; t += D[s]
    total = t; n = int(SR * total) + 1; print('segments', {s: round(D[s], 3) for s in SEGS}, 'total', round(total, 3))
    voice = np.zeros(n); music = np.zeros(n); fx = np.zeros(n); duck = np.ones(n)
    tl13 = json.load(open(ROOT / 'timeline' / 'eg13.json', encoding='utf-8'))
    for c in tl13['cues']:   # Santa 台詞 / the line
        a, sr = sf.read(ROOT / 'audio' / 'lines' / f"{c['id']}.wav"); a = a.mean(1) if a.ndim > 1 else a
        i = int((off['eg13'] + c['start']) * SR); voice[i:i + len(a)] += a[:n - i]; j = min(n, i + len(a)); r = int(0.3 * SR)
        duck[i:j] = 0; duck[i - r:i] = np.minimum(duck[i - r:i], np.linspace(1, 0, r)); duck[j:j + r] = np.minimum(duck[j:j + r], np.linspace(0, 1, len(duck[j:j + r])))
    vr = np.sqrt(np.mean(voice[np.abs(voice) > 1e-3] ** 2))
    # 1) Jingle Bells：egA 開頭到 egC 結束，一層一層加 / one layered Jingle Bells bed from egA to the end of egC
    jt = off['eg13']; L = [off['egB'] + x for x in LIGHT]
    gates = {'box': 0.0, 'glock': L[0], 'bass': L[1], 'sleigh': L[2], 'pad': L[3], 'drums': L[4], 'brass': L[5], 'hi': L[6]}
    bed = EM.layered(EM.jingle, jt + 0.5, gates)
    full = bed[int(SR * (L[6] + 1)):int(SR * jt)]; bed = bed / (np.sqrt(np.mean(full ** 2)) + 1e-9) * vr * db(-4)   # 全部樂器時＝比人聲低 4 dB / full band at −4 dB re voice
    f = int(SR * 0.5); bed[int(SR * jt) - f:int(SR * jt)] *= np.linspace(1, 0, f); bed[int(SR * jt):] = 0
    music[:len(bed)] += bed[:n]
    # 2) eg13 的配樂段 / eg13's own music cues
    for m in tl13['egg']['music']:
        t0, t1 = m['t0'], m.get('t1', m['t0'] + 3)
        y = EM.fanfare() if m['song'] == 'fanfare' else getattr(EM, m['song'])(t1 - t0, m.get('layers', ['box', 'pad', 'bass']))
        y = y / (np.sqrt(np.mean(y[np.abs(y) > 1e-4] ** 2)) + 1e-9) * vr * db(m.get('db', -4)); g = int(SR * m.get('fade', 0.05)); y[-g:] *= np.linspace(1, 0, g)
        i = int((off['eg13'] + t0) * SR); music[i:i + len(y)] += y[:n - i]
    music *= db(-14) + (1 - db(-14)) * duck
    def put(y, t, gain_db):
        y = y / (np.sqrt(np.mean(y[np.abs(y) > 1e-5] ** 2)) + 1e-9) * vr * db(gain_db); i = int(t * SR)
        if 0 <= i < n: fx[i:i + len(y)] += y[:n - i]
    # 3) 音效 / sound effects
    A, B = off['egA'], off['egB']
    put(sfx('sparkle'), A + 6.4, -8); put(sfx('whoosh'), A + 6.9, -6); put(sfx('whoosh'), A + 8.7, -5); put(sfx('whoosh'), A + 9.2, -6)   # 冰門：門縫光、門開、兩人被吸進去 / the ice door
    put(sfx('sparkle'), A + 10.4, -6); put(sfx('wind', 2.6), A + 10.4, -12)                                                              # 隧道 / the tunnel
    put(sfx('whoosh'), B + 0.0, -6); put(sfx('sparkle'), B + 0.15, -8)                                                                    # 從冰門飛出來 / out of the door on campus
    for x in L: put(sfx('ding'), x + 0.05, -7)                                                                                           # 每棵樹亮「叮」/ a chime for each tree
    for s in tl13['egg'].get('sfx', []):
        k = s['type']; t0 = off['eg13'] + s['t']
        if k == 'sleigh':
            steps = int(s['dur'] * 6)
            for j in range(steps): EM.put(fx, EM.sleigh(a=vr * (0.6 + 1.6 * j / steps)), t0 + j / 6 + (0.04 if j % 2 else 0))
        elif k == 'drum':
            g = s.get('g', 1.0); EM.put(fx, EM.tom(vr * 2.2 * g, 140) + np.pad(EM.kick(vr * 1.6 * g), (0, int(SR * 0.5) - int(SR * 0.35))), t0)
        elif k == 'door':
            m0 = int(SR * 0.5); tt = np.arange(m0) / SR; x = np.random.default_rng(3).standard_normal(m0 + 60)
            EM.put(fx, (lowpass(x, 40)[:m0] * 3 * np.exp(-tt * 6) + np.sin(2 * np.pi * 900 * tt) * np.exp(-tt * 60) * 0.3) * vr * 3, t0)
    mix = voice + music + fx
    out = ROOT / 'audio' / 'mix'; raw = out / 'egg_full_raw.wav'; sf.write(raw, mix / max(1, np.abs(mix).max() / 0.9), SR)
    g = -16 - lufs(raw); final = out / 'egg_full.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', f'volume={g + 0.6:.2f}dB,alimiter=limit=0.94:attack=3:release=60:level=false', '-ar', str(SR), str(final)], check=True); raw.unlink()
    print(final, 'LUFS', round(lufs(final), 1))
    # 4) 四段無聲影片接起來＋配聲音 / join the four silent clips and add the sound
    lst = REN / 'egg_concat.txt'; lst.write_text(''.join("file '" + src[s].as_posix() + "'\n" for s in SEGS), encoding='utf-8')
    vid = REN / 'egg-full-silent.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-c', 'copy', str(vid)], check=True)
    res = REN / 'egg-full-v1.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(vid), '-i', str(final), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', str(res)], check=True)
    json.dump({'segments': D, 'offsets': off, 'total': total, 'tree_lights_abs': L}, open(REN / 'egg-full-v1.json', 'w'), indent=1)
    print(res)

if __name__ == '__main__':
    main()
