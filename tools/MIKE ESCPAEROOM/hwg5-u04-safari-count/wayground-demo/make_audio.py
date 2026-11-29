"""Wayground demo voices (teacher 11/29): same edge-tts voices and speed as the site (web/make_audio.py).
  q-<station>-<key>.mp3     welcome (first item of a station only) + "Look! How many" + BEEP + "are there?"  (animal hidden)
  a-<station>-<key>.mp3     the scene English after the drag question ("Great job! There are five elephants. ...")
python wayground-demo/make_audio.py [--force]   -> wayground-demo/audio/"""
import asyncio, json, subprocess, sys, tempfile
from pathlib import Path
import edge_tts
root = Path(__file__).resolve().parent
bank = json.loads((root / 'demo.json').read_text(encoding='utf-8'))['stations']
VOICE = {'boy': dict(voice='en-US-ChristopherNeural', pitch='+50Hz', rate='-12%'),
         'girl': dict(voice='en-US-AnaNeural', pitch='+0Hz', rate='-12%')}
out = root / 'audio'; out.mkdir(exist_ok=True)
tmp = Path(tempfile.mkdtemp())
force = '--force' in sys.argv


async def tts(text, path, v):
    await edge_tts.Communicate(text, v['voice'], pitch=v['pitch'], rate=v['rate']).save(str(path))


def join(parts, dest):
    """Concatenate mp3 parts and a 0.7 s beep (880 Hz, gentle fade) with short gaps; -16 LUFS-ish loudness via loudnorm."""
    ins, filt = [], []
    for k, p in enumerate(parts):
        if p == 'BEEP':
            ins += ['-f', 'lavfi', '-t', '0.7', '-i', 'sine=frequency=880:sample_rate=24000']
            filt.append(f'[{k}:a]volume=0.35,afade=t=in:d=0.05,afade=t=out:st=0.6:d=0.1,aresample=24000,aformat=channel_layouts=mono[s{k}]')
        else:
            ins += ['-i', str(p)]
            filt.append(f'[{k}:a]aresample=24000,aformat=channel_layouts=mono,apad=pad_dur=0.25[s{k}]')
    n = len(parts)
    fc = ';'.join(filt) + ';' + ''.join(f'[s{k}]' for k in range(n)) + f'concat=n={n}:v=0:a=1,loudnorm=I=-16:TP=-1.5[o]'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *ins, '-filter_complex', fc, '-map', '[o]', '-ar', '44100', '-b:a', '128k', str(dest)], check=True)


async def main():
    for s in bank:
        v = VOICE[s['voice']]
        for i, it in enumerate(s['items']):
            q, a = out / f"q-{s['id']}-{it['key']}.mp3", out / f"a-{s['id']}-{it['key']}.mp3"
            if force or not q.exists():
                parts = []
                if i == 0:
                    p = tmp / f"{s['id']}-w.mp3"; await tts(s['welcome'], p, v); parts.append(p)
                p1, p2 = tmp / f"{it['key']}-1.mp3", tmp / f"{it['key']}-2.mp3"
                await tts('Look! How many', p1, v); await tts('are there?', p2, v)
                join(parts + [p1, 'BEEP', p2], q); print('q', s['id'], it['key'])
            if force or not a.exists():
                p = tmp / f"{it['key']}-a.mp3"; await tts(it['after'], p, v); join([p], a); print('a', s['id'], it['key'], '|', it['after'])

asyncio.run(main())
