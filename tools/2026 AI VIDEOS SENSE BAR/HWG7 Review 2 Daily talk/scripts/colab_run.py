"""colab_run.py：HWG7 Review 2 的 Blender 靜幀一鍵在 Colab G4 渲染（本機不開 Blender）。
  python scripts/colab_run.py <shots> <samples> <scale%>     例：python scripts/colab_run.py check 64 50
     shots 用逗號：check / s10a / s10b / s17a / s17b（每個 shot 各跑一次 blender）
  python scripts/colab_run.py stop                             → 關掉 Colab（做完一定要關）
環境變數會傳進 blender：SHIP_ROT、STATION_ROT、CU
輸出：renders/blender/<shot>.png；每批前後記 colab 用量到 work/colab_usage.log。
沿用二水問路 colab_3d.py：colab exec 的檔案只能 ASCII、要相對路徑。
"""
import datetime, hashlib, json, os, subprocess, sys, time, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SESSION = "hwg7r2"
PLANET = ROOT.parents[1] / "2026 REA Games" / "3D planet"
M = PLANET / "godot-ershui-planet" / "assets" / "models"; MF = PLANET / "godot-ershui-freetime" / "assets" / "models"
PROPS = [M / f"{b}.glb" for b in ("bld_station", "station_inn", "bld_bookstore", "tree", "street_lamp")]
PROPS += [MF / "ken_openhand.glb"] + [MF / f"ken_rigged_animated_hero_character_3d_model_{k}" for k in ("basecolor.jpg", "normal.jpg", "rm.png")]
PROPS += [MF / "shuiling_softhand.glb"]
PROPS += [MF / "zunbo_openhand.glb"] + [MF / f"zunbo_rigged_zunbo_rigged_{k}.jpg" for k in ("basecolor", "normal", "rm")]
PROPS += [ROOT / "models" / f"{n}.glb" for n in ("jay_rigged", "nina_rigged", "zibo_rigged", "spaceship")]
PROPS += [ROOT.parent / "films" / "poe-the-goat" / "fonts" / "ComicRelief-Bold.ttf"]   # 12/11: book cover / poster text (teacher: Comic Relief)
WORK = ROOT / "work"; WORK.mkdir(exist_ok=True)
STATE = WORK / "colab_state.json"; LOG = WORK / "colab_usage.log"
ENV = dict(os.environ, MSYS_NO_PATHCONV="1", PYTHONIOENCODING="utf-8")


def colab(*args, timeout=None):
    try:
        r = subprocess.run(["colab", *args], capture_output=True, text=True, encoding="utf-8", errors="replace", env=ENV, cwd=ROOT, timeout=timeout)
    except subprocess.TimeoutExpired:      # 12/10: colab exec sometimes hangs on a flaky connection -> caller retries
        return 1, "TIMEOUT"
    return r.returncode, r.stdout + r.stderr


def balance():
    _, out = colab("usage")
    for line in out.splitlines():
        if "balance" in line.lower():
            try: return float(line.split(":")[1].split()[0])
            except Exception: pass
    return None


def write_ascii(path, text):
    text.encode("ascii"); path.write_text(text, encoding="ascii")


def ensure_session(state):
    write_ascii(WORK / "_ping.py", "import os\nt='/content/.token'\nif not os.path.exists(t): open(t,'w').write(str(os.getpid()))\n"
                "print('TOKEN', open(t).read(), os.path.exists('/content/blender/blender'))\n")
    for _ in range(4):                      # existing machine: retry the ping before ever opening a new one
        code, out = colab("exec", "-s", SESSION, "-f", "work/_ping.py", timeout=60)
        if "TOKEN" in out or "No active" in out or "not found" in out.lower(): break
    tries = 0
    while "TOKEN" not in out and tries < int(os.environ.get("TRIES", "5")):
        tries += 1
        print(f"開新的 Colab {os.environ.get('GPU', 'G4')}（第 {tries} 次）…", flush=True)
        print(colab("new", "-s", SESSION, "--gpu", os.environ.get("GPU", "G4"), timeout=900)[1][-200:], flush=True)
        for _ in range(4):
            code, out = colab("exec", "-s", SESSION, "-f", "work/_ping.py", timeout=300)
            if "TOKEN" in out: break
            time.sleep(20)
        if "TOKEN" not in out: time.sleep(45)
    if "TOKEN" not in out: raise SystemExit("Colab 開不起來：" + out[-300:])
    tok = [l for l in out.splitlines() if l.startswith("TOKEN")][0].split()
    if tok[2] != "True":
        write_ascii(WORK / "_setup.py", "\n".join([
            "import subprocess, os, time", "t0 = time.time()",
            "def sh(c): r = subprocess.run(c, shell=True, capture_output=True, text=True); return (r.stdout + r.stderr)[-400:]",
            "for d in ('/content/props', '/content/src', '/content/out'): os.makedirs(d, exist_ok=True)",
            "if not os.path.exists('/content/blender/blender'):",
            "    sh('apt-get -qq install -y libegl1 libxi6 libxkbcommon0 libsm6 libxrender1 libxfixes3 libxxf86vm1 >/dev/null 2>&1')",
            "    sh('cd /content && curl -sSL --retry 5 -o b.tar.xz https://download.blender.org/release/Blender5.2/blender-5.2.2-linux-x64.tar.xz && tar -xf b.tar.xz && mv blender-5.2.2-linux-x64 blender && rm b.tar.xz')",
            "print('blender', os.path.exists('/content/blender/blender'), 'setup %.0fs' % (time.time() - t0))", ""]))
        print(colab("exec", "-s", SESSION, "-f", "work/_setup.py", "--timeout", "900", timeout=1000)[1].strip().splitlines()[-1], flush=True)
    if state.get("token") != tok[1]:
        state.clear(); state["token"] = tok[1]
    return state


