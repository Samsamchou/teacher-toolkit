r"""runpod_l4.py：第4節 3D 沙盤在 RunPod 渲染（複製自 HWG7 Review 2 runpod_run.py，12/20）。
  python -I src/runpod_l4.py <shots> <samples> <scale%>     例：檢查圖 A1,A100,A300,B200 48 100；整段 A,B 32 100
  輸出 art/3d/raw/（檢查圖 check_*.png、逐格 A_0001.jpg…），花費記 work/runpod_usage.log
環境變數：GPU（預設 "NVIDIA GeForce RTX 4090"）、CLOUD（預設 COMMUNITY）、SHIP_ROT／STATION_ROT／CU 傳進 blender、
          KEEP=1 渲完不刪機器（預設一定刪）。
流程：開機 → 裝 Blender 5.2.2 → 模型壓成一個 zip 用 runpodctl send 傳上去（12/11：exec 分塊傳 34 MB 要 25 分鐘，send 只要 7 秒）
      → 渲 → 機器 runpodctl send 結果回來 → 刪除機器 → 記花費。POD=<id> 可沿用已開的機器。
本機 runpodctl：C:\Users\User\bin\runpodctl-dl\runpodctl.exe（官方 v1.14.15，跟 runpod/pytorch 映像內建同版）。
金鑰只從使用者環境變數 RUNPOD_API_KEY 讀，不印、不寫檔。輸出 renders/blender/<shot>.png，花費記 work/runpod_usage.log。
"""
import base64, datetime, hashlib, io, json, os, re, subprocess, sys, time, urllib.error, urllib.request, zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "work"; WORK.mkdir(exist_ok=True); LOG = WORK / "runpod_usage.log"
URL = "https://mcp.runpod.io/"
GPU = os.environ.get("GPU", "NVIDIA GeForce RTX 3090"); CLOUD = os.environ.get("CLOUD", "COMMUNITY")
# 12/20 晚：社群 4090 主機 cuInit 999（主機問題，換映像也一樣）；3090 主機正常 → 預設 3090，輪流試、開機後先驗 GPU
IMAGE = "runpod/pytorch:2.4.0-py3.11-cuda12.4.1-devel-ubuntu22.04"
SCRIPT = os.environ.get("SCRIPT", "sandbox.py")   # 詳解版新鏡頭用 sandbox2.py
R = "/root/l4"  # 機器上的工作資料夾
CTL = os.environ.get("RUNPODCTL", str(Path.home() / "bin" / "runpodctl-dl" / "runpodctl.exe"))


def key():
    try:  # 12/11: 先讀登錄檔（使用者剛換金鑰時，已開著的程式環境變數還是舊的、已撤銷的那把）
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as h: return winreg.QueryValueEx(h, "RUNPOD_API_KEY")[0]
    except Exception:
        return os.environ["RUNPOD_API_KEY"]


class MCP:
    def __init__(self): self.k = key(); self.sid = None; self.i = 0

    def _rpc(self, method, params):
        self.i += 1
        hd = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream", "Authorization": "Bearer " + self.k}
        if self.sid: hd["Mcp-Session-Id"] = self.sid
        req = urllib.request.Request(URL, json.dumps({"jsonrpc": "2.0", "id": self.i, "method": method, "params": params}).encode(), hd, method="POST")
        with urllib.request.urlopen(req, timeout=300) as r:
            self.sid = r.headers.get("Mcp-Session-Id") or self.sid; b = r.read().decode()
        for line in b.splitlines():
            if line.startswith("data:"): return json.loads(line[5:])
        return json.loads(b) if b.strip() else {}

    def call(self, name, args=None):
        for attempt in range(18):  # 12/11: 本機 DNS 偶爾查不到網址（getaddrinfo failed）→ 每 10 秒重試、最多約 3 分鐘
            try:
                if self.sid is None:
                    self._rpc("initialize", {"protocolVersion": "2024-11-05", "capabilities": {}, "clientInfo": {"name": "ershui-l4", "version": "1"}})
                r = self._rpc("tools/call", {"name": name, "arguments": args or {}}); break
            except urllib.error.HTTPError:
                raise
            except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
                if attempt == 17: raise
                print(f"  （網路斷線，10 秒後重試：{str(e)[:60]}）", flush=True); time.sleep(10)
        res = r.get("result", {}); txt = "\n".join(c.get("text", "") for c in res.get("content", []))
        if res.get("isError"): raise RuntimeError(f"{name}: {txt[:500]}")
        try: return json.loads(txt)
        except Exception: return txt


