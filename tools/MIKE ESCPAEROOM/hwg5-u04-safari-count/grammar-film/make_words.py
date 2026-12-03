"""Word times of every line (edge-tts WordBoundary, same voice settings) + 'Your turn!' -> audio/words.json {file stem: [[word, start, end], ...]}, and mouth cues -> audio/cues.json"""
import asyncio, json, subprocess, edge_tts
from pathlib import Path
R = Path(__file__).resolve().parent; spec = json.loads((R / 'script.json').read_text(encoding='utf-8')); A = R / 'audio'
# one mouth picture per sound, in order (base = lips closed: m b p; oh = rounded; open = ah/ae/uh; half = ee/ih/consonants)
V = {'hi': 'half open half', "i'm": 'open half base', 'ken': 'half', "let's": 'half open half', 'play': 'base half open half', 'ball': 'base oh half', 'ok': 'oh half open half',
 'look': 'half oh half', 'the': 'half open', 'is': 'half', 'over': 'oh half', 'there': 'half open', 'are': 'open', 'five': 'half open half', 'koalas': 'half oh open half',
 'be': 'base half', 'quiet': 'half oh half open half', 'one': 'oh open half', 'two': 'half oh', 'three': 'half', 'four': 'half oh', 'lion': 'half open half', "there's": 'half open half',
 'more': 'base oh', 'than': 'half open half', 'only': 'oh half', 'repeat': 'half half open half', 'after': 'open half', 'me': 'base half', 'quiz': 'half oh half', 'time': 'half open base',
 'and': 'open half', 'count': 'half open oh half', 'great': 'half open half', 'job': 'half oh base', 'see': 'half', 'you': 'oh',
 'six': 'half', 'horses': 'half oh half', 'seven': 'half open half', 'monkeys': 'base open half', 'rhino': 'oh open half oh', 'tiger': 'half open half', 'your': 'oh half', 'turn': 'half open half'}


async def words(text, v):
    out = []
    async for ch in edge_tts.Communicate(text, v['voice'], pitch=v['pitch'], rate=v['rate'], boundary='WordBoundary').stream():
        if ch['type'] == 'WordBoundary':
            t = ch['text'].split(); a, d = ch['offset'] / 1e7, ch['duration'] / 1e7; n = sum(map(len, t))     # names come as one chunk: split by letters
            for x in t: out.append([x, a, a + d * len(x) / n]); a += d * len(x) / n
    return out


async def main():
    W, C = {}, {}
    for s in spec['scenes']:
        for n, l in enumerate(s.get('lines', [])):
            k = f"{s['id']}_{n}_{l[0]}"; w = await words(l[1], spec['voices'][l[0]])
            toks = l[1].split(); assert len(toks) == len(w), (toks, w)
            W[k] = [[t, a, b] for t, (_, a, b) in zip(toks, w)]
            c = []
            for i, (t, a, b) in enumerate(W[k]):
                m = V[t.strip('.,!?:').lower()].split(); b2 = a + (b - a) * 0.96
                for q, x in enumerate(m): c.append([round(a + (b2 - a) * q / len(m), 3), x])
                if i + 1 == len(W[k]) or W[k][i + 1][1] - b > 0.12: c.append([round(b2, 3), 'base'])
            C[k] = c
    (A / 'words.json').write_text(json.dumps(W, ensure_ascii=False, indent=0), encoding='utf-8'); (A / 'cues.json').write_text(json.dumps(C, indent=0), encoding='utf-8')
    for k, w in W.items(): print(k, round(w[-1][2], 2), ' '.join(x[0] for x in w))

asyncio.run(main())
