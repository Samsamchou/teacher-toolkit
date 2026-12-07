"""Generate hand photos with Codex CLI (built-in image generation).

usage: python gen.py <job_name> <prompt_file> [ref.png ...]
- runs in C:/Users/User/hand-shadow-work/gen/<job_name>/ (Codex cannot write to G:)
- prompt goes through stdin (pitfall 11.1), timeout 7 min (pitfall 11.3)
- copies the result to ../assets/gen/<job_name>.png
"""
import os, re, sys, shutil, subprocess, time, glob, pathlib

WORK = pathlib.Path("C:/Users/User/hand-shadow-work/gen")
HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent / "assets" / "gen"
GEN_IMAGES = pathlib.Path.home() / ".codex" / "generated_images"


def run(job, prompt_file, refs):
    d = WORK / job
    if d.exists():
        shutil.rmtree(d)
    d.mkdir(parents=True)
    local_refs = []
    for r in refs:
        dst = d / ("ref_" + pathlib.Path(r).name)
        shutil.copy(r, dst)
        local_refs.append(str(dst))
    target = f"{job}.png"
    prompt = pathlib.Path(prompt_file).read_text(encoding="utf-8").strip()
    prompt += (f"\n\nUse your built-in image generation tool. Save the PNG as {target} "
               "in the current directory. Reply with the saved file path only.")
    (d / "prompt.txt").write_text(prompt, encoding="utf-8")
    cmd = ["codex", "exec", "--skip-git-repo-check", "-s", "workspace-write"]
    for r in local_refs:
        cmd += ["-i", r]
    cmd += ["-"]
    t0 = time.time()
    before = set(glob.glob(str(GEN_IMAGES / "**" / "*.png"), recursive=True))
    with open(d / "prompt.txt", "rb") as fin, open(d / "log.txt", "wb") as flog:
        p = subprocess.Popen(" ".join(f'"{c}"' if " " in c else c for c in cmd), cwd=d, stdin=fin,
                             stdout=flog, stderr=subprocess.STDOUT, shell=True)
        while p.poll() is None:
            if time.time() - t0 > 420:
                p.kill()
                print(f"[{job}] TIMEOUT")
                return None
            time.sleep(5)
    res = d / target
    if not res.exists():
        log = (d / "log.txt").read_text(encoding="utf-8", errors="replace")
        cands = [m for m in re.findall(r"([A-Za-z]:[\\/][^\s\"'()\]\[]+?\.png)", log) if os.path.exists(m)]
        new = sorted(set(glob.glob(str(GEN_IMAGES / "**" / "*.png"), recursive=True)) - before,
                     key=os.path.getmtime)
        src = cands[-1] if cands else (new[-1] if new else None)
        if not src:
            print(f"[{job}] NO IMAGE; see {d/'log.txt'}")
            return None
        shutil.copy(src, res)
    OUT.mkdir(parents=True, exist_ok=True)
    shutil.copy(res, OUT / target)
    print(f"[{job}] OK {time.time()-t0:.0f}s -> {OUT/target}")
    return OUT / target


if __name__ == "__main__":
    run(sys.argv[1], sys.argv[2], sys.argv[3:])
