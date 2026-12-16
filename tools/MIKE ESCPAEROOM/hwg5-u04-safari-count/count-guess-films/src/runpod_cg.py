r"""Count-guess films: render cg_scene.py on RunPod (Blender never runs on this PC; Colab retired 12/11).
  python count-guess-films/src/runpod_cg.py <job> [<job> ...]
    job = <film>:sheet:<frames>:<samples>:<scale>      e.g. zebras:sheet:0,144,300,480:24:50
        | <film>:range:<start>:<end>:<samples>:<scale>  e.g. zebras:range:0:286:24:50   (every 2nd frame)
  env: POD=<id> reuse a running pod; KEEP=1 do not delete it afterwards (default: always deleted); GPU as runpod_run.py.
Reuses the HWG7 Review 2 RunPod helpers (exec channel upload / download, pod create / delete, balance log).
Output: count-guess-films/renders/<film>/<tag>/f####.png (+ timing.json, <tag>.log). Cost lines: count-guess-films/runpod_usage.log.
The API key is read from the user environment (RUNPOD_API_KEY) by the helper module; never printed or written."""
import datetime, io, os, sys, time, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent; CG = HERE.parent; SC = CG.parent
HW = SC.parents[1] / "2026 AI VIDEOS SENSE BAR" / "HWG7 Review 2 Daily talk" / "scripts"
sys.path.insert(0, str(HW))
import runpod_run as RP                                           # noqa: E402  (helpers only; its main() is not called)

ENGINE = SC.parents[1] / "2026 Thanksgiving" / "classroom-tabletop" / "src" / "engine.py"
MODELS = {"zebras": ["kenya_zebra_walk"], "horses": ["australia_przewalski_walk", "japan_whitehorse_walk"], "tigers": ["india_tiger_walk"], "koalas": ["australia_koala_walk"],
          "lions": ["japan_lion_walk2"], "monkeys": ["kenya_baboon_walk"], "elephants": ["singapore_elephant_walk"]}
LOG = CG / "runpod_usage.log"; R = RP.R


def ex(pod, cmd, **kw):
    """RP.ex that waits out RunPod's per-minute rate limit (12/16: 5 parallel pods got 429 and stopped watching)"""
    for k in range(20):
        try: return RP.ex(pod, cmd, **kw)
        except (RuntimeError, SystemExit) as e:
            if "429" not in str(e) and "rate limit" not in str(e): raise
            time.sleep(20 + 5 * k)
    raise RuntimeError("rate limited 20 times")


def blender_cmd(job):
    p = job.split(":"); film, mode = p[0], p[1]
    if mode == "sheet":
        tag = "sheet_s%s_%s" % (p[3], p[4]); tail = "sheet out/%s/%s %s CYCLES %s %s" % (film, tag, p[2], p[3], p[4])
    else:
        tag = "r%s_%s_s%s_%s" % (p[2], p[3], p[4], p[5]); tail = "range out/%s/%s %s %s 2 CYCLES %s %s" % (film, tag, p[2], p[3], p[4], p[5])
    return film, tag, ("./blender/blender -b --factory-startup --python src/cg_scene.py -- %s/props %s/fonts %s %s > out/%s_%s.log 2>&1"
                       % (R, R, film, tail, film, tag))


