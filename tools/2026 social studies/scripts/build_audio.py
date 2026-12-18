# -*- coding: utf-8 -*-
"""edge-tts 台灣口音配音：每頁按說話者分段合成，接成一支 MP3，並把每段起訖時間寫回 book.json。

用法：python scripts/build_audio.py friends [bike] [--only=p04,p05,cover] [--force]
聲音：旁白 HsiaoChen、小宇 YunJhe 調高、臺灣隊長 YunJhe 調低。
"""
import asyncio
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "storybook" / "books"
VOICES = {
    "n": dict(voice="zh-TW-HsiaoChenNeural", rate="-8%", pitch="+0Hz"),
    "yu": dict(voice="zh-TW-YunJheNeural", rate="+0%", pitch="+40Hz"),
    "cap": dict(voice="zh-TW-YunJheNeural", rate="-6%", pitch="-6Hz"),
}
GAP = 0.35  # 段與段之間停頓（秒）
TAIL = 0.4


def dur(p):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                         capture_output=True, text=True).stdout
    return float(out.strip())


async def say(text, who, out):
    v = VOICES[who]
    # YunJhe 常常隨機回 NoAudioReceived（2026-12-18 實測），重試就會過
    for k in range(30):
        try:
            await edge_tts.Communicate(text, v["voice"], rate=v["rate"], pitch=v["pitch"]).save(str(out))
            if out.exists() and out.stat().st_size > 1000:
                return
        except edge_tts.exceptions.NoAudioReceived:
            pass
        await asyncio.sleep(3 + min(k, 6))
    raise RuntimeError(f"edge-tts 失敗 30 次：{who} {text[:20]}")


async def render(segs, dst):
    """segs: list of dict(who, say) → dst mp3；回傳每段 (t0, t1)。"""
    tmp = Path(tempfile.mkdtemp())
    parts, times, t = [], [], 0.0
    for i, s in enumerate(segs):
        p = tmp / f"s{i}.mp3"
        await say(s["say"], s["who"], p)
        d = dur(p)
        wav = tmp / f"s{i}.wav"
        pad = TAIL if i == len(segs) - 1 else GAP
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(p), "-af", f"apad=pad_dur={pad}",
                        "-ar", "24000", "-ac", "1", str(wav)], check=True)
        parts.append(wav)
        times.append((round(t, 2), round(t + d, 2)))
        t += d + pad
    lst = tmp / "list.txt"
    lst.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts), encoding="utf-8")
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
                    "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "24000", "-ac", "1", "-b:a", "64k", str(dst)], check=True)
    return times


async def build(book, only, force):
    bj = SITE / book / "book.json"
    data = json.loads(bj.read_text(encoding="utf-8"))
    base = SITE / book

    jobs = []
    jobs.append(("cover", [{"who": "n", "say": data["title"]}], data["cover"]))
    for p in data["pages"]:
        jobs.append((f"p{p['n']:02d}", p["segs"], p))
    rv = [{"who": "n", "say": "重要名詞複習。"}] + [{"who": "n", "say": f"{r['term']}：{r['desc']}。"} for r in data["review"]]
    jobs.append(("review", rv, data.setdefault("review_audio", {})))
    th = [{"who": "n", "say": "想一想。" + data["think"]["q"]}, {"who": "cap", "say": data["think"]["hint"]}]
    jobs.append(("think", th, data["think"]))

    for key, segs, holder in jobs:
        if only and key not in only:
            continue
        dst = base / "audio" / f"{key}.mp3"
        if dst.exists() and not force and "times" in holder:
            continue
        times = await render(segs, dst)
        holder["audio"] = f"audio/{key}.mp3"
        holder["times"] = times
        print(book, key, f"{dur(dst):.1f}s", flush=True)
    bj.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")


def main():
    books = [a for a in sys.argv[1:] if not a.startswith("--")]
    only, force = None, "--force" in sys.argv
    for a in sys.argv:
        if a.startswith("--only="):
            only = set(a.split("=")[1].split(","))
    for b in books:
        asyncio.run(build(b, only, force))


if __name__ == "__main__":
    main()
