"""開始／結束畫面總表（給老師看）。用法：python scripts/sheet_review.py  → 總表_第1張.jpg …（每張 6 鏡）
還沒渲的鏡頭自動留空位並註明。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ROOT = Path(__file__).resolve().parents[1]; REL = ROOT.parent / "films/poe-the-goat/fonts/ComicRelief-Bold.ttf"; ZH = "C:/Windows/Fonts/msjhbd.ttc"
S = [("S01", "", "（沒有台詞）", "太空船降落，動物全部跑出來，Zibo 在後面追", "Muse，只需開始畫面"),
     ("S02", "Zibo", "Where are you going?", "Jay 往右跑 → 停下來回頭", "Flow"),
     ("S03", "Jay", "I'm going to the library.", "面向鏡頭 → 指向右邊（獅子跑走的方向）", "Flow"),
     ("S04", "Nina", "We're going to the supermarket.", "牽著 Zibo 的手 → 指向左邊", "Flow"),
     ("S05", "Zibo", "How many monkeys are there?", "看著 5 隻吃香蕉的猴子 → 轉頭問 Nina", "Flow"),
     ("S06", "Nina", "There are five monkeys.", "手指向猴子 → 比出五根手指（數字 1–5 後製疊上）", "Flow"),
     ("S07", "Nina", "Excuse me.", "猴子擋住門口，Nina 輕輕舉手 → 猴子讓到兩邊", "Flow ★"),
     ("S08", "Jay", "There's one lion.", "看到獅子 → 比出一根手指", "Flow"),
     ("S09", "Jay", "Calm down.", "獅子站起來吼，Jay 手心向下 → 獅子趴下", "Flow ★"),
     ("S10", "Zibo", "Where's the park?", "三人會合，Zibo 看左邊 → 看右邊，兩手攤開", "Flow"),
     ("S11", "Nina", "It's on Blue Street.", "站在路牌旁 → 指向路牌，馬從後面走過", "Flow"),
     ("S12", "Zibo / Nina", "Does he like horses?  Yes, he does.", "Jay 摸馬的脖子 → 豎起拇指笑（愛心後製疊上）", "Flow"),
     ("S13", "Zibo", "Does she like lions?", "獅子靠近 → Nina 後退，兩手搖一搖", "Flow"),
     ("S14", "Jay", "No, she doesn't. She likes koalas.", "Nina 抱著無尾熊 → Jay 伸手介紹", "Flow"),
     ("S15", "Nina", "Say cheese!", "大家排好 → 揮手、比 YA（閃光後製疊上）", "Flow ★"),
     ("S16", "Jay", "Take care!", "動物回到太空船旁 → 大家揮手", "Flow ★"),
     ("S17", "", "（沒有台詞）", "太空船起飛，Zibo 在裡面揮手", "Muse，只需開始畫面")]
W, H, LBL, TXT, HD, PAD = 860, 484, 170, 104, 70, 14
z = lambda n: ImageFont.truetype(ZH, n); f = lambda n: ImageFont.truetype(str(REL), n)
for pg in range(3):
    rows = S[pg * 6:pg * 6 + 6]; im = Image.new("RGB", (LBL + 2 * W + 3 * PAD, HD + len(rows) * (H + TXT + PAD)), (250, 248, 242)); d = ImageDraw.Draw(im)
    for i, t in enumerate(("開始畫面", "結束畫面")): d.text((LBL + PAD + i * (W + PAD) + W // 2, HD // 2), t, font=z(38), fill=(40, 40, 40), anchor="mm")
    for r, (sid, who, line, act, tool) in enumerate(rows):
        y = HD + r * (H + TXT + PAD); star = "★" in tool
        if star: d.rectangle((0, y - 6, im.width, y + H + TXT), fill=(255, 240, 196))
        d.text((LBL // 2, y + H // 2 - 20), sid, font=f(46), fill=(30, 60, 140), anchor="mm")
        if star: d.text((LBL // 2, y + H // 2 + 36), "★ 重點句", font=z(28), fill=(200, 60, 30), anchor="mm")
        for c, ab in enumerate("ab"):
            x = LBL + PAD + c * (W + PAD); p = ROOT / f"renders/blender/{sid.lower()}{ab}.jpg"
            if p.exists(): im.paste(Image.open(p).convert("RGB").resize((W, H), Image.LANCZOS), (x, y))
            else:
                d.rectangle((x, y, x + W, y + H), fill=(226, 226, 222)); one = ab == "b" and "只需" in tool
                d.text((x + W // 2, y + H // 2), "這鏡只需要開始畫面" if one else "等站立的獅子模型", font=z(34), fill=(120, 120, 120), anchor="mm")
        cx = LBL + PAD + W + PAD // 2; fl = z(34) if line.startswith("（") else f(38)
        d.text((cx, y + H + 30), (who + ":  " if who else "") + line, font=fl, fill=(20, 20, 20), anchor="mm"); d.text((cx, y + H + 78), act + "　｜　" + tool.replace(" ★", ""), font=z(26), fill=(90, 90, 90), anchor="mm")
    im.save(ROOT / f"總表_第{pg + 1}張.jpg", quality=88); print(im.size)
