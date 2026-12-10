"""Character-cast concepts (3 options) with Codex CLI built-in image generation (0 points).

  python scripts/concepts.py [A B C]   -> concepts/cast_<X>.png
Codex cannot write to G:, so each job runs in a temp folder on C: and the PNG is copied back.
"""
import shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

FILM = Path(__file__).resolve().parents[1]
WORK = Path(tempfile.gettempdir()) / "hwg7r2_codex"

STYLE = ("High-end 3D animated feature film CG render (Pixar / Disney style): realistic proportions for 12-year-old kids, "
         "soft subsurface skin, detailed fabric and hair materials, soft studio key light and rim light, shallow depth of field. "
         "All characters are fully original designs. No text, no letters, no logos anywhere in the image.")

CASTS = {
 "A": ("Max: sporty Taiwanese 12-year-old boy, spiky black hair, red hooded zip jacket over a white T-shirt, navy shorts, sneakers. "
       "Mia: bookish Taiwanese 12-year-old girl, long black ponytail, round glasses, mustard-yellow cardigan, denim skirt, white sneakers. "
       "Zibo: small friendly alien about the kids' waist height, round mint-green body like a soft water drop, big shiny black eyes, "
       "one antenna with a glowing tip, short arms with three rounded fingers, tiny silver space boots."),
 "B": ("Jay: cheerful Taiwanese 12-year-old boy, short black hair under a blue baseball cap worn backwards, blue track jacket, gray joggers. "
       "Nina: lively Taiwanese 12-year-old girl, chin-length bob with a star hair clip, pink hoodie, purple leggings, high-top sneakers. "
       "Pip: small playful alien, lavender jelly-like body, two eye stalks with big cute eyes, four short arms, a little backpack-style jet pack."),
 "C": ("Ethan: curious Taiwanese 12-year-old boy, wavy black hair, green school polo shirt, khaki shorts, a small camera bag across his chest. "
       "Lily: kind Taiwanese 12-year-old girl, two low braids, light-blue sweater, white skirt, a book under her arm. "
       "Bobo: round orange alien the size of a beach ball, big single friendly eye, two tiny feet, little arms, a clear bubble helmet."),
}


def codex_image(name, prompt, dst):
    d = WORK / name
    shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True)
    full = (f"Use your built-in image generation tool to create one image.\n\n{prompt}\n\n"
            f"Save the PNG as out.png in the current directory. Reply with the saved file path only.")
    codex = shutil.which("codex") or shutil.which("codex.cmd")
    r = subprocess.run([codex, "exec", "--skip-git-repo-check", "-s", "workspace-write", "-"], cwd=d,
                       input=full, capture_output=True, text=True, encoding="utf-8", errors="replace")
    (d / "log.txt").write_text(r.stdout + r.stderr, encoding="utf-8")
    out = d / "out.png"
    if not out.exists():
        return f"{name} FAILED (log: {d / 'log.txt'})"
    dst.parent.mkdir(parents=True, exist_ok=True)
    Image.open(out).convert("RGB").save(dst)
    dst.with_suffix(".prompt.txt").write_text(prompt, encoding="utf-8")
    return f"{name} OK"


def main(keys):
    jobs = []
    for k in keys or CASTS:
        p = (f"Character line-up for a children's English-class animated short: three characters standing side by side, "
             f"full body from head to shoes, facing the camera, relaxed A-pose with arms slightly away from the body and open hands "
             f"(fingers relaxed, not fists). Left to right: {CASTS[k]} Friendly smiles. Plain light-gray studio background, "
             f"soft floor shadow, no props except those described.\n\nStyle: {STYLE}")
        jobs.append((f"cast_{k}", p, FILM / "concepts" / f"cast_{k}.png"))
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda j: codex_image(*j), jobs):
            print(r, flush=True)



# ---- single-character model sheets for Tripo (front A-pose) ----
CHARS = {
 "jay": ("concepts/ref_jay.png", "Jay, a cheerful Taiwanese 12-year-old boy: short black hair under a blue baseball cap worn backwards, "
         "blue zip track jacket with white side stripes over a light-gray T-shirt, gray jogger pants with cargo pockets, gray-and-white sneakers."),
 "nina": ("concepts/ref_nina.png", "Nina, a lively Taiwanese 12-year-old girl: chin-length black bob with a gold star hair clip, pink hoodie, "
          "purple leggings, purple high-top sneakers."),
 "zibo": ("concepts/ref_zibo.png", "Zibo, a small friendly alien about waist height of a 12-year-old: round mint-green body shaped like a soft water drop, "
          "big shiny black eyes, small smiling mouth, one thin antenna on top with a glowing yellow ball tip, two short arms with three "
          "rounded fingers, two short legs in tiny silver space boots."),
}


def sheets(names):
    jobs = []
    for n, (ref, desc) in CHARS.items():
        if names and n not in names:
            continue
        p = (f"Character model sheet for 3D modeling (image-to-3D reference). Redraw exactly the character in the attached reference image: "
             f"same face, hair, proportions, colors and costume. {desc} "
             f"Show the same character twice side by side, full body from head to shoes, nothing cropped: left = straight front view, "
             f"right = straight side view facing left. Symmetrical A-pose: arms held about 40 degrees away from the body, hands open with "
             f"fingers relaxed and slightly apart (no fists, nothing held), legs straight and slightly apart. Neutral friendly smile, mouth closed. "
             f"Plain flat light-gray background, even soft lighting, no floor shadow, no props.\n\nStyle: {STYLE}")
        jobs.append((f"sheet_{n}", p, [FILM / ref], FILM / "chars" / f"{n}.png"))
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda j: codex_ref(*j), jobs):
            print(r, flush=True)


def codex_ref(name, prompt, refs, dst):
    d = WORK / name
    shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True)
    args = []
    for i, r in enumerate(refs):
        Image.open(r).convert("RGB").save(d / f"ref{i}.png"); args += ["-i", f"ref{i}.png"]
    full = (f"Use your built-in image generation tool to create one image.\n\n{prompt}\n\n"
            f"Save the PNG as out.png in the current directory. Reply with the saved file path only.")
    codex = shutil.which("codex") or shutil.which("codex.cmd")
    r = subprocess.run([codex, "exec", "--skip-git-repo-check", "-s", "workspace-write", *args, "-"], cwd=d,
                       input=full, capture_output=True, text=True, encoding="utf-8", errors="replace")
    (d / "log.txt").write_text(r.stdout + r.stderr, encoding="utf-8")
    out = d / "out.png"
    if not out.exists():
        return f"{name} FAILED (log: {d / 'log.txt'})"
    dst.parent.mkdir(parents=True, exist_ok=True)
    Image.open(out).convert("RGB").save(dst)
    dst.with_suffix(".prompt.txt").write_text(prompt, encoding="utf-8")
    return f"{name} OK"


if __name__ == "__main__":
    a = sys.argv[1:]
    sheets(a[1:]) if a[:1] == ["sheets"] else main(a)
