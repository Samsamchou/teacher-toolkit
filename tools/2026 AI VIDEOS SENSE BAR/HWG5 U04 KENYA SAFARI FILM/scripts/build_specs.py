"""H3 dialogue shots: h3/<id>/{spec.json, guide.wav, first.png} (same format as SF3 R1).
  python -X utf8 scripts/build_specs.py [S02 ...]
Then: python ../shanshiba-workflow-32gvram-64gram/cloud/colab_h3.py --name kenya batch h3/*/spec.json
Lines use voices_final/<id>.wav (approved) as the fixed guide track from LINE_AT seconds.
"""
import json, sys, wave
from pathlib import Path
import numpy as np, soundfile as sf
from PIL import Image

FILM = Path(__file__).resolve().parents[1]
CFG = json.loads((FILM / "shots.json").read_text(encoding="utf-8"))
SEEDS = json.loads((FILM / "seeds.json").read_text(encoding="utf-8")) if (FILM / "seeds.json").exists() else {}
SR, FPS, SIZE, LINE_AT, TAIL = 48000, 24, (1344, 768), 0.6, 1.0
STYLE = ("a clean cel-shaded 2D animation with confident line art, flat saturated colors with soft gradients and smooth expressive "
         "character animation, matching the first frame exactly")
SETTING = {"gate": "the wooden entrance gate of a Kenyan national park on a sunny morning",
           "jeep": "an open-top safari jeep parked on a red dirt road in the golden Kenyan savanna on a sunny day",
           "sunset": "a red dirt road in the Kenyan savanna at orange sunset"}
SOUND = {"gate": "Gentle savanna morning ambience: birds and a light breeze in the grass.",
         "jeep": "Gentle savanna ambience: a light breeze in dry grass and distant birds.",
         "sunset": "Calm evening savanna ambience: crickets and a soft breeze."}
VOICE = {"amani": "a friendly, bright young girl's voice", "teddy": "a bright, cheerful ten-year-old boy's voice",
         "amber": "a calm, clear ten-year-old girl's voice", "abu": "a cute, high little robot voice"}
CONSTRAINTS = ["The animation style, colors and line art stay exactly as in the first frame for the whole clip.",
               "Everyone who is in the first frame stays in the picture, and only they are in the picture.",
               "The picture stays free of captions, letters and numbers.",
               "Every character keeps the same face, hair, outfit and colors as in the first frame."]
