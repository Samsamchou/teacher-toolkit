"""build_paper_l4.py — 第 4 節紙本：任務卡 A／B／C（正反面）、暖身情境卡 6 張、學習單（第 3、4 節合用，A4 正反）。
學生版＋教師答案版；依第②關（教師 2026-12-13「照這份做」）。
學生紙本照 在地課程學習單製作工作流.md：楷書正文、難字（埕）注音、純黑細描邊、實線底線、英文 Comic Relief。
執行：python -I build_paper_l4.py；再用 export.ps1 轉 PDF＋逐頁 PNG。"""
import sys, pathlib
HERE = pathlib.Path(__file__).resolve().parent
W08 = HERE.parents[2] / '02_第2節' / '08_延伸補充_集集線延長版影片_20261115' / '_work'
sys.path.insert(0, str(W08)); sys.path.insert(0, str(HERE))
from pptkit import new_pres, blank, box, dot, line, pic, Cm, Pt, RGBColor, PP_ALIGN, MSO_ANCHOR, BROWN, CREAM, MUSTARD, RED, GREY
import build_worksheet as BW
from build_worksheet import text, BLACK, ans_or_blank
import l4data as D

BW.HARD.clear(); BW.HARD.update('埕')          # 本份紙本的難字
A_ = HERE / 'assets'
OUT_CARD = HERE.parent / '05_任務卡'
OUT_WS = HERE.parent / '06_學習單'
GREEN = RGBColor(0x2F, 0x6B, 0x3F)
PALE = RGBColor(0xFF, 0xF1, 0xC9)
WHITE = RGBColor(255, 255, 255)
IMG = {'A': 'p_mom', 'B': 'p_boy', 'C': 'p_xiaochen'}
COLOR = {'A': RGBColor(0x5F, 0xB8, 0xFF), 'B': RGBColor(0xFF, 0x9A, 0x3C), 'C': RGBColor(0x9B, 0xD3, 0x6A)}


def red(v, A, en=True, width=8, size=None):
    o = {'en': en}
    if size: o['size'] = size
    if A: return (v, dict(o, color=RED, bold=True))
    return ('_' * width, {'en': True})


