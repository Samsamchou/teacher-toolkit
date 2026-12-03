"""Grammar film voices (site voices, edge-tts) -> audio/<scene>_<n>_<speaker>.mp3 + audio/lines.json (durations for the timeline).
python grammar-film/make_voice.py [--force]"""
import asyncio, json, subprocess, sys
from pathlib import Path
import edge_tts
root = Path(__file__).resolve().parent
spec = json.loads((root / 'script.json').read_text(encoding='utf-8'))
out = root / 'audio'; out.mkdir(exist_ok=True)


def dur(p):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)],
                                capture_output=True, text=True).stdout.strip())


async def main():
    rows = []
    for s in spec['scenes']:
        for n, line in enumerate(s.get('lines', [])):
            who, text = line[0], line[1]
            v = spec['voices'][who]
            p = out / f"{s['id']}_{n}_{who}.mp3"
            if '--force' in sys.argv or not p.exists():
                await edge_tts.Communicate(text, v['voice'], pitch=v['pitch'], rate=v['rate']).save(str(p))
            rows.append({'scene': s['id'], 'n': n, 'who': who, 'text': text, 'file': p.name, 'sec': round(dur(p), 2)})
            print(p.name, rows[-1]['sec'], text)
    (out / 'lines.json').write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding='utf-8')
    print('total speech', round(sum(r['sec'] for r in rows), 1), 's')

asyncio.run(main())