def main():
    jobs = sys.argv[1:]; films = sorted({j.split(":")[0] for j in jobs})
    b0 = RP.rp.call("get-balance").get("balanceAmount"); t0 = time.time(); pod = os.environ.get("POD"); ok = False; started = False
    print("balance US$%.2f; GPU %s" % (b0, RP.GPU), flush=True)
    try:
        if pod:
            RP.ex(pod, "echo ok", tries=75); print("reusing pod", pod, flush=True)
        else:
            for attempt in range(3):
                for gi, gpu in enumerate([RP.GPU] * 2 + ["NVIDIA GeForce RTX 5090"] * 2 + [RP.GPU, "NVIDIA GeForce RTX 5090"] * 10):
                    try:
                        p = RP.rp.call("create-pod", {"body": {"name": "count-guess-blender", "image": RP.IMAGE, "cloud": RP.CLOUD,
                                                               "gpu": {"id": gpu, "count": 1, "minCudaVersion": "12.8"}, "disk": 30, "ports": []}})
                        break
                    except RuntimeError as e:
                        if "no longer any instances" not in str(e): raise
                        print("  %s: no free machine, next ..." % gpu, flush=True); time.sleep(10 if gi < 4 else 30)
                pod = p.get("id") or p.get("pod", {}).get("id"); print("pod %s, US$%s per hour" % (pod, p.get("costPerHr") or p.get("cost")), flush=True)
                (CG / "runpod_pod.txt").write_text(str(pod))
                try:
                    RP.ex(pod, "echo ok", tries=20); break
                except RuntimeError as e:
                    if "starting" not in str(e) or attempt == 2: raise
                    print("  container not up after 4 min: delete and try another machine", flush=True)
                    RP.rp.call("delete-pod", {"id": pod}); pod = None
        if not RP.ex(pod, "ls %s/blender/blender 2>/dev/null; true" % R).strip():
            RP.ex(pod, "mkdir -p %s && cd %s && rm -f setup.done && nohup sh -c '"
                       "(apt-get -qq update && apt-get -qq install -y libegl1 libxi6 libxkbcommon0 libsm6 libxrender1 libxfixes3 libxxf86vm1 libgl1 zip unzip xz-utils curl) >apt.log 2>&1; "
                       "curl -sSL --retry 5 -o b.tar.xz https://download.blender.org/release/Blender5.2/blender-5.2.2-linux-x64.tar.xz && tar -xf b.tar.xz && mv blender-5.2.2-linux-x64 blender && rm b.tar.xz; "
                       "touch setup.done' > setup.log 2>&1 &" % (R, R))
        bundle = CG / "work" / ("cg_bundle_%s.zip" % "_".join(films))   # one per run: parallel runs; bundle.parent.mkdir(exist_ok=True)
        with zipfile.ZipFile(bundle, "w", zipfile.ZIP_STORED) as z:
            for f in films:
                for m in MODELS[f]: z.write(SC / "tabletop" / "models" / (m + ".glb"), "props/%s.glb" % m)
            z.write(ENGINE, "src/engine.py")
            for n in ("animals.py", "animal_path.py"): z.write(SC / "tabletop" / "src" / n, "src/" + n)
            for n in ("run_gait.py", "cg_scene.py"): z.write(HERE / n, "src/" + n)
        tu = time.time(); RP.upload_par(pod, bundle, "/root/cg_bundle.zip")
        print("uploaded %.1f MB (%.0f s)" % (bundle.stat().st_size / 1e6, time.time() - tu), flush=True)
        for _ in range(60):
            if RP.ex(pod, "ls %s/blender/blender 2>/dev/null; test -f %s/setup.done && echo /done; true" % (R, R)).count("/") >= 2: break
            time.sleep(10)
        else: raise SystemExit("Blender install timed out")
        RP.ex(pod, "cd %s && rm -rf props src fonts out && mkdir -p out fonts && python3 -c \"import zipfile; zipfile.ZipFile('/root/cg_bundle.zip').extractall('%s')\"" % (R, R))
        cmds = [blender_cmd(j) for j in jobs]
        for f, tag, _ in cmds: RP.ex(pod, "mkdir -p %s/out/%s/%s" % (R, f, tag))
        print("Blender ready (%.0f s)" % (time.time() - t0), flush=True)
        started = True                             # from here on, frames may exist on the pod
        ts = time.time(); chain = " ; ".join(c for _, _, c in cmds)
        RP.ex(pod, "cd %s && rm -f run.done && nohup sh -c '%s ; touch run.done' >/dev/null 2>&1 &" % (R, chain.replace("'", "'\\''")))
        seen = 0
        while True:
            done = ex(pod, "ls %s/run.done 2>/dev/null; true" % R).strip()
            lines = ex(pod, "cd %s/out && grep -hE '^(FRAME|DESK (HERD|VIS|CLEAN)|CONTACT)|Error|Traceback|line [0-9]' $(ls -tr *.log) 2>/dev/null; true" % R).splitlines()   # oldest first (12/16: alphabetical put elephants first)
            for ln in lines[seen:]: print(ln + ("  (%.0fs)" % (time.time() - ts) if ln.startswith("FRAME") else ""), flush=True)
            seen = len(lines)
            if done: break
            time.sleep(40)
            if time.time() - ts > 4 * 3600: raise SystemExit("render timed out")
        ex(pod, "cd %s && rm -f o.zip && python3 -c \"import shutil; shutil.make_archive('o', 'zip', '.', 'out')\"" % R)
        for k in range(6):                         # 12/16: a network drop during the download lost 3 films (pod deleted) -> retry
            try:
                td = time.time(); blob = RP.download_par(pod, "%s/o.zip" % R); break
            except (SystemExit, Exception) as e:
                print("  download failed (%s), retry %d in 30 s" % (str(e)[:80], k + 1), flush=True); time.sleep(30)
        else: raise RuntimeError("download failed 6 times")
        print("downloaded %.1f MB (%.0f s)" % (len(blob) / 1e6, time.time() - td), flush=True)
        dst = CG / "renders"
        with zipfile.ZipFile(io.BytesIO(blob)) as z:
            for n in z.namelist():
                if n.endswith("/"): continue
                q = dst / Path(n).relative_to("out"); q.parent.mkdir(parents=True, exist_ok=True); q.write_bytes(z.read(n))
        for f, tag, _ in cmds: print("%s/%s: %d frames" % (f, tag, len(list((dst / f / tag).glob("f*.png")))), flush=True)
        ok = True
    finally:
        if pod and started and not ok:             # never delete a pod whose renders did not reach this PC
            print("WARNING: renders not downloaded - pod %s KEPT (rerun with POD=%s, then delete)" % (pod, pod), flush=True)
        elif pod and not os.environ.get("KEEP"):
            left = [pod]
            for _ in range(30):
                try:
                    try: RP.rp.call("delete-pod", {"id": pod})
                    except RuntimeError as e: print("delete:", str(e)[:120])
                    left = [x for x in (RP.rp.call("list-pods").get("pods") or []) if x.get("id") == pod]
                    if not left: break
                except Exception as e: print("delete retry:", str(e)[:80], flush=True)
                time.sleep(20)
            print("pod deleted" if not left else "WARNING pod %s still exists: delete it on the RunPod website" % pod, flush=True)
        elif pod: print("pod %s kept running (KEEP=1)" % pod, flush=True)
        mins = (time.time() - t0) / 60
        try: b1 = RP.rp.call("get-balance").get("balanceAmount")
        except Exception: b1 = None
        with open(LOG, "a", encoding="utf-8") as fh:
            fh.write("%s %s %s %.1fmin balance %s->%s\n" % (datetime.datetime.now().strftime("%Y-%m-%d %H:%M"), RP.GPU, " ".join(jobs), mins, b0, b1))
        print("%.1f min; balance US$%.2f -> US$%s (the account may update a few minutes later)" % (mins, b0, b1), flush=True)


if __name__ == "__main__":
    main()
