"""check_voice_v1.py — 用 faster-whisper small.en 聽寫每一句英文 TTS，和腳本比對，列出不一致的句子。
用法：python check_voice_v1.py A（或 B）。分音節句（Jog... ging.）與單音句容易被誤聽，列出後由人工判斷。"""
import json, pathlib, re, sys, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
HERE = pathlib.Path(__file__).resolve().parent
P = (sys.argv[1] if len(sys.argv) > 1 else 'A').upper()
tl = json.loads((HERE / f'timeline_v1{P}.json').read_text(encoding='utf-8'))
a, sr = sf.read(str(HERE / f'voice_v1{P}.wav'), dtype='float32')
m = WhisperModel('small.en', device='cpu', compute_type='int8')
norm = lambda s: re.sub(r'[^a-z ]', '', s.lower().replace('-', ' ')).split()
rows = []
for s in tl['segs']:
    if s['kind'] != 'say': continue
    clip = a[int(s['t0'] * sr):int(s['t1'] * sr)]
    clip16 = np.interp(np.arange(0, len(clip), sr / 16000), np.arange(len(clip)), clip).astype(np.float32)
    txt = ' '.join(x.text for x in m.transcribe(clip16, language='en', beam_size=5)[0]).strip()
    ok = norm(txt) == norm(s['text'])
    rows.append({'i': s['i'], 't0': s['t0'], 'who': s['who'], 'text': s['text'], 'heard': txt, 'ok': ok})
    if not ok: print(f"[{s['i']:3d}] {s['t0']:7.1f}s {s['who']:5s} {s['text']!r}\n       heard {txt!r}", flush=True)
(HERE / f'check_voice_v1{P}.json').write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding='utf-8')
print(P, 'checked', len(rows), 'mismatch', sum(not r['ok'] for r in rows))
