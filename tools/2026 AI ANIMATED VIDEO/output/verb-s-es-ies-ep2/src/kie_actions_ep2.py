"""第二集 Ken's Day 動作鏡頭：KIE Seedance 2.0 Mini 首幀模式（照第一集 kie_actions_s2.py 的做法）。
※ 要花 KIE 點數 — 老師同意報價後才把 BUDGET 改成同意的上限；先 480p 試拍、通過才 720p。一次只跑一個鏡頭（同時跑會互相蓋掉 ledger）。
  python src/kie_actions_ep2.py <getup|school|lunch|home|homework|dinner|shower> <480p|720p>   → renders/kie/<shot>_<res>_<n>.mp4
花費記在 renders/kie/ledger.json。首幀在 assets/firstframes/ff_<shot>.png（Codex，工作夾 C:\\Users\\User\\whatif-verbs-work\\ff_ep2）。
第一集實際單價：480p 3.8 點／秒、720p 8.2 點／秒。
"""
import json, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, r"G:\我的雲端硬碟\teacher-toolkit\tools\2026 AI VIDEOS SENSE BAR\kie")

MODEL = "bytedance/seedance-2-mini"
BUDGET = {"480p": 160, "720p": 263}   # 老師 12/12 同意：480p 7 鏡各 1 次＋晚餐重拍 1 次（159.6 點）；720p 起床／午餐／功課／上學／回家／洗澡各 1 次（262.4 點）。其他重拍或晚餐 720p 要再問老師
ALLOWED = {"480p": {"dinner"}, "720p": set("getup lunch homework school home shower".split())}
RATE = {"480p": 3.8, "720p": 8.2}                       # 點／秒（第一集實際單價）
OUT = ROOT / "renders" / "kie"; OUT.mkdir(parents=True, exist_ok=True); LEDGER = OUT / "ledger.json"
WORK = Path(r"C:\Users\User\whatif-verbs-work\kie")
STYLE = ("Flat 2D paper cutout puppet animation exactly like the opening frame: thick dark-brown outlines, flat colours. Keep every character's face, hair, clothes, colours and the background exactly as in the opening frame. "
         "Every person has exactly two arms and two legs; hands stay open with visible fingers unless holding something. No cuts. "
         "IMPORTANT: no text, no letters, no numbers, no clocks, no subtitles, no new people, no animals walking in, no extra arms, hands or legs, nothing new enters the frame.")
