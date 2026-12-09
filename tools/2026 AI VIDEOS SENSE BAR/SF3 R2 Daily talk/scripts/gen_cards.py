"""Sentence-card illustrations (RDQ 2026-12-09, 3C + suggestion 1): 9 sentences x 2 candidates, Codex CLI (0 points).
  python scripts/gen_cards.py [key ...]   -> cards/drafts/<key>_<A|B>.png (4:3, 1440x1080)
Rules: picture alone must carry the meaning (5-second check), subject >= 60% of the card, no text/arrows on the image."""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
import importlib.util

FILM = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("g", FILM / "scripts" / "gen_images.py"); g = importlib.util.module_from_spec(spec); spec.loader.exec_module(g)
STYLE = g.CFG["style"].replace("16:9 landscape film frame", "4:3 landscape picture card for a classroom").replace(
    "Characters keep their mouths gently closed. ", "")
OUT = FILM / "cards" / "drafts"

# key: (scene master, [chars], {A: prompt, B: prompt})
CARDS = {
 "good_job": ("yard", ["ken", "allen"], {
   "A": "Close medium shot in the sunny backyard. Allen has just thrown a red cloth beanbag that is clearly lying INSIDE the woven bamboo basket in the foreground. Ken stands next to Allen, smiling proudly, giving Allen a big thumbs-up with one hand; Allen beams and cheers with both fists up.",
   "B": "Medium shot in the sunny backyard: Ken and Allen give each other a high-five, both laughing; in front of them the woven bamboo basket clearly holds a red cloth beanbag inside it."}),
 "try_again": ("yard", ["zunbo", "allen"], {
   "A": "Medium shot in the sunny backyard: a red cloth beanbag lies on the grass one step short of the woven bamboo basket (it missed). Allen looks a little disappointed. Zun-Bo the robot stands beside him, smiling kindly, handing Allen another red beanbag with one hand and pointing toward the basket with the other, encouraging him.",
   "B": "Medium shot in the sunny backyard: Allen, determined, holds a red cloth beanbag ready to throw again, aiming at the woven bamboo basket; a first red beanbag lies on the grass just in front of the basket where it missed. Zun-Bo beside him gives an encouraging fist-pump."}),
 "welcome": ("doorway", ["shuiling", "ken", "allen"], {
   "A": "Medium shot on the front porch of the red-roofed house: Shuiling stands in the open green doorway with both arms spread wide open in a warm welcoming gesture, big smile. Ken and Allen stand on the porch in front of her, seen from a three-quarter back angle, happy.",
   "B": "Medium shot: Shuiling holds the green front door wide open with one hand and gestures into the cozy room with the other open palm, inviting Ken and Allen to come inside; the boys step toward the doorway smiling."}),
 "tea_time": ("tearoom", ["shuiling", "ken", "allen"], {
   "A": "Medium shot in the cozy tea room: Shuiling carefully pours tea from a cream teapot into small teacups on a low round wooden table; a plate of round cookies sits on the table. Ken and Allen sit on cushions at the table, looking delighted.",
   "B": "Medium-close shot: Shuiling proudly presents the low round wooden table set for tea: one cream teapot, four small teacups with steam rising and a plate of round cookies, her open hands showing it. Ken and Allen sit at the table smiling."}),
 "help_yourself": ("tearoom", ["shuiling", "ken", "allen"], {
   "A": "Medium shot in the tea room: Shuiling holds a plate of round cookies out toward Ken with an open, friendly smile; Ken reaches out and takes one cookie from the plate. Allen sits beside him, holding a teacup.",
   "B": "Medium shot: Shuiling gestures with an open palm toward a plate of round cookies in the middle of the low table, inviting the boys to take some; Allen happily picks up a cookie and Ken reaches for one too."}),
 "good_afternoon": ("doorway", ["ken", "allen", "shuiling"], {
   "A": "Medium shot on the front porch in bright afternoon sunshine with long warm shadows: Ken waves his raised right hand in a friendly greeting toward Shuiling, who has just opened the green door and waves back; Allen stands beside Ken smiling. Leave the upper-left corner as empty sky or plain wall (a small clock graphic will be added there).",
   "B": "Wide-medium shot of the red-roofed house in warm afternoon sun, the sun high in the sky to the upper right: Ken and Allen, on the path in front of the porch, wave hello to Shuiling, who waves back from the doorway. Leave the upper-left corner as empty sky (a small clock graphic will be added there)."}),
 "hurry_up": ("yard", ["allen", "ken"], {
   "A": "Medium-wide shot in the sunny backyard: Allen stands in the foreground calling out with one hand cupped beside his mouth and waving his other arm in big quick circles, urging. In the background Ken is RUNNING fast toward him, leaning forward mid-stride, one foot off the ground, arms pumping.",
   "B": "Medium shot in the backyard: Allen, impatient but friendly, waves his whole arm quickly toward himself and taps his wrist with the other hand; Ken runs in a hurry toward him from the side of the frame, mid-stride, a little dust puff behind his shoe.",
   "C": "Medium-wide shot in the sunny backyard: Allen stands in the foreground calling out with one hand cupped beside his mouth and his other arm raised high, waving Ken on, urging. In the background Ken is RUNNING fast toward him, leaning forward mid-stride, one foot off the ground, arms pumping. Absolutely no motion lines, no swoosh marks, no speed lines, no sparkle or exclamation marks drawn anywhere; show the hurry only through the poses.",
   "D": "Medium shot in the sunny backyard: Allen leans forward calling out with one hand cupped beside his mouth and the other arm waving Ken on; Ken sprints toward him from the right side of the frame, body leaning forward, one foot off the ground, arms pumping, determined face. Absolutely no motion lines, no swoosh marks, no speed lines, no dust puffs, no sparkle or exclamation marks; show the hurry only through the poses."}),
 "come_here": ("yard", ["zunbo", "ken"], {
   "A": "Medium shot in the sunny backyard near the small irrigation canal: Zun-Bo the robot looks straight toward the viewer and beckons with one hand, palm facing UP, fingers curling toward himself (the English 'come here' gesture), friendly smile, inviting the viewer to come closer.",
   "B": "Medium shot in the sunny backyard near the small irrigation canal: Zun-Bo the robot looks straight toward the viewer and beckons with one arm stretched forward, palm facing DOWN, waving the hand toward himself (the Taiwanese 'come here' gesture), friendly smile, inviting the viewer to come closer.",
   "C": "Medium shot in the sunny backyard near the small irrigation canal: Zun-Bo the robot stands on the right, facing left toward Ken, and beckons him with the English 'come here' gesture: one arm held out in front, palm facing UP, the fingers curled back toward his own palm as if pulling Ken closer, friendly smile. Ken, on the left, walks toward Zun-Bo, mid-step, looking at him with a curious smile. Both characters are large in the frame. No lines, arrows or symbols.",
   "D": "Medium shot in the sunny backyard: Zun-Bo the robot, in the right foreground, turns toward Ken and beckons with the English 'come here' gesture: forearm forward, palm facing UP, the fingers bent and curling toward himself. Ken, a few steps away on the left, walks over to Zun-Bo, mid-stride, smiling. Both characters are large in the frame. No lines, arrows or symbols."}),
 "lets_play": ("yard", ["zunbo", "ken", "allen", "shuiling"], {
   "A": "Medium shot: Zun-Bo the robot happily holds up a red cloth beanbag high in one hand, very excited; Ken, Allen and Shuiling around him jump up cheerfully with their arms raised, ready to play. A woven bamboo basket sits on the grass nearby. Sunny backyard.",
   "B": "Medium-wide shot of the sunny backyard: Zun-Bo, Ken, Allen and Shuiling run happily together across the grass toward a woven bamboo basket, Zun-Bo in front carrying red cloth beanbags, everyone smiling and excited to play."}),
}


