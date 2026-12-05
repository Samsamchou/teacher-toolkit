"""Leo mime hint pictures (teacher 12/05: clocks + hint pictures for the 3 meals, go to school, go home). Codex CLI only (0 points).
python -X utf8 src/mime_icons.py [name ...]  -> kie/frames/icon_<name>.png (square badge on white; mime_build cuts the circle)"""
import re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import shutil
root = Path(__file__).resolve().parents[1]
OUT = root / 'kie' / 'frames'
WORK = Path('C:/Users/User/wrdemo-work/kie'); GEN = Path.home() / '.codex' / 'generated_images'
BASE = ('Use your built-in image generation tool to create ONE square image (1024x1024). A single round badge that fills the whole picture '
        '(the circle touches all four edges), centred on a pure white background. The badge is a handcrafted felt-and-wood tabletop miniature '
        'scene, warm soft studio light, cheerful colours, simple and readable at a glance even when small. No people, no text, no letters, '
        'no numbers anywhere. Inside the badge: ')
I = {'sunrise': 'early morning: a big orange-yellow sun just rising over soft green felt hills, pale pink and light blue morning sky.',
     'noon': 'midday: a big bright yellow sun high in the middle of a clear blue sky with two small white clouds, green felt hills below.',
     'night': 'night-time: a yellow crescent moon and a few small stars in a dark navy-blue sky, a little house with warm lit windows on a hill.',
     'school': 'a friendly small primary school building (red roof, a round clock face with no numbers above the door, flag pole) in the morning '
               'sun, with a few trees.',
     'home': 'a cosy small family house (red roof, wooden door, warm windows, flowers) in warm late-afternoon orange sunlight.'}


def run(n):
    dest = OUT / f'icon_{n}.png'
    if dest.exists(): return n, 'exists'
    w = WORK / f'icon_{n}-{int(time.time())}'; w.mkdir(parents=True)
    (w / 'p.txt').write_text(BASE + I[n] + f' Save the PNG as icon_{n}.png in the current directory. Reply with the saved file path only.', encoding='utf-8')
    with open(w / 'p.txt', encoding='utf-8') as i, open(w / 'log.txt', 'w', encoding='utf-8') as o:
        try: subprocess.Popen('codex exec --skip-git-repo-check -s workspace-write -', stdin=i, stdout=o, stderr=subprocess.STDOUT, cwd=w, shell=True).wait(480)
        except subprocess.TimeoutExpired: return n, 'TIMEOUT'
    log = (w / 'log.txt').read_text(encoding='utf-8', errors='replace'); sid = re.search(r'session id:\s*([0-9a-f-]{36})', log)
    c = [w / f'icon_{n}.png'] if (w / f'icon_{n}.png').exists() else sorted((GEN / sid.group(1)).glob('*.png'), key=lambda f: f.stat().st_mtime) if sid and (GEN / sid.group(1)).exists() else []
    if not c: return n, 'FAILED'
    shutil.copy(c[-1], dest); return n, 'ok'


if __name__ == '__main__':
    ns = sys.argv[1:] or list(I)
    with ThreadPoolExecutor(len(ns)) as ex:
        for k, r in ex.map(run, ns): print(k, r, flush=True)
