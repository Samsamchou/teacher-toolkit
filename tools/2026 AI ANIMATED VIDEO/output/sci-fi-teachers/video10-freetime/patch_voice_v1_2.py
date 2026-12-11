"""patch_voice_v1_2.py — 2026-12-11 影片 10 v1.2：只換掉配音軌裡 Gemini Charon 句子的爆音，時間軸完全不動。
v1.1 每句 Charon 前後各有一段「外層 WAV 標頭／C2PA＋SynthID 尾巴」被當聲音播出（削波爆音）。
這裡把 voice_v1<A|B>.wav 中每句 Charon 的位置（timeline 的 t0）換成剝乾淨的 segs/*.wav：
內層音框在舊解碼裡的位置是第 44 格（48 kHz），長度不足處補 0 → 每句長度、所有 t0／t1、全片長度都和 v1.1 一樣，畫面不用重渲。
（若重跑已修好的 build_voice_v1.py，trim 會把句尾靜音剪掉，每句 Charon 短 0.3–0.6 秒、後面全部前移 → 要整支重渲。）
舊配音軌與 timeline 先備份到 archive-gemini-pop-20261211/。
用法：python -I patch_voice_v1_2.py A B [--mouth]（--mouth：同時用乾淨聲音重算這幾句的嘴型有聲段，寫回 timeline；之後要重渲那幾段）
"""
import ast, hashlib, json, pathlib, shutil, subprocess, sys
import numpy as np, soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
SR = 48000; OFF = 44; GAIN = 0.9
ARC = HERE / 'archive-gemini-pop-20261211'; ARC.mkdir(exist_ok=True)
SEG_ARC = HERE / 'segs' / 'archive-riff-20261211'

# 從 build_voice_v1.py 取常數與函式（它 import 時會直接跑 main，所以不能 import）
src = (HERE / 'build_voice_v1.py').read_text(encoding='utf-8'); ns = {'np': np, 'SR': SR}
keep = [n for n in ast.parse(src).body if (isinstance(n, ast.Assign) and any(getattr(t, 'id', '') in ('GEM_MODEL', 'GEM_PROMPT', 'TTS_FIX') for t in n.targets))
        or (isinstance(n, ast.FunctionDef) and n.name in ('tts_text', 'env_words'))]
exec(compile(ast.Module(keep, []), 'build_voice_v1.py', 'exec'), ns)


def decode(f):
    cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()


def seg_file(text, voice='gemini:Charon'):
    t = ns['tts_text'](text)
    return hashlib.sha1(f'{voice}|{ns["GEM_MODEL"]}|{ns["GEM_PROMPT"]}|{t}'.encode()).hexdigest()[:16] + '.wav'


mouth = '--mouth' in sys.argv
for part in [p for p in sys.argv[1:] if p in ('A', 'B')]:
    wav = HERE / f'voice_v1{part}.wav'; tlf = HERE / f'timeline_v1{part}.json'
    for f in (wav, tlf):
        if not (ARC / f.name).exists(): shutil.copy2(f, ARC / f.name)
    buf, sr = sf.read(str(ARC / wav.name), dtype='int16'); assert sr == SR
    buf = buf.copy(); tl = json.loads((ARC / tlf.name).read_text(encoding='utf-8'))
    spans = [(round(s['t0'] * SR), round(s['t1'] * SR)) for s in tl['segs']]
    for s in tl['segs']:
        if not any(v.startswith('gemini:') for v in s.get('voices', [])): continue
        name = seg_file(s['text']); old = decode(SEG_ARC / name) * GAIN; new = decode(HERE / 'segs' / name) * GAIN
        k = int(round(s['t0'] * SR)); n = len(old)
        assert abs(n / SR - (s['t1'] - s['t0'])) < 0.002, (name, n / SR, s['t1'] - s['t0'])
        others = [(a, b) for a, b in spans if a < k + n and b > k and (a, b) != (round(s['t0'] * SR), round(s['t1'] * SR))]
        assert not others, ('和別的片段重疊', name, others)
        # timeline 的 t0 是四捨五入到 0.001 秒的，實際放的位置差到 ±24 格 → 在舊配音軌上找逐格完全對得上的位置
        oc = np.clip(old, -1, 1)
        err, d = min((float(np.abs(buf[k + d:k + d + n].astype(np.float32) / 32768 - oc).max()), d) for d in range(-30, 31))
        assert err < 3e-4, ('對不上舊配音軌', name, err); k += d
        p = np.zeros(n, np.float32); p[OFF:OFF + len(new)] = new[:n - OFF]
        buf[k:k + n] = np.round(np.clip(p, -1, 1) * 32767).astype(np.int16)
        print(f'{part} {s["t0"]:8.3f}-{s["t1"]:8.3f} {name}  舊峰值 {np.abs(old).max():.2f} → {np.abs(p).max():.2f}  {s["text"][:14]}')
        if mouth:
            words = ns['env_words'](p)
            s['words'] = [{**w, 't0': round(s['t0'] + w['t0'], 3), 't1': round(s['t0'] + w['t1'], 3)} for w in words]
    sf.write(str(wav), buf, SR, subtype='PCM_16')
    if mouth: tlf.write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{part} 寫好 {wav.name}  {len(buf) / SR:.3f}s（v1.1 {tl["dur"]:.3f}s）', '＋timeline 嘴型' if mouth else '（timeline 不動）')
