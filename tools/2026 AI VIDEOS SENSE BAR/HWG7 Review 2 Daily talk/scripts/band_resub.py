r"""band_resub.py：把已定案的 v4 改成「字幕條版」（12/13 老師同意建議③，和 HWG5 Review 2 v2 同一個版面）。
不重組全片：拿 final/HWG7R2_1080p_nosub.mp4＋work/assemble/subs.ass（v4 同時產生），
畫面縮到 84 %（1618×910）放上方、兩側補模糊暗化的畫面、下方 170 px 深色字幕條，字幕置中在條裡（太長的句子縮字，維持一行）。
原本的 v4 字幕版先移到 final/v4/。輸出 final/HWG7R2_{1080p,720p}_sub.mp4（無字幕版不變）。
  python scripts/band_resub.py
"""
import re, shutil, subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

FILM = Path(__file__).resolve().parents[1]; OUT = FILM / "final"; P = "HWG7R2"
W, H, BAND = 1920, 1080, 170
PH = H - BAND; PW = round(W * PH / H) // 2 * 2; SUB_Y = PH + BAND // 2 - 4
FONT = ImageFont.truetype(str(FILM / "fonts" / "ComicRelief-Bold.ttf"), 88)
d = ImageDraw.Draw(Image.new("RGB", (8, 8)))

v4 = OUT / "v4"; v4.mkdir(exist_ok=True)
for tag in ("1080p_sub", "720p_sub"):
    src = OUT / f"{P}_{tag}.mp4"
    if not (v4 / src.name).exists(): shutil.copy2(src, v4 / src.name)

ass_in = (FILM / "work" / "assemble" / "subs.ass").read_text(encoding="utf-8-sig")
out_lines = []
for ln in ass_in.splitlines():
    if ln.startswith("Dialogue:"):
        head, text = ln.split(",,0,0,0,,", 1)
        plain = re.sub(r"\{[^}]*\}", "", text).strip()
        wd = d.textlength(plain, font=FONT)
        tagx = f"{{\\an5\\pos({W // 2},{SUB_Y})" + (f"\\fs{int(88 * 1800 / wd)}" if wd > 1800 else "") + "}"
        ln = f"{head},,0,0,0,,{tagx}{text}"
    out_lines.append(ln)
ass = FILM / "work" / "assemble" / "subs_band.ass"; ass.write_text("\n".join(out_lines) + "\n", encoding="utf-8-sig")

nosub = OUT / f"{P}_1080p_nosub.mp4"; sub = OUT / f"{P}_1080p_sub.mp4"
fdir = (FILM / "fonts").as_posix().replace(":", "\\:"); assp = ass.as_posix().replace(":", "\\:")
fc = (f"[0:v]split[a][b];[b]gblur=sigma=40,colorchannelmixer=rr=0.45:gg=0.45:bb=0.45,"
      f"drawbox=x=0:y={PH}:w={W}:h={BAND}:color=0x101622:t=fill[bg];[a]scale={PW}:{PH}:flags=lanczos[fg];"
      f"[bg][fg]overlay={(W - PW) // 2}:0,ass='{assp}':fontsdir='{fdir}'[v]")
subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(nosub), "-filter_complex", fc, "-map", "[v]", "-map", "0:a",
                "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-c:a", "copy", str(sub)], check=True)
subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(sub), "-vf", "scale=1280:720:flags=lanczos",
                "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-c:a", "aac", "-b:a", "128k", str(OUT / f"{P}_720p_sub.mp4")], check=True)
print("done:", sub.name, f"{P}_720p_sub.mp4", "; v4 subtitled kept in final/v4/")
