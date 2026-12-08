"""KIE Kling 4.0 Keyframe To Video for one animal's slow-motion hand clip.

usage: python kling.py <animal> [--go]
  without --go: prints the request and the cost estimate only (no credits spent)
  with --go:    uploads the key images, creates the task, waits, downloads to ../assets/kling/<animal>_kling_<n>.mp4
Cost (2026-12-08, kie.ai/kling-4-0): 720p image->video 28.5 credits/s; 1080p 42.5/s.
Ledger: ../assets/kling/ledger.json (cap 300 credits per animal, spec v2).
"""
import json, sys, time, pathlib

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, "G:/我的雲端硬碟/teacher-toolkit/tools/2026 AI VIDEOS SENSE BAR/kie")
import kie  # noqa: E402

RATE = {"720p": 28.5, "1080p": 42.5}
CAP = 300.0

JOBS = {
    "dog": {
        "frames": ["dog_s0_open", "dog_s1b", "dog_s2", "dog_final_a", "dog_mouth_open", "dog_final_a"],
        "duration": 10, "resolution": "720p",
        "prompt": (
            "LOCKED-OFF camera, no zoom, no pan, no cut. Plain pure white background, soft even light. "
            "Two real human hands, both bare forearms entering from the right edge and staying in the same place. "
            "One slow, smooth, continuous movement through the frames, like a hand-shadow puppet lesson: "
            "@first_frame both hands are open and flat; the front hand slowly closes into a loose fist with the "
            "little finger stretched forward underneath it, as in @keyframe_1; the back hand slowly lays flat on top "
            "of the front wrist, as in @keyframe_2; the back hand's thumb slowly rises straight up, as in @keyframe_3; "
            "then the little finger lowers so the mouth opens, as in @keyframe_4, and closes again, as in @last_frame. "
            "IMPORTANT: exactly two hands, exactly five fingers on each hand at every moment, fingers never merge or "
            "multiply, no other objects, no shadows on the background, no text, no logos, no people, no face."
        ),
    },
    "cat": {
        "frames": ["cat_s0_open", "cat_s1", "cat_s2", "cat_final", "cat_ears", "cat_final"],
        "duration": 10, "resolution": "720p",
        "prompt": (
            "LOCKED-OFF camera, no zoom, no pan, no cut. Plain pure white background, soft even light. "
            "Two real human hands: the upper forearm enters from the right edge, the lower forearm from the lower right, "
            "both forearms stay in the same place. One slow, smooth, continuous movement through the frames, like a "
            "hand-shadow puppet lesson: @first_frame both hands are open and flat; the upper hand slowly closes into a "
            "fist with the thumb resting at the front as the cat's nose, as in @keyframe_1; then two fingers of the fist "
            "slowly rise up as two pointed cat ears, as in @keyframe_2; then the lower hand slowly bends up at the wrist "
            "and stands upright under the fist as the cat's neck, as in @keyframe_3; then the two ears slowly fold "
            "forward, as in @keyframe_4, and rise up again, as in @last_frame. "
            "IMPORTANT: exactly two hands, exactly five fingers on each hand at every moment, fingers never merge or "
            "multiply, no other objects, no shadows on the background, no text, no logos, no people, no face."
        ),
    },
    "pig": {
        "frames": ["pig_s0_open", "pig_s1", "pig_s2", "pig_final", "pig_walk", "pig_final"],
        "duration": 10, "resolution": "720p",
        "prompt": (
            "LOCKED-OFF camera, no zoom, no pan, no cut. Plain pure white background, soft even light. "
            "Two real human hands, both bare forearms entering from the right edge and staying in the same place. "
            "One slow, smooth, continuous movement through the frames, like a hand-shadow puppet lesson: "
            "@first_frame both hands are open and flat; the front hand slowly arches its back and its four fingers "
            "slowly point down as the pig's legs, as in @keyframe_1; the other hand slowly closes into a fist at the "
            "front as the pig's head, as in @keyframe_2; its thumb slowly rises up as the ear, as in @keyframe_3; "
            "then the four leg fingers take small walking steps, as in @keyframe_4, and stand straight again, as in "
            "@last_frame. "
            "IMPORTANT: exactly two hands, exactly five fingers on each hand at every moment, fingers never merge or "
            "multiply, no other objects, no shadows on the background, no text, no logos, no people, no face."
        ),
    },
    "fish": {
        "frames": ["fish_s0_open", "fish_s1", "fish_s2", "fish_final", "fish_fins", "fish_final"],
        "duration": 10, "resolution": "720p",
        "prompt": (
            "LOCKED-OFF camera, no zoom, no pan, no cut. Plain pure white background, soft even light. "
            "Two real human hands, both bare forearms entering from the right edge and staying in the same place. "
            "One slow, smooth, continuous movement through the frames, like a hand-shadow puppet lesson: "
            "@first_frame both hands are open and flat, one above the other; the top hand slowly lies down flat on "
            "top of the bottom hand, as in @keyframe_1; the top thumb slowly rises straight up as a fin, as in "
            "@keyframe_2; the bottom thumb slowly points straight down as another fin, as in @keyframe_3; then both "
            "thumbs slowly flap backward, as in @keyframe_4, and forward again, as in @last_frame, like fins swimming. "
            "IMPORTANT: exactly two hands, exactly five fingers on each hand at every moment, fingers never merge or "
            "multiply, no other objects, no shadows on the background, no text, no logos, no people, no face."
        ),
    },
    "turtle": {
        "frames": ["turtle_s0_open", "turtle_s1", "turtle_s2", "turtle_final", "turtle_in", "turtle_final"],
        "duration": 10, "resolution": "720p",
        "prompt": (
            "LOCKED-OFF camera, no zoom, no pan, no cut. Plain pure white background, soft even light. "
            "Two real human hands, both bare forearms entering from the right edge and staying in the same place. "
            "One slow, smooth, continuous movement through the frames, like a hand-shadow puppet lesson: "
            "@first_frame both hands are open and flat, one above the other; the lower hand slowly points its index "
            "finger forward as the turtle's head, as in @keyframe_1; its other fingers and thumb slowly point down "
            "as legs, as in @keyframe_2; the upper hand slowly comes down and cups over it as a round shell, as in "
            "@keyframe_3; then the index finger slowly pulls back under the shell, as in @keyframe_4, and pokes out "
            "again, as in @last_frame. "
            "IMPORTANT: exactly two hands, exactly five fingers on each hand at every moment, fingers never merge or "
            "multiply, no other objects, no shadows on the background, no text, no logos, no people, no face."
        ),
    },
    "rabbit": {
        "frames": ["rabbit_s0_open", "rabbit_s1", "rabbit_s2", "rabbit_final", "rabbit_ears", "rabbit_final"],
        "duration": 10, "resolution": "720p",
        "prompt": (
            "LOCKED-OFF camera, no zoom, no pan, no cut. Plain pure white background, soft even light. "
            "Two real human hands, both bare forearms rising diagonally from the lower right corner and staying in the "
            "same place. One slow, smooth, continuous movement through the frames, like a hand-shadow puppet lesson: "
            "@first_frame both hands are open and flat; the upper hand slowly raises its index and middle fingers "
            "straight up as two rabbit ears, as in @keyframe_1; its thumb slowly touches the ring finger to make a "
            "small round hole, the rabbit's eye, as in @keyframe_2; the lower hand slowly curls its fingers forward "
            "and down as little front paws, as in @keyframe_3; then the two ear fingers slowly fold forward, as in "
            "@keyframe_4, and stand up again, as in @last_frame. "
            "IMPORTANT: exactly two hands, exactly five fingers on each hand at every moment, fingers never merge or "
            "multiply, no other objects, no shadows on the background, no text, no logos, no people, no face."
        ),
    },
    "bird": {
        "frames": ["bird_s0_open", "bird_s1", "bird_final", "bird_flap", "bird_final"],
        "duration": 10, "resolution": "720p",
        "prompt": (
            "LOCKED-OFF camera, no zoom, no pan, no cut. Plain pure white background, soft even light. "
            "Two real human hands: one forearm stands straight up from the bottom edge, the other forearm enters level "
            "from the right edge in front of it; both forearms stay in the same place. One slow, smooth, continuous "
            "movement through the frames, like a hand-shadow puppet lesson: @first_frame both hands are open and flat; "
            "the upright hand slowly pinches all its fingertips together and bends them to the left as a bird head "
            "with a beak, as in @keyframe_1; the level hand slowly spreads its five fingers wide as a wing, as in "
            "@keyframe_2; then the spread fingers slowly flap down, as in @keyframe_3, and up again, as in "
            "@last_frame, like a bird flapping its wing. "
            "IMPORTANT: exactly two hands, exactly five fingers on each hand at every moment, fingers never merge or "
            "multiply, no other objects, no shadows on the background, no text, no logos, no people, no face."
        ),
    },
    "frog": {
        "frames": ["frog_s0_open", "frog_s1", "frog_final", "frog_mouth", "frog_final"],
        "duration": 10, "resolution": "720p",
        "prompt": (
            "LOCKED-OFF camera, no zoom, no pan, no cut. Plain pure white background, soft even light. "
            "Two real human hands seen from the front: both bare forearms rise from the bottom edge, one from the lower "
            "left and one from the lower right, and stay in the same place; we see the backs of the hands. One slow, "
            "smooth, continuous movement through the frames, like a hand-shadow puppet lesson: @first_frame both hands "
            "are open and flat, side by side, not touching; the hands slowly bend toward each other until the two "
            "index fingertips touch at the top, as in @keyframe_1; then the two thumb tips slowly touch at the bottom, "
            "closing a wide oval hole between the hands, the frog's mouth, as in @keyframe_2; then the thumbs slowly "
            "move down so the mouth opens wide, as in @keyframe_3, and close again, as in @last_frame. "
            "IMPORTANT: exactly two hands, exactly five fingers on each hand at every moment, fingers never merge or "
            "multiply, no other objects, no shadows on the background, no text, no logos, no people, no face."
        ),
    },
}


