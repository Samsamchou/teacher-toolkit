"""mix_audio.py — narration.wav ＋ 程式合成音效與倒數輕音樂（全部程式產生、無版權）→ mix.wav（16-bit）
- 每段第一句前 0.5 秒：「叮」
- 英文字卡翻面：「啵」；關係卡（「所以，…」句）飛入：「啵」
- 暫停畫面出現：兩聲柔和鐘聲
- 第 3 段 12 分鐘倒數：輕音樂（比人聲低約 18 dB，提醒語音時再降）；6 分鐘、1 分鐘「叮」；時間到三聲鈴
"""
import json, pathlib, subprocess, sys
import numpy as np
sys.path.insert(0, r"G:\我的雲端硬碟\teacher-toolkit\tools\共用音訊工具")
from audio_safe import bit_guard  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent; SR = 48000
raw = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', str(HERE / 'narration.wav'), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                     capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.float32).copy()
tl = json.loads((HERE / 'timeline.json').read_text(encoding='utf-8'))


def tone(f, d, decay, amp):
    t = np.arange(int(d * SR)) / SR
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * decay) * amp


ding = tone(1318.5, 1.2, 4.2, 0.13) + tone(1975.5, 1.2, 5, 0.05)
tp = np.arange(int(.18 * SR)) / SR
popfx = np.sin(2 * np.pi * (500 + 900 * tp / .18) * tp) * np.exp(-tp * 22) * 0.18
chime = np.concatenate([tone(880, .5, 5, .1), tone(659.3, 1.0, 3.5, .1)])
bell = np.concatenate([tone(1046.5, .45, 6, .16)] * 3)


def add(sig, t, buf=None):
    b = v if buf is None else buf
    k = int(t * SR)
    if 0 <= k < len(b): b[k:k + len(sig)] += sig[:len(b) - k]


for p in tl['parts']: add(ding, p['t0'] + 0.5)
for w in tl['words']: add(popfx, w['t0'] + .2)
for l in tl['lines']:
    if l['text'].startswith('所以，'): add(popfx, l['t0'] - .25)
for q in tl['pauses']: add(chime, q['t0'] - .9)

cd = tl['countdown']
if cd:
    # 輕音樂：C 大調五聲音階分解和弦（I–vi–IV–V），72 BPM，每拍兩個音，柔和正弦＋長尾
    bpm = 72; step = 60 / bpm / 2
    chords = [[261.6, 329.6, 392.0, 523.3], [220.0, 261.6, 329.6, 440.0], [174.6, 220.0, 261.6, 349.2], [196.0, 246.9, 293.7, 392.0]]
    pattern = [0, 1, 2, 3, 2, 1, 2, 3]
    music = np.zeros(int((cd['t1'] - cd['t0'] + 2) * SR), np.float32)
    n = 0; t = 0.0
    while t < cd['t1'] - cd['t0']:
        ch = chords[(n // 8) % 4]; f = ch[pattern[n % 8]]
        add(tone(f, 1.6, 2.6, 0.5), t, music)
        if n % 8 == 0: add(tone(ch[0] / 2, 3.2, 0.9, 0.35), t, music)   # 低音
        n += 1; t += step
    # 淡入淡出 3 秒；提醒語音時再降 8 dB
    fade = int(3 * SR); music[:fade] *= np.linspace(0, 1, fade); end = int((cd['t1'] - cd['t0']) * SR)
    music[end - fade:end] *= np.linspace(1, 0, fade); music[end:] = 0
    env = np.ones_like(music)
    for l in tl['lines']:
        if l.get('kind') == 'cd':
            a, b = int((l['t0'] - cd['t0'] - .4) * SR), int((l['t1'] - cd['t0'] + .4) * SR)
            env[a:b] = 10 ** (-8 / 20)
    music *= env
    # 響度：人聲 RMS（說話處）−18 dB
    sp = v[np.abs(v) > 0.02]; speech_rms = np.sqrt(np.mean(sp ** 2))
    m_rms = np.sqrt(np.mean(music[:end] ** 2)); music *= speech_rms * 10 ** (-18 / 20) / m_rms
    add(music, cd['t0'])
    for m in cd['marks']: add(ding, m['t'])
    add(bell, cd['t1'] - .2)

pcm = (np.clip(v, -1, 1) * 32767).astype('<i2').tobytes()
out = HERE / 'mix.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', str(out)],
               input=pcm, check=True)
bit_guard(out)
print('mix.wav', round(len(v) / SR, 3), 'peak', round(float(np.max(np.abs(v))), 3))
