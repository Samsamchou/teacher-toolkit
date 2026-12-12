"""S09 remake (RDQ s09-walk-direction, 12/12): Muse take 4 -> muse/s09/s09_selected.mp4 (1280x720, 24 fps, 48 kHz).
All three walk to the RIGHT the way they face, stop at the park edge, Zibo turns round and asks Jay.
0.70-2.60 s walking 1x | 2.60-4.30 s stop + turn 1.4x | 4.30-7.65 s question 1x (lip sync untouched).
Muse tinted Nina's hair teal after she stopped: hair pixels (different from the empty background plate, teal hue) go back to grey-black."""
import subprocess
from pathlib import Path
import cv2
import numpy as np

R = Path(__file__).resolve().parents[1]; SRC = R / "muse/s09/take4.mp4"; T = R / "work/s09_build"; T.mkdir(parents=True, exist_ok=True)
SEG = [(0.70, 2.60, 1.0), (2.60, 4.30, 1.4), (4.30, 7.65, 1.0)]; FPS = 24


def run(*a): subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", *[str(x) for x in a]], check=True)


cap = cv2.VideoCapture(str(SRC)); F = []
while True:
    ok, f = cap.read()
    if not ok: break
    F.append(f)
print("frames", len(F))
# camera check: the station roof must not move
g0 = cv2.cvtColor(F[0], cv2.COLOR_BGR2GRAY).astype(np.float32)[0:110, 250:760]
sh = [cv2.phaseCorrelate(g0, cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32)[0:110, 250:760])[0] for f in F[::12]]
print("camera shift max px %.2f" % max(abs(v) for s in sh for v in s))
# empty background of the head zone: right part from the first frames, left part after she has walked past
H = 312; last = np.median(np.stack([f[:H] for f in F[110:180:6]]), 0); first = np.median(np.stack([f[:H] for f in F[0:8:2]]), 0)
plate = first.copy(); plate[:, :790] = last[:, :790]


def fix(f):
    z = f[:H].astype(np.float32); d = np.abs(z - plate).max(2) > 14
    hsv = cv2.cvtColor(f[:H], cv2.COLOR_BGR2HSV); h, s = hsv[..., 0], hsv[..., 1]
    m = d & (h > 55) & (h < 112) & (s > 14) & (s < 170); m[:, :560] = False
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(m, np.ones((7, 7), np.uint8)))
    if n < 2: return f, 0
    k = 1 + int(np.argmax(st[1:, 4])); m = (m & (lab == k)).astype(np.float32); a = cv2.GaussianBlur(m, (0, 0), 1.6)[..., None]
    y = z @ np.array([0.114, 0.587, 0.299], np.float32); grey = np.stack([y * 1.05, y * 0.985, y * 0.985], 2)      # her own cool grey-black
    out = f.copy(); out[:H] = np.clip(z * (1 - a) + (z * 0.12 + grey * 0.88) * a, 0, 255).astype(np.uint8); return out, int(m.sum())


idx = []
for a, b, sp in SEG:
    n = round((b - a) / sp * FPS); idx += [min(len(F) - 1, round((a + i * sp / FPS) * FPS)) for i in range(n)]
print("out frames", len(idx), "%.2f s" % (len(idx) / FPS))
p = subprocess.Popen(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", "1280x720", "-r", str(FPS), "-i", "-",
                      "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", str(T / "v.mp4")], stdin=subprocess.PIPE)
cnt = []
for i in idx:
    o, c = fix(F[i]); cnt.append(c); p.stdin.write(o.tobytes())
p.stdin.close(); p.wait(); print("hair px", cnt[::12])
D = 0.12; G = (9.0, 9.0, 1.0)      # overlap added to each piece so the cross-fades do not shorten it (lip sync); footsteps +19 dB (the film mix turns this clip down 8 dB)
fc = ";".join(f"[0:a]atrim={a}:{b + (D * sp if k < 2 else 0)},asetpts=PTS-STARTPTS,atempo={sp},volume={G[k]}[s{k}]" for k, (a, b, sp) in enumerate(SEG))
run("-i", SRC, "-filter_complex", fc + f";[s0][s1]acrossfade=d={D}:c1=tri:c2=tri[x];[x][s2]acrossfade=d={D}:c1=tri:c2=tri,afade=t=in:d=0.08,apad[o]", "-map", "[o]",
    "-t", len(idx) / FPS, "-ar", 48000, "-ac", 1, T / "a.wav")
run("-i", T / "v.mp4", "-i", T / "a.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", R / "muse/s09/s09_selected.mp4")
