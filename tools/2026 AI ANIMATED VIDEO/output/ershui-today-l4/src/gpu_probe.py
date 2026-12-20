"""RunPod GPU 檢查：開一台機器 → 看 CUDA 能不能用（含拿掉 cuda-compat 的試法）→ 一定刪機器。
用法：python -I src/gpu_probe.py "<image>" [minCuda] [GPU] [CLOUD]
"""
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import runpod_l4 as L  # noqa: E402

image = sys.argv[1]
minc = sys.argv[2] if len(sys.argv) > 2 else "12.4"
gpu = sys.argv[3] if len(sys.argv) > 3 else "NVIDIA GeForce RTX 4090"
cloud = sys.argv[4] if len(sys.argv) > 4 else "COMMUNITY"
rp = L.rp
b0 = rp.call("get-balance").get("balanceAmount"); pid = None; t0 = time.time()
print(f"餘額 US${b0:.3f}；{gpu} {cloud} {image} minCuda {minc}", flush=True)
PROBE = (
    "ls -l /dev/nvidia* 2>&1 | tr '\\n' ' '; echo; cat /proc/driver/nvidia/version 2>&1 | head -1; nvidia-smi -q | grep -iE 'MIG|Persistence|Compute Mode' ; nvidia-smi -L; nvidia-smi --query-gpu=driver_version --format=csv,noheader; "
    "echo LD=$LD_LIBRARY_PATH; ls -d /usr/local/cuda*/compat 2>/dev/null; cat /etc/ld.so.conf.d/*cuda* 2>/dev/null | tr '\\n' ' '; echo; "
    "ldconfig -p | grep 'libcuda.so.1' ; "
    "python3 -c \"import ctypes;l=ctypes.CDLL('libcuda.so.1');print('cuInit', l.cuInit(0))\" 2>&1 | tail -1; "
    "env -u LD_LIBRARY_PATH python3 -c \"import ctypes,glob;c=[p for p in glob.glob('/usr/lib/x86_64-linux-gnu/libcuda.so.5*')+glob.glob('/usr/lib64/libcuda.so.5*')];print('host libs',c);"
    "l=ctypes.CDLL(sorted(c)[0]) if c else None;print('cuInit host', l.cuInit(0) if l else 'none')\" 2>&1 | tail -2; true")
import json, os
START = {}
if os.environ.get("START"):   # 開機指令直接測 cuInit（不經 exec-pod），結果寫進 /root/gpu_start.txt
    START = {"args": json.dumps({"entrypoint": ["bash", "-c"], "cmd": [
        "python3 -c \"import ctypes;l=ctypes.CDLL('libcuda.so.1');print('START cuInit', l.cuInit(0))\" > /root/gpu_start.txt 2>&1; "
        "cat /proc/self/cgroup >> /root/gpu_start.txt; sleep infinity"]})}
    PROBE = "cat /root/gpu_start.txt; echo ---; cat /proc/self/cgroup; " + PROBE
try:
    for i in range(12):
        try:
            p = rp.call("create-pod", {"body": {"name": "ershui-gpu-probe", "image": image, "cloud": cloud,
                                                "gpu": {"id": gpu, "count": 1, "minCudaVersion": minc}, "disk": 20, "ports": [], **START}}); break
        except RuntimeError as e:
            if not any(k in str(e) for k in ("no longer any instances", "does not have the resources")) or i == 11: raise
            print("  沒有空機，等 20 秒…", flush=True); time.sleep(20)
    pid = p.get("id") or p.get("pod", {}).get("id"); print("機器", pid, "每小時", p.get("costPerHr") or p.get("cost"), flush=True)
    L.ex(pid, "echo ok", tries=25)
    print(L.ex(pid, PROBE, t=25), flush=True)
finally:
    if pid:
        for _ in range(20):
            try:
                rp.call("delete-pod", {"id": pid})
            except Exception as e: print("刪除回覆", str(e)[:100])
            if not [x for x in (rp.call("list-pods").get("pods") or []) if x.get("id") == pid]: print("機器已刪除"); break
            time.sleep(15)
    b1 = rp.call("get-balance").get("balanceAmount")
    print(f"用時 {(time.time() - t0) / 60:.1f} 分，餘額 {b0:.3f} → {b1:.3f}")
    with open(L.LOG, "a", encoding="utf-8") as fh:
        fh.write(f"{time.strftime('%Y-%m-%d %H:%M')} PROBE {gpu} {image} {(time.time() - t0) / 60:.1f}min balance {b0}->{b1}\n")
