"""python scripts/check_film.py → 用字幕版 720p 做檢查：4 檔規格／音量、每鏡 2 格總表、整片 whisper 對台詞"""
import json, subprocess, io, re, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parents[1]; O = R / "final"; V = O / "HWG5R2_720p_sub.mp4"; Wk = R / "work/check"; Wk.mkdir(exist_ok=True)
for f in sorted(O.glob("*.mp4")):
    j = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,duration:format=duration,size", "-of", "json", str(f)], capture_output=True, text=True).stdout)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-i", str(f), "-map", "0:v", "-f", "null", "-"], capture_output=True, text=True, errors="replace").stderr
    l = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-i", str(f), "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True, errors="replace").stderr
    print(f.name, [(s.get("width"), s.get("height"), round(float(s["duration"]), 2)) for s in j["streams"]], round(int(j["format"]["size"]) / 1e6, 1), "MB", "LUFS", re.findall(r"I:\s+(-?[\d.]+) LUFS", l)[-1], "peak", re.findall(r"Peak:\s+(-?[\d.]+)", l)[-1], "解碼錯誤" if re.search(r"error|corrupt", r, re.I) else "完整播放 OK")
T = json.loads((O / "timeline.json").read_text(encoding="utf-8")); fr = []
for g in T:
    for k in ((0.5, 0.92) if g["id"][0] == "S" else (0.6,)): fr.append((g["id"], g["start"] + g["dur"] * k))
end = T[-1]["start"] + T[-1]["dur"]; fr += [("ending", end + x) for x in (1.6, 5, 8.3, 11.6, 15.5)]
for p in range(0, len(fr), 24):
    S = Image.new("RGB", (640 * 4, 360 * 6))
    for i, (n, t) in enumerate(fr[p:p + 24]):
        b = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", str(V), "-frames:v", "1", "-vf", "scale=640:-1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True).stdout
        im = Image.open(io.BytesIO(b)).convert("RGB"); d = ImageDraw.Draw(im); d.rectangle((520, 0, 640, 18), fill=0); d.text((524, 3), f"{n} {t:.1f}s", fill=(255, 255, 0)); S.paste(im, ((i % 4) * 640, (i // 4) * 360))
    S.save(Wk / f"sheet{p // 24 + 1}.jpg", quality=88)
print("總表", -(-len(fr) // 24), "張；主片", round(next(g["start"] for g in T if g["id"] == "Rcard"), 1), "秒；複習到", round(end, 1), "秒")
from faster_whisper import WhisperModel
m = WhisperModel("small.en", device="cpu", compute_type="int8")
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(V), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
for g in m.transcribe(x, vad_filter=True)[0]: print(f"{g.start:6.1f}–{g.end:6.1f} {g.text}")