# ---------- 任務卡（A4 橫式；奇數頁正面、偶數頁背面，雙面列印「短邊翻頁」） ----------
def task_cards(A):
    p = new_pres(29.7, 21.0)
    for t in D.TASKS:
        k = t['key']; tr, dep, arr = t['answer']
        # 正面
        s = blank(p)
        box(s, .6, .6, 28.5, 19.8, line=BROWN, width=4, fill=CREAM)
        box(s, .6, .6, 28.5, 2.2, line=BROWN, width=4, fill=COLOR[k], round_=False)
        text(s, 1.2, .7, 20, 2.0, [(f'任務卡 {k}', {'size': 34, 'bold': True}), (f'　{t["round"]}', {'size': 24})], anchor=MSO_ANCHOR.MIDDLE)
        if A: text(s, 21, .7, 7.6, 2.0, [('【教師答案版】', {'size': 18, 'bold': True, 'color': RED})], align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)
        if k == 'C': s.shapes.add_picture(str(A_ / f'{IMG[k]}.png'), Cm(1.4), Cm(4.4), height=Cm(8.4))
        else: s.shapes.add_picture(str(A_ / f'{IMG[k]}.png'), Cm(1.4) if k == 'B' else Cm(0.9), Cm(3.2), height=Cm(15.6) if k == 'B' else Cm(14.6))
        X = 10.2
        box(s, X, 3.5, 18.2, 6.2, line=BLACK, width=3, fill=WHITE)
        text(s, X + .4, 3.6, 17.4, 6.0, [(f'{t["who"]}：「這個星期六，\n' + t['say'].replace('，', '，\n', 1) + '」', {'size': 27, 'bold': True})], anchor=MSO_ANCHOR.MIDDLE, spacing=1.25)
        w0, w1 = t['window']
        text(s, X, 10.2, 18.2, 1.3, [('網站第 2 步選時段：', {'size': 22}), (f'{w0} → {w1}', {'size': 26, 'bold': True, 'en': True})], anchor=MSO_ANCHOR.MIDDLE)
        text(s, X, 11.6, 18.2, 2.6, [('操作員按 iPad；核對員拿這張卡，\n每一步按確認之前先檢查。', {'size': 20})], spacing=1.2)
        if 'hint' in t:
            box(s, X, 14.4, 18.2, 2.4, line=RED, width=2.5, fill=RGBColor(255, 240, 240))
            text(s, X + .3, 14.4, 17.6, 2.4, [('網站說「這個時段沒有合適的火車」？\n改成 ', {'size': 20, 'bold': True}),
                                             (f'{t["retry"][0]} → {t["retry"][1]}', {'size': 22, 'bold': True, 'en': True}), (' 再查一次。', {'size': 20, 'bold': True})],
                 anchor=MSO_ANCHOR.MIDDLE, spacing=1.15)
        if A:
            box(s, X, 17.1, 18.2, 2.6, line=RED, width=2.5, fill=WHITE)
            text(s, X + .3, 17.1, 17.6, 2.6, [('答案：', {'size': 20, 'bold': True, 'color': RED}),
                                             (f'{tr}　{dep} 從二水出發　{arr} 到{t["to"]}', {'size': 21, 'bold': True, 'color': RED, 'en': False})], anchor=MSO_ANCHOR.MIDDLE)
        else:
            text(s, X, 18.4, 18.2, 1.2, [('核對清單在背面 →', {'size': 18})], align=PP_ALIGN.RIGHT)
        # 背面：核對清單
        s = blank(p)
        box(s, .6, .6, 28.5, 19.8, line=BROWN, width=4, fill=CREAM)
        text(s, 1.2, .9, 20, 1.6, [(f'任務卡 {k}　核對員的核對清單', {'size': 30, 'bold': True})], anchor=MSO_ANCHOR.MIDDLE)
        if A: text(s, 21, .9, 7.6, 1.6, [('【教師答案版】', {'size': 18, 'bold': True, 'color': RED})], align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)
        text(s, 1.2, 2.6, 27, 1.2, [('看 iPad 畫面，對了就打勾；車次和時間寫在底線上。', {'size': 20})])
        rows = [('date', '日期', ('星期六', {'size': 24, 'bold': True})),
                ('from', '從', ('二水', {'size': 24, 'bold': True})),
                ('to', '到', red(t['to'], A, en=False, width=10, size=24)),
                ('train', '車次', red(tr, A, width=10, size=26)),
                ('depart', '出發', red(dep, A, width=10, size=26)),
                ('arrive', '抵達', red(arr, A, width=10, size=26))]
        for i, (en, zh, val) in enumerate(rows):
            y = 4.1 + i * 2.05
            box(s, 1.6, y, 26.5, 1.8, line=BLACK, width=1.5, fill=WHITE)
            text(s, 1.9, y, 1.6, 1.8, [('□', {'size': 30})], anchor=MSO_ANCHOR.MIDDLE)
            text(s, 3.8, y, 7.5, 1.8, [(en, {'size': 26, 'bold': True, 'en': True}), (f'　{zh}', {'size': 22})], anchor=MSO_ANCHOR.MIDDLE)
            text(s, 11.5, y, 16, 1.8, [val], size=24, anchor=MSO_ANCHOR.MIDDLE)
        box(s, 1.6, 16.6, 26.5, 3.2, line=MUSTARD, width=2, fill=PALE)
        text(s, 2.0, 16.7, 25.8, 3.0, [('核對員：', {'size': 20}), ('Is the train number right?\n', {'size': 26, 'bold': True, 'en': True}),
                                      ('操作員：', {'size': 20}), ('Yes, it is.', {'size': 26, 'bold': True, 'en': True}),
                                      ('　　說完了才按「六項都核對完成」', {'size': 18})], spacing=1.25, anchor=MSO_ANCHOR.MIDDLE)
    name = '坐火車趣集集_第4節_任務卡ABC_' + ('教師答案版' if A else '學生版') + '.pptx'
    p.save(OUT_CARD / name); return name


