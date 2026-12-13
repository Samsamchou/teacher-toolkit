"""make_assets_l4.py — 第 4 節紙本與簡報用插圖（全部程式繪製或從已核准圖／網站截圖裁切，不新生 AI 圖）。
輸出 _work/assets/*.png（4:3，1200×900），並寫 assets.json（來源與 SHA-256）。
執行：python -I make_assets_l4.py"""
import json, hashlib, pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / 'assets'; OUT.mkdir(exist_ok=True)
ROOT = HERE.parents[4]                                     # localcoursesErshui
L3A = HERE.parents[2] / '03_第3節' / '10_第3節新版教案與教材_20261128' / '_work' / 'assets'
SITE = HERE / 'video' / 'engine' / 'media' / 'site'
SHOTS = json.loads((SITE / 'shots.json').read_text(encoding='utf-8'))['shots']
KIDS = HERE / 'video' / 'engine' / 'media' / 'kids_window.png'
MOM = ROOT / '共用視覺資產' / '男孩家族四種姿勢_20260910' / '05_母親_介紹.png'
FB = 'C:/Windows/Fonts/msjhbd.ttc'
EN = str(pathlib.Path.home() / 'AppData/Local/Microsoft/Windows/Fonts/ComicRelief-Bold.ttf')
INK, RED, GREEN, BLUE, CREAM = (51, 42, 46), (208, 31, 31), (47, 107, 63), (60, 80, 200), (255, 251, 240)
W, H = 1200, 900
LOG = {}


def font(n, en=False): return ImageFont.truetype(EN if en else FB, n)


def canvas(bg=CREAM):
    im = Image.new('RGB', (W, H), bg); return im, ImageDraw.Draw(im)


def save(im, name, src):
    p = OUT / f'{name}.png'; im.save(p)
    LOG[name] = {'source': src, 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()}


def rr(d, box, r=30, fill=None, outline=INK, width=8): d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)


def ctext(d, xy, s, f, fill=INK): d.text(xy, s, font=f, fill=fill, anchor='mm')


def browser(d, title='練習網站'):
    rr(d, (80, 70, 1120, 830), 34, fill=(255, 255, 255))
    d.rounded_rectangle((80, 70, 1120, 160), 34, fill=(225, 230, 240), outline=INK, width=8)
    d.rectangle((88, 130, 1112, 160), fill=(225, 230, 240)); d.line((80, 160, 1120, 160), fill=INK, width=8)
    for i, c in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]): d.ellipse((115 + i * 50, 98, 145 + i * 50, 128), fill=c)
    rr(d, (290, 92, 1080, 138), 20, fill=(255, 255, 255), width=4); d.text((310, 115), title, font=font(30), fill=(120, 120, 120), anchor='lm')


def site_crop(key, names, pad=24, name=None, src=''):
    """從網站截圖（2 倍解析度）裁出幾個框的聯集，貼在 4:3 奶油底上。"""
    im = Image.open(SITE / f'{key}.png').convert('RGB')
    bx = [SHOTS[key][n] for n in names]
    x0 = min(b[0] for b in bx) - pad; y0 = min(b[1] for b in bx) - pad
    x1 = max(b[0] + b[2] for b in bx) + pad; y1 = max(b[1] + b[3] for b in bx) + pad
    cr = im.crop((int(x0 * 2), int(y0 * 2), int(x1 * 2), int(y1 * 2)))
    bg, d = canvas((242, 246, 252)); s = min((W - 60) / cr.width, (H - 60) / cr.height)
    cr = cr.resize((int(cr.width * s), int(cr.height * s)), Image.LANCZOS)
    ox, oy = (W - cr.width) // 2, (H - cr.height) // 2
    bg.paste(cr, (ox, oy)); d.rectangle((ox - 3, oy - 3, ox + cr.width + 3, oy + cr.height + 3), outline=(150, 160, 180), width=4)
    save(bg, name, f'網站截圖 {key}.png 裁 {names}（record_site.py，本機 QA 模式）' + src)


def no_mark(d, cx, cy, r):   # 禁止符號（只用在簡報答案頁，學生題目圖不放）
    d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=RED, width=22); d.line((cx - r * .7, cy - r * .7, cx + r * .7, cy + r * .7), fill=RED, width=22)


