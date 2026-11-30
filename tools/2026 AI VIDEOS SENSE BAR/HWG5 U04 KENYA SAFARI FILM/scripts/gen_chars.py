"""Character sheets (safari outfits) with Codex CLI -> chars/<name>.png, chars/_sheet.jpg
  python scripts/gen_chars.py [teddy amber abu amani amani_b]   (default: all missing)
Codex cannot write to G:, so each job runs in a C: temp folder; at most 3 in parallel."""
import shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw

FILM = Path(__file__).resolve().parents[1]
OLD = FILM.parent / "HWG 7 U04 FILM" / "chars"
AMANI = FILM.parents[1] / "MIKE ESCPAEROOM" / "hwg5-u04-safari-count" / "kenya-film" / "refs" / "tpose_amani.png"
WORK = Path(tempfile.gettempdir()) / "kenya_safari_codex"
STYLE = ("Japanese anime cel-shaded style: clean confident line art, flat cel shading with soft gradients, expressive large eyes, "
         "high-quality TV anime key-visual finish. Character turnaround sheet in 16:9 landscape: the SAME single character shown full body "
         "twice, front view on the left and three-quarter view on the right, standing in a friendly neutral pose with both arms relaxed at "
         "the sides and open hands, same scale, feet fully visible, plain light gray background, generous margins. Mouth gently closed in a "
         "small smile. The image contains no writing of any kind, no logos, no badges, no watermark, no other characters.")
KEEP = "Keep exactly the same face, hair, body proportions and drawing style as the attached sheet; change only the clothes."
AM = ("Amani, a 10-year-old Kenyan girl. Keep her identity and school clothes from the attached doll reference: dark brown skin, very short "
      "black curly hair, big brown eyes, warm smile, dark green V-neck sweater with white trim over a white collared shirt, grey pleated "
      "skirt, white socks, black shoes. Use the reference only for identity and clothes; redraw her as a flat anime child, not a doll or "
      "3D model, with the same body proportions as the second attached sheet (a child about 10 years old). ")
JOBS = {
    "teddy": (f"Teddy, a 10-year-old boy. {KEEP} New safari outfit: khaki short-sleeved safari shirt with two chest pockets, dark brown "
              "knee-length shorts, beige socks, brown ankle boots, no hat at all and nothing around the neck or on the back, bare hands with five fingers.",
              [OLD / "teddy.png"]),
    "amber": (f"Amber, a 10-year-old girl. {KEEP} She keeps her round red-framed glasses and long light-brown hair tied back. Remove the Santa "
              "hat and scarf. New safari outfit: soft floppy beige cotton bush hat (a cloth sun hat with a soft flexible brim, NOT a hard pith helmet), light-blue short-sleeved shirt, khaki vest, blue jeans, navy ankle "
              "boots, bare hands with five fingers.", [OLD / "amber.png"]),
    "abu": (f"Abu, a small friendly white robot child. {KEEP} Replace the red winter scarf with a khaki safari neckerchief tied at the neck. "
            "The glowing light-blue heart, light-blue ear modules and joint rings stay the same. The neckerchief has only its two short front tips and nothing hangs behind the back. Draw the fingers cleanly with clear gaps.", [OLD / "abu.png"]),
    "amani": (AM, [AMANI, OLD / "amber.png"]),
    "amani_b": (AM + "Add a yellow fabric headband and tiny round gold stud earrings.", [AMANI, OLD / "amber.png"]),
}


def one(name):
    prompt, refs = JOBS[name]
    d = WORK / name
    shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True)
    args = []
    for i, r in enumerate(refs):
        im = Image.open(r).convert("RGBA")
        bg = Image.new("RGBA", im.size, (205, 205, 205, 255)); bg.alpha_composite(im)
        bg.convert("RGB").save(d / f"ref{i}.png"); args += ["-i", f"ref{i}.png"]
    full = (f"Use your built-in image generation tool to create one image.\n\nCharacter: {prompt} {STYLE}\n\n"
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
    (FILM / "chars").mkdir(exist_ok=True); (FILM / "prompts").mkdir(exist_ok=True)
    shutil.copy(d / "out.png", FILM / "chars" / f"{name}.png")
    (FILM / "prompts" / f"{name}.txt").write_text(full, encoding="utf-8")
    return f"{name} OK"


if __name__ == "__main__":
    names = sys.argv[1:] or [n for n in JOBS if not (FILM / "chars" / f"{n}.png").exists()]
    with ThreadPoolExecutor(3) as ex:
        for m in ex.map(one, names): print(m, flush=True)
    have = [n for n in JOBS if (FILM / "chars" / f"{n}.png").exists()]
    sheet = Image.new("RGB", (1920, 540 * ((len(have) + 1) // 2)), "white"); dr = ImageDraw.Draw(sheet)
    for i, n in enumerate(have):
        im = Image.open(FILM / "chars" / f"{n}.png").convert("RGB"); im.thumbnail((960, 540))
        x, y = i % 2 * 960, i // 2 * 540
        sheet.paste(im, (x, y)); dr.text((x + 12, y + 8), n, fill="black")
    sheet.save(FILM / "chars" / "_sheet.jpg", quality=90)
