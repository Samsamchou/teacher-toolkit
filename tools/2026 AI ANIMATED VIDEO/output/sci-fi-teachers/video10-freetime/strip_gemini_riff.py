"""strip_gemini_riff.py — 2026-12-11 修 Gemini Charon 爆音：segs/*.wav 的 data 段裡還包著一整個 WAV
（RIFF 標頭＋PCM＋C2PA／SynthID 尾巴），把內層 data 段的音框取出來重寫，不重叫 Gemini。
原檔先複製到 segs/archive-riff-20261211/。用法：python -I strip_gemini_riff.py
"""
import io, pathlib, shutil, wave

HERE = pathlib.Path(__file__).resolve().parent
SEGS = HERE / 'segs'; ARC = SEGS / 'archive-riff-20261211'; ARC.mkdir(exist_ok=True)
n = 0
for f in sorted(SEGS.glob('*.wav')):
    with wave.open(str(f)) as w:
        outer = (w.getnchannels(), w.getsampwidth(), w.getframerate()); data = w.readframes(w.getnframes())
    if data[:4] != b'RIFF':
        print('已是乾淨的', f.name); continue
    with wave.open(io.BytesIO(data)) as w:
        inner = (w.getnchannels(), w.getsampwidth(), w.getframerate()); pcm = w.readframes(w.getnframes())
    assert inner == (1, 2, 24000) and outer == inner, (f.name, outer, inner)
    if not (ARC / f.name).exists(): shutil.copy2(f, ARC / f.name)
    with wave.open(str(f), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
    b = f.read_bytes(); assert b[44:48] != b'RIFF' and b'SynthID' not in b, f.name
    print(f'剝掉外層 {f.name}  {len(data) / 48000:.3f}s → {len(pcm) / 48000:.3f}s'); n += 1
print('完成', n, '個')
