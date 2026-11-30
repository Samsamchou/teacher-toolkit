"""Open-mouth pictures for a speaker who is silent in a finished clip (Codex, 0 credits).
  python -X utf8 scripts/mouth_gen.py            -> work/mouth/<shot>_{base,open,half}.png   (1536x864 of the crop box)
"""
import subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(FILM / "scripts"))
from gen_images import codex_image  # noqa: E402

OUT = FILM / "work" / "mouth"; OUT.mkdir(parents=True, exist_ok=True)
#        clip, time of the base frame, crop box in 1280x720 (x, y, w=480, h=270), speaker
JOBS = {
    "S09": ("seedance/S09/ref_2.mp4", 3.3, (690, 30), "the white robot Abu (round white head, black nose)"),
    "S13": ("seedance/S13/ref_1.mp4", 3.7, (60, 100), "the boy Teddy (black bowl-cut hair)"),
    "S17": ("seedance/S17/ref_2.mp4", 3.3, (630, 50), "the white robot Abu (round white head, black nose)"),
}
SHAPE = {
    "open": "wide open in a clear speaking shape, like saying 'ah': a dark red-brown open mouth with a small pink tongue, clean black outline, about one third as high as it is wide is too small - make it clearly open, roughly as high as the nose",
    "half": "half open in a small rounded speaking shape, like saying 'oh': a small dark red-brown oval with a clean black outline",
}
jobs = []
for s, (clip, t, (x, y), who) in JOBS.items():
    base = OUT / f"{s}_base.png"
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", str(t), "-i", str(FILM / clip), "-frames:v", "1",
                    "-vf", f"crop=480:270:{x}:{y},scale=1536:864:flags=lanczos", str(base)], check=True)
    for k, d in SHAPE.items():
        if (OUT / f"{s}_{k}.png").exists():
            continue
        p = (f"Edit the attached picture. Keep everything exactly the same: same framing, same size, same position of every character, same line art, "
             f"same colors, same eyes, same nose, same hair. Change ONE thing only: the mouth of {who} is now {d}. The mouth stays at the same place "
             f"under the nose and follows the angle of the face. Everybody else keeps the same closed mouth. 16:9. No text.")
        jobs.append((f"mouth_{s}_{k}", p, [base], OUT / f"{s}_{k}.png"))
with ThreadPoolExecutor(3) as ex:
    for r in ex.map(lambda j: codex_image(*j), jobs):
        print(r, flush=True)
