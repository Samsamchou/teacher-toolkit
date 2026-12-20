"""《Zibo 的太空船》故事配音（Gemini TTS；老師 12/18 決定、12/20「接著錄故事配音 154 句」）。
清單：故事配音清單_20261218.md（155 列、#136 和 #114 同一句 → 154 句）＋二水節慶 Zibo 4 句（app functions/shared/fest.js，f1–f4）。
聲音：Zibo＝Puck；小遊戲怪獸（#140–143）＝Algenib。1× 生成、不變速。
處理：只裁頭尾靜音 → 響度 -16 LUFS → 先出 16-bit WAV 跑 bit_guard（12/19 8-bit 嗡聲事件）→ MP3 64 kbps 單聲道。
單句不和空白 concat；只有試聽合輯會 concat，空白一律 aformat=s16。
輸出：音檔/raw_1x/（原始錄音＋json，保留）、音檔/mp3/s###.mp3、f#.mp3、音檔/試聽_全部.mp3、音檔/clips.json、音檔/帳本.json
用法：python story_tts.py [最多幾句]   （做過的跳過；Gemini 每日額度用完 429 等太久會停，隔天再跑同一行接續）"""
from pathlib import Path
import base64, datetime, hashlib, json, os, re, subprocess, sys, time, urllib.error, urllib.request, wave

HERE = Path(__file__).parent
A = HERE / "音檔"; RAW = A / "raw_1x"; MP3 = A / "mp3"; WORK = A / "work"
for p in (RAW, MP3, WORK): p.mkdir(parents=True, exist_ok=True)
LEDGER = A / "帳本.json"
ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions"; MODEL = "gemini-3.8-flash-tts"
SR = 24000
STYLE = {
    "Puck": ("A friendly, cheerful little alien boy named Zibo talking to elementary school students in Taiwan who are learning English. "
             "Speak clearly and a little slowly, with warm, lively expression. Say only the given English line, with no extra words."),
    "Algenib": ("A big, gruff, playful cartoon monster in a children's game. A bit growly but friendly and not scary. "
                "Speak clearly and slowly so young English learners can understand. Say only the given English line, with no extra words."),
}
TRIM = ("silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.08,areverse,"
        "silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.15,areverse")
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
def save(o, p): p.write_text(json.dumps(o, ensure_ascii=False, indent=2), encoding="utf-8")
def ff(*a): subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *a], check=True)
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]))


def clips():
    """清單表格 → [{id, n, text, zh, note, voice}]；同一句英文只錄一次（dup 記在 same）"""
    out, seen = [], {}
    # 節慶 4 句放最前面（老師要先看這 4 句）
    fest = HERE / "節慶台詞.json"
    for k, (en, zh, note) in enumerate(json.loads(fest.read_text(encoding="utf-8")), 1):
        out.append({"id": f"f{k}", "n": f"節慶{k}", "text": en, "zh": zh, "note": note, "voice": "Puck"})
    for line in (HERE / "故事配音清單_20261218.md").read_text(encoding="utf-8").splitlines():
        m = re.match(r"\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*(.*?)\s*\|$", line)
        if not m: continue
        n, en, zh, note = int(m[1]), m[2], m[3], m[4]
        en = re.sub(r"（.*?）", "", en).strip()
        key = en.lower()
        if key in seen: seen[key]["same"].append(n); continue
        c = {"id": f"s{n:03d}", "n": n, "text": en, "zh": zh, "note": note, "voice": "Algenib" if 140 <= n <= 143 else "Puck", "same": []}
        seen[key] = c; out.append(c)
    return out


def tts(c, ledger, key):
    target, meta = RAW / f"{c['id']}.wav", RAW / f"{c['id']}.json"
    if target.exists() and meta.exists():
        m = json.loads(meta.read_text(encoding="utf-8"))
        if m["sha256"] == sha(target) and m["text"] == c["text"] and m["voice"] == c["voice"]: return False
    body = {"model": MODEL, "input": [{"type": "user_input", "content": [{"type": "text", "text": c["text"], "annotations": [{"type": "speech_metadata", "style": STYLE[c["voice"]]}]}]}],
            "response_format": {"type": "audio"}, "generation_config": {"speech_config": [{"voice": c["voice"]}]}}
    started = time.time()
    for attempt in range(1, 6):
        call = {"clip": c["id"], "attempt": attempt, "status": "request_started", "time": datetime.datetime.now(datetime.timezone.utc).isoformat()}
        ledger["calls"].append(call); save(ledger, LEDGER)
        try:
            req = urllib.request.Request(ENDPOINT, data=json.dumps(body).encode(), method="POST", headers={"Content-Type": "application/json", "x-goog-api-key": key})
            with urllib.request.urlopen(req, timeout=110) as r: res = json.load(r)
            usage = res.get("usage") or {}
            if usage: call.update(usage={k: usage.get(k) for k in ("total_input_tokens", "total_output_tokens")},
                                  estimated_usd=round((usage.get("total_input_tokens", 0) * .5 + usage.get("total_output_tokens", 0) * 9) / 1e6, 6))
            blocks = [p for st in res.get("steps", []) if st.get("type") == "model_output" for p in st.get("content", []) if p.get("type") == "audio" and p.get("data")]
            if not blocks: raise ValueError("No audio returned")
            target.write_bytes(base64.b64decode(blocks[-1]["data"]))
            with wave.open(str(target), "rb") as w: sec = w.getnframes() / w.getframerate(); ok = w.getnchannels() == 1 and w.getsampwidth() == 2
            if not (ok and .4 < sec < 20): raise ValueError(f"Unexpected audio {sec:.2f}s")
            save({"id": c["id"], "text": c["text"], "voice": c["voice"], "model": MODEL, "sha256": sha(target), "seconds": sec}, meta)
            call.update(status="complete"); save(ledger, LEDGER); return True
        except Exception as e:
            code = e.code if isinstance(e, urllib.error.HTTPError) else None
            call.update(status="failed", error=type(e).__name__, http_status=code); save(ledger, LEDGER)
            print(f"  {c['id']} 第 {attempt} 次失敗 {type(e).__name__} {code}", flush=True)
            if code in (401, 403): raise SystemExit("金鑰被拒，停止")
            if code == 429 and time.time() - started > 20 * 60: raise SystemExit("額度用完（429 超過 20 分鐘），明天再跑同一行接續")
            if attempt == 5: raise SystemExit("連續失敗 5 次，停止")
            time.sleep(60 if code == 429 else 5 * attempt)


