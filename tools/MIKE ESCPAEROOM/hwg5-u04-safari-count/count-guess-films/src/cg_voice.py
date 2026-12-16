"""Answer lines of the count-guess films, read once at the reveal, in the Safari Count website voice
(edge-tts Jenny, rate -12 %, the same as tabletop/src/safari_voice.py). Free, no key.
  python count-guess-films/src/cg_voice.py   -> count-guess-films/audio/<film>.mp3 + words.json (word timings)"""
import asyncio, json
from pathlib import Path
import edge_tts
OUT = Path(__file__).resolve().parents[1] / "audio"
VOICE = ("en-US-JennyNeural", "+0Hz", "-12%")
LINES = {"zebras": "There are seven zebras.", "horses": "There are six horses.", "tigers": "There are five tigers.",
         "lions": "There are eight lions.", "monkeys": "There are nine monkeys.", "elephants": "There are five elephants.", "koalas": "There are four koalas."}


async def main():
    OUT.mkdir(exist_ok=True); words = {}
    words_old = json.loads((OUT / "words.json").read_text(encoding="utf-8")) if (OUT / "words.json").exists() else {}
    for film, text in LINES.items():
        if (OUT / (film + ".mp3")).exists() and film in words_old: words[film] = words_old[film]; continue
        com = edge_tts.Communicate(text, VOICE[0], pitch=VOICE[1], rate=VOICE[2], boundary="WordBoundary"); ws = []
        with open(OUT / (film + ".mp3"), "wb") as fh:
            async for ch in com.stream():
                if ch["type"] == "audio": fh.write(ch["data"])
                elif ch["type"] == "WordBoundary": ws.append([ch["text"], round(ch["offset"] / 1e7, 3), round((ch["offset"] + ch["duration"]) / 1e7, 3)])
        words[film] = {"text": text, "words": ws}; print(film, ws[-1][2] if ws else "-", text)
    (OUT / "words.json").write_text(json.dumps(words, indent=1), encoding="utf-8")
asyncio.run(main())
