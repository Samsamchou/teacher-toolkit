"""第 4 節精簡教案（docx）：網站訂票任務。依教材編輯規則 v2 與第②關（教師 2026-12-13「照這份做」）。
執行：python -I build_lesson_plan_l4.py → ../00_坐火車趣集集_第4節教案_網站訂票任務_20261213.docx"""
import sys
from pathlib import Path
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import l4data as D

OUT = HERE.parent / '00_坐火車趣集集_第4節教案_網站訂票任務_20261213.docx'
ZH, EN = '標楷體', 'Comic Relief'
GREEN = RGBColor(0x2F, 0x6B, 0x3F)
SITE_URL = 'https://hwg8-u01-listen-and-speak.web.app/units/train-tickets'
TEACHER_URL = 'https://hwg8-u01-listen-and-speak.web.app/teacher'

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
sec.left_margin = sec.right_margin = Cm(1.8); sec.top_margin = sec.bottom_margin = Cm(1.6)
st = doc.styles['Normal']; st.font.name = EN; st.font.size = Pt(11)
st.element.rPr.rFonts.set(qn('w:eastAsia'), ZH)
st.paragraph_format.space_after = Pt(2); st.paragraph_format.line_spacing = 1.15


def para(t, bold=False, size=None, color=None, align=None):
    p = doc.add_paragraph(); r = p.add_run(t); r.bold = bold
    if size: r.font.size = Pt(size)
    if color: r.font.color.rgb = color
    if align: p.alignment = align
    return p


def h(t): para(t, bold=True, size=14, color=GREEN)


def table(rows, widths, header=True):
    tb = doc.add_table(rows=len(rows), cols=len(rows[0])); tb.style = 'Table Grid'; tb.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, row in enumerate(rows):
        for j, val in enumerate(row):
            c = tb.cell(i, j); c.width = Cm(widths[j]); c.text = ''
            blocks = val if isinstance(val, list) else [val]
            for k, b in enumerate(blocks):
                p = c.paragraphs[0] if k == 0 else c.add_paragraph()
                bold = (header and i == 0) or (isinstance(b, tuple) and b[1])
                r = p.add_run(b[0] if isinstance(b, tuple) else b); r.bold = bold; r.font.size = Pt(10.5)
        trPr = tb.rows[i]._tr.get_or_add_trPr(); trPr.append(trPr.makeelement(qn('w:cantSplit'), {}))
    return tb


A, B, C = D.TASKS
para('二水國小四年級在地課程〈坐火車趣集集〉', bold=True, size=16, align=WD_ALIGN_PARAGRAPH.CENTER)
para('第 4 節教案｜網站訂票任務（新版，2026-12-13）', bold=True, size=14, color=GREEN, align=WD_ALIGN_PARAGRAPH.CENTER)

h('一、基本資料')
table([
    ['項目', '內容'],
    ['年級／時間', '四年級上學期｜第 4 節｜40 分鐘｜學生 20 人（10 組，一組一台 iPad）'],
    ['課程依據', '4年級 校定課程.pdf 第 13 頁〈坐火車趣集集〉：學習目標「學會看車次及買火車票」；原活動「網路購票」。'],
    ['學習表現', '校定：2-I-1 以感官和知覺探索生活，覺察事物及環境的特性。\n英語：1-Ⅱ-7 能聽懂課堂中所學的字詞；3-Ⅱ-2 能辨識課堂中所學的字詞。'],
    ['學習內容', '校定：B-I-1 自然環境之美的感受。\n英語：B-Ⅱ-1 第二學習階段所學字詞及句型的生活溝通。'],
    ['本節定位', '第 3 節已用紙本把網站流程練一遍（查時刻表、寫六欄、核對車票）。本節在教師自製的練習網站上實際操作 7 步驟，'
              '兩人一組輪流當操作員和核對員；任務卡換新題，不重複第 3 節答案。'],
], [3.6, 13.8])

h('二、學習目標')
for t in ['1. 能依網站 7 個步驟完成一次模擬訂票（學號 → 日期與時段 → 起訖站 → 車次 → 核對六欄 → 練習車票 → 交給老師）。',
          '2. 能當核對員，依任務卡逐欄核對，在按確認之前找出不符合任務的選擇。',
          '3. 能分辨安全與不安全的網路購票情境，知道練習網站不付錢、不輸入個人資料，真的買票要大人陪。',
          '4. 能聽懂並使用 Can you find the station?／Yes, I can.、Is the train number right?／Yes, it is.、It\'s your turn.']:
    para(t)

