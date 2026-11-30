"""Word times for karaoke subtitles: work/word_times.json  {line id: [{w, s, e}]}.  python -X utf8 scripts/word_times.py [ids]
Words come from the script; small.en dictation only supplies times. Counting lines use times.json (one wav per number).
"""
import difflib, json, re, subprocess, sys
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

FILM = Path(__file__).resolve().parents[1]
V = json.loads((FILM / "voices.json").read_text(encoding="utf-8"))
T = json.loads((FILM / "voices_final" / "times.json").read_text(encoding="utf-8"))
OUT = FILM / "work"; OUT.mkdir(exist_ok=True)
SR = 16000
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
m = WhisperModel("small.en", device="cpu", compute_type="int8")
only = sys.argv[1:]
res_all = {}
for l in V["lines"]:
    sid, text = l["id"], l["text"]
    if only and sid not in only:
        continue
    raw = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(FILM / "voices_final" / f"{sid}.wav"), "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    a = a * (0.1 / max(1e-5, float(np.sqrt(np.mean(a ** 2)))))
    rms = np.convolve(np.abs(a), np.ones(160) / 160, mode="same")
    v = np.where(rms > 0.015)[0]
    s0, e0 = v[0] / SR, v[-1] / SR
    sw = text.split()
    if len(l["parts"]) >= 4:
        st = [p[1] for p in T[sid]["parts"]] + [T[sid]["secs"]]
        res_all[sid] = [dict(w=w, s=round(st[i] + 0.04, 3), e=round(st[i + 1] - 0.1, 3)) for i, w in enumerate(sw)]
        print(sid, "parts"); continue
    segs, _ = m.transcribe(np.clip(a, -1, 1), language="en", word_timestamps=True, vad_filter=False, initial_prompt=text)
    hw = [dict(w=w.word.strip(), s=w.start, e=w.end) for sg in segs for w in (sg.words or []) if norm(w.word)]
    res = [None] * len(sw)
    for x, y, n in difflib.SequenceMatcher(None, [norm(w) for w in sw], [norm(h["w"]) for h in hw], autojunk=False).get_matching_blocks():
        for k in range(n):
            res[x + k] = (hw[y + k]["s"], hw[y + k]["e"])
    if all(r is None for r in res):
        L = np.cumsum([0] + [len(w) + 1 for w in sw]); L = L / L[-1]
        res = [(s0 + (e0 - s0) * L[i], s0 + (e0 - s0) * L[i + 1]) for i in range(len(sw))]
    for i in range(len(sw)):
        if res[i] is None:
            prev = next((res[j][1] for j in range(i - 1, -1, -1) if res[j]), s0)
            ni = next((j for j in range(i + 1, len(sw)) if res[j]), None)
            nx = res[ni][0] if ni is not None else e0
            gap = [j for j in range(i, ni if ni is not None else len(sw)) if res[j] is None]
            st = max(nx - prev, 0.1) / len(gap)
            for k, j in enumerate(gap):
                res[j] = (prev + k * st, prev + (k + 1) * st)
    res_all[sid] = [dict(w=w, s=round(max(r[0], s0) if i == 0 else r[0], 3), e=round(r[1], 3)) for i, (w, r) in enumerate(zip(sw, res))]
    print(sid, " ".join(f"{w['w']}@{w['s']:.2f}" for w in res_all[sid]), flush=True)
f = OUT / "word_times.json"
old = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
old.update(res_all)
f.write_text(json.dumps(old, ensure_ascii=False, indent=1), encoding="utf-8")
