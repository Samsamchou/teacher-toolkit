"""meaning.py — 〈Alone〉詞義圖卡表 → 3d/engine/cards-data.js
每張卡＝右上角拍立得，全部是程式小動畫（RDQ 建議③：不用 Codex 插圖）。
alone 圖卡全片只出現一次（第 7 句，大卡）；重複的副歌主句不出卡（RDQ 3A）。
用法: python -I src/meaning.py
"""
import json, pathlib, sys
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(__file__).resolve().parents[1]
# n: (code, 中文標籤, 選項)
C = {
 1: ('A01-lost', '迷路', {}),
 2: ('A02-know', '想知道', {}),
 3: ('A03-mind', '頭昏腦脹', {}),
 4: ('A04-let-go', '不要放手', {}),
 5: ('A05-night-forever', '夜晚不會永遠', {}),
 6: ('A06-together', '在一起', {}),
 7: ('A07-alone', '不孤單', {'big': True}),
 9: ('A08-anywhere-whenever', '任何地方、任何時間', {'size': 'tiny'}),
 10: ('A09-apart', '分開，線沒斷', {'size': 'tiny'}),
 # Verse 2（s04）：Mandy 在越南外婆家 / verse 2, Mandy at grandma's in Vietnam
 15: ('A10-sleepy', '迷迷糊糊', {}),
 16: ('A11-wide-awake', '睡不著', {}),
 17: ('A12-one-last-time', '再一次', {}),
 18: ('A13-pain-away', '難過被帶走', {}),
 # 副歌 2：重播副歌 1 的圖卡（小卡、repeat）/ chorus 2 replays the chorus-1 cards as tiny repeats
 19: ('A05-night-forever', '夜晚不會永遠', {'size': 'tiny', 'repeat': True}),
 20: ('A06-together', '在一起', {'size': 'tiny', 'repeat': True}),
 23: ('A08-anywhere-whenever', '任何地方、任何時間', {'size': 'tiny', 'repeat': True}),
 24: ('A09-apart', '分開，線沒斷', {'size': 'tiny', 'repeat': True}),
}
cards = [{'n': n, 'code': c, 'how': 'P', 'label': lab, 'big': o.get('big', False), 'repeat': o.get('repeat', False), **{k: v for k, v in o.items() if k not in ('big', 'repeat')}} for n, (c, lab, o) in sorted(C.items())]
p = root / '3d' / 'engine' / 'cards-data.js'
p.write_text('// 自動產生 by src/meaning.py（Alone）— 每句的詞義圖卡\nconst CARDS = ' + json.dumps(cards, ensure_ascii=False) + ';\n', encoding='utf-8')
print('wrote', p, len(cards), 'cards')
