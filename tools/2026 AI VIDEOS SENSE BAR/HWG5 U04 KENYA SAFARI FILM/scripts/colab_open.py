"""Open a Colab machine for H3: G4 first, then A100 (teacher 2026-11-30: do not ask each time). The region is printed for the report.
  python -X utf8 scripts/colab_open.py [--gpus G4 A100]
"""
import argparse, sys
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(FILM.parent / "shanshiba-workflow-32gvram-64gram" / "cloud"))
import colab_h3 as C  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--gpus", nargs="+", default=["G4", "A100"])
ap.add_argument("--name", default="kenya")
a = ap.parse_args()
if C.alive(a.name):
    sys.exit("already running")
opened = None
for g in a.gpus:
    try:
        C.new_session(a.name, g)
        opened = g
        break
    except SystemExit as e:
        print(g, "not available:", " ".join(str(e).split())[-160:], flush=True)
if opened is None:
    sys.exit(2)
print("OPENED", opened, flush=True)
