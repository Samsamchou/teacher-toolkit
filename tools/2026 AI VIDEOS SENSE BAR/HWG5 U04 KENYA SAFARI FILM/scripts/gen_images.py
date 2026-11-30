"""Scene masters and first frames with Codex CLI (C: temp folder, at most 3 in parallel).
  python scripts/gen_images.py masters [plain jeep]   -> masters/<name>.png (default: missing ones)
  python scripts/gen_images.py frames S05 S06         -> frames/<id>.png
  python scripts/gen_images.py sheet masters|frames   -> <dir>/_sheet.jpg
An existing image is moved to <dir>/_history before it is replaced."""
import json, shutil, subprocess, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw

FILM = Path(__file__).resolve().parents[1]
CFG = json.loads((FILM / "shots.json").read_text(encoding="utf-8"))
WORK = Path(tempfile.gettempdir()) / "kenya_safari_codex"
SIZE = (1536, 864)


def codex_image(name, prompt, refs, dst):
    d = WORK / f"{name}_{int(time.time())}"
    d.mkdir(parents=True)
    args = []
    for i, r in enumerate(refs):
        shutil.copy(r, d / f"ref{i}.png"); args += ["-i", f"ref{i}.png"]
    full = (f"Use your built-in image generation tool to create one image.\n\n{prompt}\n\n"
            "Save the PNG as out.png in the current directory. Reply with the saved file path only.")
    codex = shutil.which("codex.cmd") or shutil.which("codex")
    try:
        r = subprocess.run([codex, "exec", "--skip-git-repo-check", "-s", "workspace-write", *args, "-"], cwd=d, input=full,
                           capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=900)
        (d / "log.txt").write_text(r.stdout + r.stderr, encoding="utf-8")
    except subprocess.TimeoutExpired:
        return f"{name} TIMEOUT"
    if not (d / "out.png").exists():
        return f"{name} FAILED {d / 'log.txt'}"
    im = Image.open(d / "out.png").convert("RGB"); w, h = im.size
    tw = min(w, int(h * 16 / 9)); th = int(tw * 9 / 16)
    im = im.crop(((w - tw) // 2, (h - th) // 2, (w - tw) // 2 + tw, (h - th) // 2 + th)).resize(SIZE, Image.LANCZOS)
    dst.parent.mkdir(exist_ok=True)
    if dst.exists():
        (dst.parent / "_history").mkdir(exist_ok=True)
        shutil.move(dst, dst.parent / "_history" / f"{dst.stem}_{int(time.time())}.png")
    im.save(dst)
    dst.with_suffix(".prompt.txt").write_text(prompt + "\nrefs: " + ", ".join(Path(r).name for r in refs), encoding="utf-8")
    return f"{name} OK"


def masters(names):
    names = names or [n for n in CFG["masters"] if not (FILM / "masters" / f"{n}.png").exists()]
    return [(f"master_{n}", f"Scene master background for an animated film. {CFG['masters'][n]}\n\nStyle: {CFG['master_style']}", [],
             FILM / "masters" / f"{n}.png") for n in names]


def frames(ids):
    jobs = []
    for s in CFG["shots"]:
        if s["id"] not in ids: continue
        refs = [FILM / "masters" / f"{s['scene']}.png"] + [FILM / "chars" / f"{c}.png" for c in s.get("refs", [])]
        who = "; ".join(f"Image {i + 2} is the character sheet of {CFG['chars'][c]}" for i, c in enumerate(s.get("refs", [])))
        extra = [FILM / p for p in s.get("extra_refs", [])]
        ex = "".join(f" Image {len(refs) + i + 1}: {t}." for i, t in enumerate(s.get("extra_notes", [])))
        p = (f"First frame of a film shot. Image 1 is the scene background: keep its place, light and drawing style. {who}.{ex} Match each "
             f"character sheet exactly (face, hair, clothes, proportions).\n\nShot: {s['frame']}\n\nStyle: {CFG['style']}")
        jobs.append((s["id"], p, refs + extra, FILM / "frames" / f"{s['id']}.png"))
    return jobs


def sheet(kind):
    fs = sorted(p for p in (FILM / kind).glob("*.png"))
    out = Image.new("RGB", (1800, 506 * ((len(fs) + 1) // 2)), "white"); dr = ImageDraw.Draw(out)
    for i, f in enumerate(fs):
        x, y = i % 2 * 900, i // 2 * 506
        out.paste(Image.open(f).convert("RGB").resize((900, 506)), (x, y))
        dr.rectangle((x, y, x + 110, y + 24), fill="black"); dr.text((x + 8, y + 6), f.stem, fill="white")
    out.save(FILM / kind / "_sheet.jpg", quality=90)


if __name__ == "__main__":
    cmd, rest = sys.argv[1], sys.argv[2:]
    if cmd == "sheet":
        sheet(rest[0])
    else:
        with ThreadPoolExecutor(3) as ex:
            for m in ex.map(lambda j: codex_image(*j), masters(rest) if cmd == "masters" else frames(rest)): print(m, flush=True)
        sheet(cmd)
