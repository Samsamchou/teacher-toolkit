import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
S2, outdir = sys.argv[1], sys.argv[2]
F = ImageFont.truetype("C:/Windows/Fonts/msjh.ttc", 22); Fb = ImageFont.truetype("C:/Windows/Fonts/msjhbd.ttc", 26)
names = {"india_tiger_walk": "老虎", "japan_lion_walk2": "獅子", "kenya_baboon_walk": "猴子（狒狒）", "kenya_zebra_walk": "斑馬", "japan_whitehorse_walk": "馬（白馬、普氏野馬同一套動作）"}
for m, zh in names.items():
    b = np.load(f"{S2}/gf_{m}_before.npz"); a = np.load(f"{S2}/gf_{m}_after.npz"); frames = []
    for f in range(32):
        im = Image.new("RGB", (760, 820), "white"); d = ImageDraw.Draw(im)
        d.text((12, 6), zh + "　慢動作（跑一步）", font=Fb, fill=(28, 44, 88))
        for col, (z, t) in enumerate(((b, "修正前"), (a, "修正後"))):
            x = col * 380
            d.text((x + 12, 44), t, font=Fb, fill=(232, 106, 20) if col else (90, 90, 90))
            im.paste(Image.fromarray(z["side"][f]), (x, 80)); im.paste(Image.fromarray(z["q34"][f]), (x, 440))
            if z["hit"][f]:
                d.rectangle([x + 2, 80, x + 377, 817], outline=(220, 30, 30), width=6); d.text((x + 230, 44), "前後腳相碰！", font=F, fill=(220, 30, 30))
        d.text((12, 790 - 4), "上：側面　下：從斜上方看（像影片的鏡頭）", font=F, fill=(60, 60, 60))
        frames.append(im)
    frames[0].save(f"{outdir}/legfix_{m}.gif", save_all=True, append_images=frames[1:], duration=110, loop=0, optimize=True)
    print(m, "ok")
