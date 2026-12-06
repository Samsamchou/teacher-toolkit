"""gen_faces.py — 用 Codex CLI 以 characters/faces/<代號>-base.png（骨架模型的正面臉）改出表情圖。
之後 face_patches.py 只取眼睛和嘴巴兩小塊貼回模型臉上（老師規則：嘴巴不用程式畫，用模型畫的圖貼回）。
在 C 槽暫存生成後複製回 characters/faces/；同時最多 3 張；已存在的跳過。
用法: python -I src/gen_faces.py [代號 ...] [--only blink,happy]
"""
import pathlib, re, shutil, subprocess, sys, concurrent.futures as cf
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(__file__).resolve().parents[1]
faces = root / 'characters' / 'faces'
tmp = pathlib.Path('C:/tmp/alone-faces'); tmp.mkdir(parents=True, exist_ok=True)
args = sys.argv[1:]; only = None
if '--only' in args: i = args.index('--only'); only = args[i + 1].split(','); del args[i:i + 2]
chars = args or ['KT', 'LT', 'MT']
EXPR = {
    'blink': "both eyes gently and fully closed, drawn as soft downward-curved closed eyelids with lashes (a calm blink), eyebrows unchanged, the mouth exactly as in the original (same small closed smile)",
    'happy': "a big joyful open-mouth laugh: mouth wide open in a happy smile showing the upper teeth and a little tongue, cheeks lifted, eyes still open but happily narrowed into smiling shapes, eyebrows relaxed and slightly raised",
    'sad': "a sad lonely expression: inner ends of the eyebrows tilted up, eyes open looking slightly down with a small glossy tear welling at the lower lids, mouth small, closed and gently downturned",
    'singA': "singing a long 'ah' sound: the mouth open in a medium tall oval showing the upper teeth and the tongue inside, eyes open exactly as in the original, eyebrows relaxed (a calm singing face, not laughing)",
    'singO': "singing an 'oo' sound: lips pushed forward into a small round open circle with a dark inside, eyes open exactly as in the original, eyebrows relaxed",
    'calm': "a calm, neutral, relaxed resting face (listening or thinking quietly): the mouth closed and relaxed in a short straight neutral line, the corners of the mouth NOT lifted (no smile) and NOT turned down (not sad), cheeks relaxed, eyes open exactly as in the original, eyebrows relaxed",
}
HEAD = ("Use your built-in image generation tool to EDIT the attached image. It is a flat, evenly lit front view of a stylized 3D animated-film character's head on a pure white background. "
        "Change ONLY the facial expression to: ")
TAIL = (". Keep absolutely everything else identical to the attached image: the same head position, size, framing and crop, the same hair, ears, skin tone, nose, face shape, {extra}"
        "the same flat even lighting, the same render style and the same pure white background. The eyes, nose and mouth must stay at exactly the same positions in the frame. "
        "No text, no labels. Square 1:1 output. Save the PNG as {n}.png in the current directory. Reply with the saved file path only.")
EXTRA = {'LT': "the same round black glasses in exactly the same place, ", 'KT': '', 'MT': "the same two braids, ", 'MPT': "the same two braids, ",
         'KPT': "the same white fever patch on the forehead, ", 'AT': "the same ponytail and scrunchie, ", 'C1T': "the same purple headband, ", 'GT': "the same grey hair bun and the same wrinkles, "}
jobs = [(c, e) for c in chars for e in EXPR if (not only or e in only) and not (faces / f'{c}-{e}.png').exists()]

def run(j):
    c, e = j; n = f'{c}-{e}'; ref = f'{c}-base.png'
    shutil.copy(faces / ref, tmp / ref)
    r = subprocess.run(f'codex exec --skip-git-repo-check -s workspace-write -i {ref} -', input=HEAD + EXPR[e] + TAIL.format(n=n, extra=EXTRA.get(c, '')),
                       capture_output=True, text=True, encoding='utf-8', errors='replace', cwd=tmp, shell=True, timeout=900)
    f = tmp / f'{n}.png'
    if not f.exists():
        cand = [pathlib.Path(x) for x in re.findall(r'[A-Za-z]:[\\/][^\s"\']+?\.png', r.stdout + r.stderr) if pathlib.Path(x).exists() and 'base' not in x]
        if cand: f = cand[-1]
    if f.exists():
        shutil.copy(f, faces / f'{n}.png'); return n, 'ok'
    (tmp / f'{n}.log').write_text(r.stdout + '\n---\n' + r.stderr, encoding='utf-8'); return n, f'FAILED (see C:/tmp/alone-faces/{n}.log)'

with cf.ThreadPoolExecutor(3) as ex:
    for n, s in ex.map(run, jobs): print(n, s, flush=True)
print('done', len(jobs))
