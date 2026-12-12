r"""preview.py <out.mp4> <shot[:結束秒]> ...：Flow 影片接成預覽片，左下角標鏡號＋台詞（Comic Relief），每段響度統一。"""
import subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ROOT = Path(__file__).resolve().parents[1]; H7 = ROOT.parent / "HWG7 Review 2 Daily talk"
F = next((H7 / "fonts").glob("*Relief*Bold*.ttf"), None) or next((H7 / "fonts").glob("*.ttf"))
LINE = dict(s02="Where are you going?", s03="I'm going to the library.", s04="We're going to the supermarket.", s05="How many monkeys are there?", s06="There are five monkeys.", s07="Excuse me.", s08="There's one lion.", s09="Calm down.", s10="Where's the park?", s11="It's on Blue Street.", s12="Does he like horses?  Yes, he does.", s13="Does she like lions?", s14="No, she doesn't. She likes koalas.", s15="Say cheese!", s16="Take care!")
W = ROOT / "work" / "preview"; W.mkdir(parents=True, exist_ok=True); parts = []
for a in sys.argv[2:]:
    s, _, e = a.partition(":"); im = Image.new("RGBA", (1280, 720)); d = ImageDraw.Draw(im); f = ImageFont.truetype(str(F), 30); t = f"{s.upper()}  {LINE.get(s, '')}"
    d.rounded_rectangle((14, 652, 14 + d.textlength(t, f) + 32, 704), 12, fill=(0, 0, 0, 150)); d.text((30, 657), t, font=f, fill="white"); im.save(W / f"{s}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(ROOT / f"flow/{s}_flow_raw.mp4"), "-i", str(W / f"{s}.png"), "-filter_complex", "[0:v][1:v]overlay,fps=24,format=yuv420p[v];[0:a]loudnorm=I=-18:TP=-2,aresample=48000[a]", "-map", "[v]", "-map", "[a]"] + (["-t", e] if e else []) + ["-c:v", "libx264", "-crf", "20", "-c:a", "aac", "-ac", "2", str(W / f"{s}.mp4")], check=True); parts.append(f"file '{s}.mp4'")
(W / "list.txt").write_text("\n".join(parts)); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", "-movflags", "+faststart", str(ROOT / sys.argv[1])], cwd=W, check=True)
