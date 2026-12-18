# 把 art/png/<book>/ 的圖每 4 張拼成一張 2×2 檢查圖（左上角標頁碼），存到暫存資料夾
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
book = sys.argv[1]
names = sys.argv[3:]
font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 40)
for k in range(0, len(names), 4):
    sheet = Image.new("RGB", (1536, 1024), "white")
    for j, n in enumerate(names[k:k+4]):
        im = Image.open(root / "art/png" / book / f"{n}.png").convert("RGB").resize((768, 512))
        d = ImageDraw.Draw(im); d.rectangle((0, 0, 120, 50), fill="black"); d.text((8, 4), n, fill="yellow", font=font)
        sheet.paste(im, ((j % 2) * 768, (j // 2) * 512))
    p = out / f"{book}_{'-'.join(names[k:k+4])}.jpg"; sheet.save(p, quality=88); print(p)
