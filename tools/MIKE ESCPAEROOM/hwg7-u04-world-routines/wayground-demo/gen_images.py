"""Pupil cut-out sources and pass scenes with Codex CLI (max 3 at a time, work in C:).
python gen_images.py [name-filter ...]   -> images/pupil-<id>.png, images/scene-<id>.png; delete a picture to redo it."""
import json, re, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
root = Path(__file__).resolve().parent
REFS = root.parent / 'tabletop' / 'refs'
ST = json.loads((root / 'demo.json').read_text(encoding='utf-8'))['stations']
WORK = Path('C:/Users/User/wrdemo-work/gen')
GEN = Path.home() / '.codex' / 'generated_images'
CH = ('The attached picture is the approved character. Keep the same handmade felt / clay tabletop doll look, the same face, hair, skin and outfit colours. '
      'Both hands have five clear fingers. Hands never cover the face. Small closed-mouth smile. ')
NO = ' No text, no letters, no numbers, no clocks or watches, no logos anywhere.'
WAVE = ('Use your built-in image generation tool to create ONE portrait image (1024x1536). ' + CH +
        'Pose: standing straight on both feet, full body from head to shoes, front view, waving hello: ONE hand raised at shoulder height out to the side of the body '
        'with an open palm facing the viewer (well away from the face), the other arm relaxed down at the side. '
        'Background: one perfectly flat pure bright green (#00FF00) colour, no floor, no shadow, nothing else.' + NO)
SCENE = ('Use your built-in image generation tool to create ONE landscape image (1536x1024). ' + CH +
         'Style: miniature tabletop diorama stop-motion set, felt and wood handmade props, warm soft studio light, like a photograph. '
         'Composition: the characters and all props sit in the LOWER 65% of the picture; the top 35% is only plain wall, ceiling or sky. '
         'Everybody touches the floor, seat or bed properly, nothing floats, correct real proportions. ')
T = {
    'australia': "Scene: early morning in an Australian child's bedroom. The same girl, now in light blue pajamas, has just woken up: she sits on the edge of her messy bed with her feet flat on the floor and stretches, both arms raised up high in a relaxed V shape with bent elbows, hands above and away from her head (not a T-pose). On a small table near her there is one plate with two slices of toast spread with a thin dark brown yeast spread. Through a big window we see a garden with a red child bicycle standing on its stand and a bike helmet on the seat, and a gum tree.",
    'japan': 'Scene: morning in a Japanese home dining room. The same girl sits properly on a chair at a wooden table, holding a small rice bowl in her LEFT hand at chest height and a pair of chopsticks correctly in her RIGHT hand (both sticks together in one hand, pointing to the bowl), below her chin. On the table: a small plate with two fried eggs and a cup of tea. A red randoseru school bag leans on the next chair. Through the window two school friends (a boy and a girl with randoseru bags) wait outside on the street.',
    'spain': "Scene: a sunny street in a Spanish town in the morning, white and orange houses with flower pots. The same boy with a small blue school backpack walks on the pavement hand in hand with his dad (dark short hair, beige jacket); both are seen from a three-quarter side view walking to the RIGHT, one foot forward, each with both legs correct, the boy's hand clearly held in the dad's hand. On the right is the open gate of a small friendly primary school building.",
    'singapore': 'Scene: early afternoon in a Singapore flat dining room with a window showing HDB apartment blocks and palm trees. The same boy in his school uniform (white shirt, blue shorts) sits on a chair at a round table with his smiling grandma (short grey hair, floral blouse) sitting next to him. Each has a plate of Hainanese chicken rice (sliced pale chicken, a dome of rice, cucumber slices). The boy holds a spoon in his RIGHT hand with some rice over the plate, and a fork in his LEFT hand. His school backpack is on the floor.',
    'uk': 'Scene: evening in a British home bathroom with a tiled wall, a glass shower cubicle with the shower head and a little steam behind (empty, door open). The same girl (red hair, slightly wet) has finished her shower: she stands on a bath mat, fully dressed in long cosy striped pajamas and slippers, a white towel around her shoulders, one hand pressing a corner of the towel on the ends of her hair beside her shoulder, face fully visible. On a small wooden stool next to her stands a mug of warm milk with a wisp of steam.',
    'usa': "Scene: night in an American child's bedroom with a warm bedside lamp, a dark blue window with moon and stars. The same boy, in blue pajamas, lies in bed with his head on a pillow and the blanket up to his chest, both arms on top of the blanket, looking at his mom. His mom (blond ponytail, grey sweater) sits on a chair close beside the bed, holding an open picture book with both hands (one hand on each side of the book) at chest height so the boy can see the pictures; her face is fully visible. The book pages show only simple pictures. A pair of slippers on the rug.",
}


def prompts():
    for s in ST:
        yield f"pupil-{s['id']}", WAVE, s['ref']
        yield f"scene-{s['id']}", SCENE + T[s['id']] + NO, s['ref']


def run(a):
    name, p, ref = a
    dest = root / 'images' / f'{name}.png'
    if dest.exists(): return name, 'exists'
    w = WORK / f'{name}-{int(time.time())}'
    w.mkdir(parents=True)
    shutil.copy(REFS / f'{ref}.png', w / 'ref.png')
    (w / 'p.txt').write_text(p + f' Save the PNG as {name}.png in the current directory. Reply with the saved file path only.', encoding='utf-8')
    with open(w / 'p.txt', encoding='utf-8') as i, open(w / 'log.txt', 'w', encoding='utf-8') as o:
        try: subprocess.Popen('codex exec --skip-git-repo-check -s workspace-write -i ref.png -', stdin=i, stdout=o, stderr=subprocess.STDOUT, cwd=w, shell=True).wait(420)
        except subprocess.TimeoutExpired: return name, 'TIMEOUT'
    log = (w / 'log.txt').read_text(encoding='utf-8', errors='replace')
    sid = re.search(r'session id:\s*([0-9a-f-]{36})', log)
    local = w / f'{name}.png'
    c = [local] if local.exists() else sorted((GEN / sid.group(1)).glob('*.png'), key=lambda f: f.stat().st_mtime) if sid and (GEN / sid.group(1)).exists() else []
    if not c: return name, 'FAILED ' + log[-200:]
    shutil.copy(c[-1], dest)
    return name, 'ok'


if __name__ == '__main__':
    f = sys.argv[1:]
    todo = [x for x in prompts() if not f or any(k in x[0] for k in f)]
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(run, todo): print(*r, flush=True)
