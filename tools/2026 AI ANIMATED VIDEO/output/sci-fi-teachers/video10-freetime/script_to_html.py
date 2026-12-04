"""script_to_html.py — 把影片 10A／10B 的 script_v1.py 轉成 Google 文件用的 HTML（script_v1.html，兩支放同一份）。"""
import html, os, sys, importlib
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

SEC = {'01-open': '開場', '02-sent': '句型：What do you do in your free time? / I ___ in my free time.',
       '03-jogging': 'go jogging（go 長 o、jog 短 o、ging 短 i）',
       '03-music': 'listen to music（lis 短 i、ten 輕聲 e、to /u/、mu 唸字母 U、sic 短 i）',
       '03-baseball': 'play baseball（ay 長 a、base 的 a_e 長 a、ball 的 a）',
       '03-basketball': 'play basketball（ay、bas 短 a、ket 的 e 唸短 i、ball）',
       '03-bike': 'ride a bike（i_e 長 i）',
       '03-english': 'study English（stu 短 u、dy 的 y 唸 /i/、En 的 E 唸短 i、lish 短 i）',
       '03-internet': 'surf the Internet（ur、the 的 e 唸 /i/、In 短 i、ter 的 er、net 短 e）',
       '03-tv': 'watch TV（watch 的 a 唸成 jog 的短 o）',
       '03-more': '補充 3 個（課本沒有紅線，只帶唸片語）', '03-camping': 'go camping', '03-games': 'play online games',
       '03-recorder': 'play the recorder', '04-review': '11 個片語接力複習', '05-end': '結尾',
       '03-guess': '剪影練習 11 段（看動作 → 問 → 3 秒 → 揭曉整句）', '04-quiz': '默劇 Quiz 7 題（四選一 → 整句 → 跟唸）'}
WHO = {'nova': 'Ms. Nova', 'cosmo': 'Mr. Cosmo', 'relay': '接力', '-': '（學生／影片）'}
SRC = {'short-a-1': '短 a（老師錄音）', 'short-e-1': '短 e（老師錄音）', 'short-i-1': '短 i（老師錄音）',
       'short-o-1': '短 o（老師錄音）', 'short-u-1': '短 u（老師錄音）', 'ref-er-1': 'er（老師錄音）',
       'En-us-A_upper': '長 a＝字母 A（Commons）', 'En-us-I': '長 i＝字母 I（Commons）', 'Close-mid_back_rounded_vowel': '長 o（Commons）',
       'En-us-u': '字母 U /ju/（Commons）', 'Close_back_rounded_vowel': '/u/（Commons）', 'Close_front_unrounded_vowel': '/i/（Commons）',
       'Mid-central_vowel': '輕聲 /ə/（Commons）', 'Open-mid_back_rounded_vowel': 'all 的 /ɔ/（Commons）'}
e = html.escape
out = ['<html><head><meta charset="utf-8"></head><body>', '<h1>影片 10〈I ___ in my free time.〉腳本 v1（10A＋10B）</h1>',
       '<p>出處：翰林 HWG7 U03 Target Language A Listen, Say, and Number（六年級上學期）＋老師補充 3 個片語｜'
       '規格卡 rdq/RDQ-spec-video10-free-time-20261204.md（confirmed，修訂 1：拆成兩支）｜長度以實際配音為準</p>',
       '<h2>請老師特別確認的發音（查證：Wiktionary 美式音標）</h2><ul>',
       '<li>basketball 的 ket：/ˈbæs.kɪt.bɔl/，e 唸起來像短 i</li>',
       '<li>English 的 E：/ˈɪŋ.ɡlɪʃ/，唸短 i</li>',
       '<li>listen 的 e：/ˈlɪsən/，輕聲 /ə/，t 不發音</li>',
       '<li>ball 的 a：用 /ɔ/（美式也有人唸 /ɑ/）</li>',
       '<li>watch 的 a：/wɑtʃ/，和 jog 的短 o 同一個音</li>',
       '<li>the Internet 的 the：母音前唸 /ði/（thee），美式也可唸 /ðə/</li>',
       '<li>to 的 o：照課本紅線教 /u/（快速說話時常變輕聲）</li></ul>',
       '<p>顏色：短母音 橘、長母音 紫、er／ur 藍、輕聲或特別的音 綠。新的音＝示範一次＋Repeat after me＋兩輪（各留 2 秒）；'
       '學過的音＝播一次＋留 2 秒。片語帶唸兩輪；句子留 3 秒；四選一留 4 秒。</p>']
for part, title in (('A', '影片 10A 片語與母音'), ('B', '影片 10B 句型與練習')):
    os.environ['V10_PART'] = part
    if 'script_v1' in sys.modules: del sys.modules['script_v1']
    m = importlib.import_module('script_v1')
    out.append(f'<h1>{title}</h1>')
    cur = None
    for sec, who, kind, text, vis in m.SCRIPT:
        if sec != cur:
            if cur: out.append('</table>')
            out += [f'<h2>{e(SEC[sec])}</h2>', '<table border="1" cellpadding="4"><tr><th>角色</th><th>台詞</th><th>畫面</th></tr>']
            cur = sec
        if kind == 'turn': line = f'（停 {text:g} 秒）'
        elif kind == 'sound': line = f'【發音】播 {SRC.get(text, text)}'
        elif kind == 'clip': line = f'【影片】剪影動畫 {text}（只播動作段 10–11 秒，有原片音效）'
        elif kind == 'mime': line = f'【影片】默劇 {text}（6 秒，高畫質＋默劇音效）'
        else: line = ('【中文】' if kind == 'zh' else '') + e(text)
        out.append(f'<tr><td>{WHO[who]}</td><td>{line}</td><td>{e(vis)}</td></tr>')
    out.append('</table>')
out += ['<p>說明：【中文】＝中文說明；【發音】＝播發音音檔（不用 TTS）；【影片】＝播影片；（停 N 秒）＝學生跟唸或作答。'
        '語速 0.8 倍；Nova＝Ava／曉臻、Cosmo＝Guy／雲哲。片尾放 Wikimedia Commons 音檔授權字卡。</p>', '</body></html>']
open(os.path.join(HERE, 'script_v1.html'), 'w', encoding='utf-8').write('\n'.join(out))
print('ok', len(out))
