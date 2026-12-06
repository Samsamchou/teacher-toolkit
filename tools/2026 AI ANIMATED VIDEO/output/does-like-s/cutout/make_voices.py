"""故事配音＋強制對齊（畫風 J 對嘴用）：python cutout/make_voices.py [id…]
→ audio/story/<id>.wav、<id>_phones.json、audio/story/manifest.json。edge-tts 0.8 倍；聲線和講解段一致。
故事稿 v1（老師 12/06 通過，朋友＝Ken）：故事稿-draft-20261206.md"""
import os, sys, json
import soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lipsync as L

V = dict(ken=('en-US-GuyNeural', '+18Hz'), shuiling=('en-US-AnaNeural', '+0Hz'), zunbo=('en-US-AnaNeural', '-25Hz'), narrator=('en-US-JennyNeural', '+0Hz'))
LINES = [
 # 故事 1：Shuiling 喜歡獅子嗎？
 ('B01', 'narrator', "Ken, Shuiling and Zun-Bo are at the safari park."),
 ('B02', 'ken', "Look! Lions! I like lions."),
 ('B03', 'ken', "Does Shuiling like lions?"),
 ('B04', 'zunbo', "No, she doesn't. She likes monkeys."),
 ('B05', 'narrator', "Shuiling waves to the monkeys. A monkey waves, too!"),
 ('B06', 'ken', "Does Zun-Bo like monkeys?"),
 ('B07', 'shuiling', "Yes, he does. He likes monkeys, too!"),
 ('BQ0', 'narrator', "Which word?"),
 ('BQ1', 'narrator', "Does Shuiling like lions?"),
 ('BQ2', 'narrator', "No, she doesn't."),
 ('BQ3', 'narrator', "She likes monkeys."),
 # 故事 2：圳寶喜歡馬嗎？
 ('C01', 'narrator', "Now they are at the horses and zebras."),
 ('C02', 'ken', "I like horses. Does Zun-Bo like horses?"),
 ('C03', 'shuiling', "No, he doesn't. He likes zebras."),
 ('C04', 'narrator', "Zun-Bo runs to the zebras."),
 ('C05', 'zunbo', "Does Ken like zebras?"),
 ('C06', 'shuiling', "Yes, he does! He likes horses and zebras."),
 ('C07', 'narrator', "They like animals. What a happy day!"),
 ('CQ1', 'narrator', "Does Zun-Bo like horses?"),
 ('CQ2', 'narrator', "Does Ken like zebras?"),
 ('CQ3', 'narrator', "Yes, he does."),
]

if __name__ == '__main__':
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); od = os.path.join(root, 'audio', 'story'); os.makedirs(od, exist_ok=True)
    only = sys.argv[1:]; man = []
    for lid, who, text in LINES:
        base = os.path.join(od, lid)
        if lid not in only and os.path.exists(base + '_phones.json'):
            a, sr = sf.read(base + '.wav')
        else:
            v, p = V[who]; a = L.make_line(text, v, base, pitch=p)['audio']; print('ok', lid, who, round(len(a)/L.SR, 2), flush=True)
        man.append(dict(id=lid, who=who, text=text, dur=round(len(a)/L.SR, 3)))
    json.dump(man, open(os.path.join(od, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('total', round(sum(m['dur'] for m in man), 1), 's')
