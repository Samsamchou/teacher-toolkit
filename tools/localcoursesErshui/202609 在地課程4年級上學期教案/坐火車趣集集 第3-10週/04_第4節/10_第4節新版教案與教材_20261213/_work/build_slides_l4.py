"""第 4 節「網站訂票任務」可編輯 16:9 教學簡報（14 頁，第 14 頁教師頁）。依第②關頁綱（教師 2026-12-13「照這份做」）。
圖片：已核准角色、第 3 節定案圖、網站本機 QA 模式截圖（不含真實學號）、程式繪製情境圖（make_assets_l4.py）。
執行：python -I build_slides_l4.py → ../01_簡報/坐火車趣集集_第4節_教學簡報.pptx"""
import sys, pathlib
HERE = pathlib.Path(__file__).resolve().parent
W08 = HERE.parents[2] / '02_第2節' / '08_延伸補充_集集線延長版影片_20261115' / '_work'
sys.path.insert(0, str(W08)); sys.path.insert(0, str(HERE))
from pptkit import *  # noqa
import l4data as D
from build_paper_l4 import SCENES, STEPS

A_ = HERE / 'assets'; MEDIA = HERE / 'video' / 'engine' / 'media'
OUT = HERE.parent / '01_簡報' / '坐火車趣集集_第4節_教學簡報.pptx'
SW, SH = 33.867, 19.05
GREEN = RGBColor(0x2F, 0x6B, 0x3F); SKY = RGBColor(0xE8, 0xF3, 0xEC); WHITE = RGBColor(255, 255, 255)
BLUE = RGBColor(0x5F, 0xB8, 0xFF); ORANGE = RGBColor(0xFF, 0x9A, 0x3C)
SITE_URL = 'https://hwg8-u01-listen-and-speak.web.app/units/train-tickets'
TEACHER_URL = 'https://hwg8-u01-listen-and-speak.web.app/teacher'


def bg(s, color=CREAM):
    r = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Cm(SW), Cm(SH)); r.fill.solid(); r.fill.fore_color.rgb = color
    r.line.fill.background(); r.shadow.inherit = False


def title(s, t, sub=None):
    b = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Cm(SW), Cm(2.6)); b.fill.solid(); b.fill.fore_color.rgb = GREEN
    b.line.fill.background(); b.shadow.inherit = False
    text(s, 1.2, .35, 24, 2, [(t, {'bold': True, 'color': WHITE, 'size': 40})], anchor=MSO_ANCHOR.MIDDLE)
    if sub: text(s, 23, .55, 9.8, 1.6, [(sub, {'color': WHITE, 'size': 18})], align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)


def notes(s, *lines): s.notes_slide.notes_text_frame.text = '【教師口語】\n' + '\n'.join(lines)


def circle(s, x, y, n, d=1.6, fill=MUSTARD, size=26):
    c = s.shapes.add_shape(MSO_SHAPE.OVAL, Cm(x), Cm(y), Cm(d), Cm(d)); c.fill.solid(); c.fill.fore_color.rgb = fill
    c.line.fill.background(); c.shadow.inherit = False
    tf = c.text_frame; tf.margin_left = tf.margin_right = 0; pp = tf.paragraphs[0]; pp.alignment = PP_ALIGN.CENTER
    r = pp.add_run(); r.text = str(n); r.font.size = Pt(size); r.font.bold = True; r.font.color.rgb = INK; set_fonts(r)