def bit_guard(wav):
    """8-bit 轉 16-bit 後每個取樣都是 256 的倍數；非零取樣 99% 以上是 256 的倍數＝被降成 8-bit，停下來。"""
    import numpy as np
    with wave.open(str(wav), "rb") as w:
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16); bits = w.getsampwidth() * 8
    nz = x[x != 0]
    if bits != 16 or (len(nz) > 1000 and float(np.mean(nz % 256 == 0)) > 0.99): raise SystemExit(f"音檔被降成 8-bit（會有背景嗡聲）：{wav}")


def finish(c):
    w = WORK / f"{c['id']}.wav"
    ff("-i", str(RAW / f"{c['id']}.wav"), "-af", f"{TRIM},loudnorm=I=-16:TP=-2:LRA=7,aresample={SR}", "-ac", "1", "-c:a", "pcm_s16le", str(w))
    bit_guard(w)
    ff("-i", str(w), "-c:a", "libmp3lame", "-b:a", "64k", str(MP3 / f"{c['id']}.mp3"))
    return w


def preview(ws, dst):
    inputs, labels = [], []
    for k, s in enumerate(ws):
        inputs += ["-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono:d={s},aformat=sample_fmts=s16"] if isinstance(s, float) else ["-i", str(s)]; labels.append(f"[{k}:a]")
    chk = dst.with_suffix(".check.wav")
    ff(*inputs, "-filter_complex", "".join(labels) + f"concat=n={len(ws)}:v=0:a=1[o]", "-map", "[o]", "-ac", "1", "-c:a", "pcm_s16le", str(chk))
    bit_guard(chk); ff("-i", str(chk), "-c:a", "libmp3lame", "-b:a", "96k", str(dst)); chk.unlink()


def main():
    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 10 ** 6
    key = os.environ.get("GEMINI_API_KEY") or __import__("winreg").QueryValueEx(__import__("winreg").OpenKey(__import__("winreg").HKEY_CURRENT_USER, "Environment"), "GEMINI_API_KEY")[0]
    ledger = json.loads(LEDGER.read_text(encoding="utf-8")) if LEDGER.exists() else {"model": MODEL, "rates_usd_per_million": {"input_text": .5, "output_audio": 9}, "calls": []}
    cs = clips(); save(cs, A / "clips.json"); print(f"共 {len(cs)} 句（節慶 4＋清單 {len(cs) - 4}）", flush=True)
    new = 0
    try:
        for c in cs:
            if new >= limit: break
            if tts(c, ledger, key): new += 1
            if (RAW / f"{c['id']}.wav").exists() and not (MP3 / f"{c['id']}.mp3").exists():
                finish(c); print(f"✔ {c['id']} {c['voice']} {dur(MP3 / (c['id'] + '.mp3')):.1f}s  {c['text']}", flush=True)
    finally:
        done = [c for c in cs if (MP3 / f"{c['id']}.mp3").exists()]
        if done:
            ws = []
            for c in done: ws += [WORK / f"{c['id']}.wav" if (WORK / f"{c['id']}.wav").exists() else finish(c), 0.8]
            preview([0.4] + ws, A / "試聽_全部.mp3")
        tot = sum(x.get("estimated_usd", 0) for x in ledger["calls"]); ledger["total_estimated_usd"] = round(tot, 4); save(ledger, LEDGER)
        print(f"做好 {len(done)}／{len(cs)} 句；帳本累計約 US${tot:.4f}（成功 {sum(x['status'] == 'complete' for x in ledger['calls'])} 次、失敗 {sum(x['status'] == 'failed' for x in ledger['calls'])} 次）", flush=True)


if __name__ == "__main__": main()
