"""第二集合成：python src/assemble.py v1 → renders/final/ 全片＋2 支單獨影片（講解；故事＋時間軸＋題目），字幕版＋聽力版，各 1080p／720p，−16 LUFS。
來源：字幕版 explain-trial-v3／story-trial-v1／quiz-trial-v2；聽力版 *-listening（各程式加 --nokara）。
接點：全片剪掉故事段開頭 2.35 秒標題（講解片尾已有 KEN'S DAY），從雪白淡入；故事→時間軸黑場淡入；片尾停格 1 秒再淡出。"""
import re, subprocess, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent; R = ROOT/"renders"; P = R/"parts"; OUT = R/"final"; P.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True); VER = sys.argv[1] if len(sys.argv) > 1 else "v1"
SRC = {"": ("explain-trial-v3", "story-trial-v1", "quiz-trial-v2"), "-listening": ("explain-listening", "story-listening", "quiz-listening")}; CUT = 2.35
def run(*a): subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", *map(str, a)], check=True)
def lufs(f): return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-i", str(f), "-af", "ebur128", "-vn", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="ignore").stderr)[-1])
def dur(f): return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)], capture_output=True, text=True).stdout)
def part(src, dst, v="", a="", ss=0.0):
    """統一規格＋量兩次響度補增益（alimiter 會吃掉一點，所以第二次再補差額）；影像音訊長度對齊到整格。"""
    if dst.exists() and dst.stat().st_mtime > src.stat().st_mtime: return dst   # 來源沒變就沿用
    n = round((dur(src) - ss + (1.0 if "tpad" in v else 0))*30); g = -16.0 - lufs(src)
    for k in range(2):
        run("-ss", ss, "-i", src, "-vf", f"fps=30,scale=1920:1080:flags=lanczos{v},format=yuv420p", "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:level=false,aresample=48000{a},apad", "-frames:v", n, "-t", f"{n/30:.4f}", "-ac", 2, "-c:v", "libx264", "-crf", 18, "-preset", "medium", "-c:a", "aac", "-b:a", "192k", dst)
        d = -16.0 - lufs(dst)
        if abs(d) < 0.15: break
        g += d
    return dst
def join(ps, dst):
    run(*[x for p in ps for x in ("-i", p)], "-filter_complex", "".join(f"[{i}:v][{i}:a]" for i in range(len(ps))) + f"concat=n={len(ps)}:v=1:a=1[v][a]", "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", 18, "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", dst)
for tag, (e, s, q) in SRC.items():
    e, s, q = (R/f"{x}.mp4" for x in (e, s, q)); qd = dur(q)
    pe = part(e, P/f"explain{tag}.mp4"); ps = part(s, P/f"story{tag}.mp4"); pc = part(s, P/f"story-cut{tag}.mp4", ",fade=t=in:st=0:d=0.5:color=0xE8EEFA", ",afade=t=in:d=0.2", CUT)
    pq = part(q, P/f"quiz{tag}.mp4", f",tpad=stop_mode=clone:stop_duration=1,fade=t=in:st=0:d=0.4,fade=t=out:st={qd + 0.4:.2f}:d=0.55")
    for name, ps_ in ((f"verbs2-full-{VER}{tag}", (pe, pc, pq)), (f"verbs2-1-explain-{VER}{tag}", (pe,)), (f"verbs2-2-story-quiz-{VER}{tag}", (ps, pq))):
        f = OUT/f"{name}.mp4"; fresh = f.exists() and all(f.stat().st_mtime > p.stat().st_mtime for p in ps_)
        if fresh: print(f.name, "沿用"); continue
        join(ps_, f); run("-i", f, "-vf", "scale=1280:720:flags=lanczos", "-c:v", "libx264", "-crf", 23, "-preset", "medium", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", OUT/f"{name}-720p.mp4")
        print(f.name, round(dur(f), 2), "s", lufs(f), "LUFS", round(f.stat().st_size/1e6, 1), "MB / 720p", round((OUT/f"{name}-720p.mp4").stat().st_size/1e6, 1), "MB", flush=True)
print("ALLDONE")