LOCK = "LOCKED-OFF camera: no camera movement, no zoom, no pan, no tilt, the framing stays exactly the same from the first frame to the last frame. "
SHOTS = dict(
    getup=dict(dur=6, prompt=LOCK + (
        "Ken is asleep in bed in the warm morning sunlight. For the first second he sleeps. Then he slowly opens his eyes, pushes himself up with both hands and SITS UP in bed, "
        "his legs staying under the light-blue blanket, back upright. Sitting up, he raises BOTH arms straight up above his head with open hands and stretches, while he gives one big yawn "
        "with his mouth open and eyes squeezed shut, then lowers his arms and smiles. He never gets out of bed, never stands up, never puts on the goggles; the goggles stay on the bedside table.")),
    school=dict(dur=6, prompt=(   # 12/12 新首幀：學校在右前方，兩人往校門走（舊首幀學校在背後，像放學）
        "Ken and Shuiling walk to school together toward the RIGHT, toward the open school gate ahead of them, at a relaxed steady walking pace the whole time. Natural walking: bodies upright, "
        "opposite arm and leg move together, arms stay close to the body and swing only gently beside the thighs, feet land under the body; both backpacks stay on both shoulders. "
        "Ken is always on the left and Shuiling a little ahead on the right, with a small gap; they never overlap or touch. After about two seconds they look at each other and smile, then look ahead to the school again. "
        "They keep moving closer to the school gate and never turn around, never stop, never run, never wave. The camera moves slowly sideways to the right with them, so the school gate and the school building "
        "stay visible on the right side of the frame from the first frame to the last frame.")),
    lunch=dict(dur=5, prompt=LOCK + (
        "Ken sits at his school desk and eats his lunch. His LEFT hand keeps holding the side of the stainless-steel lunch box steady. His RIGHT hand keeps the same correct chopstick grip as in the opening frame "
        "(upper chopstick held like a pencil, both tips level): he brings the small bite of rice into his mouth, closes his mouth and chews happily with his cheeks moving, then lowers the chopsticks into the "
        "lunch box and picks up another small bite of rice. The chopsticks stay in his right hand the whole time, the two chopsticks never cross, never become one stick and never point at his face. "
        "The lunch box stays on the desk. He keeps sitting upright and smiling.")),
    home=dict(dur=5, prompt=(
        "Ken walks home toward the right away from the school gate at a relaxed walking pace, in bright clear afternoon daylight with a blue sky (it is four o'clock, not evening; the sky stays blue the whole time). Natural walking: body upright, opposite arm and leg move together, feet land under the body. "
        "His LEFT hand keeps holding the left backpack strap. For the first three seconds he looks back toward the school gate and waves goodbye with his RIGHT hand raised at shoulder height, "
        "palm open toward the gate, swinging the open hand from side to side two or three times; then he lowers his right arm, turns his head forward and keeps walking with a happy smile. "
        "The camera follows him slowly sideways so he stays in the left-middle of the frame; the school gate slowly moves to the left but stays visible for the first three seconds. He never runs and never stops.")),
    homework=dict(dur=5, prompt=LOCK + (
        "The bottom part of the picture stays the solid wooden desk front the whole time; his legs, feet and the chair legs are never visible. Ken sits at the desk and does his homework, sitting upright the whole time. "
        "His LEFT hand stays flat and open on the paper to hold it still. His RIGHT hand keeps the same tripod pencil grip as in the opening frame: the pencil leans back toward his right shoulder with the pink eraser end "
        "pointing at his shoulder, never toward his face and never straight up. The pencil tip stays touching the paper and writes slowly from left to right along one line with small finger and wrist movements, "
        "then moves down to the next line and writes again. Only thin grey pencil lines appear, no readable letters. His eyes follow the pencil tip; calm happy smile, one small nod near the end. "
        "He does not lift the pencil into the air, does not change hands, and no second pencil appears.")),
    dinner=dict(dur=5, prompt=LOCK + (
        "The family eats dinner together at the table under the warm lamp. Ken keeps holding his rice bowl near his chin with his LEFT hand and uses the chopsticks in his RIGHT hand (upper chopstick held like a pencil) "
        "to push a little rice into his mouth, then chews happily. Dad uses his chopsticks to pick up a green vegetable from the shared dish and puts it into Ken's rice bowl; Ken looks at Dad and smiles. "
        "Mom keeps holding her rice bowl in one hand and her chopsticks in the other hand the whole time; she smiles, nods and eats a small bite of rice with her chopsticks. The tablecloth stays still and nothing under the table is ever visible. Everyone stays seated behind the table the whole time; nobody stands up, nobody's hands cross in front of another person's face, "
        "and no dishes appear or disappear.")),
    shower=dict(dur=5, prompt=LOCK + (
        "Only Ken's head is visible above the light-blue shower curtain the whole time; the curtain never opens and never moves down, and his neck, shoulders, arms and body are never visible. "
        "Water keeps spraying from the showerhead onto his head in many small blue drops. He keeps his eyes closed, smiles happily and gently shakes his head from side to side twice, "
        "the white shampoo foam slides down a little from his spiky hair and washes away, and soft white steam clouds keep rising and floating around the top of the curtain.")),
)


def ledger(): return json.loads(LEDGER.read_text(encoding="utf-8")) if LEDGER.exists() else []


def main(shot, res):
    import kie                                           # 只有真的要拍時才載入
    S = SHOTS[shot]; spent = sum(r.get("credits") or 0 for r in ledger() if r["res"] == res)
    est = S["dur"] * RATE[res]
    if shot not in ALLOWED[res]: sys.exit(f"{shot} {res} 老師還沒同意，不能拍")
    if spent + est > BUDGET[res]: sys.exit(f"{res} 已花 {spent:.1f} 點＋這鏡約 {est:.1f} 點會超過上限 {BUDGET[res]}，不能拍")
    WORK.mkdir(parents=True, exist_ok=True)
    n = len(list(OUT.glob(f"{shot}_{res}_*.mp4"))) + 1
    small = WORK / ("ep2_" + shot + ".jpg")
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(ROOT / "assets" / "firstframes" / f"ff_{shot}.png"), "-vf",
                    "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720", "-q:v", "2", str(small)], check=True)
    inp = {"prompt": STYLE + " " + S["prompt"], "resolution": res, "aspect_ratio": "16:9", "duration": S["dur"], "web_search": False, "generate_audio": False,
           "first_frame_url": kie.upload(small, upload_path="verbs-ep2", file_name=f"{shot}_{res}_{n}.jpg")}
    t0 = time.time(); tid = kie.create(MODEL, inp); d = kie.wait(tid)
    rec = dict(shot=shot, res=res, take=n, taskId=tid, state=d["state"], credits=d.get("creditsConsumed"), secs=round(time.time() - t0), fail=d.get("failMsg") or "")
    if d["state"] == "success":
        raw = OUT / f"{shot}_{res}_{n}.mp4"; kie.download(d["result"]["resultUrls"][0], raw); rec["file"] = raw.name
    L = ledger(); L.append(rec); LEDGER.write_text(json.dumps(L, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(rec, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] not in SHOTS: sys.exit("用法：python src/kie_actions_ep2.py <" + "|".join(SHOTS) + "> <480p|720p>")
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "480p")