h('三、核心英語')
table([
    ['類型', '內容', '說明'],
    ['句型', 'Can you find the station?／Yes, I can.', '網站第 3 步選起訖站時，核對員問、操作員答'],
    ['句型', 'Is the train number right?／Yes, it is.', '網站第 5 步畫面就寫著這兩句（第 3 節學過）'],
    ['句型', "It's your turn.", '第 1 輪做完、按「下一位學生」交換時說'],
    ['欄位詞', 'from, to, date, train, depart, arrive', '第 3 節單字，網站票面與核對清單都會出現'],
], [2.2, 8.0, 7.2])

h('四、課前準備（教材清單）')
table([
    ['教材', '檔案（本資料夾）', '用在哪裡'],
    ['可編輯簡報 14 頁', '01_簡報/坐火車趣集集_第4節_教學簡報.pptx（附 PDF；第 14 頁是教師頁）', '全節'],
    ['教學影片', '02_影片/完整版＋分段 1–3（1080p＋720p）', 'Presentation'],
    ['任務卡', '05_任務卡/任務卡ABC 學生版：雙面列印（短邊翻頁），A、B 各 10 張，C 印 5 張備用；教師答案版 1 份。', 'Production'],
    ['暖身情境卡', '05_任務卡/暖身情境卡6張（也在簡報第 3–5 頁）；需要貼黑板時才印。', 'Warm-up'],
    ['學習單', '06_學習單/第3-4節合用 網路訂票學習單 學生版 20 份（A4 正反）；教師答案版 1 份。', 'Wrap-up、回家'],
    ['圖字卡', '沿用第 3 節 03_圖字卡（from、to、date、train、ticket、timetable）', 'Presentation'],
    ['斷網備援', '沿用第 3 節 05_紙本任務包：M1 時刻表、M3 訂票單各 10 份（任務卡照用）', '網路或 iPad 故障時'],
    ['設備', '學生 iPad 10 台（已連網、能開網站）；教師 iPad 或電腦投影；計時器', '全節'],
], [3.2, 10.0, 4.2])
para(f'網站：{SITE_URL}　教師後台：{TEACHER_URL}', size=10)
para('課前檢查：①上課前一週重查臺鐵班次（簡報第 14 頁網址）；有變動時改 _work/l4data.py 重出紙本，並同步修改網站 schedule.ts。'
     '②每台 iPad 先開一次網站確認能進到第 1 步。③確認每位學生的五位數學號。', size=10)

h('五、40 分鐘四階段詳案')
table([
    ['階段／時間', '主要活動標題', '教師操作', '學生行動', '使用教材', '可見成果'],
    ['Warm-up\n5 分', [('安全不安全手勢判斷', True), '學生看 6 張網路購票情境卡，用手勢判斷安全或不安全並說理由，歸納三條網路訂票安全規則。'],
     'p.2 介紹今天兩位家人的任務（不說答案）；p.3–4 逐張出示情境卡，請 2–3 人說理由；p.5 揭曉答案並帶讀三條規則。',
     '比 ○ 或 ×；說理由；跟讀規則。', '簡報 p.1–5（情境卡）', '全班手勢正確率；能說出一條規則'],
    ['Presentation\n10 分', [('影片看懂七步與分工', True), '學生看教學影片認識網站 7 步驟與操作員、核對員的分工，並跟讀三組英語句子。'],
     'p.6 播影片（完整版約 3 分，或分段播，每段後問一句）；p.7 分配角色（甲先操作、乙先核對）；用教師 iPad 投影示範第 1 步；p.8 念七步；p.9 帶讀三組句子。',
     '看影片回答問題；決定誰先操作；跟念步驟；兩兩跟讀句子。', '簡報 p.6–9；影片', '每組說得出自己的角色'],
    ['Production\n18 分', [('雙人輪流網站訂票任務', True), '學生兩人一台 iPad，第 1 輪甲操作媽媽任務、乙核對，完成後說 It\'s your turn. 交換，第 2 輪乙操作男孩任務並練習沒有車時換時段。'],
     'p.10 說明規則、發 iPad 與任務卡 A、B；p.11 計時 18 分；巡視並用教師後台看每筆紀錄的車次是否符合任務卡；提早完成的組發任務卡 C。',
     '第 1 輪：甲用自己學號操作 A，乙拿卡逐步核對、第 5 步問核對句 → 100 分 → 按「下一位學生」交換；第 2 輪：乙用自己學號操作 B（12:30–13:00 沒有車 → 改 13:00–14:00），甲核對。',
     '簡報 p.10–11；任務卡 A、B、C；網站', '兩人都看到 100 分；後台車次正確'],
    ['Wrap-up\n7 分', [('全班排步驟說停止界線', True), '學生把 7 個步驟排順序，說出真的買票時要停下來找大人的情況，並完成學習單正面。'],
     'p.12 請學生說出 7 步驟順序；p.13 說明停止界線；發學習單，正面當場寫，背面回家寫（或第 5 節開頭 5 分鐘）。',
     '說步驟順序；說出「要付錢、要身分證、陌生連結就停」；寫學習單一、二、三大題。', '簡報 p.12–13；學習單', '學習單正面完成'],
], [1.9, 3.6, 3.7, 3.3, 2.4, 2.5])
para('分工：操作員 Operator＝按 iPad、用自己的學號；核對員 Checker＝拿任務卡，說出要選什麼，每一步按確認之前先檢查，第 5 步問 Is the train number right?。', size=10)
para('網站限制（課前要知道）：網站不會檢查選的車次對不對，核對員是唯一把關；只有第 4 步有「修改時段」可以往回；iPad 會顯示「不支援網頁錄影」是正常的，直接按開始。', size=10)
para('時間不夠時：第 2 輪先完成到第 5 步核對，再一起交給老師；學習單正面改回家寫。', size=10)

