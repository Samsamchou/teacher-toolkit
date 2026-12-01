"""gen_props.py — 用 Codex CLI 生 Tripo 用的道具參考圖（characters/props.txt，每行 代號|英文描述）→ characters/props/。已存在的跳過。"""
import pathlib, re, shutil, subprocess, sys, concurrent.futures as cf
sys.stdout.reconfigure(encoding='utf-8')
ch = pathlib.Path(__file__).resolve().parents[1] / 'characters'; out = ch / 'props'; out.mkdir(exist_ok=True)
tmp = pathlib.Path('C:/tmp/alone-props'); tmp.mkdir(parents=True, exist_ok=True)
shutil.copy(ch / 'kai.png', tmp / 'kai.png')
want = sys.argv[1:]
jobs = [l.strip().split('|', 1) for l in (ch / 'props.txt').read_text(encoding='utf-8').splitlines() if '|' in l]
jobs = [j for j in jobs if (not want or j[0] in want) and not (out / f'{j[0]}.png').exists()]
HEAD = ('Use your built-in image generation tool to create one image. The attached picture shows ONLY the render style to match '
        '(stylized 3D animated-film look, soft rounded shapes, rich believable materials); do not draw the character. Draw ONE single object only: ')
TAIL = ('. Whole object fully visible, nothing cropped, centred, plain pure white background, no floor, no cast shadow, even soft studio lighting. '
        'No people, no text, no letters, no numbers, no logos, no other objects. Square 1:1. Save the PNG as {n}.png in the current directory. Reply with the saved file path only.')
def run(j):
    n, d = j
    try:
        r = subprocess.run('codex exec --skip-git-repo-check -s workspace-write -i kai.png -', input=HEAD + d + TAIL.format(n=n),
                           capture_output=True, text=True, encoding='utf-8', errors='replace', cwd=tmp, shell=True, timeout=900)
    except subprocess.TimeoutExpired: return n, 'TIMEOUT'
    f = tmp / f'{n}.png'
    if not f.exists():
        (tmp / f'{n}.log').write_text(r.stdout + '\n---\n' + r.stderr, encoding='utf-8'); return n, 'FAILED'
    shutil.copy(f, out / f'{n}.png'); return n, 'ok'
with cf.ThreadPoolExecutor(3) as ex:
    for n, s in ex.map(run, jobs): print(n, s, flush=True)
print('done', len(jobs))
