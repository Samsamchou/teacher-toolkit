"""Leo mime (RDQ-spec-leo-mime-9-20261205): ONE shared first frame - Leo in the hat outfit, empty-handed, neutral pose,
on the stage of an English classroom with a blank blackboard, nothing else. Codex CLI only (0 points).
python -X utf8 src/mime_frame.py [variant ...]  -> kie/frames/mime_stage_<variant>.png ; delete one to redo it.
  A = no backpack (nothing on him hints at go to school / go home)   B = backpack kept, exactly like the reference   W = A, wider (room for arms up)"""
import re, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
root = Path(__file__).resolve().parents[1]
REFS = root.parent / 'tabletop' / 'refs'
OUT = root / 'kie' / 'frames'; OUT.mkdir(parents=True, exist_ok=True)
WORK = Path('C:/Users/User/wrdemo-work/kie'); GEN = Path.home() / '.codex' / 'generated_images'
BASE = ('Use your built-in image generation tool to create ONE landscape image (1536x1024). The boy is the SAME boy as in the attached reference picture: '
        'same handcrafted painted wooden-and-felt toy figurine look, same face, same short black hair, same skin, same felt safari hat with the brown band, '
        'same beige felt vest with pockets, white T-shirt, green felt shorts, cream socks and brown boots. '
        'Scene: the front of an English classroom built as a miniature tabletop diorama (felt, wood and clay), warm soft studio light, like a photograph. '
        'He stands on a low, wide wooden teacher platform (a stage about ankle high), in the centre of the picture. Behind him is a large EMPTY dark-green '
        'chalkboard with a wooden frame on a plain cream wall - the chalkboard is completely blank and clean. Nothing else in the room: no desk, no chairs, '
        'no posters, no books, no plants, no clock, no objects on the floor, nothing in his hands. '
        'Camera: straight from the front at his chest height, full body from hat to boots, he fills about 65% of the picture height, with plenty of '
        'empty space on his left and right for arm movements; his boots stand flat on the platform, nothing floats. '
        'Pose (neutral, a mime actor waiting to start): standing straight, feet a little apart, both arms relaxed down at his sides with open hands '
        '(five fingers each), facing us, a friendly closed-mouth smile, eyes open. No text, no letters, no numbers anywhere. ')
V = {'A': 'He does NOT wear the green backpack - his back and shoulders are free (no straps).',
     'B': 'He wears the same green backpack on his back as in the reference.',
     'W': 'He does NOT wear the green backpack - his back and shoulders are free (no straps). IMPORTANT, this overrides the size above: the camera is '
          'further back, he fills only about 50% of the picture height, with a LARGE empty space above his hat (room for raising both arms high '
          'over his head) and wide empty space on both sides; the whole platform and the whole chalkboard frame are visible.'}


def run(v):
    key = f'mime_stage_{v}'; dest = OUT / f'{key}.png'
    if dest.exists(): return key, 'exists'
    w = WORK / f'{key}-{int(time.time())}'; w.mkdir(parents=True)
    shutil.copy(REFS / 'traveler_boy.png', w / 'ref.png')
    (w / 'p.txt').write_text(BASE + V[v] + f' Save the PNG as {key}.png in the current directory. Reply with the saved file path only.', encoding='utf-8')
    with open(w / 'p.txt', encoding='utf-8') as i, open(w / 'log.txt', 'w', encoding='utf-8') as o:
        try: subprocess.Popen('codex exec --skip-git-repo-check -s workspace-write -i ref.png -', stdin=i, stdout=o, stderr=subprocess.STDOUT, cwd=w, shell=True).wait(480)
        except subprocess.TimeoutExpired: return key, 'TIMEOUT'
    log = (w / 'log.txt').read_text(encoding='utf-8', errors='replace'); sid = re.search(r'session id:\s*([0-9a-f-]{36})', log)
    c = [w / f'{key}.png'] if (w / f'{key}.png').exists() else sorted((GEN / sid.group(1)).glob('*.png'), key=lambda f: f.stat().st_mtime) if sid and (GEN / sid.group(1)).exists() else []
    if not c: return key, 'FAILED'
    shutil.copy(c[-1], dest); return key, 'ok'


if __name__ == '__main__':
    vs = sys.argv[1:] or list(V)
    with ThreadPoolExecutor(len(vs)) as ex:
        for k, r in ex.map(run, vs): print(k, r, flush=True)
