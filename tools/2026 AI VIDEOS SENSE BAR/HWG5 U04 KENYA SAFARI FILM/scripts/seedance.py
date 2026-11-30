"""Action shots with KIE Seedance 2.0 Mini, first-frame mode (720p, 16:9, no audio).
  python -X utf8 scripts/seedance.py S06 [--try-480]              first-frame mode (animals, no people)
  python -X utf8 scripts/seedance.py S09 --mode ref              reference mode (people): first frame + character sheets, voice when the shot has a line
Prompt = STYLE + shots.json "sd_prompt" + RULES. Output seedance/<shot>/first_<n>.mp4, seedance/ledger.json (credits).
Film cap (RDQ 11/30): 1200 credits in total; the script stops before going past it.
"""
import argparse, json, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(FILM.parent / "kie"))
import kie  # noqa: E402

SHOTS = {s["id"]: s for s in json.loads((FILM / "shots.json").read_text(encoding="utf-8"))["shots"]}
OUT = FILM / "seedance"
LEDGER = OUT / "ledger.json"
CAP, RATE = 1310, 8.2  # 1200 -> 1300 -> 1310 (S18 retake): teacher 2026-11-30
MODEL = "bytedance/seedance-2-mini"
LOCK = threading.Lock()
STYLE = ("Start exactly from the first frame and keep its drawing style, line art, brightness, saturated colors, lighting and composition unchanged from the first frame to the last frame.")
RULES = ("Nobody speaks. No captions, no subtitles, no readable text, letters or numbers anywhere. "
         "No cuts, no scene change, no new characters or animals.")


RULES_LINE = ("Only the speaker's mouth moves; every other mouth stays closed in a gentle smile from the first frame to the last. No captions, no subtitles, no readable text, letters or numbers anywhere. "
              "No background music. No cuts, no scene change, no new characters or animals.")


def ledger():
    return json.loads(LEDGER.read_text(encoding="utf-8")) if LEDGER.exists() else []


def spent():
    return round(sum(r.get("credits") or 0 for r in ledger()), 1)


REF_STYLE = ("Reference image 1 is the opening frame: start from exactly this picture and keep its composition, camera, drawing style, "
             "line art, brightness, saturated colors and lighting unchanged. The other reference images are the character sheets in this "
             "order: {names}. Every character keeps exactly the face, hair shape, eye size, nose, skin tone, outfit and colors of "
             "reference image 1 and the character sheets from the first frame to the last frame.")


def voice(sid, od):
    src, dst = FILM / "voices_final" / f"{sid}.wav", od / f"{sid}_voice.wav"
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(src), "-af", "adelay=500,apad=whole_dur=3.2",
                    "-ar", "48000", "-ac", "1", str(dst)], check=True)
    return dst


def run(sid, res, mode):
    s = SHOTS[sid]
    od = OUT / sid
    od.mkdir(parents=True, exist_ok=True)
    n = len(list(od.glob("*.request.json"))) + 1
    url = kie.upload(FILM / "frames" / f"{sid}.png", upload_path="film", file_name=f"{sid}_first.png")
    inp = {"prompt": f"{STYLE} {s['sd_prompt']} {RULES}", "resolution": res, "aspect_ratio": "16:9",
           "duration": int(s["dur"]), "web_search": False}
    if mode == "first":
        inp.update(first_frame_url=url, generate_audio=False)
    else:
        names = ", ".join(f"image {i + 2} {k.capitalize()}" for i, k in enumerate(s["refs"]))
        inp["prompt"] = f"{REF_STYLE.format(names=names)} {s['sd_prompt']} {RULES if not s.get('line') else RULES_LINE}"
        inp["reference_image_urls"] = [url] + [kie.upload(FILM / "chars" / f"{k}.png", upload_path="film", file_name=f"char_{k}.png") for k in s["refs"]]
        inp["generate_audio"] = bool(s.get("line"))
        if s.get("line"):
            inp["reference_audio_urls"] = [kie.upload(voice(sid, od), upload_path="film", file_name=f"{sid}_voice.wav")]
    (od / f"{mode}_{n}.request.json").write_text(json.dumps(inp, ensure_ascii=False, indent=1), encoding="utf-8")
    t0 = time.time()
    tid = kie.create(MODEL, inp)
    print(f"{sid} take {n} task {tid}", flush=True)
    d = kie.wait(tid)
    rec = dict(shot=sid, mode=mode, take=n, res=res, dur=inp["duration"], taskId=tid, state=d["state"],
               credits=d.get("creditsConsumed"), secs=round(time.time() - t0), fail=d.get("failMsg") or "")
    if d["state"] == "success":
        kie.download(d["result"]["resultUrls"][0], od / f"{mode}_{n}.mp4")
        rec["file"] = f"seedance/{sid}/{mode}_{n}.mp4"
    with LOCK:
        L = ledger()
        L.append(rec)
        LEDGER.write_text(json.dumps(L, ensure_ascii=False, indent=1), encoding="utf-8")
    return rec


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("ids", nargs="+")
    ap.add_argument("--try-480", action="store_true")
    ap.add_argument("--mode", choices=["first", "ref"], default="first")
    a = ap.parse_args()
    OUT.mkdir(exist_ok=True)
    need = sum(SHOTS[i]["dur"] * RATE for i in a.ids)
    if spent() + need > CAP:
        sys.exit(f"已花 {spent()}，這批約 {need:.0f}，會超過上限 {CAP}：先問老師。")
    print(f"開始前已花 {spent()}；KIE 餘額 {kie.call('GET', '/api/v1/chat/credit')['data']}；這批約 {need:.0f}", flush=True)
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda i: run(i, "480p" if a.try_480 else "720p", a.mode), a.ids):
            print(json.dumps(r, ensure_ascii=False), flush=True)
    print(f"累計 {spent()}；餘額 {kie.call('GET', '/api/v1/chat/credit')['data']}", flush=True)
