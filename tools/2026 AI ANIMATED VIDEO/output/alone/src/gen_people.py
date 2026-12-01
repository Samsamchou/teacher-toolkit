"""gen_poses.py — 用 Codex CLI 生 Tripo 用的姿勢圖（characters/people.txt，每行 代號|參考圖|姿勢描述）。
在 C 槽暫存資料夾生成後複製回 characters/poses/；同時最多 3 張。已存在的跳過。
用法: python -I src/gen_poses.py [代號 ...]
"""
import pathlib, re, shutil, subprocess, sys, concurrent.futures as cf
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(__file__).resolve().parents[1]
ch = root / 'characters'; out = ch / 'poses'; out.mkdir(exist_ok=True)
tmp = pathlib.Path('C:/tmp/alone-poses'); tmp.mkdir(parents=True, exist_ok=True)
want = sys.argv[1:]
jobs = [l.split('|', 3) for l in (ch / 'people.txt').read_text(encoding='utf-8').splitlines() if l.count('|') >= 3]
jobs = [j for j in jobs if (not want or j[0] in want) and not (out / f'{j[0]}.png').exists()]
NEWH = ('Use your built-in image generation tool to create one image. The attached picture shows ONLY the render style, body proportions and head-to-body ratio to match (stylized 3D animated-film child); draw a NEW, different child, not the one in the picture. Draw ONE single full-body figure only: ')
HEAD = ("Use your built-in image generation tool to create one image. The attached reference image is a character design sheet; "
        "keep exactly the same character design, face, hair, clothes, colours, body proportions and the same stylized 3D animated-film render style. "
        "Draw ONE single full-body figure only: ")
TAIL = (" The whole body is fully visible with nothing cropped, centred, on a plain pure white background. Arms and hands clearly separated from the body where possible, "
        "fingers open and relaxed (no fists). Even soft studio lighting, no cast shadow on the background, no text, no labels, no logos, no other characters. Square 1:1. "
        "Save the PNG as {n}.png in the current directory. Reply with the saved file path only.")

def run(j):
    n, ref, mode, pose = j
    (tmp / ref).exists() or shutil.copy(ch / ref, tmp / ref)
    r = subprocess.run(f'codex exec --skip-git-repo-check -s workspace-write -i {ref} -', input=(NEWH if mode == 'NEW' else HEAD) + pose + TAIL.format(n=n),
                       capture_output=True, text=True, encoding='utf-8', errors='replace', cwd=tmp, shell=True, timeout=900)
    f = tmp / f'{n}.png'
    if not f.exists():
        cand = [pathlib.Path(x) for x in re.findall(r'[A-Za-z]:[\\/][^\s"\']+?\.png', r.stdout + r.stderr) if pathlib.Path(x).exists()]
        if cand: f = cand[-1]
    if f.exists():
        shutil.copy(f, out / f'{n}.png'); return n, 'ok'
    (tmp / f'{n}.log').write_text(r.stdout + '\n---\n' + r.stderr, encoding='utf-8'); return n, f'FAILED (see C:/tmp/alone-poses/{n}.log)'

with cf.ThreadPoolExecutor(3) as ex:
    for n, s in ex.map(run, jobs): print(n, s, flush=True)
print('done', len(jobs))