h('六、評量')
table([
    ['評量', '方式', '通過標準'],
    ['網站任務', '教師後台每筆紀錄（車次）', f'兩人都完成 7 步；車次符合任務卡（A {A["answer"][0]}、B {B["answer"][0]}）'],
    ['核對與口說', 'Production 巡視', '核對員至少說一次 Is the train number right?；交換時說 It\'s your turn.'],
    ['學習單正面', '答案版核對', '排一排、圈一圈全對；寫一寫六欄和網站一致'],
], [3.0, 5.4, 9.0])

h('七、與前後節的銜接')
for t in ['・第 3 節：紙上訂票彩排（M1 時刻表、M3 訂票單、核對六欄練習車票）。本節同一套句子與欄位，改在網站上做。',
          '・學習單第 3、4 節合用：正面是網站訂票（本節寫），背面複習第 3 節的時刻表與欄位（回家寫）。',
          '・後續節次：校定課程評量為「遊記作文」，本節訂到的車次與時間可當作行程資料。']:
    para(t)

doc.add_page_break()
h('附錄一、資料查核（網路搜尋）')
table([
    ['項目', f'查核結果（{D.CHECKED}）', '來源'],
    ['集集線班次', '二水出發 09:00–14:00 共 4 班：2707（區間快）09:15、2711 10:40、2713 11:57、2715 13:20，皆「每日行駛」；'
                 '集集、水里、車埕到站時間和網站 schedule.ts 一致（乘車日 2026/12/19 查詢）。', '臺鐵「列車時刻／車次查詢（依車次）」'],
    ['網站版本', '錄影前比對本機原始碼與正式站程式（119 個畫面文字中 117 個相同，其餘 2 個是只在本機出現的測試模式字樣），本機＝正式站。', '正式站 hwg8-u01-listen-and-speak.web.app'],
    ['網站日期', '網站只能選最近的週末（星期五、六、日），所以任務卡和影片都說「這個星期六」，不寫死日期。', '網站原始碼 schedule.ts'],
    ['提醒', '班次會不定期調整；上課前一週再查一次。教材為課堂模擬，不可作實際乘車依據。', '臺鐵官網提醒'],
], [3.2, 9.8, 4.4])
para('查詢網址：https://www.railway.gov.tw/tra-tip-web/tip/tip001/tip112/querybytrainno（輸入車次與乘車日）', size=9)

h('附錄二、時刻表與任務答案')
rows = [['車次', '二水出發', '集集到', '水里到', '車埕到']] + [[t[0], t[2], t[3], t[4], t[5]] for t in D.TRAINS]
table(rows, [3.0, 3.5, 3.5, 3.5, 3.5])
para('')
rows = [['卡', '任務', '網站第 2 步時段', '答案']]
for t in D.TASKS:
    win = f'{t["window"][0]}–{t["window"][1]}' + (f'（沒有車）→ {t["retry"][0]}–{t["retry"][1]}' if 'retry' in t else '')
    rows.append([f'{t["key"]} {t["who"]}（{t["round"]}）', f'這個星期六，{t["say"]}', win, f'{t["answer"][0]}，{t["answer"][1]} 出發，{t["to"]} {t["answer"][2]} 到'])
rows.append(['影片示範', '我要去車埕，10:15 以前到。（沿用第 3 節例題）', '09:00–14:00', '2707，09:15 出發，車埕 10:08 到'])
table(rows, [3.0, 6.2, 4.0, 4.2])
para('第 3 節用過的答案（2707 集集、2713 車埕、2715 水里、2711 水里、2711 集集、例題 2707 車埕）都已避開；_work/l4data.py 以程式檢查每張卡答案唯一。', size=9)

doc.save(OUT); print('saved', OUT.name)
