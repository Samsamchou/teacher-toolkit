"""build_narration.py — 〈水和山，怎麼改變二水人的生活？〉四段式影片旁白＋時間軸。

台詞來源：在地課程 15_第4節v2教案與教材_20261220/_work/video_script.py（教師 12/20 第②b 關確認，B01 角度 12/20 改）。
做法沿用第3節（edge-tts 台灣口音；英文 Ana／Christopher）；另加：
  - 每段結尾「暫停畫面」：女孩念大字，畫面停 PAUSE_HOLD 秒讓老師按暫停
  - 第 3 段 12 分鐘倒數（6 分鐘、1 分鐘提醒語音）；倒數期間配樂由 mix_audio.py 加
  - 4a「一起說」三句後各留 CHORUS_PAUSE 秒
輸出：lines/*.mp3、narration.wav（48 kHz 16-bit 單聲道）、timeline.json、../engine/timeline.js
用法：python -I build_narration.py
"""
import asyncio, json, pathlib, re, subprocess, sys
import numpy as np
import edge_tts

HERE = pathlib.Path(__file__).resolve().parent
SCRIPT_DIR = pathlib.Path(r"G:\我的雲端硬碟\teacher-toolkit\tools\localcoursesErshui\202609 在地課程3年級上學期教案"
                          r"\二水的現在 第1-5週\04_第4節\15_第4節v2教案與教材_20261220\_work")
sys.path.insert(0, str(SCRIPT_DIR))
sys.path.insert(0, r"G:\我的雲端硬碟\teacher-toolkit\tools\共用音訊工具")
import video_script as V  # noqa: E402
sys.stdout.reconfigure(encoding="utf-8")
from audio_safe import bit_guard  # noqa: E402

SR = 48000
ZH = {"女": ("zh-TW-HsiaoChenNeural", "+0Hz"), "男": ("zh-TW-YunJheNeural", "+0Hz")}
EN = {"女": ("en-US-AnaNeural", "-10%", "+0Hz"), "男": ("en-US-ChristopherNeural", "-15%", "+50Hz")}
RATE = V.RATE
NAME = {"女": "女孩", "男": "男孩"}
HEAD, GAP, SEG_GAP, END_TAIL = 1.0, 0.7, 1.2, 2.5
W_LEAD, W_PAUSE = 0.9, 2.0
PAUSE_HOLD = 6.0          # 暫停畫面念完後停留秒數
CHORUS_LINES = ("跟我們一起說：水圳讓田種稻！", "有水，人就住下來！", "照顧淺山，保護動物！")
TTS_FIX = {"一七一九年": "一七一九年", "二〇二四年": "二零二四年"}
CD_VOICE = {360: ("男", "還剩六分鐘。"), 660: ("女", "還剩一分鐘。")}


def split_units(text):
    return [p for p in re.findall(r"[^。！？]+[。！？]?", text) if p.strip()]


async def synth(f, text, voice, rate, pitch):
    side = f.with_suffix(".json")
    if f.exists() and side.exists():
        c = json.loads(side.read_text(encoding="utf-8"))
        if c.get("text") == text and c.get("voice") == voice: return [tuple(x) for x in c["sents"]]
    for attempt in range(25):
        try:
            sents = []
            with open(f, "wb") as fh:
                async for ch in edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).stream():
                    if ch["type"] == "audio": fh.write(ch["data"])
                    elif ch["type"] == "SentenceBoundary":
                        sents.append((ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7, ch["text"]))
            side.write_text(json.dumps(dict(text=text, voice=voice, sents=sents), ensure_ascii=False), encoding="utf-8")
            return sents
        except Exception as e:  # noqa: BLE001
            print("retry", f.name, str(e)[:30]); await asyncio.sleep(4 + attempt)
    raise RuntimeError(f"edge-tts failed: {f}")


def decode(f):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", str(f), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def trim(a):
    loud = np.where(np.abs(a) > 0.01)[0]
    s0, s1 = max(0, loud[0] - int(0.03 * SR)), min(len(a), loud[-1] + int(0.08 * SR))
    return a[s0:s1], s0 / SR


