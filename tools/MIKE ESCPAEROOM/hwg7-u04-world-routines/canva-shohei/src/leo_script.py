"""Leo's day (RDQ-spec-leo-daily-routine-film-20261204): the script in one place.
Used by leo_film.py (timing/captions) and written to Word for the teacher:  python -X utf8 src/leo_script.py"""
# key, time on screen, time spoken, lead line, main line, follow line, (verb phrase in the main line)
SCENES = [
    ('get_up', '6:15', 'six fifteen', 'Ring, ring! It\'s six fifteen.', 'I get up at six fifteen.', 'I\'m still sleepy.', 'get up'),
    ('have_breakfast', '6:40', 'six forty', 'I\'m hungry. Time for breakfast!', 'I have breakfast at six forty.',
     'I eat an egg pancake and drink soy milk.', 'have breakfast'),
    ('go_to_school', '7:25', 'seven twenty-five', 'Time for school!', 'I go to school at seven twenty-five.', 'Good morning, school!', 'go to school'),
    ('have_lunch', '12:15', 'twelve fifteen', 'It\'s twelve fifteen. Time for lunch!', 'I have lunch at twelve fifteen.',
     'Rice and vegetables. Yummy!', 'have lunch'),
    ('go_home', '4:30', 'four thirty', 'School is over.', 'I go home at four thirty.', 'I\'m home!', 'go home'),
    ('do_homework', '5:45', 'five forty-five', 'I read and write.', 'I do my homework at five forty-five.', 'Done!', 'do my homework'),
    ('have_dinner', '7:10', 'seven ten', 'Dinner\'s ready!', 'I have dinner at seven ten.', 'I eat dinner with my mom.', 'have dinner'),
    ('take_a_shower', '8:00', 'eight o\'clock', 'Bubbles, bubbles!', 'I take a shower at eight o\'clock.', 'I\'m clean now.', 'take a shower'),
    ('go_to_bed', '9:30', 'nine thirty', 'I\'m sleepy.', 'I go to bed at nine thirty.', 'Good night!', 'go to bed'),
]
MOM_LINES = {'have_dinner': 'lead'}          # the mother says the lead line of the dinner scene
OPENING = ['Hi! I\'m Leo.', 'This is my day.', 'Let\'s go!']
ENDING = ['That\'s my day!', 'What time do you get up?', 'Your turn!']
QUIZ = ['get_up', 'go_home', 'go_to_bed']    # What time do you ___, Leo?  -> 5 s countdown -> Leo answers

if __name__ == '__main__':
    from pathlib import Path
    from docx import Document
    from docx.shared import Pt, RGBColor
    from docx.oxml.ns import qn
    out = Path(__file__).resolve().parents[1] / 'leo-day' / 'Leo的一天_台詞草稿.docx'
    doc = Document()
    st = doc.styles['Normal']; st.font.name = 'Comic Relief'; st.font.size = Pt(12)
    st.element.rPr.rFonts.set(qn('w:eastAsia'), '微軟正黑體')
    doc.add_heading("Leo's Day（Leo 的一天）台詞草稿", level=1)
    doc.add_paragraph('HWG7 U04 句型：I ___ at ___.　規格卡：hwg7-u04-world-routines/rdq/RDQ-spec-leo-daily-routine-film-20261204.md'
                      '　主句裡的動作片語標橘色、時間標紅色（影片字幕同樣標色）。請直接在這份檔案改台詞。')
    doc.add_heading('開場', level=2); doc.add_paragraph(' '.join(OPENING))
    doc.add_heading('正片：9 段作息', level=2)
    t = doc.add_table(rows=1, cols=5); t.style = 'Table Grid'
    for c, h in zip(t.rows[0].cells, ['時間', '情境句（主句前）', '主句 I ___ at ___.', '後續句（主句後）', '畫面']):
        c.text = h; c.paragraphs[0].runs[0].bold = True
    look = {'get_up': '鬧鐘響、在床上伸懶腰', 'have_breakfast': '早餐店吃蛋餅、喝豆漿', 'go_to_school': '走向學校大門揮手',
            'have_lunch': '教室用筷子吃飯', 'go_home': '開家門揮手', 'do_homework': '檯燈下寫作業、舉起作業本',
            'have_dinner': '和媽媽吃晚餐、乾杯', 'take_a_shower': '鴨子浴簾後洗頭、泡泡', 'go_to_bed': '打哈欠、躺下睡覺'}
    for key, tm, _, lead, main, follow, verb in SCENES:
        r = t.add_row().cells
        r[0].text = tm
        r[1].text = ('（媽媽）' if key in MOM_LINES else '') + lead
        p = r[2].paragraphs[0]
        a, rest = main.split(verb, 1); at, tail = rest.split(' at ', 1)
        p.add_run(a)
        v = p.add_run(verb); v.bold = True; v.font.color.rgb = RGBColor(0xE0, 0x7A, 0x00)
        p.add_run(at + ' at ')
        w = p.add_run(tail.rstrip('.')); w.bold = True; w.font.color.rgb = RGBColor(0xE0, 0x20, 0x20)
        p.add_run('.')
        r[3].text = follow; r[4].text = look[key]
    doc.add_heading('結尾', level=2); doc.add_paragraph(' '.join(ENDING))
    doc.add_heading('Your turn 版（正片之後）', level=2)
    doc.add_paragraph('9 段依序：畫面＋時間卡 → Leo 念主句一次 → 「Your turn!」倒數 5 秒讓學生跟念。')
    doc.add_heading('小測驗 3 題（最後）', level=2)
    for i, k in enumerate(QUIZ, 1):
        s = next(x for x in SCENES if x[0] == k)
        q = s[4].replace('I ', 'do you ', 1).split(' at ')[0]
        doc.add_paragraph(f'{i}. （畫面播動作）What time {q}, Leo?　→ 倒數 5 秒 → Leo：{s[4]}（時間卡 {s[1]}）')
    doc.save(out); print(out)
