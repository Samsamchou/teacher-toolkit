"""Zibo 的太空船：Codex 生一張單機 3/4 視角圖（0 點），給 Tripo 單圖建模。
用法：cd scripts && python spaceship.py  → tripo/spaceship.png
"""
from concepts import codex_ref, FILM

PROMPT = (
    "Product-style render of ONE small friendly cartoon spaceship (a flying saucer) for a children's animated film, "
    "shown alone, whole ship in frame, three-quarter view from slightly above, resting on three short landing legs. "
    "Size: about 3 meters wide, just big enough for one small alien pilot. "
    "Design: smooth rounded saucer body in soft mint green (matching the alien in the reference image) with a polished silver rim band, "
    "a clear glass dome cockpit on top (empty, no pilot inside), a round hatch door on the front side with a short fold-out ramp (closed), "
    "a ring of small round warm-yellow lights around the rim, one little antenna on top with a glowing pearl-white tip like the alien's antenna. "
    "Simple, chunky, toy-like shapes with no thin fragile parts. "
    "Style: high-end 3D animated feature film CG render (Pixar / Disney style), soft studio key light and rim light. "
    "Plain light-gray studio background, soft floor shadow, nothing else in the image. "
    "Fully original design. No text, no letters, no logos, no numbers anywhere."
)

if __name__ == "__main__":
    print(codex_ref("spaceship", PROMPT, [FILM / "concepts" / "ref_zibo.png"], FILM / "tripo" / "spaceship.png"))