# ---------- 暖身情境卡（A4 橫式，一張一頁；簡報也用同一批圖） ----------
SCENES = [('老師給的練習網站，要我輸入五位數學號。', 'sc_studentid', '○', '這是老師給的練習網站，學號是老師發的。'),
          ('網站跳出「恭喜中獎！點這裡免費拿車票」。', 'sc_prize', '×', '不點陌生的中獎視窗，關掉或找大人。'),
          ('按確認之前，同伴幫我一欄一欄核對。', 'sc_check', '○', '兩個人核對，比較不會買錯。'),
          ('網站要我輸入身分證字號和家裡地址。', 'sc_idform', '×', '停下來，問大人。'),
          ('練習網站寫著「不用付錢，不是真的車票」。', 'sc_practice', '○', '課堂練習，不付錢、不能真的坐車。'),
          ('要輸入信用卡號碼才能完成。', 'sc_card', '×', '真的買票要大人陪。')]


def scene_cards(A):
    p = new_pres(29.7, 21.0)
    for i, (say, img, ans, why) in enumerate(SCENES, 1):
        s = blank(p)
        box(s, .6, .6, 28.5, 19.8, line=BROWN, width=4, fill=CREAM)
        text(s, 1.2, .8, 6, 1.6, [(f'情境 {i}', {'size': 28, 'bold': True})], anchor=MSO_ANCHOR.MIDDLE)
        pic(s, A_ / f'{img}.png', 7.65, 1.3, 14.4, 10.8)
        text(s, 1.5, 12.5, 26.7, 2.6, [(say, {'size': 36, 'bold': True})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        if A:
            text(s, 1.5, 15.2, 26.7, 3.0, [(ans, {'size': 80, 'bold': True, 'color': RED})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
            text(s, 1.5, 18.2, 26.7, 1.6, [(why, {'size': 24, 'color': RED, 'bold': True})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        else:
            text(s, 1.5, 15.6, 26.7, 3.4, [('安全比 ○　　不安全比 ×', {'size': 40})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    name = '坐火車趣集集_第4節_暖身情境卡6張_' + ('教師答案版' if A else '學生版') + '.pptx'
    p.save(OUT_CARD / name); return name


# ---------- 學習單（第 3、4 節合用） ----------
STEPS = ['輸入學號', '選日期與時段', '選起訖站', '選車次', '核對六欄', '確認練習車票', '交給老師']
STEP_SHOW = [4, 1, 6, 3, 7, 2, 5]                       # 學習單上的排列（打亂）：顯示第 n 步
TF = [('輸入老師給的五位數學號。', 'sc_studentid', '○'),
      ('點不認識的人傳來的便宜車票連結。', 'sc_link', '×'),
      ('輸入爸爸媽媽的信用卡號碼。', 'sc_card', '×'),
      ('和同伴一欄一欄核對，再按確認。', 'sc_check', '○'),
      ('把練習車票拍照，傳到網路上。', 'sc_photo', '×')]
MATCH_EN = ['from', 'to', 'date', 'train', 'depart', 'arrive']
MATCH_ZH = ['出發時間', '到哪裡', '車次', '從哪裡出發', '抵達時間', '日期']
MATCH_ANS = {'from': '從哪裡出發', 'to': '到哪裡', 'date': '日期', 'train': '車次', 'depart': '出發時間', 'arrive': '抵達時間'}


def heading(s, y, title):
    box(s, 1.0, y, 19.0, .9, line=MUSTARD, width=0, fill=PALE)
    text(s, 1.2, y + .05, 18.6, .8, [(title, {'size': 16, 'bold': True})], anchor=MSO_ANCHOR.MIDDLE)


def ws_page1(p, A):
    s = blank(p)
    text(s, 1.0, .75, 13.4, 1.05, [('網路訂票學習單', {'size': 24, 'bold': True})], anchor=MSO_ANCHOR.MIDDLE)
    text(s, 1.0, 1.75, 13.4, .6, [('正面在網站訂票後當場寫。' + ('　【教師答案版】' if A else ''), {'size': 12, 'color': RED if A else BLACK})])
    text(s, 1.0, 2.35, 13.4, .85, [('班級：', {}), ('_' * 7, {'en': True}), ('　座號：', {}), ('_' * 5, {'en': True}), ('　姓名：', {}), ('_' * 12, {'en': True})], size=14, anchor=MSO_ANCHOR.MIDDLE)
    pic(s, HERE / 'video' / 'engine' / 'media' / 'kids_window.png', 15.6, .7, 4.4, 2.48)
    # 一、排一排
    heading(s, 3.45, '一、排一排（網站訂票的步驟，在框裡寫 1–7）')
    for i, n in enumerate(STEP_SHOW):
        col, row = i % 4, i // 4
        x, y = 1.0 + col * 4.8, 4.6 + row * 4.25
        pic(s, A_ / f'st{n}.png', x + .1, y, 3.6, 2.7)
        box(s, x + 3.0, y + 2.85, 1.0, 1.0, line=BLACK, width=1.5, fill=WHITE, round_=False)
        if A: text(s, x + 3.0, y + 2.85, 1.0, 1.0, [(str(n), {'size': 18, 'bold': True, 'color': RED, 'en': True})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        text(s, x, y + 2.8, 2.9, 1.1, [(STEPS[n - 1], {'size': 11.5, 'bold': True})], anchor=MSO_ANCHOR.MIDDLE)
    # 二、圈一圈
    heading(s, 13.2, '二、圈一圈（安全的在（　）裡畫 ○，不安全的畫 ×）')
    for i, (stmt, img, a) in enumerate(TF):
        y = 14.3 + i * 1.62
        pic(s, A_ / f'{img}.png', 1.15, y, 1.85, 1.39)
        mid = (a, {'color': RED, 'bold': True}) if A else ('　　', {})
        text(s, 3.3, y, 16.6, 1.39, [(f'（{i + 1}）（', {}), mid, ('）', {}), (stmt, {})], size=14, anchor=MSO_ANCHOR.MIDDLE)
    # 三、寫一寫
    heading(s, 22.55, '三、寫一寫（我們在網站上訂的票）')
    cols = [('', 2.2), ('from 從', 2.4), ('to 到', 2.4), ('date 日期', 3.4), ('train 車次', 2.9), ('depart 出發', 2.85), ('arrive 抵達', 2.85)]
    x0, y0, hh, rh = 1.0, 23.6, .85, 1.65
    xs = [x0]
    for _, w in cols: xs.append(xs[-1] + w)
    box(s, x0, y0, xs[-1] - x0, hh, line=BLACK, width=1.5, fill=GREEN, round_=False)
    for c, (t, w) in enumerate(cols):
        if t: text(s, xs[c], y0, w, hh, [(t, {'size': 11, 'bold': True, 'color': WHITE})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    for r, t in enumerate(D.TASKS[:2]):
        yy = y0 + hh + r * rh
        box(s, x0, yy, xs[-1] - x0, rh, line=BLACK, width=1.5, round_=False)
        text(s, xs[0], yy, cols[0][1], rh, [(t['who'] + '卡', {'size': 13, 'bold': True})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        vals = ['二水', t['to'], '星期六', t['answer'][0], t['answer'][1], t['answer'][2]]
        for c, v in enumerate(vals, 1):
            if A or c == 1:
                col_ = RED if (A and c > 1) else BLACK
                text(s, xs[c], yy, cols[c][1], rh, [(v, {'size': 13 if c == 3 else 14, 'bold': A and c > 1, 'color': col_, 'en': c > 3})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
            if c == 3 and not A:
                text(s, xs[c], yy + rh - .55, cols[c][1], .5, [('（照網站寫）', {'size': 8})], align=PP_ALIGN.CENTER)
        for c in range(1, len(cols)): line(s, xs[c], yy, xs[c], yy + rh, color=BLACK, width=1)
    for c in range(1, len(cols)): line(s, xs[c], y0, xs[c], y0 + hh, color=BLACK, width=1)
    yb = y0 + hh + 2 * rh + .2
    text(s, 1.0, yb, 19.0, .75, [('核對員問：', {}), red('Is the train number right?', A, width=26, size=13), ('　操作員答：', {}), red('Yes, it is.', A, width=12, size=13)], size=13, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 1.0, 28.95, 19.0, .5, [('（背面還有題目）', {'size': 10})], align=PP_ALIGN.RIGHT)


def ws_page2(p, A):
    s = blank(p)
    heading(s, .8, '四、找一找（看時刻表回答）')
    # 縮小版時刻表（同第 3 節 M1）
    head = ['車次', '二水出發', '集集到', '水里到', '車埕到']
    x0, y0, cw, rh = 2.5, 1.95, 3.2, .78
    box(s, x0, y0, cw * 5, rh, line=BLACK, width=1.5, fill=GREEN, round_=False)
    for c, t in enumerate(head):
        text(s, x0 + c * cw, y0, cw, rh, [(t, {'size': 12, 'bold': True, 'color': WHITE})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    for r, tr in enumerate(D.TRAINS):
        yy = y0 + rh * (r + 1)
        box(s, x0, yy, cw * 5, rh, line=BLACK, width=1, fill=RGBColor(0xF3, 0xF8, 0xF4) if r % 2 else WHITE, round_=False)
        for c, v in enumerate([tr[0], tr[2], tr[3], tr[4], tr[5]]):
            text(s, x0 + c * cw, yy, cw, rh, [(v, {'size': 14, 'bold': c == 0, 'en': True})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    for c in range(1, 5): line(s, x0 + c * cw, y0, x0 + c * cw, y0 + rh * 5, color=BLACK, width=1)
    text(s, 2.5, y0 + rh * 5 + .05, 16, .5, [(D.WARN, {'size': 8})])
    y = 6.6
    qs = [[('（1）2707 幾點從二水出發？　', {}), ans_or_blank('09:15', A, en=True, width=10)],
          [('（2）搭 2711 到車埕，幾點到？　', {}), ans_or_blank('11:29', A, en=True, width=10)],
          [('（3）13:00 以後從二水出發去集集：搭 ', {}), ans_or_blank('2715', A, en=True, width=8),
           (' 車次，', {}), ans_or_blank('13:50', A, en=True, width=8), (' 到集集。', {})]]
    for i, q in enumerate(qs):
        text(s, 1.2, y + i * 1.15, 18.8, 1.05, q, size=14, anchor=MSO_ANCHOR.MIDDLE)
    # 五、連一連
    heading(s, 10.4, '五、連一連（車票上的英文是什麼意思？）')
    xs = [1.25 + i * 3.15 for i in range(6)]
    TOP, BOT = 12.6, 15.2                          # 兩排圓點相距 2.6 cm
    for i, w in enumerate(MATCH_EN):
        text(s, xs[i], 11.5, 2.9, .9, [(w, {'size': 20, 'bold': True, 'en': True})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        dot(s, xs[i] + 1.45, TOP)
    for i, z in enumerate(MATCH_ZH):
        dot(s, xs[i] + 1.45, BOT)
        box(s, xs[i], BOT + .25, 2.9, 1.1, line=BROWN, width=1)
        text(s, xs[i], BOT + .25, 2.9, 1.1, [(z, {'size': 13})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    if A:
        for i, w in enumerate(MATCH_EN):
            j = MATCH_ZH.index(MATCH_ANS[w]); line(s, xs[i] + 1.45, TOP, xs[j] + 1.45, BOT, color=RED, width=2)
    pic(s, A_ / 'st6.png', 6.2, 17.0, 8.6, 6.45)
    # 六、想一想
    heading(s, 24.0, '六、想一想（網站說沒有車，怎麼辦？）')
    text(s, 1.2, 25.1, 18.8, 1.0, [('網站說「這個時段沒有合適的火車，請重新選擇時間。」我要怎麼做？', {})], size=14)
    text(s, 1.2, 26.3, 18.8, 1.0, [('答：', {}), ans_or_blank('換一個時段，再查一次', A, width=30), ('。', {})], size=15, anchor=MSO_ANCHOR.MIDDLE)
    box(s, 1.0, 27.6, 19.0, 1.4, line=MUSTARD, width=1.5, fill=PALE)
    text(s, 1.3, 27.6, 18.4, 1.4, [('我做到了：□ 當過操作員　□ 當過核對員　□ 說了 Is the train number right?', {'size': 12.5})], anchor=MSO_ANCHOR.MIDDLE)


def worksheet(A):
    p = new_pres(21.0, 29.7); ws_page1(p, A); ws_page2(p, A)
    name = '坐火車趣集集_第3-4節合用_網路訂票學習單_' + ('教師答案版' if A else '學生版') + '.pptx'
    p.save(OUT_WS / name); return name


if __name__ == '__main__':
    D.check()
    OUT_CARD.mkdir(exist_ok=True); OUT_WS.mkdir(exist_ok=True)
    for A in (False, True): print(task_cards(A), scene_cards(A), worksheet(A))
