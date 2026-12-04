"""prefetch_tts.py — 先把 10A、10B 所有 TTS 句子放進 segs/ 快取；某個聲音（例如雲哲）暫時不回應時先跳過，
每 60 秒重試失敗的句子，最多 40 分鐘。全部快取好之後再跑 build_voice_v1.py 就不會卡在半途。"""
import asyncio, os, sys, importlib, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
todo = []
for P in 'AB':
    os.environ['V10_PART'] = P
    for k in [k for k in sys.modules if k in ('script_v1', 'build_voice_v1')]: del sys.modules[k]
    m = importlib.import_module('script_v1')
    for sec, who, kind, text, vis in m.SCRIPT:
        if kind not in ('say', 'zh'): continue
        todo.append((who, kind, text))

import edge_tts
src = open(os.path.join(HERE, 'build_voice_v1.py'), encoding='utf-8').read().split('async def main():')[0]
src = src.replace('from script_v1 import SCRIPT, PART', 'SCRIPT, PART = [], "A"')
ns = {'__file__': os.path.join(HERE, 'build_voice_v1.py')}; exec(src, ns)
VOICE, tts_text, RATE = ns['VOICE'], ns['tts_text'], ns['RATE']
jobs = []
for who, kind, text in todo:
    if who == 'relay':
        for k, tok in enumerate([x.strip() for x in text.split(',') if x.strip()]):
            jobs.append((VOICE[(('nova', 'cosmo')[k % 2], kind)], tts_text(tok.strip('!.') + '!')))
    else: jobs.append((VOICE[(who, kind)], tts_text(text)))
jobs = list(dict.fromkeys(jobs))


async def one(voice, text):
    import hashlib, json
    f = os.path.join(HERE, 'segs', hashlib.sha1(f'{voice}|{RATE}|{text}'.encode()).hexdigest()[:16] + '.mp3'); j = f[:-4] + '.json'
    if os.path.exists(f) and os.path.exists(j): return True
    words = []
    try:
        async def run():
            with open(f, 'wb') as fh:
                async for ch in edge_tts.Communicate(text, voice, rate=RATE, boundary='WordBoundary').stream():
                    if ch['type'] == 'audio': fh.write(ch['data'])
                    elif ch['type'] == 'WordBoundary':
                        words.append({'w': ch['text'], 't0': ch['offset'] / 1e7, 't1': (ch['offset'] + ch['duration']) / 1e7})
        await asyncio.wait_for(run(), 30)
    except Exception:
        if os.path.exists(f): os.remove(f)
        return False
    open(j, 'w', encoding='utf-8').write(json.dumps(words, ensure_ascii=False)); return True


async def main():
    os.makedirs(os.path.join(HERE, 'segs'), exist_ok=True)
    left = jobs; t0 = time.time(); rnd = 0
    while left and time.time() - t0 < 40 * 60:
        rnd += 1; nxt = []
        for v, t in left:
            ok = False
            for _ in range(3):
                if await one(v, t): ok = True; break
                await asyncio.sleep(2)
            if not ok: nxt.append((v, t))
        print(f'round {rnd}: {len(jobs) - len(nxt)}/{len(jobs)} cached, {len(nxt)} left', flush=True)
        left = nxt
        if left: await asyncio.sleep(60)
    for v, t in left: print('still missing:', v, t, flush=True)
    print('DONE' if not left else 'INCOMPLETE', flush=True)

asyncio.run(main())
