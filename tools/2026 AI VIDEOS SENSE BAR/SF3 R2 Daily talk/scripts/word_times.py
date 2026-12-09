"""Word times for every spoken shot, measured on the selected Flow clip's own audio (voices are baked into the clips).
  python scripts/word_times.py   -> work/word_times.json  {shot: [{"w","s","e"}, ...]}  (seconds from clip start)
Whisper words are mapped onto the script words; if the counts differ, the script words are spread evenly over the
speech span Whisper found (printed as 'spread' so it can be checked)."""
import json, re, subprocess, tempfile
from pathlib import Path
import soundfile as sf
from faster_whisper import WhisperModel

FILM = Path(__file__).resolve().parents[1]
CFG = json.loads((FILM / "shots.json").read_text(encoding="utf-8"))
SEL = json.loads((FILM / "clips" / "selected.json").read_text(encoding="utf-8"))
model = WhisperModel("small", device="cpu", compute_type="int8")
out = {}
for s in CFG["shots"]:
    if not s.get("line"):
        continue
    clip = FILM / "clips" / s["id"] / SEL[s["id"]]
    wav = Path(tempfile.gettempdir()) / "_wt.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(clip), "-ac", "1", "-ar", "16000", str(wav)], check=True)
    a, _ = sf.read(str(wav), dtype="float32")
    segs, _ = model.transcribe(a, language="en", word_timestamps=True, vad_filter=True, initial_prompt=s["line"])
    ws = [w for seg in segs for w in seg.words]
    script = s["line"].split()
    norm = lambda x: re.sub(r"[^a-z']", "", x.lower())
    if len(ws) == len(script):
        res = [dict(w=t, s=round(w.start, 2), e=round(w.end, 2)) for t, w in zip(script, ws)]
        how = "match"
    else:
        t0 = ws[0].start if ws else 0.5; t1 = ws[-1].end if ws else t0 + 0.4 * len(script)
        st = (t1 - t0) / len(script)
        res = [dict(w=t, s=round(t0 + i * st, 2), e=round(t0 + (i + 1) * st, 2)) for i, t in enumerate(script)]
        how = "spread"
    out[s["id"]] = res
    print(s["id"], how, "|", " ".join(w.word.strip() for w in ws), "|", res[0]["s"], "-", res[-1]["e"])
(FILM / "work" / "word_times.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
