r"""flow_collect.py：把剛下載的 Flow 影片（Downloads 裡最新的 .tmp／.mp4）存成 flow/<shot>_flow_raw.mp4，
檢查尺寸、長度、音軌，再用 faster-whisper small.en 聽台詞（PyAV 版本不合，所以先用 ffmpeg 解成 16 kHz 陣列）。
  python scripts/flow_collect.py s03
"""
import json, shutil, subprocess, sys, time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DL = Path.home() / "Downloads"
shot = sys.argv[1]
since = time.time() - float(sys.argv[2]) if len(sys.argv) > 2 else 0

cands = [p for p in DL.iterdir() if p.suffix in (".tmp", ".mp4") and p.stat().st_mtime > since]
if not cands: sys.exit("Downloads 裡找不到新的影片")
src = max(cands, key=lambda p: p.stat().st_mtime)
dst = ROOT / "flow" / f"{shot}_flow_raw.mp4"
shutil.copy2(src, dst)

pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(dst)],
                               capture_output=True, text=True, encoding="utf-8").stdout)
v = [s for s in pr["streams"] if s["codec_type"] == "video"][0]; a = [s for s in pr["streams"] if s["codec_type"] == "audio"]
print(f"{dst.name} ← {src.name}：{v['width']}×{v['height']}，{float(pr['format']['duration']):.2f} 秒，音軌 {len(a)}")

pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(dst), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
from faster_whisper import WhisperModel
m = WhisperModel("small.en", device="cpu", compute_type="int8")
segs, _ = m.transcribe(np.frombuffer(pcm, np.float32), word_timestamps=False, vad_filter=False)
for s in segs: print(f"  {s.start:5.2f}–{s.end:5.2f}  {s.text.strip()}")
