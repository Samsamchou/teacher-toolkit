"""Trim the Muse takes of S01 / S02 / S21 into muse/<shot>/<shot>_selected.mp4 (1280x720, 24 fps, 48 kHz).
S01: 0-6.4 s of the flight; the narration Muse spoke at 5.85-9.2 s is moved to 2.3 s, engine hum 14 dB down.
S02: 0-6.4 s (gasps after 6.5 s cut), landing sound 6 dB down.
S21: take 2 0-1.33 s (Zibo close, cropped above the kids: Nina got a wrong hairband there), slowed to 80 %, "See you!";
     then take 1 from 3.1 s (Zibo out of sight - in take 1 he became a generic grey alien), its own late "See you!" replaced by hum."""
import subprocess
from pathlib import Path
import numpy as np
import soundfile as sf

R = Path(__file__).resolve().parents[1] / "muse"; T = R.parent / "work" / "muse_build"; T.mkdir(parents=True, exist_ok=True); SR = 48000


def run(*a): subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", *[str(x) for x in a]], check=True)


def wav(f):
    run("-i", f, "-vn", "-ac", 1, "-ar", SR, T / "a.wav"); return sf.read(T / "a.wav", dtype="float32")[0]


def cut(x, a, b, db=0.0, f=0.05):
    y = x[int(a * SR):int(b * SR)].copy() * 10 ** (db / 20); n = int(f * SR); y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n); return y


def add(t, y, at):
    i = int(at * SR); n = min(len(y), len(t) - i); t[i:i + n] += y[:n]


def out(shot, vid, a):
    sf.write(T / "o.wav", a, SR)
    run("-i", vid, "-i", T / "o.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", R / shot / f"{shot}_selected.mp4")


ENC = ["-an", "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p"]
# S01
D = 6.4; x = wav(R / "s01/muse_raw.mp4"); t = np.zeros(int(D * SR), np.float32)
add(t, cut(x, 0, 5.8, -14, 0.3), 0); add(t, cut(x, 5.85, 9.2), 2.3); add(t, cut(x, 9.25, 9.9, 0, 0.2), 5.7)
run("-i", R / "s01/muse_raw.mp4", "-vf", "fps=24", "-frames:v", round(D * 24), *ENC, T / "s01.mp4"); out("s01", T / "s01.mp4", t)
# S02
x = wav(R / "s02/muse_raw.mp4"); run("-i", R / "s02/muse_raw.mp4", "-vf", "fps=24", "-frames:v", round(D * 24), *ENC, T / "s02.mp4"); out("s02", T / "s02.mp4", cut(x, 0, D, -6, 0.15))
# S21
NA, NB = 40, round(4.8 * 24)      # NA 1.67 s of film: later the dome fades away
run("-t", 1.8, "-i", R / "s21/muse_v2.mp4", "-vf", "crop=1060:596:110:0,scale=1280:720:flags=lanczos,setpts=1.25*PTS,minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:vsbmc=1,setsar=1", "-frames:v", NA, *ENC, T / "a.mp4")
run("-ss", 3.1, "-i", R / "s21/muse_v1.mp4", "-vf", "fps=24,setsar=1", "-frames:v", NB, *ENC, T / "b.mp4")
run("-i", T / "a.mp4", "-i", T / "b.mp4", "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0", *ENC, T / "s21.mp4")
xa, xb = wav(R / "s21/muse_v2.mp4"), wav(R / "s21/muse_v1.mp4"); ta = NA / 24; t = np.zeros(int((ta + NB / 24) * SR), np.float32)
add(t, cut(xa, 0.0, 1.36, 0, 0.04), 0.2); add(t, cut(xa, 1.4, 2.0, -8, 0.2), 1.3)          # voice, then soft engine
add(t, cut(xb, 3.0, 6.45, 0, 0.3), ta - 0.1); add(t, cut(xb, 4.8, 6.45, -6, 0.5), ta + 2.9)   # hum, no second voice
out("s21", T / "s21.mp4", t)
