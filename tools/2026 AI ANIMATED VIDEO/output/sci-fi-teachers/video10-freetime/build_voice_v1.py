"""build_voice_v1.py — 影片 10A／10B〈I ___ in my free time.〉的聲音時間軸（從影片 9 複製改寫）。
- Nova：en-US-AvaNeural／zh-TW-HsiaoChenNeural；Cosmo：en-US-GuyNeural／Gemini Charon（12/05 起取代雲哲，whisper 自動核對字數）；語速都 -20%（0.8 倍）。
- 發音按鈕播 phonics-audio/processed/（老師錄音＋Wikimedia Commons，不用 TTS）。
- clip：剪影猜句動畫的動作段（free-time-guess/renders/final/Qxx，0～act 秒，含原片音效）；
  mime：默劇音效（3D planet/資料/freetime/clues/video_sfx/preview/<key>_mix.wav，6 秒）。
- TTS 片段快取在 segs/<雜湊>.mp3（10A、10B 共用）。TTS_FIX：字幕顯示原文，送 TTS 的拼法改成唸得對的寫法。
輸出：voice_v1<A|B>.wav、timeline_v1<A|B>.json。用法：set V10_PART=A（或 B）→ python -I build_voice_v1.py
"""
import asyncio, json, os, pathlib, subprocess, hashlib, sys
import numpy as np, edge_tts, soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from script_v1 import SCRIPT, PART

PA = HERE.parent / 'phonics-audio' / 'processed'
GUESS = HERE.parent.parent / 'free-time-guess' / 'renders' / 'final'
MIME_SFX = HERE.parents[3] / '2026 REA Games' / '3D planet' / '資料' / 'freetime' / 'clues' / 'video_sfx' / 'preview'
CLIP = {'jogging': ('Q02_go-jogging', 10), 'music': ('Q05_listen-to-music', 10), 'baseball': ('Q01_play-baseball', 10),
        'basketball': ('Q06_play-basketball', 10), 'bike': ('Q04_ride-a-bike', 11), 'english': ('Q09_study-English', 10),
        'internet': ('Q07_surf-the-Internet', 10), 'tv': ('Q03_watch-TV', 10), 'camping': ('Q10_go-camping', 11),
        'games': ('Q08_play-online-games', 10), 'recorder': ('Q11_play-the-recorder', 11)}
SR = 48000; RATE = '-20%'; GAP = 0.45; SEC_GAP = 1.0; FX_GAIN = 0.55
VOICE = {('nova', 'say'): 'en-US-AvaNeural', ('nova', 'zh'): 'zh-TW-HsiaoChenNeural',
         ('cosmo', 'say'): 'en-US-GuyNeural', ('cosmo', 'zh'): 'gemini:Charon'}   # 12/05 雲哲 edge 連兩天不回應 → 老師選 Gemini Charon
# Gemini TTS：一般風格說明會被唸出來 → 只能用 AUDIO PROFILE／DIRECTOR'S NOTES／TRANSCRIPT 分段（12/05 試聽三輪踩坑）
GEM_MODEL = 'gemini-3.8-flash-tts'
GEM_PROMPT = ("# AUDIO PROFILE: Taiwanese male elementary-school English teacher\n## DIRECTOR'S NOTES\n"
              "Accent: Taiwan Mandarin (Taiwan Guoyu). Pace: a little slow. Tone: warm and clear. Read ONLY the transcript.\n## TRANSCRIPT\n{TEXT}")
_gem = {}
PITCH = {}
TTS_FIX = {'Lis... ten. Listen!': 'Liss... un. Listen!', 'Mu... sic. Music!': 'Myoo... zick. Music!',
           'Cute. Use. Mu!': 'Cute. Use. Myoo!', 'Cat. Hat. Bas!': 'Cat. Hat. Bass!', 'Sun. Bus. Stu!': 'Sun. Bus. Stuh!',
           'Bas... ket... ball. Basketball!': 'Bass... kit... ball. Basketball!', 'Eng... lish. English!': 'Ing... glish. English!',
           'Jog... ging. Jogging!': 'Jog... ging. Jogging!', 'In... ter... net. Internet!': 'In... ter... net. Internet!'}
