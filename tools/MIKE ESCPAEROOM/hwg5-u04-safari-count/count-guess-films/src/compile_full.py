"""Count-guess films: the full compilation (RDQ spec rdq/RDQ-spec-count-guess-compilation-20261216.md, confirmed 12/16).
  title 3 s -> 7 x (Round N card 2 s + film 21 s) -> answers grid 6 s -> "We're done! Great job!" 3 s
Cards are silent; the films keep their own approved loudness (no re-normalising). Writes
out/count_animals_full.mp4, _720.mp4 and _chapters.txt.   python count-guess-films/src/compile_full.py [--cards-only]
ASCII only."""
import subprocess, sys
from pathlib import Path
from PIL import Image, ImageFilter
sys.path.insert(0, str(Path(__file__).parent))
import compose as C

ORDER = ["zebras", "koalas", "lions", "tigers", "monkeys", "elephants", "horses"]       # mixed: no "one more each time"
NUM = C.NUM; W, H = 1920, 1080; NAVY, ORANGE = C.NAVY, C.ORANGE
OUT = C.CG / "out"; WK = C.CG / "work" / "full"; WK.mkdir(parents=True, exist_ok=True)
T_TITLE, T_ROUND, T_GRID, T_END = 3.0, 2.0, 6.0, 3.0


def film_file(f): return OUT / ("%s_%d.mp4" % (f, NUM[f][1]))


def grab(f, t):
    if not film_file(f).exists(): print("MISSING film", f, "- stand-in zebras (test only)"); f = "zebras"
    p = WK / ("grab_%s_%.1f.png" % (f, t))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(t), "-i", str(film_file(f)), "-frames:v", "1", str(p)], check=True)
    return Image.open(p).convert("RGBA")


def soft_bg(im, blur=10, wash=70):
    im = im.convert("RGB").filter(ImageFilter.GaussianBlur(blur)).convert("RGBA")
    im.alpha_composite(Image.new("RGBA", im.size, (255, 255, 255, wash))); return im


def big_card(lines, pad=(120, 60), gap=18, outline=(28, 44, 88, 255)):
    strips = [C.text_runs(r, px) for r, px in lines]
    w = max(s.width for s in strips) + 2 * pad[0]; h = sum(s.height for s in strips) + gap * (len(strips) - 1) + 2 * pad[1]
    c = C.card((w, h), radius=44, fill=(255, 255, 255, 235), outline=outline, width=7); y = pad[1]
    for s in strips: c.alpha_composite(s, (int((w - s.width) / 2), y)); y += s.height + gap
    return c


def footage_frame(f):
    """a clean sharp frame (no text cards) for the answers grid"""
    for d in sorted((C.CG / "renders" / f).iterdir()):
        p = d / "f0400.png"
        if d.name.startswith("r286") and p.exists(): return Image.open(p).convert("RGB")
    return grab(f, 17.0).convert("RGB")


def cards():
    bg0 = soft_bg(footage_frame("zebras").convert("RGBA"), 14, 90)      # clean frame: no ghost text cards
    t = bg0.copy(); C.centred(t, big_card([([("How Many Animals are there?", NAVY)], 104), ([("Let's listen, watch, and count!", ORANGE)], 72)]), W / 2, H / 2)
    t.convert("RGB").save(WK / "c00_title.png")
    for i, f in enumerate(ORDER, 1):
        r = soft_bg(grab(f, 0.1), 8, 60)
        C.centred(r, big_card([([("Round ", NAVY), (str(i), ORANGE)], 150)], pad=(110, 50)), W / 2, H / 2)
        r.convert("RGB").save(WK / ("c%02d_round.png" % i))
    g = bg0.copy(); head = big_card([([("How many did you count?", NAVY)], 72)], pad=(70, 22))
    C.centred(g, head, W / 2, 50 + head.height / 2)
    tw, th, gap = 380, 214, 40
    for k, f in enumerate(ORDER):
        row, col = divmod(k, 4); n = 4 if row == 0 else 3
        x0 = (W - (n * tw + (n - 1) * gap)) / 2 + col * (tw + gap); y0 = 205 + row * 380
        fr = C.card((tw + 16, th + 16), radius=18, fill=(255, 255, 255, 255), outline=(28, 44, 88, 255), width=5)
        g.alpha_composite(fr, (int(x0 - 8), int(y0 - 8)))
        g.paste(footage_frame(f).resize((tw, th), Image.LANCZOS), (int(x0), int(y0)))
        lab = C.text_runs([(str(NUM[f][1]) + " ", ORANGE), (f, NAVY)], 60)
        lc = C.card((lab.width + 40, lab.height + 12), radius=22); C.centred(lc, lab, lc.width / 2, lc.height / 2)
        C.centred(g, lc, x0 + tw / 2, y0 + th + 52)
    g.convert("RGB").save(WK / "c08_grid.png")
    e = bg0.copy(); C.centred(e, big_card([([("We're done!", NAVY)], 120), ([("Great job!", ORANGE)], 120)]), W / 2, H / 2)
    e.convert("RGB").save(WK / "c09_end.png")


def still(png, dur, out):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-framerate", "24", "-t", str(dur), "-i", str(png),
                    "-f", "lavfi", "-t", str(dur), "-i", "anullsrc=r=48000:cl=stereo",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-r", "24",
                    "-c:a", "aac", "-b:a", "192k", "-shortest", str(out)], check=True)


def main():
    cards()
    if "--cards-only" in sys.argv: return
    parts, chap, t = [], [], 0.0
    still(WK / "c00_title.png", T_TITLE, WK / "s00.mp4"); parts.append(WK / "s00.mp4"); chap.append((0.0, "How Many Animals are there?")); t += T_TITLE
    for i, f in enumerate(ORDER, 1):
        s = WK / ("s%02d.mp4" % i); still(WK / ("c%02d_round.png" % i), T_ROUND, s); parts += [s, film_file(f)]
        chap.append((t, "Round %d" % i)); t += T_ROUND + 21.0
    still(WK / "c08_grid.png", T_GRID, WK / "s08.mp4"); parts.append(WK / "s08.mp4"); chap.append((t, "Answers")); t += T_GRID
    still(WK / "c09_end.png", T_END, WK / "s09.mp4"); parts.append(WK / "s09.mp4"); t += T_END
    args = ["ffmpeg", "-y", "-v", "error"]
    for p in parts: args += ["-i", str(p)]
    fc = "".join("[%d:v]fps=24,format=yuv420p,setsar=1[v%d];[%d:a]aresample=48000,aformat=channel_layouts=stereo[a%d];" % (k, k, k, k) for k in range(len(parts)))
    fc += "".join("[v%d][a%d]" % (k, k) for k in range(len(parts))) + "concat=n=%d:v=1:a=1[v][a]" % len(parts)
    full = OUT / "count_animals_full.mp4"
    subprocess.run(args + ["-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "slow", "-crf", "18",
                           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(full)], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(full), "-vf", "scale=1280:720:flags=lanczos", "-c:v", "libx264", "-preset", "slow",
                    "-crf", "20", "-c:a", "copy", "-movflags", "+faststart", str(OUT / "count_animals_full_720.mp4")], check=True)
    (OUT / "count_animals_full_chapters.txt").write_text(
        "\n".join("%d:%02d %s" % (int(s // 60), int(s % 60), n) for s, n in chap) + "\n", encoding="utf-8")
    print("done", full, "%.1f s" % t)


if __name__ == "__main__":
    main()