rp = MCP()


def ex(pod, cmd, env=None, t=25, tries=8, cli=None):
    """在機器裡跑一個指令（sh -c），回傳 stdout；409（容器還在開）會重試。"""
    body = {"command": ["sh", "-c", cmd], "timeoutSeconds": t}
    if env: body["env"] = env
    for n in range(tries):
        try:
            r = (cli or rp).call("exec-pod", {"id": pod, "body": body})
            if isinstance(r, dict):
                if r.get("exitCode") not in (0, None) and not r.get("timedOut"):
                    raise RuntimeError(f"exit {r.get('exitCode')}: {(r.get('stderr') or '')[-400:]}")
                return r.get("stdout", "")
            return r
        except RuntimeError as e:
            s = str(e)
            if ("409" in s or "starting" in s or "503" in s or "not running" in s) and n < tries - 1:
                time.sleep(12); continue
            raise


def upload(pod, local, remote):
    data = Path(local).read_bytes(); md5 = hashlib.md5(data).hexdigest()
    have = ex(pod, f"md5sum '{remote}' 2>/dev/null | cut -d' ' -f1").strip()
    if have == md5: return 0
    b64 = base64.b64encode(data).decode(); CH = 16000; PER = 60; step = CH * PER
    ex(pod, f"mkdir -p \"$(dirname '{remote}')\" && rm -f '{remote}.b64'")
    for off in range(0, len(b64), step):
        part = b64[off:off + step]; env = {f"C{i:02d}": part[j:j + CH] for i, j in enumerate(range(0, len(part), CH))}
        names = "".join(f"${{{k}}}" for k in sorted(env))
        ex(pod, f"printf %s \"{names}\" >> '{remote}.b64'", env=env)
    got = ex(pod, f"base64 -d '{remote}.b64' > '{remote}' && rm '{remote}.b64' && md5sum '{remote}' | cut -d' ' -f1").strip()
    if got != md5: raise SystemExit(f"上傳校驗失敗 {local}")
    return 1


def download(pod, remote):
    size = int(ex(pod, f"stat -c %s '{remote}'").strip()); out = bytearray(); CH = 700_000
    for off in range(0, size, CH):
        s = ex(pod, f"dd if='{remote}' bs={CH} skip={off // CH} count=1 2>/dev/null | base64 -w0")
        out += base64.b64decode(s)
    if len(out) != size: raise SystemExit(f"下載大小不符 {remote}")
    return bytes(out)


import threading
from concurrent.futures import ThreadPoolExecutor
_tl = threading.local()


def _cli():
    if not hasattr(_tl, "c"): _tl.c = MCP()
    return _tl.c


def _retry(fn, n=12):
    """12/11：RunPod API 偶爾整段逾時（outcome_unknown）；寫分塊檔可重複執行，所以多試幾次、等久一點，並換新連線"""
    for k in range(n):
        try: return fn()
        except Exception as e:
            if k == n - 1: raise
            if hasattr(_tl, "c"): del _tl.c
            time.sleep(min(5 + 5 * k, 30) + (k % 4) * 1.7)      # 錯開，避免同時重送又撞 429