SOUND_VIS = {'short-a-1': ['M02_A'], 'short-e-1': ['M03_E'], 'short-i-1': ['M03_E'], 'short-o-1': ['M02_A'],
             'short-u-1': ['M08_mid'], 'ref-er-1': ['M08_mid'], 'En-us-A_upper': ['M08_mid', 'M03_E'], 'En-us-I': ['M02_A', 'M03_E'],
             'Close-mid_back_rounded_vowel': ['M05_U'], 'En-us-u': ['M03_E', 'M05_U'], 'Close_back_rounded_vowel': ['M05_U'],
             'Close_front_unrounded_vowel': ['M03_E'], 'Mid-central_vowel': ['M08_mid'], 'Open-mid_back_rounded_vowel': ['M05_U']}


def tts_text(t):
    if t in TTS_FIX: return TTS_FIX[t]
    for a, b in TTS_FIX.items(): t = t.replace(a, b)
    return t


def _gem_key():
    v = os.environ.get('GEMINI_API_KEY')
    if not v:
        v = subprocess.run(['powershell', '-NoProfile', '-Command', "[Environment]::GetEnvironmentVariable('GEMINI_API_KEY','User')"],
                           capture_output=True, text=True).stdout.strip()
    assert v, 'GEMINI_API_KEY 沒有設定'
    return v


def _units(s):   # 中文字＋英文單字，用來比對 Gemini 有沒有多唸或漏唸
    import re
    return re.findall(r'[一-鿿]|[A-Za-z]+', s)


def _heard_zh(path):
    if 'whisper' not in _gem:
        from faster_whisper import WhisperModel
        _gem['whisper'] = WhisperModel('small', device='cpu', compute_type='int8')
    a = decode(path); a16 = np.interp(np.arange(0, len(a), SR / 16000), np.arange(len(a)), a).astype(np.float32)
    segs, _ = _gem['whisper'].transcribe(a16, language='zh', beam_size=5, initial_prompt='以下是台灣國小英語老師說的繁體中文。')
    return ''.join(x.text for x in segs).strip(), len(a) / SR


def gemini_pcm(data):
    """Gemini TTS 的 inline_data 是「完整 WAV 檔」（RIFF 標頭＋PCM＋C2PA／SynthID 尾巴約 0.16 秒），不是裸 PCM。
    直接當 PCM 再包一層 WAV → 每句開頭一聲爆音、結尾 0.16 秒雜訊（2026-12-11 踩坑）。是 WAV 就只取 data 段的音框。"""
    import io, wave
    if data[:4] == b'RIFF':
        with wave.open(io.BytesIO(data)) as w:
            assert (w.getnchannels(), w.getsampwidth()) == (1, 2), (w.getnchannels(), w.getsampwidth())
            return w.readframes(w.getnframes()), w.getframerate()
    return data, 24000


def check_gemini_wav(f):
    """存檔後與讀快取時都檢查：音框開頭不能還是 RIFF、整個檔不能含 SynthID 文字（＝把整個 WAV 當 PCM 存進來，會爆音）。"""
    import wave
    b = pathlib.Path(f).read_bytes()
    with wave.open(str(f)) as w: head = w.readframes(4)
    if head[:4] == b'RIFF' or b'SynthID' in b:
        sys.exit(f'Gemini 片段 {pathlib.Path(f).name} 還包著整個 WAV（RIFF 標頭／SynthID 尾巴）→ 會爆音。'
                 '只取內層 data 段（或刪掉這個快取檔重做）再跑。')


