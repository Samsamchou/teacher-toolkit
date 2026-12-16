r"""Finish a kept count-guess pod: wait until Blender is done, download out/, check frame counts, then delete the pod.
  python count-guess-films/src/runpod_fetch.py <film>=<pod> [...]      (12/16: 5 parallel pods hit the 429 rate limit)"""
import io, sys, time, zipfile
from pathlib import Path
HERE = Path(__file__).resolve().parent; CG = HERE.parent
sys.path.insert(0, str(HERE.parents[3] / "2026 AI VIDEOS SENSE BAR" / "HWG7 Review 2 Daily talk" / "scripts"))
import runpod_run as RP                                           # noqa: E402
NEED = {"r0_286_s16_50": 144, "r286_504_s32_100": 110}


def ex(pod, cmd):
    for k in range(20):
        try: return RP.ex(pod, cmd, tries=5)
        except (RuntimeError, SystemExit) as e:
            if "429" not in str(e) and "rate limit" not in str(e): raise
            time.sleep(20 + 5 * k)
    raise RuntimeError("rate limited 20 times")


for arg in sys.argv[1:]:
    film, pod = arg.split("=")
    while True:
        s = ex(pod, "pgrep -x blender | wc -l; ls %s/out/%s/r286_504_s32_100 | grep -c png" % (RP.R, film)).split()
        print(film, "blender procs", s[0], "frames r286", s[1], flush=True)
        if s[0] == "0": break
        time.sleep(60)
    ex(pod, "cd %s && rm -f o.zip && python3 -c \"import shutil; shutil.make_archive('o', 'zip', '.', 'out')\"" % RP.R)
    for k in range(6):
        try: blob = RP.download_par(pod, "%s/o.zip" % RP.R); break
        except (SystemExit, Exception) as e: print("  download failed (%s), retry" % str(e)[:80], flush=True); time.sleep(30)
    else: print("DOWNLOAD FAILED - pod %s kept" % pod); continue
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        for n in z.namelist():
            if n.endswith("/"): continue
            q = CG / "renders" / Path(n).relative_to("out"); q.parent.mkdir(parents=True, exist_ok=True); q.write_bytes(z.read(n))
    cnt = {t: len(list((CG / "renders" / film / t).glob("f*.png"))) for t in NEED}
    print(film, "downloaded %.0f MB" % (len(blob) / 1e6), cnt, flush=True)
    if any(cnt[t] < n for t, n in NEED.items()): print("FRAMES MISSING - pod %s kept" % pod); continue
    for _ in range(30):
        try:
            try: RP.rp.call("delete-pod", {"id": pod})
            except RuntimeError as e: print("delete:", str(e)[:100])
            if not [x for x in (RP.rp.call("list-pods").get("pods") or []) if x.get("id") == pod]: print(film, "pod deleted", flush=True); break
        except Exception as e: print("delete retry:", str(e)[:80])
        time.sleep(20)
print("pods left:", [x.get("id") for x in (RP.rp.call("list-pods").get("pods") or [])])
print("balance US$", RP.rp.call("get-balance").get("balanceAmount"))