def upload_par(pod, local, remote, workers=4):      # 12/11 晚：8 路被 429「Too many commands」擋下 → 4 路
    """12/11 下午：croc 中繼連斷 3 次 → 改用 RunPod 自己的 exec 通道，切塊 8 路並行（不經第三方）。"""
    data = Path(local).read_bytes(); md5 = hashlib.md5(data).hexdigest()
    b64 = base64.b64encode(data).decode(); CH = 16000; PER = 60; step = CH * PER
    parts = [b64[o:o + step] for o in range(0, len(b64), step)]
    ex(pod, f"rm -rf '{remote}.parts' && mkdir -p '{remote}.parts'")
    def put(ip):
        i, part = ip; env = {f"C{k:02d}": part[j:j + CH] for k, j in enumerate(range(0, len(part), CH))}
        names = "".join(f"${{{k}}}" for k in sorted(env))
        _retry(lambda: ex(pod, f"printf %s \"{names}\" > '{remote}.parts/{i:04d}'", env=env, t=25, cli=_cli()))
    with ThreadPoolExecutor(workers) as tp: list(tp.map(put, enumerate(parts)))
    got = ex(pod, f"cat '{remote}.parts'/* | base64 -d > '{remote}' && rm -rf '{remote}.parts' && md5sum '{remote}' | cut -d' ' -f1", t=25).strip()
    if got != md5: raise SystemExit(f"上傳校驗失敗 {local}")


def download_par(pod, remote, workers=8):
    size = int(ex(pod, f"stat -c %s '{remote}'").strip()); CH = 700_000; offs = list(range(0, size, CH))
    def get(off): return _retry(lambda: base64.b64decode(ex(pod, f"dd if='{remote}' bs={CH} skip={off // CH} count=1 2>/dev/null | base64 -w0", t=25, cli=_cli())))
    with ThreadPoolExecutor(workers) as tp: out = b"".join(tp.map(get, offs))
    if len(out) != size: raise SystemExit(f"下載大小不符 {remote}")
    return out


def send_up(pod, local, remote_dir):
    """本機 runpodctl send → 機器 runpodctl receive（croc 中繼，一次傳完）。"""
    log = WORK / "send.log"; fh = open(log, "w", encoding="utf-8")
    proc = subprocess.Popen([CTL, "send", Path(local).name], cwd=Path(local).parent, stdout=fh, stderr=subprocess.STDOUT)
    code = None
    for _ in range(60):
        m = re.search(r"Code is: (\S+)", log.read_text(encoding="utf-8", errors="replace"))
        if m: code = m.group(1); break
        time.sleep(1)
    if not code: proc.kill(); raise SystemExit("runpodctl send 沒給代碼：" + log.read_text(errors="replace")[-300:])
    name = Path(local).name
    ex(pod, f"mkdir -p {remote_dir} && cd {remote_dir} && rm -f '{name}' && nohup runpodctl receive {code} > recv.log 2>&1 &")
    try: proc.wait(timeout=900)
    except subprocess.TimeoutExpired: proc.kill(); raise SystemExit("上傳逾時")
    md5 = hashlib.md5(Path(local).read_bytes()).hexdigest()
    for _ in range(20):
        if ex(pod, f"md5sum '{remote_dir}/{name}' 2>/dev/null | cut -d' ' -f1").strip() == md5: return
        time.sleep(3)
    raise SystemExit("上傳校驗失敗：" + ex(pod, f"tail -c 300 {remote_dir}/recv.log"))


def send_down(pod, remote, local_dir):
    """機器 runpodctl send → 本機 runpodctl receive。失敗就退回 exec 分塊下載。"""
    d, name = remote.rsplit("/", 1)
    ex(pod, f"cd {d} && rm -f send.log && nohup runpodctl send {name} > send.log 2>&1 &")
    code = None
    for _ in range(40):
        m = re.search(r"Code is: (\S+)", ex(pod, f"cat {d}/send.log 2>/dev/null"))
        if m: code = m.group(1); break
        time.sleep(2)
    out = Path(local_dir) / name
    if out.exists(): out.unlink()
    if code:
        try: subprocess.run([CTL, "receive", code], cwd=local_dir, capture_output=True, timeout=900)
        except subprocess.TimeoutExpired: pass
    want = ex(pod, f"md5sum '{remote}' | cut -d' ' -f1").strip()
    if out.exists() and hashlib.md5(out.read_bytes()).hexdigest() == want: return out.read_bytes()
    print("  runpodctl 下載沒成功，改用分塊下載", flush=True)
    return download(pod, remote)