def gemini_synth(text, name, f):
    """Gemini TTS 每次結果不同、偶爾多唸語氣詞 → whisper（多語 small）聽寫，字數差太多或長度異常就重做，最多 4 次。"""
    import io, time, wave
    from google import genai
    from google.genai import types
    if 'client' not in _gem: _gem['client'] = genai.Client(api_key=_gem_key())
    want = len(_units(text)); best = None; log = HERE / 'segs' / 'gemini_usage.jsonl'
    for attempt in range(4):
        for k in range(8):   # preview 模型每分鐘請求數有限 → 429 等一下再試
            try:
                time.sleep(_gem.get('wait', 0))
                resp = _gem['client'].models.generate_content(
                    model=GEM_MODEL, contents=GEM_PROMPT.format(TEXT=text),
                    config=types.GenerateContentConfig(response_modalities=['AUDIO'], speech_config=types.SpeechConfig(
                        voice_config=types.VoiceConfig(prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=name)))))
                pcm, rate = gemini_pcm(resp.candidates[0].content.parts[0].inline_data.data); break
            except Exception as e:
                if k == 7: raise
                print('  Gemini 重試', k + 1, str(e)[:120], flush=True); time.sleep(10 + 10 * k)
        _gem['wait'] = 7
        um = resp.usage_metadata
        with open(log, 'a', encoding='utf-8') as fh:
            fh.write(json.dumps({'text': text, 'voice': name, 'in': um.prompt_token_count, 'out': um.candidates_token_count}, ensure_ascii=False) + '\n')
        tmp = f.with_suffix('.try.wav')
        with wave.open(str(tmp), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(pcm)
        heard, dur = _heard_zh(tmp); got = len(_units(heard))
        ok = abs(got - want) <= max(2, round(want * 0.15)) and dur <= want * 0.45 + 2.5
        print(f'  Charon 第{attempt + 1}次 {dur:4.1f}s 字數 {got}/{want} {"OK" if ok else "重做"}  聽到：{heard}', flush=True)
        score = abs(got - want)
        if best is None or score < best[0]: best = (score, tmp.read_bytes(), heard)
        tmp.unlink()
        if ok: break
    f.write_bytes(best[1])
    return heard if ok else best[2]


async def synth(text, voice):
    if voice.startswith('gemini:'):
        f = HERE / 'segs' / (hashlib.sha1(f'{voice}|{GEM_MODEL}|{GEM_PROMPT}|{text}'.encode()).hexdigest()[:16] + '.wav')
        j = f.with_suffix('.json')
        if f.exists() and j.exists(): check_gemini_wav(f); return f, json.loads(j.read_text(encoding='utf-8'))
        heard = gemini_synth(text, voice.split(':', 1)[1], f)
        check_gemini_wav(f)
        j.write_text(json.dumps([], ensure_ascii=False), encoding='utf-8')   # Gemini 沒有逐字時間
        (f.with_suffix('.heard.txt')).write_text(heard, encoding='utf-8')
        return f, []
    pitch = PITCH.get(voice, '+0Hz')
    f = HERE / 'segs' / (hashlib.sha1(f'{voice}|{RATE}|{text}'.encode() + (pitch.encode() if pitch != '+0Hz' else b'')).hexdigest()[:16] + '.mp3')
    j = f.with_suffix('.json')
    if f.exists() and j.exists(): return f, json.loads(j.read_text(encoding='utf-8'))
    for attempt in range(25):   # edge-tts 偶爾回 NoAudioReceived 或卡住 → 每句最多等 60 秒、試 10 次
        words = []
        async def run():
            with open(f, 'wb') as fh:
                async for ch in edge_tts.Communicate(text, voice, rate=RATE, pitch=pitch, boundary='WordBoundary').stream():
                    if ch['type'] == 'audio': fh.write(ch['data'])
                    elif ch['type'] == 'WordBoundary':
                        words.append({'w': ch['text'], 't0': ch['offset'] / 1e7, 't1': (ch['offset'] + ch['duration']) / 1e7})
        try:
            await asyncio.wait_for(run(), 60)
            break
        except Exception:
            if attempt == 24: print('TTS 失敗：', voice, repr(text), flush=True); raise
            await asyncio.sleep(min(3 + 3 * attempt, 20))
    j.write_text(json.dumps(words, ensure_ascii=False), encoding='utf-8'); return f, words


def decode(f, dur=None):
    cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-i', str(f)] + (['-t', str(dur)] if dur else []) + ['-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()


def trim(a):
    loud = np.where(np.abs(a) > 0.01)[0]; s0, s1 = max(0, loud[0] - int(.03 * SR)), min(len(a), loud[-1] + int(.08 * SR))
    return a[s0:s1], s0 / SR


def env_words(a, hop=0.02, thr=0.06, min_gap=0.12):
    """有聲段（20 ms 音量 > 峰值 6%，間隔 < 0.12 秒合併）→ [{'w':'・', t0, t1}]；渲染端遇到非 ASCII 字就依長度輪流張合嘴。"""
    h = int(hop * SR); env = np.array([np.sqrt((a[k:k + h] ** 2).mean()) for k in range(0, len(a), h)])
    on = env > thr * (env.max() or 1); runs = []; k = 0
    while k < len(on):
        if on[k]:
            j = k
            while j < len(on) and on[j]: j += 1
            if runs and k * hop - runs[-1][1] < min_gap: runs[-1][1] = j * hop
            else: runs.append([k * hop, j * hop])
            k = j
        else: k += 1
    return [{'w': '・', 't0': round(t0, 3), 't1': round(t1, 3)} for t0, t1 in runs if t1 - t0 >= 0.06]


async def speak(who, kind, text):
    if who == 'relay':   # Nova、Cosmo 輪流各唸一個片語，間隔 0.3 秒（老師 11/04：不齊唸）
        toks = [x.strip() for x in text.split(',') if x.strip()]; parts = []; words = []; t = 0.0; voices = []
        for k, tok in enumerate(toks):
            w = ('nova', 'cosmo')[k % 2]; v = VOICE[(w, kind)]; f, _ = await synth(tts_text(tok.strip('!.') + '!'), v)
            a, _ = trim(decode(f)); a = a * 0.9
            words.append({'w': tok + (',' if k < len(toks) - 1 else ''), 't0': t, 't1': t + len(a) / SR, 'who': w})
            parts += [a, np.zeros(int(.3 * SR), np.float32)]; t += len(a) / SR + .3; voices.append(v)
        return np.concatenate(parts[:-1]), words, sorted(set(voices))
    v = VOICE[(who, kind)]; f, words = await synth(tts_text(text), v)
    a, lead = trim(decode(f))
    if v.startswith('gemini:'): return a * 0.9, env_words(a), [v]   # Gemini 沒有逐字時間 → 用音量切出「有聲段」給嘴型軌道
    return a * 0.9, [{'w': x['w'], 't0': x['t0'] - lead, 't1': x['t1'] - lead} for x in words], [v]


async def main():
    (HERE / 'segs').mkdir(exist_ok=True)
    t = 0.8; out = []; segs = []; prev = None; sections = {}
    for i, (sec, who, kind, val, vis) in enumerate(SCRIPT):
        if prev is not None:
            if sec != prev[0]: t += SEC_GAP
            elif not (prev[1] == 'sound' and kind == 'turn'): t += GAP
        seg = {'i': i, 'sec': sec, 'who': who, 'kind': kind, 'vis': vis}
        if kind in ('say', 'zh'):
            a, words, voices = await speak(who, kind, val)
            seg.update(text=val, voices=voices, words=[{**w, 't0': round(t + w['t0'], 3), 't1': round(t + w['t1'], 3)} for w in words])
        elif kind == 'sound':
            a, sr = sf.read(str(PA / f'{val}.wav'), dtype='float32'); assert sr == SR, val
            a = a * 0.8; seg.update(clip=val, visemes=SOUND_VIS[val])
        elif kind == 'clip':   # 剪影動作段：畫面與聲音都從 0 秒取到 act 秒
            name, act = CLIP[val]; a = decode(GUESS / f'{name}.mp4', act) * FX_GAIN
            a = np.pad(a, (0, max(0, int(act * SR) - len(a))))[:int(act * SR)]
            seg.update(key=val, src=f'{name}.mp4', act=act)
        elif kind == 'mime':   # 默劇：6 秒，音效混音檔
            a = decode(MIME_SFX / f'{val}_mix.wav') * FX_GAIN; seg.update(key=val)
        else:
            t += 0.25; a = np.zeros(int(val * SR), np.float32); seg.update(sec_len=val)
        seg['t0'] = round(t, 3); seg['t1'] = round(t + len(a) / SR, 3)
        if kind == 'sound':
            hop = SR // 30; env = [float(np.sqrt((a[k:k + hop] ** 2).mean())) for k in range(0, len(a), hop)]; m = max(env) or 1
            seg['env'] = [round(e / m, 3) for e in env]
        sections.setdefault(sec, [seg['t0'], seg['t1']])[1] = seg['t1']
        out.append((t, a)); segs.append(seg); t += len(a) / SR; prev = (sec, kind, vis)
    total = t + 1.5
    buf = np.zeros(int(total * SR) + SR, np.float32)
    for t0, a in out: k = int(round(t0 * SR)); buf[k:k + len(a)] += a
    buf = buf[:int(total * SR)]
    sf.write(str(HERE / f'voice_v1{PART}.wav'), np.clip(buf, -1, 1), SR, subtype='PCM_16')
    (HERE / f'timeline_v1{PART}.json').write_text(json.dumps({'part': PART, 'dur': round(total, 3), 'voices': {f'{k[0]}-{k[1]}': v for k, v in VOICE.items()},
                                                             'rate': RATE, 'sections': sections, 'segs': segs}, ensure_ascii=False, indent=1), encoding='utf-8')
    for s, (a, b) in sections.items(): print(f'{s:14s} {a:7.1f}-{b:7.1f}  {b - a:5.1f}s')
    print(f'影片 10{PART} total {total:.1f}s = {int(total // 60)}:{total % 60:04.1f}', flush=True)

asyncio.run(main())
