"""Voices on Colab (VoxCPM2) -> voices/.  Start the VM first: colab_guard.py start --name kenya
  python -X utf8 scripts/colab_voices.py [--name kenya] [only ids]
"""
import argparse, json, sys, tempfile, zipfile
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
U04 = FILM.parent / "HWG 7 U04 FILM"
sys.path.insert(0, str(FILM.parent / "shanshiba-workflow-32gvram-64gram" / "cloud"))
import colab_h3 as C  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--name", default="kenya")
ap.add_argument("only", nargs="*")
a = ap.parse_args()
if not C.alive(a.name):
    sys.exit(f"Colab VM '{a.name}' is not running")
R = "/content/kenya"
C.vm_sh(a.name, f"mkdir -p {R}/voices")
for f in ("voices.json", "scripts/vm_voices.py"):
    C.upload(a.name, FILM / f, f"{R}/{Path(f).name}")
(FILM / "voices").mkdir(exist_ok=True)
V = json.loads((FILM / "voices.json").read_text(encoding="utf-8"))
for who in V["voices"]:
    own = FILM / "voices" / f"ref_{who}.wav"
    old = U04 / "voices" / f"ref_{who}.wav"
    src = own if own.exists() else (old if who in V["reuse_ref"] and old.exists() else None)
    if src:
        C.upload(a.name, src, f"{R}/voices/ref_{who}.wav")
only = " ".join(a.only)
C.vm_sh(a.name, f"cd {R} && rm -f voices.log && nohup /content/AI/Voice/venv/bin/python vm_voices.py {R} {only} > voices.log 2>&1 &")
C.poll(a.name, f"{R}/voices.log", "VOICES_DONE", fail=("Traceback", "SyntaxError"), every=30, limit=2400, show=r"^\[voices\]")
C.vm_sh(a.name, f"cd {R} && rm -f voices.zip && python3 -c \"import shutil; shutil.make_archive('{R}/voices', 'zip', 'voices')\"")
z = Path(tempfile.mkdtemp()) / "voices.zip"
C.download(a.name, f"{R}/voices.zip", z)
zipfile.ZipFile(z).extractall(FILM / "voices")
print("[voices] downloaded", flush=True)
