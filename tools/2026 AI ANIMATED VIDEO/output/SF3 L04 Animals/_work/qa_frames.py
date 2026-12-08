"""Contact sheet of a clip: one frame every STEP seconds, labelled with the time.

usage: python qa_frames.py <clip.mp4> <out.jpg> [step=0.25] [cols=8]
"""
import subprocess, sys, pathlib, tempfile
from PIL import Image, ImageDraw, ImageFont

FONT = "C:/Users/User/AppData/Local/Microsoft/Windows/Fonts/ComicRelief-Bold.ttf"


def main(clip, out, step=0.25, cols=8):
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", clip],
                               capture_output=True, text=True).stdout)
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="qa_"))
    subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", clip, "-vf", f"fps=1/{step},scale=400:-1",
                    str(tmp / "f%04d.png")], check=True)
    fs = sorted(tmp.glob("f*.png"))
    w, h = Image.open(fs[0]).size
    rows = (len(fs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w, rows * (h + 26)), "white")
    d = ImageDraw.Draw(sheet)
    f = ImageFont.truetype(FONT, 20)
    for i, p in enumerate(fs):
        x, y = (i % cols) * w, (i // cols) * (h + 26)
        sheet.paste(Image.open(p), (x, y + 26))
        d.text((x + 6, y + 2), f"{i * step:.2f}s", font=f, fill=(200, 40, 20))
    sheet.save(out, quality=88)
    print(f"{len(fs)} frames, {dur:.2f}s -> {out}")


if __name__ == "__main__":
    a = sys.argv
    main(a[1], a[2], float(a[3]) if len(a) > 3 else 0.25, int(a[4]) if len(a) > 4 else 8)
