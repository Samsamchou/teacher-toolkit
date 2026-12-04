"""What is missing? big actions, step 2: KIE Seedance 2.0 Mini, reference mode (first frame + the boy's Tripo reference sheet), 480p, no audio.
Teacher 12/04 chose A (Colab had no GPU); cap 250 credits in total incl. retakes -- the script stops before going past it.
python -X utf8 src/kie_actions.py [key ...]  -> kie/clips/<key>_<n>.mp4 ; kie/ledger.json keeps the real credits."""
import json, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root.parents[2] / '2026 AI VIDEOS SENSE BAR' / 'kie'))
import kie  # noqa: E402
from kie_frames import F, REFS  # noqa: E402

OUT = root / 'kie' / 'clips'; OUT.mkdir(parents=True, exist_ok=True)
LEDGER = root / 'kie' / 'ledger.json'
CAP, RATE, DUR = 250, 3.8, 5          # RATE = estimate per second at 480p; the ledger keeps the real numbers
MODEL = 'bytedance/seedance-2-mini'
LOCK = threading.Lock()
STYLE = ('Reference image 1 is the opening frame: start from exactly this picture and keep its composition, camera, felt-and-wood tabletop '
         'miniature look, colours and lighting unchanged. Reference image 2 is the character sheet of the boy: he keeps exactly this face, hair, '
         'skin and outfit from the first frame to the last. ')
RULES = (' Big, clear, exaggerated, cartoon-like movement that a child understands at once, smooth and slow enough to follow. Hands keep five fingers and '
         'hold things the real way, hands never cover his face, nothing floats, nothing passes through anything. Nobody speaks. No captions, no text, '
         'no letters or numbers anywhere. No cuts, no camera move, no new characters.')
A = {
    'get_up': 'The alarm clock shakes and rings. The boy opens his eyes wide, then throws both arms high up over his head in a huge happy stretch, '
              'yawning with his mouth open, and holds the big stretch.',
    'have_breakfast': 'The boy lifts the egg pancake to his mouth and takes a big happy bite, chews with puffed cheeks, then picks up the soy milk cup '
                      'and sips through the straw. Warm steam rises from the food.',
    'go_to_school': 'The boy marches with big swinging steps along the pavement towards the school gate, his arms swinging high, then turns his face to '
                    'us and waves one hand high in the air while he walks.',
    'have_lunch': 'The boy lifts a big bite of rice with his chopsticks from the bowl up to his mouth, eats it with a happy face and puffed cheeks, '
                  'then scoops more rice. Steam rises from the bowls.',
    'go_home': 'The boy opens the front door wide with a big movement, turns his smiling face to us and waves goodbye high with his other hand, '
               'then steps through the doorway into his house.',
    'do_homework': 'The boy writes busily in the notebook with big pencil strokes, turns the page with his left hand, then proudly lifts the open '
                   'notebook up in front of his chest with both hands to show us, his face fully visible above it.',
    'have_dinner': 'The boy lifts food on his fork to his mouth and eats it happily, then he and his mother each pick up their cups and gently '
                   'clink them together over the table, both smiling.',
    'take_a_shower': 'Water sprays from the shower head. The boy rubs his hair with both hands in big circles, the white shampoo foam grows bigger '
                     'and bigger and soap bubbles float up into the air. The curtain stays closed and covers him from the neck down all the time.',
    'go_to_bed': 'The boy gives a huge yawn with one hand near his mouth but not covering his face, then lies down on his side on the pillow, '
                 'pulls the blanket up to his shoulders and closes his eyes, sleeping peacefully.',
}


def ledger():
    return json.loads(LEDGER.read_text(encoding='utf-8')) if LEDGER.exists() else []


def spent():
    return round(sum(r.get('credits') or 0 for r in ledger()), 1)


def run(key):
    n = len(list(OUT.glob(f'{key}_*.request.json'))) + 1
    ref = F[key][0]
    inp = {'prompt': STYLE + A[key] + RULES, 'resolution': '480p', 'aspect_ratio': '4:3', 'duration': DUR, 'web_search': False,
           'generate_audio': False,
           'reference_image_urls': [kie.upload(root / 'kie' / 'frames' / f'{key}.png', upload_path='shohei', file_name=f'{key}_first.png'),
                                    kie.upload(REFS / f'{ref}.png', upload_path='shohei', file_name=f'{ref}.png')]}
    (OUT / f'{key}_{n}.request.json').write_text(json.dumps(inp, ensure_ascii=False, indent=1), encoding='utf-8')
    t0 = time.time(); tid = kie.create(MODEL, inp); print(f'{key} take {n} task {tid}', flush=True)
    d = kie.wait(tid)
    rec = dict(key=key, take=n, res='480p', dur=DUR, taskId=tid, state=d['state'], credits=d.get('creditsConsumed'),
               secs=round(time.time() - t0), fail=d.get('failMsg') or '')
    if d['state'] == 'success':
        kie.download(d['result']['resultUrls'][0], OUT / f'{key}_{n}.mp4'); rec['file'] = f'kie/clips/{key}_{n}.mp4'
    with LOCK:
        L = ledger(); L.append(rec); LEDGER.write_text(json.dumps(L, ensure_ascii=False, indent=1), encoding='utf-8')
    return rec


if __name__ == '__main__':
    keys = [k for k in A if not sys.argv[1:] or k in sys.argv[1:]]
    need = len(keys) * DUR * RATE
    if spent() + need > CAP:
        sys.exit(f'已花 {spent()}，這批約 {need:.0f}，會超過上限 {CAP}：先問老師。')
    print(f'開始前已花 {spent()}；KIE 餘額 {kie.call("GET", "/api/v1/chat/credit")["data"]}；這批約 {need:.0f}', flush=True)
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(run, keys): print(json.dumps(r, ensure_ascii=False), flush=True)
    print(f'累計 {spent()}；餘額 {kie.call("GET", "/api/v1/chat/credit")["data"]}', flush=True)
