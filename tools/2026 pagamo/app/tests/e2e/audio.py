# -*- coding: utf-8 -*-
"""把遊戲的音樂和音效「離線算」成 WAV 檔，再用數字檢查不是無聲、也沒有破音（不用真的聽）。

  python tests/e2e/audio.py --out 資料夾        需要網站已經開著（start-local.cmd 或 tests/local/stack.mjs）

music-60s.wav  背景音樂 60 秒（走和遊戲一樣的總音量、壓縮器、限幅）
sfx.wav        每個音效一次，相隔 1 秒：tick correct wrong capture lost levelup＋道具用的 star spin chest prize prize2 prize3 coins use
stress.wav     音樂＋六個音效同時響兩次（最吵的情況）
任何一項不合格就以代碼 1 結束。
"""
import argparse, base64, json, math, struct, sys, wave
from array import array
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
JS = """async(kind)=>{const m=await import('/src/student/sound.js');const t0=performance.now();const r=await m.renderOffline(kind,60);
  const i16=new Int16Array(r.data.length);let peak=0;for(let i=0;i<i16.length;i++){const v=r.data[i];if(Math.abs(v)>peak)peak=Math.abs(v);i16[i]=Math.max(-32768,Math.min(32767,Math.round(v*32767)))}
  const u8=new Uint8Array(i16.buffer);let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));
  return {sampleRate:r.sampleRate,peak,ms:Math.round(performance.now()-t0),names:Object.keys(m.SFX),loop:m.MUSIC_SECONDS,bars:m.MUSIC_BARS,b64:btoa(s)}}"""
LOOP = """async()=>{const m=await import('/src/student/sound.js');const r=await m.renderOffline('music',m.MUSIC_SECONDS+4);const n=Math.round(m.MUSIC_SECONDS*r.sampleRate),d=r.data;
  let jump=0,typical=0;for(let i=n-400;i<n+400;i++)jump=Math.max(jump,Math.abs(d[i+1]-d[i]));for(let i=n-40000;i<n-400;i++)typical=Math.max(typical,Math.abs(d[i+1]-d[i]));
  let same=0;for(let i=0;i<r.sampleRate*3;i++)same=Math.max(same,Math.abs(d[i+2000]-d[n+i+2000]));return {jump,typical,same}}"""
rms = lambda a: math.sqrt(sum(x * x for x in a) / max(1, len(a))) / 32768
db = lambda v: round(20 * math.log10(max(v, 1e-9)), 1)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--out", required=True); ap.add_argument("--site", default="http://localhost:5179/")
    o = ap.parse_args(); out = Path(o.out); out.mkdir(parents=True, exist_ok=True)
    bad, report = [], {}
    ok = lambda cond, what: (print(("  ✔ " if cond else "  ✘ ") + what, flush=True), bad.append(what) if not cond else None)
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="chromium"); p = b.new_page(); p.set_default_timeout(120000)
        errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(o.site); p.locator("#sid").wait_for()
        for kind, name in (("music", "music-60s.wav"), ("sfx", "sfx.wav"), ("stress", "stress.wav")):
            r = p.evaluate(JS, kind); pcm = array("h"); pcm.frombytes(base64.b64decode(r["b64"])); sr = r["sampleRate"]
            with wave.open(str(out / name), "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())
            total = rms(pcm); info = {"seconds": round(len(pcm) / sr, 2), "peak": round(r["peak"], 3), "rms": round(total, 4), "rms_db": db(total), "render_ms": r["ms"]}
            print(f"{name}: {info}")
            ok(r["peak"] < 0.95, f"{name} 最大音量 {r['peak']:.3f} < 0.95（沒有破音）")
            if kind == "music":
                secs = [rms(pcm[i * sr:(i + 1) * sr]) for i in range(len(pcm) // sr)]
                info["quietest_second_db"], info["loudest_second_db"] = db(min(secs)), db(max(secs))
                ok(0.02 < total < 0.25, f"音樂平均音量 {db(total)} dB（在 −34 到 −12 dB 之間：聽得到、不吵）")
                ok(min(secs) > 0.008, f"音樂沒有哪一秒是無聲的（最小聲的一秒 {db(min(secs))} dB）")
                ok(abs(sum(pcm) / len(pcm)) < 40, "沒有直流偏移")
            if kind == "sfx":
                info["each"] = {}
                for i, n in enumerate(r["names"]):
                    seg = pcm[int((0.5 + i) * sr):int((1.5 + i) * sr)]; pk = max(abs(x) for x in seg) / 32768; v = rms(seg[:int(0.3 * sr)])
                    tail = max(abs(x) for x in seg[int(0.95 * sr):] or [0]) / 32768
                    info["each"][n] = {"peak": round(pk, 3), "rms_first_0.3s_db": db(v)}
                    ok(0.03 < pk < 0.6, f"音效 {n}：最大 {pk:.3f}（聽得到、不刺耳）")
                gentle = info["each"]["wrong"]["peak"] <= info["each"]["correct"]["peak"] and info["each"]["tick"]["peak"] <= info["each"]["correct"]["peak"]
                ok(gentle, "答錯和選項的聲音不比答對大聲")
                ok(max(abs(x) for x in pcm[:int(0.45 * sr)]) < 30, "音效之間是安靜的")
            report[name] = info
        lp = p.evaluate(LOOP)
        report["loop"] = {k: round(v, 4) for k, v in lp.items()}
        ok(lp["jump"] <= lp["typical"] * 1.5 + 0.01, f"音樂接回開頭的地方沒有爆音（接點最大跳動 {lp['jump']:.4f}，平常 {lp['typical']:.4f}）")
        ok(lp["same"] < 0.05, f"第二輪和第一輪是同一段音樂（差 {lp['same']:.4f}）")
        ok(not errs, "網頁沒有錯誤" + (": " + errs[0] if errs else ""))
        b.close()
    (out / "audio-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print("結果：" + ("全部通過" if not bad else f"{len(bad)} 項沒有通過"))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
