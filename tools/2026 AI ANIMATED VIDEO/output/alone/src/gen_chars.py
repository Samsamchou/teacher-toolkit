"""gen_chars.py — 用 Codex CLI 生角色定裝圖（characters/prompts.txt，每行 name|prompt）。
在 C 槽暫存資料夾生成後複製回 characters/；同時最多 3 張。已存在的跳過。
用法: python -I src/gen_chars.py [name ...]   （可加 --file poses.txt --out characters/poses）
"""
import pathlib, re, shutil, subprocess, sys, concurrent.futures as cf
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(__file__).resolve().parents[1]
args = sys.argv[1:]
fname, out = 'prompts.txt', root / 'characters'
if '--file' in args: i = args.index('--file'); fname = args[i + 1]; del args[i:i + 2]
if '--out' in args: i = args.index('--out'); out = root / args[i + 1]; del args[i:i + 2]
out.mkdir(parents=True, exist_ok=True)
tmp = pathlib.Path('C:/tmp/alone-chars'); tmp.mkdir(parents=True, exist_ok=True)
jobs = [l.split('|', 1) for l in (root / 'characters' / fname).read_text(encoding='utf-8').splitlines() if '|' in l]
jobs = [(n, p) for n, p in jobs if (not args or n in args) and not (out / f'{n}.png').exists()]

def run(job):
    n, p = job
    r = subprocess.run('codex exec --skip-git-repo-check -s workspace-write -', input=p, capture_output=True, text=True,
                       encoding='utf-8', errors='replace', cwd=tmp, shell=True, timeout=900)
    f = tmp / f'{n}.png'
    if not f.exists():
        m = re.findall(r'[A-Za-z]:[\\/][^\s"\']+?\.png', r.stdout + r.stderr)
        cand = [pathlib.Path(x) for x in m if pathlib.Path(x).exists()]
        if cand: f = cand[-1]
    if f.exists():
        shutil.copy(f, out / f'{n}.png'); return n, 'ok'
    (tmp / f'{n}.log').write_text(r.stdout + '\n---\n' + r.stderr, encoding='utf-8'); return n, 'FAILED (see C:/tmp/alone-chars/%s.log)' % n

with cf.ThreadPoolExecutor(3) as ex:
    for n, s in ex.map(run, jobs): print(n, s, flush=True)
print('done', len(jobs))
