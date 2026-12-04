"""What is missing? big actions via KIE (teacher 12/04: Colab had no GPU -> option A).
Step 1: first frames with Codex (0 points), the SAME boy as the Tripo references (no hat / pyjamas).
python src/kie_frames.py [key ...]  -> kie/frames/<key>.png ; delete one to redo it."""
import re, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
root = Path(__file__).resolve().parents[1]
REFS = root.parent / 'tabletop' / 'refs'
OUT = root / 'kie' / 'frames'; OUT.mkdir(parents=True, exist_ok=True)
WORK = Path('C:/Users/User/wrdemo-work/kie'); GEN = Path.home() / '.codex' / 'generated_images'
STYLE = ('Use your built-in image generation tool to create ONE landscape image (1536x1024). The boy is the SAME boy as in the attached reference picture '
         '(same handcrafted painted wooden-and-felt toy figurine look, same face, same short black hair, same skin, same outfit). Scene: a miniature tabletop '
         'diorama stop-motion set made of felt, wood and clay, warm soft studio light, like a photograph, cheerful colours. The boy is large in the frame '
         '(about 60% of the picture height), centred, seen from the front or a slight three-quarter view, every prop easy to recognise at a glance. '
         'Both hands have five fingers and hold things the real way; hands never cover his face; he touches the floor, seat or bed properly, nothing floats. '
         'No text, no letters, no numbers anywhere. ')
F = {  # key: (reference, picture = the FIRST moment of the action)
    'get_up': ('traveler_boy_pyjamas', 'Morning in his small bedroom: he is sitting up in bed, the blanket over his legs, eyes half open and sleepy, both arms down. '
               'On the bedside table a red twin-bell alarm clock is ringing. Bright morning sunshine comes through the window.'),
    'have_breakfast': ('traveler_boy_nohat', 'A small Taiwanese breakfast shop with a red-and-white striped awning behind him. He sits on a little red stool at a small table, '
                       'holding a rolled egg pancake (dan bing) in his right hand at chest height and a paper cup of soy milk with a straw standing on the table near his left hand. Morning.'),
    'go_to_school': ('traveler_boy_nohat', 'Morning street in front of his primary school: a friendly school building with a round clock above an open school gate on the right. '
                     'He walks on the pavement towards the gate, wearing his green backpack, one foot forward, seen from a three-quarter side view, smiling.'),
    'have_lunch': ('traveler_boy_nohat', 'His classroom at lunchtime: he sits at his school desk with a lunch tray (rice bowl, soup bowl, vegetables). He holds the rice bowl in his left hand '
                   'at chest height and a pair of chopsticks correctly in his right hand, picking up rice. Classroom blackboard behind.'),
    'go_home': ('traveler_boy_nohat', 'Late afternoon, warm orange sunlight: he walks up the little path to the front door of his house (red roof, wooden door, flowers), '
                'wearing his green backpack, his hand reaching for the door handle, seen from a three-quarter view so his smiling face is visible.'),
    'do_homework': ('traveler_boy_nohat', 'Evening at his study desk with a desk lamp: he sits on a chair, writing in an open notebook with a yellow pencil in his right hand, '
                    'left hand holding the page, head bent a little to look at the notebook, a few books beside it.'),
    'have_dinner': ('traveler_boy_nohat', 'Evening family dinner: he sits at the dining table with his mother (a friendly felt figurine woman with brown hair) sitting next to him. '
                    'Plates of food, rice and a bowl of salad on the table. He holds a fork with food in his right hand above his plate. Warm light, dark window.'),
    'take_a_shower': ('traveler_boy_nohat', 'A cute cartoon bathroom with blue tiles. A tall opaque yellow shower curtain with white ducks hangs from a rail and covers the boy '
                      'from the neck down completely; only his happy face and head show above the curtain. A shower head above him sprays water drops, '
                      'his hair is full of fluffy white shampoo foam, both hands up on top of his head rubbing the foam. A towel on a hook, a rubber duck, a little steam. Family-friendly.'),
    'go_to_bed': ('traveler_boy_pyjamas', 'Night in his bedroom: dark blue window with the moon, a warm bedside lamp. He sits on the edge of his bed with the blanket folded back, '
                  'about to lie down, one hand on the pillow, sleepy smile.'),
    # Leo's day film (12/04): opening and ending shots
    'hello': ('traveler_boy_nohat', 'Bright morning in the little front garden of his house (red roof, wooden door, flowers, a small path). He stands on the path facing us, '
              'seen from the front, full body, wearing his green backpack, both arms relaxed down at his sides, a big friendly closed-mouth smile, ready to say hello.'),
    'good_night': ('traveler_boy_pyjamas', 'Night in his bedroom: dark blue window with the moon and stars, a warm bedside lamp. He sits up in his bed with the blanket '
                   'over his legs up to his waist, facing us, both hands resting on top of the blanket, a sleepy happy smile, a soft pillow behind his back.'),
}


def run(key):
    dest = OUT / f'{key}.png'
    if dest.exists(): return key, 'exists'
    ref, what = F[key]
    w = WORK / f'{key}-{int(time.time())}'; w.mkdir(parents=True)
    shutil.copy(REFS / f'{ref}.png', w / 'ref.png')
    (w / 'p.txt').write_text(STYLE + what + f' Save the PNG as {key}.png in the current directory. Reply with the saved file path only.', encoding='utf-8')
    with open(w / 'p.txt', encoding='utf-8') as i, open(w / 'log.txt', 'w', encoding='utf-8') as o:
        try: subprocess.Popen('codex exec --skip-git-repo-check -s workspace-write -i ref.png -', stdin=i, stdout=o, stderr=subprocess.STDOUT, cwd=w, shell=True).wait(420)
        except subprocess.TimeoutExpired: return key, 'TIMEOUT'
    log = (w / 'log.txt').read_text(encoding='utf-8', errors='replace'); sid = re.search(r'session id:\s*([0-9a-f-]{36})', log)
    c = [w / f'{key}.png'] if (w / f'{key}.png').exists() else sorted((GEN / sid.group(1)).glob('*.png'), key=lambda f: f.stat().st_mtime) if sid and (GEN / sid.group(1)).exists() else []
    if not c: return key, 'FAILED'
    shutil.copy(c[-1], dest); return key, 'ok'


if __name__ == '__main__':
    keys = [k for k in F if not sys.argv[1:] or k in sys.argv[1:]]
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(run, keys): print(*r, flush=True)