ACT = {
 "S02": "Starting from <Picture 1>, Amani stands on the red dirt road in front of the wooden gate with her right hand raised beside her head. She waves the open hand from side to side three times, smiles warmly and introduces herself to the viewer, touching her chest lightly with her left hand on her name, then opening both hands a little on the word Welcome. Grass and leaves sway in the breeze. After the line her lips close, she keeps smiling at the viewer and lowers her hands to her sides.",
 "S03": "Starting from <Picture 1>, Amani sits in the middle of the jeep bench with one arm stretched up to the left and an open palm. She smiles with excitement, speaks to everyone in a lively way and lifts the open hand a little higher on the word safari. Teddy, Amber and Abu listen with happy closed lips and blink. The arm stays above Teddy's head. After the line her lips close, she lowers her hand to her lap and keeps smiling.",
 "S04": "Starting from <Picture 1>, Abu, the small white robot, stands behind the front bench with one finger raised. He leans forward a little, his glowing heart pulses softly, and he speaks brightly with his small mouth opening and closing, shaking the raised finger gently on the word count. Teddy and Amber look up at him with closed lips and blink. After the line his small mouth closes, he lowers his hand and nods once.",
 "S10": "Starting from <Picture 1>, Amani sits in the middle of the jeep bench and points to the right with her stretched arm. She keeps pointing while she asks her first question, then turns her face toward the viewer with raised eyebrows and asks the second question with a friendly smile. Teddy, Amber and Abu look to the right with closed lips and blink. The arm stays clear of every face. After the line her lips close and she keeps her curious smile.",
 "S12": "Starting from <Picture 1>, Amani sits beside Amber and gestures to her with an open palm. She turns her face a little more toward the viewer, asks her short question with raised eyebrows and moves the open palm slightly toward Amber. Amber keeps looking to the right with a worried face and closed lips; Teddy and Abu listen with closed lips and blink. After the line Amani's lips close and she looks at Amber kindly.",
 "S14": "Starting from <Picture 1>, Teddy sits on the left of the jeep bench and points to the left with his stretched arm. His eyes open wide, he leans forward a little, calls out the first word with surprise, then asks his question with raised eyebrows. Amani, Amber and Abu look to the left with closed lips and blink. The arm stays clear of every face. After the line his lips close and he keeps pointing with wide curious eyes.",
 "S16": "Starting from <Picture 1>, Teddy sits beside Amani and gestures to her with an open palm at chest height. He turns his face a little toward the viewer, asks his short question with raised eyebrows and moves the open palm slightly toward Amani. Amani keeps looking to the left with a worried face and closed lips; Amber and Abu listen with closed lips and blink. After the line Teddy's lips close and he looks at Amani kindly.",
 "S19": "Starting from <Picture 1>, Amber sits in the jeep, looks toward the sleeping lion far away on the right and waves her raised open hand softly from side to side. She speaks quietly and gently with a small smile, then nods once on the last words. Far away the lion keeps sleeping under the tree with its eyes closed, its body rising and falling slowly and its tail flicking once. After the line her lips close and she lowers her hand to her lap.",
 "S20": "Starting from <Picture 1>, Amani stands beside the road at sunset with three fingers raised. She looks at the viewer, speaks clearly and happily, nodding once on each animal, the raised hand moving a little with every nod and keeping three fingers up. Warm light glows on her hair and the grass sways behind her. After the line her lips close, she lowers the hand and smiles proudly.",
 "S21": "Starting from <Picture 1>, Teddy stands on the left with one hand flat on his chest and looks at Amani on the right. He speaks with a big grateful smile, his eyebrows rising on the word great, then gives a small polite bow of his head while he thanks her. Amani smiles and nods once with closed lips; Amber and Abu behind smile with closed lips and blink. After the line Teddy's lips close and he keeps smiling at Amani.",
 "S22": "Starting from <Picture 1>, Amani stands on the red dirt road at sunset with her right hand raised beside her head. She waves the open hand from side to side, smiles warmly and says goodbye to the viewer. The sun glows behind her and the grass sways. After the line her lips close, she keeps waving gently twice more and keeps her warm smile.",
}


def frames_for(d):
    n = 0
    while 17 * n + 5 < d * FPS:
        n += 1
    return 17 * n + 5


def build(s):
    od = FILM / "h3" / s["id"]
    od.mkdir(parents=True, exist_ok=True)
    Image.open(FILM / "frames" / f"{s['id']}.png").convert("RGB").resize(SIZE, Image.LANCZOS).save(od / "first.png")
    who, text = s["line"]
    w, sr = sf.read(str(FILM / "voices_final" / f"{s['id']}.wav"), dtype="float32")
    assert sr == SR
    w = np.clip(w * (0.13 / float(np.sqrt(np.mean(w[np.abs(w) > 0.01 * np.abs(w).max()] ** 2)))), -0.95, 0.95)
    secs = frames_for(LINE_AT + len(w) / SR + TAIL) / FPS
    buf = np.zeros(int(secs * SR), dtype=np.float32)
    st = int(LINE_AT * SR); buf[st:st + len(w)] = w[: len(buf) - st]
    with wave.open(str(od / "guide.wav"), "wb") as g:
        g.setnchannels(1); g.setsampwidth(2); g.setframerate(SR)
        g.writeframes((buf * 32767).astype("<i2").tobytes())
    spec = dict(duration=round(secs - 0.02, 3), size=list(SIZE), seed=SEEDS.get(s["id"], 20261130), steps=14, draft=True,
                style=STYLE, setting=SETTING[s["scene"]], first_frame="first.png",
                subjects=[dict(key=k, desc=CFG["chars"][k], voice=VOICE[k]) for k in s["refs"]],
                audio={"fixed": {"file": "guide.wav"}},
                shots=[dict(camera="The camera holds a static shot on a tripod.", action=ACT[s["id"]],
                            dialogue=[dict(subject=who, line=text, lang="English", after="Right after the line the speaker's lips close and stay closed.")])],
                constraints=CONSTRAINTS, soundscape=SOUND[s["scene"]], music="N/A")
    (od / "spec.json").write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding="utf-8")
    return f"{s['id']} {secs:.2f}s {len(ACT[s['id']].split())} words"


if __name__ == "__main__":
    only = sys.argv[1:]
    for s in CFG["shots"]:
        if s["id"] in ACT and (not only or s["id"] in only):
            print(build(s))