class Builder:
    def __init__(self):
        self.t = 0.0; self.out = []; self.lines = []; self.units = []; self.words = []; self.n = 0

    async def zh(self, who, text, tag, **extra):
        self.n += 1
        voice, pitch = ZH[who]
        tts = text
        for a_, b_ in TTS_FIX.items(): tts = tts.replace(a_, b_)
        f = HERE / "lines" / f"{self.n:02d}-{tag}-{'F' if who == '女' else 'M'}.mp3"
        sents = await synth(f, tts, voice, RATE, pitch)
        a, lead = trim(decode(f)); dur = len(a) / SR
        t = self.t
        self.out.append((t, a))
        row = dict(i=self.n, who=who, name=NAME[who], text=text, t0=round(t, 3), t1=round(t + dur, 3), **extra)
        self.lines.append(row)
        parts = split_units(text); sb = [s for s in sents if s[2].strip()]
        if len(sb) == len(parts) and len(parts) > 1:
            bounds = [(max(0, s[0] - lead), max(0, s[1] - lead)) for s in sb]
            for k in range(len(bounds) - 1): bounds[k] = (bounds[k][0], bounds[k + 1][0])
            bounds[0] = (0, bounds[0][1]); bounds[-1] = (bounds[-1][0], dur)
        else:
            tot = sum(len(p) for p in parts); acc = 0; bounds = []
            for p in parts: bounds.append((dur * acc / tot, dur * (acc + len(p)) / tot)); acc += len(p)
        for p, (a0, a1) in zip(parts, bounds):
            self.units.append(dict(n=len(self.units) + 1, line=self.n, who=who, name=NAME[who], text=p,
                                   t0=round(t + a0, 3), t1=round(t + a1, 3), **{k: v for k, v in extra.items() if k in ("part", "seg")}))
        print(self.n, tag, round(dur, 2), text[:24])
        return row, dur

    async def words_block(self, reps, part, seg):
        w_block = []
        for k, (w, lead, img, zh) in enumerate(V.WORDS, 1):
            voice, rate, pitch = EN[lead]
            f = HERE / "lines" / f"w{k:02d}-{w.replace(' ', '_')}-{lead}.mp3"
            if not f.exists(): await synth(f, w + ".", voice, rate, pitch)
            a, _ = trim(decode(f)); d = len(a) / SR
            w0 = self.t; self.t += W_LEAD; say = []
            for rep in range(reps):
                self.out.append((self.t, a)); say.append((round(self.t, 3), round(self.t + d, 3))); self.t += d + W_PAUSE
            w_block.append(dict(k=k, word=w, zh=zh, img=img, who=lead, name=NAME[lead], part=part, seg=seg, reps=reps,
                                t0=round(w0, 3), say=say, t1=round(self.t, 3)))
        self.words += w_block
        self.t += GAP


async def main():
    (HERE / "lines").mkdir(exist_ok=True)
    B = Builder(); parts = []; segs = []; pauses = []; countdown = None
    for part, stage, (big, hint), subs in V.PARTS:
        p0 = B.t
        for seg, theme, lvl, kq, rows in subs:
            s0 = B.t; B.t += HEAD
            for who, text, card, vis in rows:
                if who in ("讀1", "讀4"):
                    await B.words_block(1 if who == "讀1" else 2, part, seg); continue
                if who == "倒數":
                    c0 = B.t; marks = []
                    for sec, (vw, vt) in CD_VOICE.items():
                        B.t = c0 + sec + 0.6
                        _, d = await B.zh(vw, vt, f"cd{sec}", part=part, seg=seg, card="", vis="倒數提醒", kind="cd")
                        marks.append(dict(sec=sec, t=round(c0 + sec, 3)))
                    B.t = c0 + V.COUNTDOWN
                    countdown = dict(t0=round(c0, 3), t1=round(B.t, 3), sec=V.COUNTDOWN, marks=marks)
                    B.t += 1.5      # 鈴聲
                    continue
                _, d = await B.zh(who, text, f"s{seg}", part=part, seg=seg, card=card, vis=vis)
                B.t += d + GAP
                if text in CHORUS_LINES: B.t += V.CHORUS_PAUSE
            B.t += SEG_GAP - GAP
            segs.append(dict(seg=seg, part=part, theme=theme, level=lvl, kahoot=kq, t0=round(s0, 3), t1=round(B.t, 3)))
        # 暫停畫面：女孩念大字，停 PAUSE_HOLD 秒
        q0 = B.t
        say = big.replace("／", "，")
        _, d = await B.zh("女", say, f"pause{part}", part=part, seg=f"P{part}", card="", vis="暫停畫面", kind="pause")
        B.t += d + PAUSE_HOLD
        pauses.append(dict(part=part, big=big, hint=hint, t0=round(q0, 3), t1=round(B.t, 3)))
        parts.append(dict(part=part, stage=stage, t0=round(p0, 3), t1=round(B.t, 3)))
        B.t += 0.5
    total = B.t + END_TAIL - 0.5
    parts[-1]["t1"] = round(total, 3)
    buf = np.zeros(int(round(total * SR)) + SR, np.float32)
    for t0, a in B.out:
        k = int(round(t0 * SR)); buf[k:k + len(a)] += a
    buf = buf[:int(round(total * SR))]
    pcm = (np.clip(buf, -1, 1) * 32767).astype("<i2").tobytes()
    wav = HERE / "narration.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-c:a", "pcm_s16le", str(wav)], input=pcm, check=True)
    bit_guard(wav)
    tl = dict(dur=round(total, 3), rate=RATE, parts=parts, segs=segs, pauses=pauses, countdown=countdown,
              lines=B.lines, units=B.units, words=B.words)
    (HERE / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding="utf-8")
    eng = HERE.parent / "engine"; eng.mkdir(exist_ok=True)
    (eng / "timeline.js").write_text("const TL = " + json.dumps(tl, ensure_ascii=False) + ";\n", encoding="utf-8")
    print("total", round(total, 2), "lines", len(B.lines), "units", len(B.units), "words", len(B.words))
    for p in parts: print("part", p["part"], p["t0"], p["t1"])
    for s in segs: print(" ", s["seg"], s["t0"], s["t1"], s["theme"])


asyncio.run(main())