def job(key, v):
    scene, who, ps = CARDS[key]
    refs = [FILM / "masters" / f"{scene}.png"] + [FILM / "chars" / f"{c}.png" for c in who]
    desc = "; ".join(g.CFG["chars"][c] for c in who)
    p = (f"Picture card illustration for a primary-school English class. {ps[v]}\n\n"
         f"Draw only these characters and no one else: {desc}.\n\n"
         "Attached image 1 is the location reference (same place, colors and lighting). The other attached images are the exact "
         "character sheets: keep each character's face, hair, colors, costume and relative height identical (each sheet shows "
         "the character twice; draw each character only ONCE). Complete hands with five fingers (robot: mitten hands). "
         "Characters are big and clear, filling most of the picture; simple uncluttered background so the action reads in 5 seconds."
         f"\n\nStyle: {STYLE}")
    dst = OUT / f"{key}_{v}.png"
    r = g.codex_image(f"card_{key}_{v}", p, refs, dst, crop=False)
    if dst.exists():
        im = Image.open(dst).convert("RGB"); w, h = im.size
        tw = min(w, h * 4 // 3); th = tw * 3 // 4
        im.crop(((w - tw) // 2, (h - th) // 2, (w - tw) // 2 + tw, (h - th) // 2 + th)).resize((1440, 1080), Image.LANCZOS).save(dst)
    return r


if __name__ == "__main__":
    args = sys.argv[1:] or list(CARDS)   # "key" (A and B) or "key:V"
    jobs = [tuple(a.split(":")) if ":" in a else None for a in args]
    jobs = [j for a, j in zip(args, jobs) if j] + [(a, v) for a in args if ":" not in a for v in ("A", "B")]
    print(len(jobs), "images", flush=True)
    with ThreadPoolExecutor(6) as ex:
        for m in ex.map(lambda j: job(*j), jobs):
            print(m, flush=True)
