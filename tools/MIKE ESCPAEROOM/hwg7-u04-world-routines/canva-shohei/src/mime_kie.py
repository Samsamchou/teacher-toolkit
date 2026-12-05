"""Leo mime (RDQ-spec-leo-mime-9-20261205, confirmed): 9 actions x 2 segments of 5 s, KIE Seedance 2.0 Mini.
Segment 1 starts (first-frame mode) from the shared stage frame kie/frames/mime_stage_M43.png (teacher picked M 12/05); segment 2 starts from the LAST frame of
segment 1 so the two join. Gestures = leo-mime/gestures.md v1. No cap (teacher 12/05); ledger rows film='leo-mime'.
python -X utf8 src/mime_kie.py take_a_shower go_to_bed --res 480p   -> kie/mime/<key>_<res>_s1.mp4 + _s2.mp4 (+ .request.json)"""
import json, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from kie_actions import kie, root, REFS, LEDGER, LOCK, MODEL, ledger

OUT = root / 'kie' / 'mime'; OUT.mkdir(parents=True, exist_ok=True)
FIRST = root / 'kie' / 'frames' / 'mime_stage_M43.png'   # M cropped to 4:3
CAP, DUR = None, 5   # teacher 12/05: 不要設定上限 (still logged in the ledger and reported per batch)
RATE = {'480p': 3.8, '720p': 8.2}
STYLE = ('Start from exactly the first frame and keep its composition, camera distance (his whole body from hat to boots stays in the picture), '
         'felt-and-wood tabletop miniature look, colours and lighting unchanged. He keeps exactly this face, hair, skin, felt safari '
         'hat and outfit from the first frame to the last; his hat stays on his head the whole time; he wears NO backpack. '
         'He is a mime actor on the classroom stage: he acts with INVISIBLE things only - his hands are empty and no object ever appears. '
         'He stays on the same spot on the wooden platform, facing us, his boots on the platform. ')
RULES = (' Big, clear, exaggerated, cartoon-like mime movement that a child understands at once, smooth and slow enough to follow. Hands keep five '
         'fingers, hands never cover his face or mouth, nothing floats, nothing passes through anything. Nobody speaks. The chalkboard stays blank. '
         'No captions, no text, no letters or numbers anywhere. No cuts, no camera move, no zoom, no new characters, no props: no tap, no shower head, '
         'no water, no drops, no foam, no bubbles, no food, no cup, no bag, no bed, no pillow, no furniture ever appear; the wall above the '
         'chalkboard and the floor stay empty and dry. His hands are always visibly empty: no spoon, fork, knife, chopsticks, pen, pencil, paper, '
         'notebook, straw, bowl, food, smoke or breath cloud ever appears.')
M = {  # key: (segment 1, segment 2) - leo-mime/gestures.md v1. 12/05: describe BODY MOVEMENT ONLY, never name the object or the place
       # (the words shower / water / shampoo made KIE draw a shower head, water and foam even in first-frame mode).
    'get_up': ('He stands with his eyes closed and his head tilted to one side as if asleep, then suddenly opens his eyes wide in surprise and '
               'taps down quickly with one flat empty hand in the air beside him.',
               'He stretches both arms high above his head in a big stretch, then lowers them, smiles brightly full of energy and does a small happy hop.'),
    'have_breakfast': ('Still sleepy, eyes half closed, he lifts his empty right hand with its fingers spread wide open up near his mouth, '
                       'bites the air once and chews slowly; he lowers his open hand so we see both palms are empty, and keeps chewing sleepily.',
                       'He stretches both arms out wide to the sides as he wakes up, then lifts his empty open right hand near his mouth again, '
                       'takes one quick bite of the air, chews, and gives a thumbs-up with a big smile.'),
    # 12/05: 'holding' and 'sipping' made KIE draw food, a straw and a bowl -> open spread fingers, bites of the air, no drinking
    'go_to_school': ('He slides his thumbs under two invisible straps at the front of his shoulders and pulls them down tight (nothing is on his back), '
                     'then turns his head and waves goodbye with one hand.',
                     'With his thumbs still at his shoulders, he marches on the spot with big cheerful steps, knees lifting high, smiling.'),
    'have_lunch': ('Both his hands stay completely empty. He holds his left hand flat, palm up, just below his chin, and with two empty '
                   'fingers of his right hand makes quick little shovelling movements from his left palm to his mouth, then chews with his mouth closed.',
                   'He chews, then with two empty fingers of his right hand mimes picking something from his left palm and eats it; then he holds '
                   'both empty open hands together like a little bowl at chest height and dips his head down towards them as if sipping, his hands '
                   'never touching his face.'),
    # 12/05 retake (teacher 1C 2B): open the door -> bend down to take the boots off -> put the heavy load down, slump with relief.
    # No waving (go to school waves goodbye), no breath puff, nothing on his back.
    'go_home': ('Looking tired, he reaches forward with his empty right hand, twists it at waist height and pushes his flat palm forward, then takes '
                'one step forward. He bends down and with both empty hands tugs at the heel of his left boot, lifting that foot a little, then does '
                'the same with his right boot; his boots stay on his feet.',
                # 12/05 take 1 of this seg2: 'slides hands off his shoulders' made KIE pull his vest off into two bags on the floor and change his hair
                # take 2 also lost the vest (seg1 ends bent over, vest hidden) -> seg2 now starts from the stage frame (key:s2f), joined with a crossfade
                # take 3 (from the stage frame): 'knees bend a little' made him sit down on a black stool -> legs stay straight, no carrying (teacher 12/05: 站著鬆口氣)
                'He keeps his vest, shirt, hat and hair exactly as in the first frame and stays standing with both legs straight the whole time '
                '(he never sits, squats or crouches; nothing is under him). Looking tired, he wipes his forehead once with the back of his empty right hand '
                '(his hand never covers his eyes or mouth), then lowers it; his shoulders drop low, his arms hang loose at his sides, he lets out a big '
                'relieved sigh and smiles happily with his eyes closed, swaying slightly.'),
    'do_homework': ('His left hand is held flat, palm up, in front of his chest - it is just his bare palm, there is no paper. His right '
                    'index finger (no pen, no pencil) moves across his left palm in small writing movements, and he looks down at his palm.',
                    'He stops, taps his right index finger on his chin while thinking, then his face lights up with an idea and his index finger '
                    'writes quickly on his bare palm again.'),
    'have_dinner': ('Both hands are empty loose fists held in front of his belly, nothing in them. His right fist moves back and forth in a '
                    'small sawing movement next to his left fist, then he lifts his empty left fist up near his mouth (not covering it) and chews.',
                    'He turns his head to one side, smiles and nods at someone next to him (not shown), makes the small sawing movement with his '
                    'empty fists again, lifts his left fist near his mouth and chews, then rubs his tummy happily.'),
    'take_a_shower': ('He looks up, reaches one empty hand up above his head and twists his wrist once, then rubs both hands in small circles '
                      'on the sides of his hat and head, eyes closed, smiling happily.',
                      'He rubs his left arm with his right hand, then his right arm with his left hand, then rubs his shoulders, then sweeps both '
                      'hands back over the sides of his head and shakes his hands at his sides.'),
    'go_to_bed': ('He slowly stretches both arms up and opens his mouth wide in a big sleepy yawn (his hands stay up in the air, never over his '
                  'mouth), then his shoulders drop and his eyelids grow heavy as he sways sleepily.',
                  'He presses his two palms together and lays them under one cheek, tilts his head onto his hands, closes his eyes and smiles '
                  'peacefully, swaying gently as if falling asleep, still standing.'),
}


