"""Muse4AI 本機 API（Meta Muse）：上傳參考圖 → 排影片工作 → 等完成 → 下載 MP4。
用法：python scripts/muse.py <shot> <prompt.txt> <ref1.png> [ref2.png ...]
金鑰只從使用者環境變數 MUSE4AI_KEY 讀，不印出、不寫檔。輸出：muse/<shot>/muse_raw.mp4＋job.json
"""
import json, os, pathlib, sys, time, urllib.request, urllib.error, winreg

BASE = os.environ.get("MUSE4AI_URL", "http://127.0.0.1:47821")
ROOT = pathlib.Path(__file__).resolve().parents[1]


def key():
    k = os.environ.get("MUSE4AI_KEY")
    if not k:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as h:
            k = winreg.QueryValueEx(h, "MUSE4AI_KEY")[0]
    return k


def call(method, path, body=None, ctype="application/json", headers=None, raw=False, timeout=90):
    h = {"Authorization": "Bearer " + key()}
    if headers: h.update(headers)
    data = None
    if body is not None:
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        h["Content-Type"] = ctype
    req = urllib.request.Request(BASE + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            b = r.read()
            return b if raw else json.loads(b or b"{}")
    except urllib.error.HTTPError as e:
        raise SystemExit(f"HTTP {e.code} {path}: {e.read().decode('utf-8', 'replace')[:600]}")


def upload(p):
    p = pathlib.Path(p); ct = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}[p.suffix.lower()]
    r = call("POST", "/v1/references", p.read_bytes(), ct, {"X-File-Name": urllib.parse.quote(p.name)})
    print("ref", p.name, r.get("reference_id"), r.get("width"), r.get("height"), flush=True); return r["reference_id"]


def main():
    shot, prompt_file, refs = sys.argv[1], pathlib.Path(sys.argv[2]), sys.argv[3:]
    out = ROOT / "muse" / shot; out.mkdir(parents=True, exist_ok=True)
    prompt = prompt_file.read_text(encoding="utf-8").strip()
    ids = [upload(r) for r in refs]
    body = {"kind": "video", "prompt": prompt, "mode": "reference", "site": "muse"}
    body["reference_ids"] = ids          # 12/11: reference_id goes through the UI path and Muse returns a still image; reference_ids = video from image
    r = call("POST", "/v1/jobs", body)
    job = (r.get("jobs") or [r])[0]; jid = job["id"]; print("job", jid, flush=True)
    t0 = time.time()
    while True:
        j = call("GET", f"/v1/jobs/{jid}?wait=45", timeout=70)
        st = j.get("status"); print(f"{time.time() - t0:5.0f}s {st}", flush=True)
        if st in ("succeeded", "failed", "cancelled", "needs_review"): break
    (out / "job.json").write_text(json.dumps(j, ensure_ascii=False, indent=1), encoding="utf-8")
    vids = [o for o in j.get("outputs", []) if o.get("kind") == "video"] or j.get("outputs", [])
    for n, o in enumerate(vids):
        aid = o.get("asset_id") or o.get("id")
        b = call("GET", f"/v1/assets/{aid}/content", raw=True, timeout=300)
        f = out / ("muse_raw.mp4" if n == 0 else f"muse_raw_{n}.mp4"); f.write_bytes(b); print("saved", f.name, len(b), o.get("width"), o.get("height"), o.get("duration_ms"), "conv", o.get("conversation_id"), flush=True)
    if not vids: print("NO OUTPUT", json.dumps(j.get("error"), ensure_ascii=False))


if __name__ == "__main__":
    import urllib.parse
    main()
