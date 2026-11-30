"""Dialogue shots: where Seedance's own voice starts/ends and what it says (the approved voice is laid on the same start).
  python -X utf8 scripts/check_lines.py S03 S14 ...   -> prints times; sheets in C:/Users/User/kenya-work/q/<id>.jpg
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

FILM = Path(__file__).resolve().parents[1]
Q = Path(r"C:\Users\User\kenya-work\q"); Q.mkdir(parents=True, exist_ok=True)
T = json.loads((FILM / "voices_final" / "times.json").read_text(encoding="utf-8"))
m = WhisperModel("small.en", device="cpu", compute_type="int8")
for s in sys.argv[1:]:
    f = sorted((FILM / "seedance" / s).glob("ref_*.mp4"))[-1]
    raw = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(f), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    r = np.sqrt(np.mean(a[:len(a) // 320 * 320].reshape(-1, 320) ** 2, axis=1))
    idx = np.where(r > max(0.02, r.max() * 0.12))[0] * 0.02
    segs, _ = m.transcribe(a, language="en")
    print(s, f.name, f"voice {idx[0]:.2f}-{idx[-1]:.2f} ({idx[-1] - idx[0]:.2f}s) approved {T[s]['secs']}s len {len(a) / 16000:.2f} heard:", " ".join(x.text for x in segs), flush=True)
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(f), "-vf", "fps=3,scale=480:-1,tile=4x4", "-frames:v", "1", str(Q / f"{s}.jpg")])
