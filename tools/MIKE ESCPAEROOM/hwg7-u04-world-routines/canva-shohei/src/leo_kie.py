"""Leo's day film: re-shoot the 9 actions at 720p (same first frames + prompts as kie_actions.py) and the 2 new shots.
Teacher 12/04 confirmed RDQ-spec-leo-daily-routine-film-20261204: cap 620 credits for this film (9 x ~41, 2 new shots, retakes).
python -X utf8 src/leo_kie.py have_lunch [more keys]  [--res 480p]  -> kie/clips720/<key>_<n>.mp4 ; kie/ledger.json rows carry film='leo'."""
import json, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import kie_actions as K
from kie_actions import kie, root, F, REFS, STYLE, RULES, A, LEDGER, LOCK, MODEL, ledger

OUT = root / 'kie' / 'clips720'; OUT.mkdir(parents=True, exist_ok=True)
CAP, DUR = 620, 5
RATE = {'480p': 3.8, '720p': 8.2}      # credits per second seen in earlier ledgers (720p 5 s = 41)
A = dict(A)
# the 2 new shots (first frames in kie/frames/, drawn by Codex): opening wave and good-night wave
A['hello'] = ('The boy stands still facing us, lifts one hand high beside his head and waves it left and right in a big friendly hello, '
              'smiling with his mouth closed, then lowers his hand and gives a small happy nod.')
A['good_night'] = ('The boy sits up in bed under the blanket, lifts one hand beside his head and waves a slow sleepy goodbye to us, smiling, '
                   'then lays his head down on the pillow and closes his eyes.')
FREF = dict(F); FREF.setdefault('hello', F['go_to_school']); FREF.setdefault('good_night', F['go_to_bed'])


def spent():
    return round(sum(r.get('credits') or 0 for r in ledger() if r.get('film') == 'leo'), 1)


def run(key, res):
    n = len(list(OUT.glob(f'{key}_*.request.json'))) + 1
    ref = FREF[key][0]
    inp = {'prompt': STYLE + A[key] + RULES, 'resolution': res, 'aspect_ratio': '4:3', 'duration': DUR, 'web_search': False,
           'generate_audio': False,
           'reference_image_urls': [kie.upload(root / 'kie' / 'frames' / f'{key}.png', upload_path='shohei', file_name=f'{key}_first.png'),
                                    kie.upload(REFS / f'{ref}.png', upload_path='shohei', file_name=f'{ref}.png')]}
    (OUT / f'{key}_{n}.request.json').write_text(json.dumps(inp, ensure_ascii=False, indent=1), encoding='utf-8')
    t0 = time.time(); tid = kie.create(MODEL, inp); print(f'{key} take {n} {res} task {tid}', flush=True)
    d = kie.wait(tid)
    rec = dict(film='leo', key=key, take=n, res=res, dur=DUR, taskId=tid, state=d['state'], credits=d.get('creditsConsumed'),
               secs=round(time.time() - t0), fail=d.get('failMsg') or '')
    if d['state'] == 'success':
        kie.download(d['result']['resultUrls'][0], OUT / f'{key}_{n}.mp4'); rec['file'] = f'kie/clips720/{key}_{n}.mp4'
    with LOCK:
        L = ledger(); L.append(rec); LEDGER.write_text(json.dumps(L, ensure_ascii=False, indent=1), encoding='utf-8')
    return rec


if __name__ == '__main__':
    args = sys.argv[1:]; res = '720p'
    if '--res' in args: i = args.index('--res'); res = args[i + 1]; del args[i:i + 2]
    keys = [k for k in args if k in A]
    if not keys: sys.exit('給 key：' + ' '.join(A))
    need = len(keys) * DUR * RATE[res]
    if spent() + need > CAP:
        sys.exit(f'Leo 影片已花 {spent()}，這批約 {need:.0f}，會超過上限 {CAP}：先問老師。')
    print(f'Leo 影片已花 {spent()}／{CAP}；KIE 餘額 {kie.call("GET", "/api/v1/chat/credit")["data"]}；這批約 {need:.0f}', flush=True)
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda k: run(k, res), keys): print(json.dumps(r, ensure_ascii=False), flush=True)
    print(f'Leo 影片累計 {spent()}／{CAP}；餘額 {kie.call("GET", "/api/v1/chat/credit")["data"]}', flush=True)
