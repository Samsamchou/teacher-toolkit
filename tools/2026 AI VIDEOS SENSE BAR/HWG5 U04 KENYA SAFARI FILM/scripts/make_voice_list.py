"""shots.json -> voices.json (line list for Colab VoxCPM2). No cost.  python -X utf8 scripts/make_voice_list.py"""
import json, re
from pathlib import Path
FILM = Path(__file__).resolve().parents[1]
U04 = json.loads((FILM.parent / "HWG 7 U04 FILM" / "voices.json").read_text(encoding="utf-8"))
S = json.loads((FILM / "shots.json").read_text(encoding="utf-8"))["shots"]
TONE = {"amani": "warm, friendly and lively, like a young safari guide", "teddy": "excited and natural", "amber": "calm, natural and friendly",
        "abu": "bright and clear", "narrator": "calm, warm storytelling"}
SPECIAL = {"S05": "curious, asking a question", "S08": "curious, asking a question", "S10": "curious, asking a question", "S12": "curious, asking a question",
           "S14": "surprised, then asking a question", "S16": "curious, asking a question", "S19": "quiet, gentle and kind", "S21": "happy and grateful"}
lines = []
for s in S:
    rows = ([s["line"]] if s.get("line") else []) + (s.get("vo") or [])
    for i, (who, text) in enumerate(rows, 1):
        lid = s["id"] if len(rows) == 1 else (s["vo_ids"][i - 1] if s.get("vo_ids") else f"{s['id']}_{i}")
        m = re.match(r"^One, two,", text)
        # numbers are made one by one so the picture can pop 1, 2, 3 with the voice
        parts = [w.capitalize() + "." for w in re.findall(r"[A-Za-z]+", text)] if m else [p for p in re.split(r"(?<=[.!?])\s+", text) if p]
        lines.append(dict(id=lid, who=who, text=text, parts=parts, gap=0.35 if m else 0.3, tone=SPECIAL.get(s["id"], TONE[who])))
V = {"version": 1, "design_text": "Hello! It's a beautiful sunny day. Let's go and see the animals together.", "takes": 5, "tempo": 0.8, "pace": "speaking slowly and very clearly for young English learners",
     "voices": {**{k: U04["voices"][k] for k in ("narrator", "teddy", "amber", "abu")},
                "amani": "A friendly, confident eleven-year-old girl with a warm, sunny, natural voice, medium-high pitch, not squeaky, very clear English"},
     "reuse_ref": ["narrator", "teddy", "amber", "abu"], "amani_seeds": [1000, 1001, 1002, 1003],
     "post": {"abu": ["robot"], "amber": ["pitch:-4"]}, "line_control": {"amber": False}, "lines": lines}
(FILM / "voices.json").write_text(json.dumps(V, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
for l in lines: print(l["id"], l["who"], l["parts"])
print(len(lines), "lines")