def ledger_path():
    p = ROOT / "assets" / "kling" / "ledger.json"
    p.parent.mkdir(parents=True, exist_ok=True)
    return p


def spent(animal):
    p = ledger_path()
    if not p.exists():
        return 0.0
    return sum(e["credits"] for e in json.loads(p.read_text(encoding="utf-8")) if e["animal"] == animal)


def main(animal, go):
    j = JOBS[animal]
    cost = RATE[j["resolution"]] * j["duration"]
    print(f"{animal}: {len(j['frames'])} frames, {j['duration']} s, {j['resolution']}, estimate {cost:.1f} credits; "
          f"already spent {spent(animal):.1f} / cap {CAP:.0f}")
    if spent(animal) + cost > CAP:
        print("OVER CAP: ask the teacher first")
        if go:
            return
    if not go:
        print(j["prompt"])
        return
    urls = [kie.upload(ROOT / "assets" / "gen" / f"{n}.png", "hand-shadow") for n in j["frames"]]
    inp = {"prompt": j["prompt"], "first_frame_url": urls[0], "keyframe_urls": urls[1:-1],
           "last_frame_url": urls[-1], "duration": j["duration"], "resolution": j["resolution"]}
    before = float(kie.call("GET", "/api/v1/chat/credit")["data"])
    tid = kie.create("kling-4.0/keyframe-to-video", inp)
    print("task", tid)
    d = kie.wait(tid, every=15, limit=3600)
    after = float(kie.call("GET", "/api/v1/chat/credit")["data"])
    out = None
    if d["state"] == "success":
        url = d["result"]["resultUrls"][0]
        n = len(list((ROOT / "assets" / "kling").glob(f"{animal}_kling_*.mp4"))) + 1
        out = ROOT / "assets" / "kling" / f"{animal}_kling_{n}.mp4"
        kie.download(url, out)
    p = ledger_path()
    led = json.loads(p.read_text(encoding="utf-8")) if p.exists() else []
    led.append({"animal": animal, "task": tid, "state": d["state"], "credits": round(before - after, 1),
                "estimate": cost, "file": str(out.name) if out else None, "fail": d.get("failMsg"),
                "time": time.strftime("%Y-%m-%d %H:%M")})
    p.write_text(json.dumps(led, ensure_ascii=False, indent=1), encoding="utf-8")
    print(d["state"], "credits used", round(before - after, 1), "->", out, d.get("failMsg") or "")


if __name__ == "__main__":
    main(sys.argv[1], "--go" in sys.argv)
