"""Collect the newest Flow download and check it.

  python scripts/grab.py S05 v2 [--since <epoch>] [--res 1080p]

Chrome leaves Flow downloads as Downloads/<uuid>.tmp (the save step hangs), but the file is complete.
Waits up to 3 min for a new .mp4/.tmp newer than --since that stops growing, copies it to
clips/<shot>/flow_<tag>_<res>.mp4, writes an 8-frame contact sheet and a faster-whisper transcript.
"""
import argparse, json, shutil, subprocess, sys, time
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
DL = Path.home() / "Downloads"

ap = argparse.ArgumentParser()
ap.add_argument("shot"); ap.add_argument("tag")
ap.add_argument("--since", type=float, default=time.time() - 120)
ap.add_argument("--res", default="720p")
a = ap.parse_args()

src = None
for _ in range(180):
    c = [p for p in DL.iterdir() if p.suffix.lower() in (".mp4", ".tmp") and p.stat().st_mtime > a.since]
    if c:
        p = max(c, key=lambda p: p.stat().st_mtime)
        s1 = p.stat().st_size; time.sleep(2)
        if p.exists() and p.stat().st_size == s1 and s1 > 100_000:
            src = p; break
    time.sleep(1)
if not src:
    sys.exit("no new download")

out_dir = FILM / "clips" / a.shot
out_dir.mkdir(parents=True, exist_ok=True)
out = out_dir / f"flow_{a.tag}_{a.res}.mp4"
shutil.copy2(src, out)
probe = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height",
                                   "-of", "json", str(out)], capture_output=True, text=True).stdout)
print("saved", out.name, "from", src.name, "| dur", probe["format"]["duration"],
      "|", [(s["codec_type"], s.get("width")) for s in probe["streams"]])
sheet = out_dir / f"flow_{a.tag}_sheet.jpg"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(out), "-vf", "fps=2,scale=480:-1,tile=4x2", "-frames:v", "1", str(sheet)])
wav = out_dir / "_tmp.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(out), "-ac", "1", "-ar", "16000", str(wav)])
try:
    import soundfile as sf
    from faster_whisper import WhisperModel
    audio, _ = sf.read(str(wav), dtype="float32")
    m = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = m.transcribe(audio, language="en", word_timestamps=True)
    for s in segs:
        print(f"  ASR {s.start:.2f}-{s.end:.2f} {s.text.strip()}")
finally:
    wav.unlink(missing_ok=True)
print("sheet", sheet)