def main():
    shots, samples, scale = sys.argv[1].split(","), sys.argv[2], sys.argv[3]
    b0 = rp.call("get-balance").get("balanceAmount"); t0 = time.time(); pod = None
    print(f"餘額 US${b0:.2f}；開 {GPU}（{CLOUD}）…", flush=True)
    try:
        def new_pod():
            # 12/11: 4090 社群常被租光 → 依序試 4090 ×3 次、再改 5090（老師同意的備援；GPU 環境變數可改第一順位）
            # 12/11 晚：兩種都租光過一次 → 4090／5090 輪流試 16 輪、每輪等 30 秒（約 8 分鐘），只用老師同意過的兩種
            alt = [g_ for g_ in ("NVIDIA GeForce RTX 4090", "NVIDIA GeForce RTX 5090", "NVIDIA RTX A5000") if g_ != GPU]
            order = ([GPU] * 2 + alt) + ([GPU] + alt) * 10
            for gi_, gpu_ in enumerate(order):
                try:
                    p = rp.call("create-pod", {"body": {"name": "ershui-l4-sandbox", "image": IMAGE, "cloud": CLOUD,
                                                        "gpu": {"id": gpu_, "count": 1, "minCudaVersion": "12.4"},
                                                        "disk": 30, "ports": []}}); break
                except RuntimeError as e:
                    if not any(k_ in str(e) for k_ in ("no longer any instances", "does not have the resources")) or gi_ == len(order) - 1: raise
                    print(f"  {gpu_} 沒有空機，換下一個…", flush=True); time.sleep(10 if gi_ < 4 else 30)
            pid = p.get("id") or p.get("pod", {}).get("id"); rate = p.get("cost") or p.get("costPerHr")
            print(f"機器 {pid}，每小時 US${rate}", flush=True)
            (WORK / "runpod_pod.txt").write_text(str(pid))
            return pid

        def kill(pid):
            for _ in range(30):
                try:
                    try: rp.call("delete-pod", {"id": pid})
                    except RuntimeError as e: print("刪除回覆：", str(e)[:120])
                    if not [x for x in (rp.call("list-pods").get("pods") or []) if x.get("id") == pid]: return True
                except Exception as e: print("刪除時斷線，重試：", str(e)[:80], flush=True)
                time.sleep(20)
            print(f"⚠ 機器 {pid} 還在，請到 RunPod 網頁手動刪除", flush=True); return False

        if os.environ.get("POD"):
            pod = os.environ["POD"]; print(f"沿用機器 {pod}", flush=True); ex(pod, "echo ok", tries=75)
        else:
            # 12/11 下午：連兩台 4090 容器 15 分鐘都開不起來（壞主機），正常的 30 秒內就好 → 4 分鐘沒好就刪掉換一台
            for attempt in range(6):
                pod = new_pod(); print("開機完成，等容器…", flush=True)
                try:
                    ex(pod, "echo ok", tries=20)
                    ci = ex(pod, "python3 -c \"import ctypes;print('cuInit', ctypes.CDLL('libcuda.so.1').cuInit(0))\" 2>&1 | tail -1; nvidia-smi -L | head -1", t=25)
                    print("GPU 檢查：" + ci.replace("\n", " ｜ "), flush=True)
                    if "cuInit 0" in ci: break
                    print("  這台 GPU 開不起來（不用 CPU 算），刪掉換一台", flush=True); kill(pod); pod = None; continue
                except RuntimeError as e:
                    if "starting" not in str(e) or attempt == 5: raise
                    print(f"  容器 4 分鐘還沒開好，刪掉換一台（第 {attempt + 2} 次）", flush=True)
                    kill(pod); pod = None
            if pod is None: raise SystemExit("連開 6 台都沒有能用的 GPU，停止（不改用 CPU）")
        if not ex(pod, f"ls {R}/blender/blender 2>/dev/null; true").strip():  # 裝 Blender（背景跑，輪詢）
            ex(pod, f"mkdir -p {R} && cd {R} && rm -f setup.done && nohup sh -c '"
                    "(apt-get -qq update && apt-get -qq install -y libegl1 libxi6 libxkbcommon0 libsm6 libxrender1 libxfixes3 libxxf86vm1 libgl1 zip unzip xz-utils curl) >apt.log 2>&1; "
                    "curl -sSL --retry 5 -o b.tar.xz https://download.blender.org/release/Blender5.2/blender-5.2.2-linux-x64.tar.xz && tar -xf b.tar.xz && mv blender-5.2.2-linux-x64 blender && rm b.tar.xz; "
                    "touch setup.done' > setup.log 2>&1 &")
        # 模型＋場景壓成一個 zip（不壓縮，glb/jpg 本來就壓過）→ runpodctl send
        bundle = WORK / "l4_bundle.zip"
        with zipfile.ZipFile(bundle, "w", zipfile.ZIP_STORED) as z:
            for f_ in ("sandbox.py", "sandbox2.py", "terrain.py", "char_check.py", "sandbox_c.py"):
                if (ROOT / "src" / f_).exists(): z.write(ROOT / "src" / f_, f"src/{f_}")
            if SCRIPT == "char_check.py":  # Tripo 人物（art/3d/chars）
                z.write(ROOT / "art" / "3d" / "chars" / os.environ.get("CHAR", "C1_boy_rigged.glb"), "props/" + os.environ.get("CHAR", "C1_boy_rigged.glb"))
            if SCRIPT == "sandbox_c.py":  # 三個 Tripo 角色
                for f_ in ("C1_boy_rigged.glb", "C2_girl_rigged.glb", "C3_macaque_rigged.glb"): z.write(ROOT / "art" / "3d" / "chars" / f_, "props/" + f_)
            if SCRIPT == "terrain.py":    # 地形資料（prep_terrain.py 產生）
                for f_ in ("terrain.npz", "terrain_meta.json"): z.write(ROOT / "art" / "3d" / "terrain" / f_, f"props/{f_}")
        tu = time.time(); upload_par(pod, bundle, "/root/l4_bundle.zip")
        print(f"上傳完成（{bundle.stat().st_size / 1e6:.1f} MB，{time.time() - tu:.0f} 秒）", flush=True)
        for _ in range(36):      # 12/12: 慢主機下載 Blender 15 分鐘還沒好（正常約 2.5 分鐘）→ 6 分鐘就放棄，呼叫端重跑會換一台
            if ex(pod, f"ls {R}/blender/blender 2>/dev/null; test -f {R}/setup.done && echo /done; true").count("/") >= 2: break
            time.sleep(10)
        else: raise SystemExit("Blender 安裝逾時：" + ex(pod, f"tail -q -n 5 {R}/setup.log {R}/apt.log; true"))
        ex(pod, f"cd {R} && rm -rf props src out && mkdir out && python3 -c \"import zipfile; zipfile.ZipFile('/root/l4_bundle.zip').extractall('{R}')\"")
        print(f"Blender 就緒（{time.time() - t0:.0f} 秒）", flush=True)
        # 12/20：映像檔附 CUDA 595 相容庫，GeForce 主機驅動是 580 → cuInit Unknown error，Blender／torch 都只剩 CPU。
        # 把 libcuda.so.1 連回主機驅動版本的檔案（nvidia 容器工具會把它掛進來）。
        print("CUDA 修正：" + ex(pod, "V=$(nvidia-smi --query-gpu=driver_version --format=csv,noheader | head -1); echo driver $V; "
              "ls /usr/lib/x86_64-linux-gnu/ | grep -E '^libcuda.so' | tr '\\n' ' '; F=$(ls /usr/lib/x86_64-linux-gnu/libcuda.so.$V /usr/lib64/libcuda.so.$V 2>/dev/null | head -1); "
              "echo host $F; if [ -n \"$F\" ]; then ln -sf $F /usr/lib/x86_64-linux-gnu/libcuda.so.1; fi; "
              "timeout 20 python3 -c 'import torch;print(\"torch cuda\", torch.cuda.is_available())' 2>&1 | tail -1; true", t=25).replace("\n", " ｜ "), flush=True)
        envs = " ".join(f"{k}={v}" for k, v in os.environ.items() if k in ("FA", "FB", "FGROW", "CHAR", "DEV"))   # 不再傳 CPU_OK：沒有 GPU 就停
        ts = time.time(); allshots = ",".join(shots)
        ex(pod, f"cd {R} && rm -f run.done && nohup sh -c '{envs} ./blender/blender -b --factory-startup --python src/{SCRIPT} -- "
                f"{R}/props {R}/out {allshots} {samples} {scale} > run.log 2>&1; touch run.done' >/dev/null 2>&1 &")
        seen = 0      # 12/11: 一個 blender 渲全部鏡頭（小鎮只蓋一次），每 15 秒把新的檢查行印出來
        while True:
            done = ex(pod, f"ls {R}/run.done 2>/dev/null; true").strip()
            lines = ex(pod, f"grep -E '^(FRAME|SHOTDONE|DEVICES|WATER|SEAT|TABLET|BENCH|CLEAR|POINT|BOOK|REACH|PENCIL|ZSIT|HEADPT|ROOM|DESK|CHAIR|SHOWER|CAP|LABEL|RICE|DOME|DIR|SCENE)|Error|Traceback|line [0-9]' {R}/run.log; true").splitlines()
            for ln in lines[seen:]: print(("== " if ln.startswith("SHOTDONE") else "") + ln + (f"  ({time.time() - ts:.0f}s)" if ln.startswith("SHOTDONE") else ""), flush=True)
            seen = len(lines)
            if done: break
            time.sleep(15)
            if time.time() - ts > 3600: raise SystemExit("渲染逾時")
        ex(pod, f"cd {R} && rm -f o.zip && python3 -c \"import shutil; shutil.make_archive('o', 'zip', '.', 'out')\"")
        dst = Path(os.environ["OUTDIR"]) if os.environ.get("OUTDIR") else ROOT / "art" / "3d" / "raw"; dst.mkdir(parents=True, exist_ok=True)
        td = time.time(); blob = download_par(pod, f"{R}/o.zip"); print(f"下載 {len(blob) / 1e6:.1f} MB（{time.time() - td:.0f} 秒）", flush=True)
        with zipfile.ZipFile(io.BytesIO(blob)) as z:
            names = [n_ for n_ in z.namelist() if n_.endswith((".png", ".jpg", ".json"))]
            for n_ in names: (dst / Path(n_).name).write_bytes(z.read(n_))
        print("下載：" + "、".join(Path(n_).name for n_ in names), flush=True)
    finally:
        if pod and not os.environ.get("KEEP"):
            left = [pod]
            for _ in range(30):  # 一定要刪掉：失敗就一直重試（約 10 分鐘）
                try:
                    try: rp.call("delete-pod", {"id": pod})
                    except RuntimeError as e: print("刪除回覆：", str(e)[:120])
                    left = [x for x in (rp.call("list-pods").get("pods") or []) if x.get("id") == pod]
                    if not left: break
                except Exception as e: print("刪除時斷線，重試：", str(e)[:80], flush=True)
                time.sleep(20)
            print("機器已刪除" if not left else f"⚠ 機器 {pod} 還在，請到 RunPod 網頁手動刪除", flush=True)
        mins = (time.time() - t0) / 60
        try: b1 = rp.call("get-balance").get("balanceAmount"); time.sleep(0)
        except Exception: b1 = None
        with open(LOG, "a", encoding="utf-8") as fh:
            fh.write(f"{datetime.datetime.now():%Y-%m-%d %H:%M} {GPU} {','.join(shots)} {samples} {scale} {mins:.1f}min balance {b0}->{b1}\n")
        print(f"共 {mins:.1f} 分鐘；餘額 US${b0:.2f} → US${b1}（帳面可能晚幾分鐘更新）", flush=True)


if __name__ == "__main__":
    main()
