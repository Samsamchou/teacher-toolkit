# -*- coding: utf-8 -*-
"""用 Codex CLI 生繪本頁圖（定裝照當參考圖），轉成 WebP 放進網站。

用法：python scripts/gen_images.py friends p08 bike p03 [--force]
      python scripts/gen_images.py friends all
      頁碼 cover／p01…；同時跑 --jobs 個（預設 3）。
Codex 不能寫 G 槽，所以在 C 槽暫存資料夾生圖，再複製回來。
"""
import json
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "storybook" / "books"
ART = ROOT / "art"
REF = ART / "chars_v1.png"
WORK = Path.home() / "AppData/Local/Temp/social-storybook-gen"
MODEL = "gpt-6.1-sol"  # config.toml 預設模型 ChatGPT 帳號不能用

STYLE = (
    "Style: warm hand-painted watercolor children's picture-book illustration, soft paper texture, "
    "gentle outlines, bright friendly colors, NOT anime, NOT 3D, NOT photorealistic. "
    "Landscape 3:2 composition, main action in the center, keep the bottom 15% calm and simple."
)
CHARS = (
    "Recurring characters MUST match the attached character sheet exactly: "
    "Xiao Yu = Taiwanese boy about 11, short messy black hair, yellow-orange T-shirt, navy shorts, white sneakers, green backpack. "
    "Captain Taiwan = friendly Taiwanese man, teal-blue captain jacket with gold buttons, teal captain cap, beige trousers, brown boots, "
    "round white chest badge with a green Taiwan-island silhouette. Hands natural with five fingers."
)
NO_TEXT = (
    "ABSOLUTELY NO text, letters, numbers, words, signs with writing, labels, logos or watermarks anywhere. "
    "Signs, papers and price tags must be blank."
)


def prompt_for(scene):
    return (
        "Use your built-in image generation tool to create ONE landscape image (3:2, 1536x1024) "
        "and save it as OUT.png in the current directory.\n\n"
        f"Scene: {scene}\n\n{STYLE}\n{CHARS}\n{NO_TEXT}\n"
        "Reply with the saved file path only."
    )


def job(book, key, force):
    data = json.loads((SITE / book / "book.json").read_text(encoding="utf-8"))
    if key == "cover":
        scene, name = data["cover"]["scene"], "cover"
    else:
        n = int(key[1:])
        scene, name = data["pages"][n - 1]["scene"], f"p{n:02d}"
    dst = SITE / book / "img" / f"{name}.webp"
    if dst.exists() and not force:
        return f"{book}/{name} 已有，略過"
    wd = WORK / f"{book}-{name}"
    if wd.exists():
        shutil.rmtree(wd)
    wd.mkdir(parents=True)
    log = wd / "log.txt"
    with open(log, "w", encoding="utf-8") as f:
        subprocess.run(
            ["codex.cmd", "exec", "--skip-git-repo-check", "-s", "workspace-write", "-m", MODEL,
             "-i", str(REF), "-"],
            input=prompt_for(scene), cwd=wd, stdout=f, stderr=subprocess.STDOUT,
            text=True, encoding="utf-8", timeout=900,
        )
    png = wd / "OUT.png"
    if not png.exists():
        return f"{book}/{name} 失敗，看 {log}"
    keep = ART / "png" / book
    keep.mkdir(parents=True, exist_ok=True)
    shutil.copy(png, keep / f"{name}.png")
    im = Image.open(png).convert("RGB")
    im.thumbnail((1536, 1024))
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, "WEBP", quality=82)
    return f"{book}/{name} OK {im.size} {dst.stat().st_size // 1024} KB"


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    jobs = 3
    for a in sys.argv:
        if a.startswith("--jobs="):
            jobs = int(a.split("=")[1])
    todo = []
    for book, key in zip(args[::2], args[1::2]):
        if key == "all":
            data = json.loads((SITE / book / "book.json").read_text(encoding="utf-8"))
            todo += [(book, "cover")] + [(book, f"p{p['n']:02d}") for p in data["pages"]]
        else:
            todo.append((book, key))
    with ThreadPoolExecutor(jobs) as ex:
        for r in ex.map(lambda t: job(t[0], t[1], force), todo):
            print(r, flush=True)


if __name__ == "__main__":
    main()
