"""第二集故事段配音＋強制對齊：python cutout/make_voices.py [id…] → audio/story/<id>.wav、_phones.json、manifest.json。聲線＝第一集（edge-tts 0.8 倍）。"""
import os, sys, json
import soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lipsync as L
from voices_ep1 import V
LINES = [
 ('S00', 'ken', "Hi! I'm Ken. This is my day."),
 ('S1Q', 'narrator', "What time does he get up?"), ('S1A', 'mom', "He gets up at six thirty."),
 ('S2Q', 'narrator', "What time does he go to school?"), ('S2A', 'mom', "He goes to school at seven thirty."), ('S2B', 'narrator', "She goes to school at seven thirty, too."),
 ('S3Q', 'narrator', "What time does he have lunch?"), ('S3A', 'shuiling', "He has lunch at twelve."),
 ('S4Q', 'narrator', "What time does he go home?"), ('S4A', 'shuiling', "He goes home at four."),
 ('S5Q', 'narrator', "What time does he do his homework?"), ('S5A', 'mom', "He does his homework at five."), ('S5B', 'narrator', "She does her homework at five, too."),
 ('S6Q', 'narrator', "What time does he have dinner?"), ('S6A', 'mom', "He has dinner at six thirty."),
 ('S7Q', 'narrator', "What time does he take a shower?"), ('S7A', 'mom', "He takes a shower at eight."),
 ('S80', 'ken', "Good night!"),
 # 時間軸
 ('T0', 'narrator', "Ken's day!"), ('T1', 'narrator', "He gets up."), ('T2', 'narrator', "He goes to school."), ('T3', 'narrator', "He has lunch."), ('T4', 'narrator', "He goes home."),
 ('T5', 'narrator', "He does his homework."), ('T6', 'narrator', "He has dinner."), ('T7', 'narrator', "He takes a shower."),
 # 三選一（第 5 題答案句沿用 S7Q）
 ('Q0', 'narrator', "Which word?"), ('Q1', 'narrator', "He gets up at six thirty."), ('Q2', 'narrator', "He goes to school at seven thirty."), ('Q3', 'narrator', "He has lunch at twelve."), ('Q4', 'narrator', "She does her homework at five."),
]
if __name__ == '__main__':
    od = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio', 'story'); os.makedirs(od, exist_ok=True); only = sys.argv[1:]; man = []
    for lid, who, text in LINES:
        base = os.path.join(od, lid)
        if lid not in only and os.path.exists(base + '_phones.json'): a, sr = sf.read(base + '.wav')
        else:
            v, p = V[who]; a = L.make_line(text, v, base, pitch=p)['audio']; print('ok', lid, who, round(len(a)/L.SR, 2), flush=True)
        man.append(dict(id=lid, who=who, text=text, dur=round(len(a)/L.SR, 3)))
    json.dump(man, open(os.path.join(od, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('total', round(sum(m['dur'] for m in man), 1), 's')