def spent():
    return round(sum(r.get('credits') or 0 for r in ledger() if r.get('film') == 'leo-mime'), 1)


def last_frame(mp4, png):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-sseof', '-0.15', '-i', str(mp4), '-frames:v', '1', '-update', '1', str(png)], check=True)


def shoot(key, seg, res, first):
    base = f'{key}_{res}_s{seg}'
    inp = {'prompt': STYLE + M[key][seg - 1] + RULES, 'resolution': res, 'aspect_ratio': '4:3', 'duration': DUR, 'web_search': False,
           'generate_audio': False,   # first-frame mode (12/05: reference mode re-framed him and cut his feet off)
           'first_frame_url': kie.upload(first, upload_path='shohei', file_name=f'{base}_first.png')}
    (OUT / f'{base}.request.json').write_text(json.dumps(inp, ensure_ascii=False, indent=1), encoding='utf-8')
    t0 = time.time(); tid = kie.create(MODEL, inp); print(f'{base} task {tid}', flush=True)
    d = kie.wait(tid)
    rec = dict(film='leo-mime', key=key, seg=seg, res=res, dur=DUR, taskId=tid, state=d['state'], credits=d.get('creditsConsumed'),
               secs=round(time.time() - t0), fail=d.get('failMsg') or '')
    if d['state'] == 'success':
        kie.download(d['result']['resultUrls'][0], OUT / f'{base}.mp4'); rec['file'] = f'kie/mime/{base}.mp4'
    with LOCK:
        L = ledger(); L.append(rec); LEDGER.write_text(json.dumps(L, ensure_ascii=False, indent=1), encoding='utf-8')
    print(json.dumps(rec, ensure_ascii=False), flush=True)
    return rec


def run(key, res, seg2_only=False):
    lf = OUT / f'{key}_{res}_s1_last.png'
    if seg2_only == 'stage': lf = FIRST   # key:s2f - segment 2 from the shared stage frame
    if not seg2_only:
        r1 = shoot(key, 1, res, FIRST)
        if r1['state'] != 'success': return key, 'seg1 failed'
        last_frame(OUT / f'{key}_{res}_s1.mp4', lf)
    r2 = shoot(key, 2, res, lf)
    return key, 'ok' if r2['state'] == 'success' else 'seg2 failed'


if __name__ == '__main__':
    args = sys.argv[1:]; res = '720p'
    if '--res' in args: i = args.index('--res'); res = args[i + 1]; del args[i:i + 2]
    s2 = [k[:-3] for k in args if k.endswith(':s2') and k[:-3] in M]   # key:s2 = re-shoot segment 2 only
    s2f = [k[:-4] for k in args if k.endswith(':s2f') and k[:-4] in M]   # key:s2f = segment 2 only, from the stage frame
    keys = [k for k in args if k in M] + s2 + s2f
    if not keys: sys.exit('給 key：' + ' '.join(M))
    need = (len(keys) * 2 - len(s2) - len(s2f)) * DUR * RATE[res]
    print(f'默劇已花 {spent()}；KIE 餘額 {kie.call("GET", "/api/v1/chat/credit")["data"]}；這批約 {need:.0f}', flush=True)
    with ThreadPoolExecutor(5) as ex:
        for k, r in ex.map(lambda k: run(k, res, 'stage' if k in s2f else k in s2), keys): print(k, r, flush=True)
    print(f'默劇累計 {spent()}；餘額 {kie.call("GET", "/api/v1/chat/credit")["data"]}', flush=True)
