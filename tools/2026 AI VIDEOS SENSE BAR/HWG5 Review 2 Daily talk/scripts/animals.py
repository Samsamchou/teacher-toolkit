r"""Cartoon animals for 〈Where Are the Animals?〉 with Codex image generation (0 points).
  python scripts/animals.py lineup [A B]      -> concepts/animals_A.png, animals_B.png (style options for the teacher)
  python scripts/animals.py poses [names]     -> tripo/<pose>.png ; backs -> tripo/monkey_back.png
Uses codex_ref() of the HWG7 film (same cast = same style reference)."""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]; H7 = FILM.parent / "HWG7 Review 2 Daily talk"
sys.path.insert(0, str(H7 / "scripts"))
import concepts as C  # noqa: E402
from concepts import codex_ref  # noqa: E402
C.WORK = C.WORK.with_name("hwg5r2_codex")

STYLE = ("High-end 3D animated feature film CG render (Pixar / Disney style), exactly the same rendering style, materials, big glossy "
         "eyes and friendly face design language as the two characters in the reference images. Soft studio light. Fully original designs. "
         "No text, no letters, no logos anywhere.")
LOOK = {
 "A": "natural animal proportions, gently simplified and cute: soft short fur, slightly bigger heads, big shiny dark eyes, small smiles",
 "B": "very round, chubby, toy-like baby-animal proportions: extra big heads, short legs, huge shiny eyes, plush-like fur, small smiles",
}


def lineup(keys):
    jobs = []
    for k in keys or LOOK:
        p = ("Animal character line-up for a children's animated short. Five subjects standing side by side on one floor line, full body, "
             "nothing cropped, seen from a slight three-quarter front view, left to right: "
             "(1) the boy from reference image 1, unchanged, for scale; "
             "(2) ONE friendly golden-brown lion with a full reddish-brown mane, standing on four legs, shoulder as high as the boy's waist, mouth closed, not scary; "
             "(3) ONE chestnut-brown horse with a cream mane and tail, standing on four legs, back as high as the boy's chest; "
             "(4) ONE small brown monkey with a light tan face, ears and belly and a long curly tail, standing upright on two legs, as high as the boy's hip; "
             "(5) ONE small soft-gray koala with big fluffy ears, white chest and a black nose, sitting on the floor, as high as the boy's knee. "
             f"Animal design: {LOOK[k]}. Exactly one boy and exactly four animals, no others. Plain light-gray studio background, soft floor shadows, no props.\n\nStyle: {STYLE}")
        jobs.append((f"animals_{k}", p, [H7 / "concepts/ref_jay.png", H7 / "concepts/ref_zibo.png"], FILM / "concepts" / f"animals_{k}.png"))
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda j: codex_ref(*j), jobs): print(r, flush=True)


# ---- single-subject images for Tripo (teacher 12/12: design A) ----
SAME = "Redraw exactly the animal in reference image 1: same face, colours, fur, proportions and cute style. "
VIEW = ("Whole animal in frame with a margin on every side, nothing cropped, nothing hidden. Plain flat light-gray background, even soft lighting, "
        "no floor shadow, no props, no other animals or people.")
TQ = "Three-quarter front view from slightly above, head turned straight ahead along the body, all four legs clearly separated and visible, tail clearly visible and away from the body. "
POSES = {
 "monkey_front": ("monkey", "Straight front view, standing upright on two legs in a symmetrical A-pose: arms held about 45 degrees away from the body, both hands OPEN with "
                  "fingers apart (nothing held, hands not on the hips), legs straight and slightly apart, feet flat. Friendly closed-mouth smile. The long curly tail curls out to one side behind him. "),
 "lion_stand": ("lion", TQ + "The lion stands on four straight legs in a calm walking-ready stance, mouth closed, gentle smile. "),
 "lion_sit": ("lion", "Three-quarter front view. The lion SITS upright like a dog: hindquarters on the floor, front legs straight, both front paws on the floor, head up looking ahead, "
              "mouth closed, calm gentle face, tail lying on the floor beside him, clearly visible. "),
 "lion_lie": ("lion", "Three-quarter front view. The lion LIES DOWN on his belly: chest and belly on the floor, both front legs stretched forward on the floor, hind legs folded beside the body, "
              "head up, relaxed happy closed-mouth smile, tail lying on the floor, clearly visible. "),
 "horse_stand": ("horse", TQ + "The horse stands on four straight legs, calm, mouth closed, gentle smile, ears up. "),
 "koala_sit": ("koala", "Straight front view, sitting on the floor, both short arms stretched a little FORWARD and apart as if ready for a hug, paws open, legs forward, happy smile with closed mouth. "),
}


def poses(names):
    jobs = [(n, SAME + "Show ONE single animal only. " + d + VIEW + f"\n\nStyle: {STYLE}", [FILM / "concepts" / f"ref_{a}.png"], FILM / "tripo" / f"{n}.png")
            for n, (a, d) in POSES.items() if not names or n in names]
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda j: codex_ref(*j), jobs): print(r, flush=True)


def backs(names):
    p = ("Reference image 1 is the straight FRONT view of a cartoon monkey. Draw the same monkey in exactly the same pose, size and position seen straight from BEHIND (180 degrees): "
         "back of the head with the same tuft, back of the ears, brown back, the tail attached at the lower back and curling out to the opposite side of the image, backs of both open hands. No face visible. "
         + VIEW + f"\n\nStyle: {STYLE}")
    print(codex_ref("monkey_back", p, [FILM / "tripo" / "monkey_front.png"], FILM / "tripo" / "monkey_back.png"))


if __name__ == "__main__":
    {"lineup": lineup, "poses": poses, "backs": backs}[sys.argv[1]](sys.argv[2:])
