"""voices/<id>.wav -> voices_final/<id>.wav: 0.8x (pitch kept), character effects, 48 kHz mono, _all_lines.mp3, times.json."""
import json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf

FILM = Path(__file__).resolve().parents[1]
V = json.loads((FILM / "voices.json").read_text(encoding="utf-8"))
P = json.loads((FILM / "voices" / "picks.json").read_text(encoding="utf-8"))
OUT = FILM / "voices_final"; OUT.mkdir(exist_ok=True)
FX = {"robot": "flanger=delay=1:depth=1:regen=8:width=40:speed=4,aecho=0.85:0.5:9:0.22"}
T = V["tempo"]
times, pieces = {}, []
for l in V["lines"]:
    effs = V["post"].get(l["who"], [])
    semis = sum(float(e.split(":")[1]) for e in effs if e.startswith("pitch:"))
    rb = f"rubberband=tempo={T}:pitch={2 ** (semis / 12):.4f}:transients=smooth:formant=preserved"
    chain = [rb] + [FX[e] for e in effs if e in FX] + ["alimiter=limit=0.89:level=false"]
    dst = OUT / f"{l['id']}.wav"
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(FILM / "voices" / f"{l['id']}.wav"),
                    "-af", ",".join(chain), "-ar", "48000", "-ac", "1", str(dst)], check=True)
    w, sr = sf.read(str(dst), dtype="float32")
    times[l["id"]] = dict(who=l["who"], text=l["text"], secs=round(len(w) / sr, 2),
                          parts=[[p["text"], round(p["t"] / T, 2)] for p in P[l["id"]]["parts"]])
    pieces += [w, np.zeros(int(0.8 * sr), dtype="float32")]
    print(f"{l['id']:7} {l['who']:8} {len(w) / sr:5.2f}s  match {P[l['id']]['match']}")
(OUT / "times.json").write_text(json.dumps(times, ensure_ascii=False, indent=1), encoding="utf-8")
sf.write(str(OUT / "_all.wav"), np.concatenate(pieces), 48000)
subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(OUT / "_all.wav"), "-b:a", "160k",
                str(OUT / "_all_lines.mp3")], check=True)