def scene_slide(p, idx, sub, answers=False):
    s = blank(p); bg(s); title(s, '安全？不安全？' if not answers else '答案與三條安全規則', sub)
    for j, i in enumerate(idx):
        say, img, ans, why = SCENES[i]
        x = 1.0 + j * 10.95
        box(s, x, 3.2, 10.4, 15.0, fill=WHITE)
        circle(s, x + .3, 3.5, i + 1, d=1.4, size=22)
        pic(s, A_ / f'{img}.png', x + .7, 5.0, 9.0, 6.75)
        text(s, x + .4, 12.0, 9.6, 3.4, [(say, {'size': 22, 'bold': True})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, spacing=1.15)
        text(s, x + .4, 15.4, 9.6, 2.6, [('○　或　×', {'size': 30, 'color': GREY})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    return s


def main():
    p = new_pres(SW, SH)
    # 1 封面
    s = blank(p); s.shapes.add_picture(str(MEDIA / 'train_platform.png'), 0, 0, Cm(SW), Cm(SH))
    box(s, 1.2, 11.6, 23.0, 6.4, line=WHITE, width=0, fill=CREAM)
    text(s, 1.8, 12.0, 22.0, 2.4, [('坐火車趣集集　第 4 節', {'bold': True, 'size': 48, 'color': GREEN})])
    text(s, 1.8, 14.6, 22.0, 3.2, [('網站訂票任務\nBuy train tickets online!', {'size': 28})], spacing=1.2)
    notes(s, '上次我們在紙上練過訂票，今天要用 iPad，在老師做的練習網站上訂票！')
    # 2 今天的任務
    s = blank(p); bg(s); title(s, '今天的任務：上網幫家人訂練習票', 'Warm-up')
    for i, t in enumerate(D.TASKS[:2]):
        x = 1.2 + i * 16.0
        box(s, x, 3.3, 15.4, 14.6, fill=WHITE)
        s.shapes.add_picture(str(A_ / ('p_mom.png' if t['key'] == 'A' else 'p_boy.png')), Cm(x + .2), Cm(5.6), height=Cm(12.0))
        text(s, x + .5, 3.5, 14.4, 1.6, [(f'任務卡 {t["key"]}　{t["who"]}', {'bold': True, 'size': 30, 'color': GREEN})])
        text(s, x + 8.4, 6.2, 6.7, 10.0, [(f'「這個星期六，{t["say"]}」', {'size': 24})], spacing=1.3)
    notes(s, '兩位家人要請你們上網訂練習票。', '先不說答案，等一下在網站上查。')
    # 3–4 情境卡、5 答案
    s = scene_slide(p, [0, 1, 2], 'Warm-up 1／2')
    notes(s, '安全比 ○，不安全比 ×。請 2–3 位說理由。', '答案：1 ○、2 ×、3 ○')
    s = scene_slide(p, [3, 4, 5], 'Warm-up 2／2')
    notes(s, '同上。', '答案：4 ×、5 ○、6 ×')
    s = blank(p); bg(s, SKY); title(s, '答案與三條安全規則', 'Warm-up')
    for i, (say, img, ans, why) in enumerate(SCENES):
        x = 1.0 + (i % 6) * 5.4
        pic(s, A_ / f'{img}.png', x, 3.2, 5.0, 3.75)
        text(s, x, 7.0, 5.0, 1.8, [(ans, {'size': 44, 'bold': True, 'color': RED if ans == '×' else GREEN})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    rules = ['老師給的練習網站：輸入學號、兩人核對，可以。', '要付錢、要填身分證或地址 → 停下來，找大人。', '陌生連結、中獎視窗不要點；練習票不拍照、不分享。']
    for i, r in enumerate(rules):
        box(s, 1.0, 9.4 + i * 3.0, 31.8, 2.6, fill=WHITE); circle(s, 1.4, 9.9 + i * 3.0, i + 1, d=1.5, size=24)
        text(s, 3.4, 9.4 + i * 3.0, 29, 2.6, [(r, {'size': 26, 'bold': True})], anchor=MSO_ANCHOR.MIDDLE)
    notes(s, '全班跟讀三條規則。', '真的買票要大人陪。')
    # 6 影片
    s = blank(p); bg(s); title(s, '看影片：網站訂票七步驟', 'Presentation')
    s.shapes.add_picture(str(A_ / 'v_frame.png'), Cm(1.2), Cm(3.2), width=Cm(20.0))   # 影片第 4 步的一格（stills.py 93.00 秒）
    vids = [('完整版（約 3 分）', '坐火車趣集集_第4節_教學影片_完整版'), ('分段 1：兩人分工', '…_分段1_今天的任務與兩人分工'),
            ('分段 2：網站七步驟', '…_分段2_網站訂票七步驟'), ('分段 3：交換與遇到問題', '…_分段3_交換與遇到問題怎麼辦')]
    for i, (t, f) in enumerate(vids):
        box(s, 22.0, 3.2 + i * 3.6, 10.8, 3.2, fill=WHITE)
        text(s, 22.3, 3.3 + i * 3.6, 10.3, 3.0, [(t + '\n', {'size': 20, 'bold': True}), ('02_影片／' + f, {'size': 11, 'color': GREY})], anchor=MSO_ANCHOR.MIDDLE)
    text(s, 1.2, 15.2, 20, 2.6, [('每段看完問一句：操作員做什麼？核對員做什麼？', {'size': 22, 'bold': True})])
    notes(s, '播完整版，或三段分開播。', '段 1 後問：誰按 iPad？段 2 後問：第 5 步核對員要說什麼？段 3 後問：沒有車怎麼辦？')
    # 7 兩人分工
    s = blank(p); bg(s, SKY); title(s, '兩人一組，一台 iPad', 'Presentation')
    for i, (key, role, en, col, do) in enumerate([('F', '操作員', 'Operator', BLUE, '按 iPad\n用自己的學號'), ('M', '核對員', 'Checker', ORANGE, '拿任務卡\n每一步按確認前先檢查')]):
        x = 1.5 + i * 16.2
        box(s, x, 3.4, 14.6, 12.0, fill=WHITE)
        s.shapes.add_picture(str(A_ / ('p_xiaochen.png' if key == 'F' else 'p_xiaozhe.png')), Cm(x + .6), Cm(3.9), height=Cm(6.6))
        text(s, x + 7.6, 4.2, 6.6, 2, [(role, {'size': 40, 'bold': True, 'color': col})])
        text(s, x + 7.6, 6.6, 6.6, 1.6, [(en, {'size': 30, 'bold': True})])
        text(s, x + .8, 10.9, 13.2, 4.2, [(do, {'size': 28})], spacing=1.25)
    text(s, 1.5, 16.0, 31, 1.6, [('第 1 輪做完 → 按「下一位學生」→ 交換！　It\'s your turn.', {'size': 24, 'bold': True})])
    notes(s, '甲先操作、乙先核對。第 1 輪做完交換，換乙的學號。')
    # 8 七步驟
    s = blank(p); bg(s); title(s, '網站七步驟', 'Presentation')
    for i in range(7):
        x = 1.0 + (i % 4) * 8.1; y = 3.1 + (i // 4) * 7.9
        box(s, x, y, 7.7, 7.5, fill=WHITE)
        pic(s, A_ / f'st{i + 1}.png', x + .35, y + .35, 7.0, 5.25)
        circle(s, x + .2, y + 5.75, i + 1, d=1.5, size=24)
        text(s, x + 1.9, y + 5.7, 5.7, 1.6, [(STEPS[i], {'size': 22, 'bold': True})], anchor=MSO_ANCHOR.MIDDLE)
    box(s, 25.3, 11.0, 7.7, 7.5, line=GREEN, width=2, fill=RGBColor(0xDF, 0xF5, 0xC8))
    text(s, 25.5, 11.1, 7.3, 7.3, [('第 3 步\n', {'size': 15}), ('Can you find the station?\nYes, I can.\n', {'size': 16, 'bold': True}),
                                    ('第 5 步\n', {'size': 15}), ('Is the train number right?\nYes, it is.', {'size': 16, 'bold': True})], spacing=1.05)
    notes(s, '全班一起念七步：學號、日期時段、起訖站、車次、核對、車票、交給老師。')
    # 9 英語句子
    s = blank(p); bg(s, SKY); title(s, '三組英語句子', 'Presentation')
    pairs = [('第 3 步', 'Can you find the station?', 'Yes, I can.'), ('第 5 步', 'Is the train number right?', 'Yes, it is.'), ('交換時', "It's your turn.", '')]
    for i, (when, q, a) in enumerate(pairs):
        y = 3.3 + i * 5.1
        box(s, 1.2, y, 31.4, 4.6, fill=WHITE)
        text(s, 1.6, y, 4.2, 4.6, [(when, {'size': 24, 'bold': True, 'color': GREEN})], anchor=MSO_ANCHOR.MIDDLE)
        text(s, 6.0, y + .2, 26, 2.2, [('核對員　' if a else '', {'size': 20, 'color': BROWN}), (q, {'size': 36, 'bold': True})], anchor=MSO_ANCHOR.MIDDLE)
        if a: text(s, 6.0, y + 2.3, 26, 2.2, [('操作員　', {'size': 20, 'color': BROWN}), (a, {'size': 36, 'bold': True})], anchor=MSO_ANCHOR.MIDDLE)
    notes(s, '兩兩跟讀，角色互換。')
    # 10 任務規則
    s = blank(p); bg(s); title(s, '雙人網站訂票任務', 'Production')
    cols = [('拿什麼', '1 台 iPad\n任務卡 A（媽媽）\n任務卡 B（男孩）'),
            ('做什麼', '第 1 輪：甲操作 A\n　　　　乙核對\n第 2 輪：乙操作 B\n　　　　甲核對'),
            ('完成什麼', '兩人都看到 100 分\n核對句都說過\n做完的組拿任務卡 C')]
    for i, (h, b) in enumerate(cols):
        x = 1.2 + i * 10.8
        box(s, x, 3.3, 10.2, 11.0, fill=WHITE); circle(s, x + .4, 3.7, i + 1)
        text(s, x + 2.3, 3.7, 7.5, 1.6, [(h, {'bold': True, 'size': 30, 'color': GREEN})], anchor=MSO_ANCHOR.MIDDLE)
        text(s, x + .6, 5.8, 9.2, 8.3, [(b, {'size': 24})], spacing=1.3)
    text(s, 1.2, 15.0, 31.5, 2.6, [('按確認之前，核對員先看一次！', {'size': 32, 'bold': True, 'color': RED})])
    notes(s, '發 iPad 和任務卡。按確認之前，核對員先看一次。', '網站不會檢查車次對不對，核對員是唯一把關。')
    # 11 計時＋遇到問題
    s = blank(p); bg(s); title(s, '開始！18 分鐘', 'Production')
    box(s, 1.5, 3.4, 13.5, 13.8, fill=WHITE)
    text(s, 1.5, 4.0, 13.5, 7, [('18:00', {'size': 110, 'bold': True, 'color': GREEN})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 2.0, 12.0, 12.5, 4.5, [('第 1 輪　媽媽　約 8 分\n第 2 輪　男孩　約 8 分\n做完　小晨（C 卡）', {'size': 22})], spacing=1.3)
    box(s, 16.3, 3.4, 16.0, 13.8, line=RED, width=3, fill=RGBColor(255, 244, 244))
    pic(s, A_ / 'st2.png', 16.8, 3.9, 6.0, 4.5)
    text(s, 23.2, 3.9, 8.9, 4.6, [('遇到問題怎麼辦？', {'size': 28, 'bold': True, 'color': RED})], anchor=MSO_ANCHOR.MIDDLE)
    text(s, 16.8, 8.8, 15.2, 8.2, [('沒有車 → 看任務卡，換時段再查\n', {'size': 24}), ('第 4 步選錯 → 按「修改時段」\n', {'size': 24}),
                                   ('網路斷了、iPad 怪怪的 → 舉手，拿紙本\n', {'size': 24}), ('要付錢、要身分證 → 停下來，找大人', {'size': 24, 'bold': True})], spacing=1.3)
    notes(s, '巡視；看老師後台每組的車次是否符合任務卡。', '斷網：發第 3 節紙本任務包（M1 時刻表＋M3 訂票單），任務卡照用。')
    # 12 排步驟
    s = blank(p); bg(s, SKY); title(s, '七個步驟，排排看！', 'Wrap-up')
    order = [4, 1, 6, 3, 7, 2, 5]
    for i, n in enumerate(order):
        x = 1.0 + i * 4.6
        box(s, x, 3.6, 4.2, 6.6, fill=WHITE)
        pic(s, A_ / f'st{n}.png', x + .2, 3.9, 3.8, 2.85)
        text(s, x + .1, 7.0, 4.0, 3.0, [(STEPS[n - 1], {'size': 20, 'bold': True})], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 1.0, 11.2, 32, 2, [('第一步是什麼？　第二步呢？', {'size': 30, 'bold': True})])
    text(s, 1.0, 13.6, 32, 2.6, [('答案：輸入學號 → 選日期與時段 → 選起訖站 → 選車次 → 核對六欄 → 確認練習車票 → 交給老師', {'size': 18, 'color': GREY})])
    notes(s, '請學生說順序，老師在黑板排步驟卡。答案在頁面下方（可先遮住）。')
    # 13 停止界線＋學習單
    s = blank(p); bg(s); title(s, '真的買票，要大人陪', 'Wrap-up')
    for i, img in enumerate(['sc_card', 'sc_idform', 'sc_link']):
        pic(s, A_ / f'{img}.png', 1.2 + i * 6.8, 3.4, 6.2, 4.65)
    text(s, 1.2, 8.4, 20, 2.6, [('要付錢、要身分證、陌生連結 → 停下來，找大人。', {'size': 26, 'bold': True, 'color': RED})], anchor=MSO_ANCHOR.MIDDLE)
    box(s, 22.0, 3.4, 10.8, 14.0, fill=WHITE)
    text(s, 22.4, 3.7, 10.0, 13.4, [('學習單\n\n', {'size': 30, 'bold': True, 'color': GREEN}), ('正面：現在寫\n一、排一排\n二、圈一圈\n三、寫一寫\n\n', {'size': 22}),
                                    ('背面：回家寫\n四、找一找\n五、連一連\n六、想一想', {'size': 22})], spacing=1.2)
    s.shapes.add_picture(str(MEDIA / 'kids_window.png'), Cm(1.2), Cm(11.4), width=Cm(12.0))
    notes(s, '真的買票要大人陪。學習單正面現在寫，背面回家或第 5 節開頭寫。')
    # 14 教師頁
    s = blank(p); bg(s, WHITE); title(s, '教師頁：網站、答案與查核')
    a, b, c = D.TASKS
    text(s, 1.5, 3.1, 31, 15, [
        ('學生網站：', {'size': 18, 'bold': True}), (SITE_URL + '\n', {'size': 16}),
        ('教師後台：', {'size': 18, 'bold': True}), (TEACHER_URL + '（每筆紀錄都看得到車次；刪除紀錄要輸入 DELETE＋教師密碼）\n', {'size': 16}),
        ('任務答案：', {'size': 18, 'bold': True}),
        (f'A 媽媽 {a["answer"][0]}（{a["answer"][1]} 出發，集集 {a["answer"][2]} 到）　B 男孩 {b["answer"][0]}（12:30–13:00 沒有車 → 13:00–14:00；{b["answer"][1]} 出發，車埕 {b["answer"][2]} 到）　'
         f'C 小晨 {c["answer"][0]}（{c["answer"][1]} 出發，水里 {c["answer"][2]} 到）\n', {'size': 16}),
        ('網站只會列出時段裡的車、不檢查選的車次對不對；請課後在後台對照任務卡。\n', {'size': 16}),
        ('網站日期只有最近週末（五、六、日），所以任務卡寫「這個星期六」，不寫死日期。\n', {'size': 16}),
        ('臺鐵依車次查詢 2026-12-13：2707／2711／2713／2715 時刻與網站 schedule.ts 一致、每日行駛。\n', {'size': 16}),
        ('https://www.railway.gov.tw/tra-tip-web/tip/tip001/tip112/querybytrainno\n', {'size': 14}),
        ('上課前一週請再查一次班次；有變動時，紙本（_work/l4data.py）與網站（schedule.ts）一起改。', {'size': 18, 'bold': True, 'color': RED})], spacing=1.3)
    notes(s, '課堂模擬教材，不可作實際乘車依據。')
    p.save(OUT); print('saved', OUT.name, len(p.slides._sldIdLst), 'slides')


if __name__ == '__main__':
    OUT.parent.mkdir(exist_ok=True); main()
