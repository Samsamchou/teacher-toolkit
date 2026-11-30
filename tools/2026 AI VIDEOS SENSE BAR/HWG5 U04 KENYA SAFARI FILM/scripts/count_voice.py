"""Counting lines, one number at a time but with short gaps: voices_final/<id>.wav + number start times in times.json.
  python -X utf8 scripts/count_voice.py S06_2 [--tempo 0.9] [--gap 0.12]   (run after post_voices.py)
"""
import argparse, json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf

FILM = Path(__file__).resolve().parents[1]
ROBOT = "flanger=delay=1:depth=1:regen=8:width=40:speed=4,aecho=0.85:0.5:9:0.22"
ap = argparse.ArgumentParser()
ap.add_argument("ids", nargs="+")
ap.add_argument("--tempo", type=float, default=0.9)
ap.add_argument("--gap", type=float, default=0.12)
a = ap.parse_args()
P = json.loads((FILM / "voices" / "picks.json").read_text(encoding="utf-8"))
tf = FILM / "voices_final" / "times.json"
times = json.loads(tf.read_text(encoding="utf-8"))
for sid in a.ids:
    parts, out, t = [], [], 0.0
    for i, p in enumerate(P[sid]["parts"]):
        tmp = FILM / "voices_final" / f"_tmp_{sid}_{i}.wav"
        subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(FILM / "voices" / f"{sid}_p{i}_t{p['take']}.wav"), "-af",
                        f"rubberband=tempo={a.tempo}:transients=smooth:formant=preserved,{ROBOT},alimiter=limit=0.89:level=false",
                        "-ar", "48000", "-ac", "1", str(tmp)], check=True)
        w, sr = sf.read(str(tmp), dtype="float32")
        tmp.unlink()
        idx = np.where(np.abs(w) > 0.003)[0]
        w = w[max(0, idx[0] - int(0.03 * sr)):min(len(w), idx[-1] + int(0.08 * sr))]
        w = w * (0.12 / max(1e-6, float(np.sqrt(np.mean(w ** 2)))))  # every number equally loud
        w = np.clip(w, -0.95, 0.95)
        parts.append([p["text"], round(t, 2)])
        out += [w, np.zeros(int(a.gap * sr), dtype="float32")]
        t += len(w) / sr + a.gap
    full = np.concatenate(out[:-1])
    sf.write(str(FILM / "voices_final" / f"{sid}.wav"), full, 48000)
    times[sid].update(secs=round(len(full) / 48000, 2), parts=parts)
    print(sid, times[sid]["secs"], parts)
tf.write_text(json.dumps(times, ensure_ascii=False, indent=1), encoding="utf-8")