def sync(state, files):
    up = state.setdefault("uploaded", {}); n = 0
    for local, remote in files:
        h = hashlib.md5(Path(local).read_bytes()).hexdigest()
        if up.get(remote) == h: continue
        code, out = colab("upload", "-s", SESSION, str(local), remote, timeout=900)
        if "Uploaded" not in out: raise SystemExit(f"上傳失敗 {local}: {out[-300:]}")
        up[remote] = h; n += 1
    print(f"上傳 {n} 個檔案", flush=True)


def main():
    if sys.argv[1] == "stop":
        print(colab("stop", "-s", SESSION, timeout=300)[1][-200:]); return
    shots, samples, scale = sys.argv[1].split(","), sys.argv[2], sys.argv[3]
    b0 = balance(); t0 = time.time()
    state = json.loads(STATE.read_text()) if STATE.exists() else {}
    state = ensure_session(state)
    files = [(p, f"/content/props/{p.name}") for p in PROPS] + [(ROOT / "scripts" / "scene.py", "/content/src/scene.py")]
    sync(state, files); STATE.write_text(json.dumps(state, indent=1))
    env = " ".join(f"{k}={v}" for k, v in os.environ.items() if k in ("SHIP_ROT", "STATION_ROT", "CU"))
    lines = ["import subprocess, os, time", "os.system('rm -rf /content/out; mkdir -p /content/out')"]
    for shot in shots:
        lines += ["t = time.time()",
                  f"r = subprocess.run('{env} /content/blender/blender -b --factory-startup --python /content/src/scene.py -- /content/props /content/out {shot} {samples} {scale}', shell=True, capture_output=True, text=True)",
                  "ls = [l for l in (r.stdout + r.stderr).splitlines() if l.startswith(('FRAME', 'BUILDING', 'SHIP', 'SEAT', 'TABLET', 'BENCH')) or 'Error' in l or 'Traceback' in l or 'line ' in l]",
                  f"print('== {shot} %.0fs' % (time.time() - t)); print(chr(10).join(ls)[-2500:], flush=True)"]
    lines.append("os.system('cd /content && rm -f o.zip && zip -q -r o.zip out')")
    NL = chr(10)
    write_ascii(WORK / "_job.py", NL.join(lines) + NL)
    code, out = colab("exec", "-s", SESSION, "-f", "work/_job.py", "--timeout", "1500", timeout=1600)
    print(NL.join(l for l in out.splitlines() if not l.startswith("[colab]"))[-5000:], flush=True)
    dst = ROOT / "renders" / "blender"; dst.mkdir(parents=True, exist_ok=True)
    colab("download", "-s", SESSION, "/content/o.zip", str(WORK / "o.zip"), timeout=1800)
    with zipfile.ZipFile(WORK / "o.zip") as z:
        for n in z.namelist():
            if n.endswith(".png"): (dst / Path(n).name).write_bytes(z.read(n))
    (WORK / "o.zip").unlink()
    b1 = balance(); used = (b0 - b1) if (b0 is not None and b1 is not None) else 0.0
    with open(LOG, "a", encoding="utf-8") as fh:
        fh.write(f"{datetime.datetime.now():%Y-%m-%d %H:%M} {used:.2f} {','.join(shots)} {samples} {scale} ({time.time() - t0:.0f}s) balance {b1}" + NL)
    print(f"完成；這批約 {used:.2f} 單位（帳面可能晚幾分鐘更新），餘額 {b1}", flush=True)


if __name__ == "__main__":
    main()
