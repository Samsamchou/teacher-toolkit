# -*- coding: utf-8 -*-
# 停用（老師 2026-12-12）：這支走付費的 Gemini API。之後生圖一律在 Google Flow 用 Nano Banana 3（0 點）；這裡只留提示詞當參考。
"""Nano Banana 3 生道具圖。金鑰只從環境變數 GEMINI_API_KEY 讀取。
用法：python gen_items.py OUTDIR id [id ...] [--ref 參考圖] [--tag v1]"""
import argparse, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from google import genai
from google.genai import types
sys.stdout.reconfigure(encoding="utf-8")

STYLE = ("Game item icon for a children's storybook-style strategy game set in rural Taiwan. Chunky rounded 3D-cartoon look, soft clay-like shading, "
         "bright cheerful colours, one gentle highlight from the top left, clean thick dark navy outline all the way around the object (closed outline). "
         "One single object, centred, seen from a slight three-quarter front angle, filling about 80 percent of the frame. "
         "Plain pure white background (#FFFFFF), no shadow on the background, no ground, no frame. "
         "Absolutely no text, letters, numbers, logos, watermarks or signatures anywhere. Original design, not resembling any existing game's item. ")
ITEMS = {
 "guava": "A round light-green Taiwanese pearl guava with slightly bumpy skin, a short stem with two green leaves, and a small cut wedge in front showing white flesh.",
 "pomelo": "A big, heavy, almost perfectly round ball-shaped Taiwanese white pomelo with thick pale yellow-green finely dimpled skin, like a giant round grapefruit, NOT pear-shaped and with no neck, one green leaf on a tiny stem; in front of it one thick peeled pomelo wedge showing pale juicy segments and thick white pith.",
 "eggplant": "One very long and very slender glossy deep-purple Taiwanese eggplant, about eight times longer than it is wide, the same thin width along its whole length like a long sausage, gently curved into an S, ending in a small slightly pointed tip, green calyx and stem at the top. Placed diagonally from corner to corner.",
 "rice": "A small open burlap sack tied with red string, overflowing with shiny white rice grains, with two golden rice ears leaning out of it.",
 "bittermelon": "One plump ivory-white bitter melon (white jade bitter melon) with smooth rounded bumps in rows, small green stem and one leaf.",
 "bucket": "A traditional wooden water bucket with two metal hoops and a rope handle, full of clear sparkling blue canal water with a small splash.",
 "monkeycard": "A thick rounded blue-green playing card tilted slightly, with the cheerful face of a brown Taiwanese macaque with pink face on it, and two curved golden swap arrows circling around the card. No letters or numbers on the card.",
 "shield": "A rounded shield made of flowing blue canal water with a pale wooden rim, a golden rice ear emblem in the centre, small water droplets.",
 "ticket": "One thick small old-style cardboard train ticket, cream coloured with a punched notch, printed only with a simple drawing of a small yellow-and-green diesel train on a track between green hills. No text and no numbers at all on the ticket.",
 "inkstone": "A dark grey-brown natural river-stone inkstone with an irregular natural stone edge, a polished round well holding a little glossy black ink, and one calligraphy brush resting on it.",
 "petals": "A cluster of soft pink cassia blossoms (Cassia bakeriana, pink shower tree): flowers with five rounded pink-to-white petals and long curved yellow stamens, with three loose petals next to it, kept close together as one object.",
 "scarf": "A bright red cloth head scarf, folded and tied with a knot at the back, as worn by water runners in a Taiwanese canal festival, shown alone as an object without a person.",
 "honey": "A round glass jar of golden amber longan honey with a cloth lid tied with string, a wooden honey dipper dripping honey, and two small brown longan fruits in front.",
 "blessing": "A small shining silver-blue bell shaped like a water drop, with a blue ribbon bow and a soft ring of sparkling water curling around it.",
 "sluice": "A small stone-and-wood canal sluice gate with a red hand wheel on top, the wooden gate lifted and bright blue water rushing out below. Compact, one object.",
 "envelope": "One closed red envelope (Taiwanese hongbao) in rich red with a golden pomelo-flower ornament in the centre and gold trim, with two gold coins peeking out behind it. No characters or text.",
 "coin": "One thick shiny gold coin facing the front, with an embossed simple round pomelo fruit with one leaf in the middle and a ridged edge. No text or numbers.",
 "pack-small": "A small plain brown cloth drawstring pouch, tied with a green cord, slightly bulging.",
 "pack-medium": "A woven bamboo basket with a handle, covered with a blue-and-white checked cloth tied with a blue bow, nicely full.",
 "pack-large": "A large festive wooden gift crate with gold corners, wrapped with a wide purple ribbon and a big bow, a soft golden glow at the lid.",
 "chest-closed": "A sturdy closed wooden treasure chest with rounded lid, teal metal bands and a golden lock shaped like a round pomelo, facing slightly to the side.",
 "chest-open": "A sturdy open wooden treasure chest with rounded lid swung up, teal metal bands and a golden round lock, warm golden light and a few sparkles coming from inside, empty of items.",
}
ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("ids", nargs="+"); ap.add_argument("--ref"); ap.add_argument("--tag", default="")
a = ap.parse_args(); out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
ids = list(ITEMS) if a.ids == ["all"] else a.ids
client = genai.Client()
ref = types.Part.from_bytes(data=Path(a.ref).read_bytes(), mime_type="image/png") if a.ref else None

def one(i):
    f = out / f"{i}{a.tag}.png"
    if f.exists(): return i, "已經有了", 0
    txt = STYLE + "Object: " + ITEMS[i]
    contents = [ref, "Draw the very same treasure chest as in the attached picture (same wood, teal bands, rivets, size and viewing angle), but with the lid open; the pomelo lock hangs open on the front. " + txt] if ref else txt
    for n in range(3):
        try:
            r = client.models.generate_content(model="gemini-nano-banana-3", contents=contents,
                config=types.GenerateContentConfig(response_modalities=["TEXT", "IMAGE"], image_config=types.ImageConfig(aspect_ratio="1:1", image_size="1K")))
            for p in (r.candidates[0].content.parts or []):
                if getattr(p, "thought", False) or not p.inline_data: continue
                f.write_bytes(p.inline_data.data)
                return i, p.inline_data.mime_type, r.usage_metadata.candidates_token_count
            err = f"沒有圖 {r.candidates[0].finish_reason}"
        except Exception as e:
            err = f"{type(e).__name__} {str(e)[:200]}"
        time.sleep(4 * (n + 1))
    return i, "失敗 " + err, 0

with ThreadPoolExecutor(4) as ex:
    for r in ex.map(one, ids): print(*r, flush=True)
