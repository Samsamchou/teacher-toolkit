r"""flow_check.py <shot>：等 Downloads 出現新影片 → flow_collect（存檔、聽台詞）→ 抽 12 格成一張檢查圖。"""
import subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; DL = Path.home() / "Downloads"; s = sys.argv[1]
def newest():
    c = [p for p in DL.iterdir() if p.suffix in (".tmp", ".mp4") and time.time() - p.stat().st_mtime < 150]
    return max(c, key=lambda p: p.stat().st_mtime) if c else None
p = None; last = -1
for _ in range(60):
    p = newest()
    if p and p.stat().st_size > 2e5 and p.stat().st_size == last: break
    last = p.stat().st_size if p else -1; time.sleep(2)
else: sys.exit("沒有新影片")
subprocess.run([sys.executable, "scripts/flow_collect.py", s, "400"], cwd=ROOT, check=True)
out = ROOT / "flow" / "frames"; out.mkdir(exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"flow/{s}_flow_raw.mp4", "-vf", "fps=2,scale=640:-1,tile=3x4", "-frames:v", "1", "-q:v", "3", f"flow/frames/{s}.jpg"], cwd=ROOT, check=True)
