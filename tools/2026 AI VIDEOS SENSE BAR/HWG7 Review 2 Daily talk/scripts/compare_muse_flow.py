r"""Muse vs Flow 並排對照片（2026-12-11 試拍）。
每個鏡頭播兩遍：第一遍放 Muse 的聲音，第二遍放 Flow 的聲音。
輸出 compare/muse_vs_flow_s17_s10.mp4（1920x1080）。
"""
import subprocess, os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "compare"
OUT.mkdir(exist_ok=True)
FONT = "C\\:/Users/User/AppData/Local/Microsoft/Windows/Fonts/ComicRelief-Bold.ttf"
FONT_R = "C\\:/Users/User/AppData/Local/Microsoft/Windows/Fonts/ComicRelief-Regular.ttf"

SHOTS = [
    ("S17", ROOT / "muse/s17/s17_selected.mp4", ROOT / "flow/s17_flow_raw.mp4"),
    ("S10", ROOT / "compare/s10_muse_flowvoice.mp4", ROOT / "flow/s10_flow_raw.mp4"),
]


def dur(p):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", str(p)]).decode().strip())


def label(txt, x, y, size, color="white", font=FONT):
    return (f"drawtext=fontfile='{font}':text='{txt}':x={x}:y={y}:"
            f"fontsize={size}:fontcolor={color}")


parts = []
for name, muse, flow in SHOTS:
    D = max(dur(muse), dur(flow))
    for side in ("Muse", "Flow"):
        out = OUT / f"_part_{name}_{side}.mp4"
        hl_m = "yellow" if side == "Muse" else "gray"
        hl_f = "yellow" if side == "Flow" else "gray"
        draw = ",".join([
            label(f"{name}", "(w-text_w)/2", 60, 72),
            label("Muse", "(960-text_w)/2", 190, 60, hl_m),
            label("Flow", "960+(960-text_w)/2", 190, 60, hl_f),
            label(f"Sound\\: {side}", "(w-text_w)/2", 860, 56, "yellow"),
            label("Muse 10 s / Flow 6 s (end frame held)", "(w-text_w)/2", 950, 36,
                  "white", FONT_R),
        ])
        aidx = 0 if side == "Muse" else 1
        fc = (
            f"[0:v]scale=956:538,tpad=stop_mode=clone:stop_duration=12,trim=0:{D},setpts=PTS-STARTPTS[l];"
            f"[1:v]scale=956:538,tpad=stop_mode=clone:stop_duration=12,trim=0:{D},setpts=PTS-STARTPTS[r];"
            f"color=c=0x1b1f2a:s=1920x1080:r=24:d={D}[bg];"
            f"[bg][l]overlay=2:271[t];[t][r]overlay=962:271,{draw},format=yuv420p[v];"
            f"[{aidx}:a]apad,atrim=0:{D},aresample=48000[a]"
        )
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(muse), "-i", str(flow),
                        "-filter_complex", fc, "-map", "[v]", "-map", "[a]",
                        "-r", "24", "-c:v", "libx264", "-crf", "20", "-preset", "medium",
                        "-c:a", "aac", "-b:a", "192k", "-ac", "2", str(out)], check=True)
        parts.append(out)

lst = OUT / "_parts.txt"
lst.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts), encoding="utf-8")
final = OUT / "muse_vs_flow_s17_s10.mp4"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
                "-c", "copy", "-movflags", "+faststart", str(final)], check=True)
for p in parts:
    p.unlink()
lst.unlink()
print(final, round(dur(final), 2), "s")
