"""edge-tts, same voices and speed as the site (web/make_audio.py).
q-<id>.mp3 = traveller's question + pupil "I ... at (beep). Solve my puzzle!";  p-<id>.mp3 = pass lines."""
import asyncio, json, subprocess, tempfile
from pathlib import Path
import edge_tts
root = Path(__file__).resolve().parent
ST = json.loads((root / 'demo.json').read_text(encoding='utf-8'))['stations']
V = {'boy': dict(voice='en-US-ChristopherNeural', pitch='+50Hz', rate='-12%'),
     'girl': dict(voice='en-US-AnaNeural', pitch='+0Hz', rate='-12%'),
     'ask': dict(voice='en-US-JennyNeural', pitch='+0Hz', rate='-12%')}
tmp = Path(tempfile.mkdtemp())


async def tts(text, name, v):
    f = tmp / f'{name}.mp3'
    await edge_tts.Communicate(text, **V[v]).save(str(f))
    return f


def join(parts, dest):
    ins, filt = [], []
    trim = 'silenceremove=start_periods=1:start_threshold=-58dB,areverse,silenceremove=start_periods=1:start_threshold=-58dB,areverse,'
    for k, (p, pad) in enumerate(parts):
        if p == 'BEEP':
            ins += ['-f', 'lavfi', '-t', '0.7', '-i', 'sine=frequency=880:sample_rate=24000']
            filt.append(f'[{k}:a]volume=0.35,afade=t=in:d=0.05,afade=t=out:st=0.6:d=0.1,aresample=24000,aformat=channel_layouts=mono,apad=pad_dur={pad}[s{k}]')
        else:
            ins += ['-i', str(p)]
            filt.append(f'[{k}:a]aresample=24000,aformat=channel_layouts=mono,{trim}apad=pad_dur={pad}[s{k}]')
    n = len(parts)
    fc = ';'.join(filt) + ';' + ''.join(f'[s{k}]' for k in range(n)) + f'concat=n={n}:v=0:a=1,loudnorm=I=-16:TP=-1.5[o]'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *ins, '-filter_complex', fc, '-map', '[o]', '-ar', '44100', '-b:a', '128k', str(dest)], check=True)


async def main():
    for s in ST:
        i, v = s['id'], s['voice']
        q = await tts(s['q'], i + 'q', 'ask')
        a = await tts(s['stem'] + ('...' if i == 'usa' else ''), i + 'a', v)   # usa: without the dots 'at' ran into the beep
        z = await tts('Solve my puzzle!', i + 'z', v)
        join([(q, .8), (a, .4), ('BEEP', .5), (z, .3)], root / 'audio' / f'q-{i}.mp3')
        ps = [(await tts(t.replace('9:00', 'nine').replace('1:30', 'one thirty'), f'{i}p{k}', v), .55) for k, t in enumerate(s['pass'])]
        join(ps, root / 'audio' / f'p-{i}.mp3')
        print(i, flush=True)

asyncio.run(main())