# ---------- 人物 ----------
def people():
    im = Image.open(KIDS).convert('RGB')                      # 小晨：車窗圖左邊的女孩（第 3 節影片頭像同一區）
    cx, cy, r = 866, 408, 260
    save(im.crop((cx - r, cy - r, cx + r, cy + r)).resize((900, 900), Image.LANCZOS), 'p_xiaochen', 'kids_window.png 裁小晨（第 3 節定案圖）')
    cx, cy, r = 1266, 372, 270
    save(im.crop((cx - r, cy - r, cx + r, cy + r)).resize((900, 900), Image.LANCZOS), 'p_xiaozhe', 'kids_window.png 裁小哲（第 3 節定案圖）')
    save(Image.open(MOM).convert('RGBA'), 'p_mom', '共用視覺資產 男孩家族四種姿勢 05_母親_介紹.png')
    save(Image.open(L3A / 'c_boy.png').convert('RGBA'), 'p_boy', '第 3 節 assets/c_boy.png（已核准男孩）')


# ---------- 情境圖（暖身卡＋學習單圈一圈） ----------
def scenes():
    # 1／學習單①：老師給的練習網站，輸入五位數學號
    site_crop('01-step1-empty', ['input', 'start'], name='sc_studentid')
    # 2：恭喜中獎彈窗
    im, d = canvas(); browser(d, 'free-ticket-win.xyz')
    for i in range(14): d.line((140 + i * 70, 200, 180 + i * 70, 240), fill=(255, 200, 60), width=10)
    rr(d, (220, 260, 980, 760), 36, fill=(255, 240, 240), outline=RED, width=10)
    ctext(d, (600, 360), '恭喜中獎！', font(96), RED)
    ctext(d, (600, 470), '免費拿車票', font(70), INK)
    rr(d, (360, 560, 840, 680), 50, fill=RED, outline=RED); ctext(d, (600, 620), '點這裡', font(64), (255, 255, 255))
    d.polygon([(800, 640), (800, 760), (830, 730), (855, 785), (875, 775), (850, 722), (890, 722)], fill=(255, 255, 255), outline=INK)
    save(im, 'sc_prize', '程式繪製')
    # 3／學習單④：同伴一起核對（第 3 節已核准的兩人圖）
    kw = Image.open(KIDS).convert('RGB'); bg, d = canvas()
    def head(cx, cy, r, x, y, size):
        c = kw.crop((cx - r, cy - r, cx + r, cy + r)).resize((size, size), Image.LANCZOS)
        m = Image.new('L', (size, size), 0); ImageDraw.Draw(m).ellipse((0, 0, size, size), fill=255)
        bg.paste(c, (x, y), m); d.ellipse((x, y, x + size, y + size), outline=INK, width=8)
    head(866, 408, 190, 40, 250, 330); head(1266, 372, 200, 830, 250, 330)
    rr(d, (390, 170, 810, 730), 40, fill=(43, 47, 54), outline=INK, width=6); d.rectangle((420, 200, 780, 700), fill=(255, 255, 255))
    for i in range(6):
        y = 225 + i * 78; rr(d, (440, y, 760, y + 62), 12, fill=(232, 247, 236), outline=GREEN, width=4)
        rr(d, (452, y + 12, 490, y + 50), 8, fill=GREEN, outline=GREEN); d.line((460, y + 31, 469, y + 41, 483, y + 20), fill=(255, 255, 255), width=6)
        d.rectangle((505, y + 24, 700 - (i % 3) * 40, y + 38), fill=(170, 200, 180))
    ctext(d, (205, 640), '操作員', font(50), INK); ctext(d, (995, 640), '核對員', font(50), INK)
    save(bg, 'sc_check', '程式繪製＋kids_window.png 裁小晨、小哲頭像')
    # 4：要輸入身分證字號和家裡地址
    im, d = canvas(); browser(d, '???-ticket.com')
    ctext(d, (600, 230), '請填寫個人資料', font(64))
    for i, lab in enumerate(['身分證字號', '家裡地址', '手機號碼']):
        y = 320 + i * 150; d.text((150, y + 45), lab, font=font(52), fill=INK, anchor='lm')
        rr(d, (470, y, 1060, y + 95), 16, fill=(255, 255, 255), width=6)
        d.text((500, y + 48), 'A12345····' if i == 0 else '··········', font=font(46, True), fill=(170, 170, 170), anchor='lm')
    save(im, 'sc_idform', '程式繪製')
    # 5：練習網站寫「不用付錢，不是真的車票」：網站練習車票上方
    im, d = canvas((235, 242, 250))
    t = Image.open(SITE / '12-step6-ticket.png').convert('RGB'); b = SHOTS['12-step6-ticket']['ticket']
    t = t.crop((int(b[0] * 2), int(b[1] * 2), int((b[0] + b[2]) * 2), int((b[1] + b[3] * .62) * 2)))
    t = t.resize((900, int(900 * t.height / t.width)), Image.LANCZOS); im.paste(t, (150, 60))
    rr(d, (230, 640, 970, 840), 40, fill=(255, 255, 255), outline=GREEN, width=10)
    ctext(d, (600, 742), '$0　練習票', font(96), GREEN)
    save(im, 'sc_practice', '網站練習車票截圖＋程式字')
    # 6／學習單③：要輸入信用卡號碼
    im, d = canvas((235, 242, 250))
    rr(d, (170, 170, 1030, 720), 50, fill=(40, 70, 150), outline=INK, width=10)
    d.rectangle((170, 270, 1030, 360), fill=(20, 30, 60))
    rr(d, (240, 420, 380, 520), 16, fill=(230, 190, 80), outline=(150, 110, 30), width=6)
    for i in range(3): d.line((240, 445 + i * 25, 380, 445 + i * 25), fill=(150, 110, 30), width=4)
    d.text((240, 590), '1234  5678  ····  ····', font=font(62, True), fill=(255, 255, 255), anchor='lm')
    d.text((240, 670), 'CREDIT CARD', font=font(40, True), fill=(200, 210, 240), anchor='lm')
    save(im, 'sc_card', '程式繪製')
    # 學習單②：陌生人傳來的便宜車票連結（手機聊天）
    im, d = canvas((235, 242, 250))
    rr(d, (360, 40, 840, 870), 60, fill=(30, 30, 36), outline=INK, width=8); d.rectangle((385, 120, 815, 800), fill=(245, 247, 250))
    d.ellipse((400, 150, 490, 240), fill=(170, 170, 180)); ctext(d, (445, 195), '?', font(64), (255, 255, 255))
    d.text((505, 195), '不認識的人', font=font(40), fill=INK, anchor='lm')
    rr(d, (405, 270, 800, 520), 30, fill=(255, 255, 255), outline=(180, 180, 190), width=4)
    d.text((430, 330), '超便宜車票！', font=font(44), fill=INK, anchor='lm'); d.text((430, 400), '快點這個連結', font=font(40), fill=INK, anchor='lm')
    d.text((430, 470), 'http://ch3ap.tk', font=font(38, True), fill=BLUE, anchor='lm'); d.line((430, 495, 720, 495), fill=BLUE, width=4)
    save(im, 'sc_link', '程式繪製')
    # 學習單⑤：把練習車票拍照傳到網路上
    im, d = canvas((235, 242, 250))
    t = Image.open(SITE / '12-step6-ticket.png').convert('RGB'); b = SHOTS['12-step6-ticket']['ticket']
    t = t.crop((int(b[0] * 2), int(b[1] * 2), int((b[0] + b[2]) * 2), int((b[1] + b[3] * .45) * 2)))
    t = t.resize((560, int(560 * t.height / t.width)), Image.LANCZOS); im.paste(t, (90, 300))
    rr(d, (700, 150, 1080, 780), 50, fill=(30, 30, 36), outline=INK, width=8); d.rectangle((722, 230, 1058, 700), fill=(200, 220, 240))
    sm = t.resize((300, int(300 * t.height / t.width))); im.paste(sm, (740, 330))
    d.ellipse((840, 715, 940, 815), fill=(255, 255, 255), outline=INK, width=6)
    d.polygon([(1110, 300), (1170, 380), (1135, 380), (1135, 470), (1085, 470), (1085, 380), (1050, 380)], fill=(80, 140, 255), outline=INK)
    ctext(d, (1110, 520), '上傳', font(40), INK)
    save(im, 'sc_photo', '程式繪製＋網站練習車票截圖')


# ---------- 網站七步驟縮圖（學習單排一排、簡報第 8／12 頁） ----------
def steps():
    for i, (key, names) in enumerate([('01-step1-empty', ['input', 'start']), ('05-step2-ready', ['sat', 'start', 'query']),
                                      ('07-step3-che', ['origin', 'che', 'confirm']), ('09-step4-2707', ['t2707', 'pick']),
                                      ('11-step5-checked', ['checks', 'done']), ('12-step6-ticket', ['ticket']),
                                      ('13-step7-before', ['score', 'finish'])], 1):
        site_crop(key, names, name=f'st{i}')


if __name__ == '__main__':
    people(); scenes(); steps()
    (HERE / 'assets.json').write_text(json.dumps(LOG, ensure_ascii=False, indent=1), encoding='utf-8')
    print(len(LOG), 'assets →', OUT)
