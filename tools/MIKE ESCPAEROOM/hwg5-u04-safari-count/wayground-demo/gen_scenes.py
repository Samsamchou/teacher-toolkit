"""Wayground demo scene pictures with the Codex CLI (teacher 11/29: style B felt tabletop diorama, no illustration style).
Per item 3 pictures: hidden (before the puzzle: you cannot tell which animal or how many), reveal (exactly N, easy to count,
no numbers), action (exactly N doing the 'after' sentence).  -> wayground-demo/images/<station>-<key>-<kind>.png
python wayground-demo/gen_scenes.py [--jobs 4] [name-filter ...]   (skips pictures that already exist; delete one to redo it)"""
import json, re, subprocess, sys, tempfile, shutil, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
root = Path(__file__).resolve().parent
bank = json.loads((root / 'demo.json').read_text(encoding='utf-8'))['stations']
out = root / 'images'; out.mkdir(exist_ok=True)
GEN = Path.home() / '.codex' / 'generated_images'
STYLE = ('STYLE: a miniature tabletop diorama photographed on a wooden classroom desk: felt grass, small handmade felt toy animals, '
         'little model trees and props, soft studio light, slight tilt-shift look, like a stop-motion set (same look as a felt zoo diorama). '
         'Landscape 1536x1024. No text, no letters, no numbers, no signs with writing anywhere in the image.')
SET = {
    'taiwan': 'Taipei Zoo in Taiwan: green subtropical hills, palm and banyan trees, a small colourful zoo train on a little track behind',
    'japan': 'Fuji Safari Park in Japan: Mount Fuji with a snowy top on the felt backdrop, green grass and pine trees, a cute safari jungle bus parked behind',
    'kenya': 'Nairobi National Park in Kenya: golden savannah grass, flat-topped acacia trees, a tiny city skyline far away on the felt backdrop, a green open safari jeep parked behind',
    'india': 'Ranthambore National Park in India: dry forest with a calm blue lake, old stone fort ruins on a hill on the backdrop, a green open safari jeep parked behind',
    'singapore': 'Mandai wildlife park in Singapore: lush tropical rainforest, lots of green bamboo, a small open-sided park tram parked behind',
    'australia': 'Werribee Open Range Zoo in Australia: wide open grassland, grey-green eucalyptus trees, a small safari bus parked behind',
}


def prompts():
    for s in bank:
        for it in s['items']:
            n, pl = it['count'], it['plural'] if it['count'] > 1 else it['word']
            many = f'exactly {n} {pl}' if n > 1 else f'exactly one {pl}'
            base = f"Use your built-in image generation tool to create this image. Scene: {SET[s['id']]}. "
            yield f"{s['id']}-{it['key']}-hidden", base + (
                'Some animals are hiding in this scene behind thick bushes, tall grass and rocks: you can see only a few dark vague shadows '
                'and a little rustling of the leaves. Do NOT show any whole animal and nothing that tells what kind of animal it is or how many '
                'there are (no heads, no stripes, no spots, no tails). ' + STYLE)
            yield f"{s['id']}-{it['key']}-reveal", base + (
                f'In the front there are {many}, standing apart from each other, every one fully visible and not overlapping, so a child can '
                f'count them easily. No other animals at all. ' + STYLE)
            yield f"{s['id']}-{it['key']}-action", base + (
                f"There are {many} {it['action']}; every one fully visible and not overlapping, so a child can count them easily. "
                f'No other animals at all. ' + STYLE)


def run(name, p):
    dest = out / f'{name}.png'
    if dest.exists(): return name, 'exists'
    work = Path(tempfile.mkdtemp(prefix='wgd-'))
    p += f' Save the PNG as {name}.png in the current directory. Reply with the saved file path only.'
    for attempt in range(2):
        r = subprocess.run('codex exec --skip-git-repo-check -s workspace-write -', input=p, text=True, encoding='utf-8', errors='replace',
                           capture_output=True, cwd=work, shell=True)
        log = r.stdout + r.stderr
        (out / f'{name}.log').write_text(log, encoding='utf-8')
        local = work / f'{name}.png'
        sid = re.search(r'session id:\s*([0-9a-f-]{36})', log)
        cand = [local] if local.exists() else sorted((GEN / sid.group(1)).glob('*.png'), key=lambda f: f.stat().st_mtime) if sid and (GEN / sid.group(1)).exists() else []
        if cand:
            shutil.copy(cand[-1], dest); return name, 'ok'
        time.sleep(20)
    return name, 'FAILED'


if __name__ == '__main__':
    jobs = int(sys.argv[sys.argv.index('--jobs') + 1]) if '--jobs' in sys.argv else 4
    flt = [a for a in sys.argv[1:] if not a.startswith('--') and not a.isdigit()]
    todo = [(n, p) for n, p in prompts() if not flt or any(f in n for f in flt)]
    with ThreadPoolExecutor(jobs) as ex:
        for name, st in ex.map(lambda a: run(*a), todo): print(name, st, flush=True)
