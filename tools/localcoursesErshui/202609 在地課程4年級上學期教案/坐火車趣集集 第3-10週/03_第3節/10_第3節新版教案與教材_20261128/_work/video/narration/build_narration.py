"""build_narration.py — 第 3 節教學影片旁白：小晨／小哲（edge-tts 台灣口音）＋英文聲音，排成全片時間軸。
腳本來源：Google 文件〈坐火車趣集集 第3節教學影片｜腳本〉v1（教師 2026-11-28 確認）。
每一行＝一個句意單位（畫面以行為單位）。顯示文字（字幕）和送 TTS 的文字分開：數字顯示成 2707、TTS 唸「二七零七」；
行內英文字（from、to…）切成英文聲音片段，不讓中文聲音硬唸。
輸出：lines/*.mp3、narration.wav、timeline.json、../engine/timeline.js
用法：python -I build_narration.py"""
import asyncio, json, pathlib, subprocess
import numpy as np
import edge_tts

HERE = pathlib.Path(__file__).resolve().parent
SR = 48000
# 小哲＝zh-TW-YunJheNeural（11/29 曾暫時無回應而改用 zh-CN-YunxiNeural；教師要求恢復可用後改回）
VOICE = {'F': 'zh-TW-HsiaoChenNeural', 'M': 'zh-CN-YunxiNeural',   # 11/29 再測 YunJhe：20 段只成功 5 段，暫用 Yunxi；恢復後改回並重跑
         'EF': 'en-US-AnaNeural', 'EM': 'en-US-AndrewNeural'}
RATE = {'F': '-5%', 'M': '-5%', 'EF': '-15%', 'EM': '-15%'}
NAME = {'F': '小晨', 'M': '小哲', 'EF': '小晨', 'EM': '小哲'}
SECTIONS = [('s1', '回想與今天的任務', 1.0), ('s2', '手指走讀時刻表', 1.5), ('s3', '雙人三輪任務', 1.5), ('s4', '兩人示範一輪', 1.5)]
GAP, SECTION_TAIL, END_TAIL, PAUSE = 0.55, 1.0, 2.0, 3.2

# (段落, 說話者, 顯示文字, TTS 片段[(聲音, 文字)] 或 None＝同顯示文字, 之後停頓秒數)
LINES = [
 ('s1', 'F', '嗨！我是小晨。', None, 0),
 ('s1', 'M', '我是小哲！', None, 0),
 ('s1', 'F', '上次我們搭集集線小火車，從二水一路玩到車埕。', None, 0),
 ('s1', 'M', '二水、源泉、集集、水里、車埕，一共五個車站。', None, 0),
 ('s1', 'F', '你還記得哪一站？說說看！', None, PAUSE),
 ('s1', 'M', '今天我們要當售票小幫手，幫家人買集集線的車票。', None, 0),
 ('s1', 'F', '阿公、阿嬤和爸爸，都想在 12 月 12 日星期六坐小火車。', [('F', '阿公、阿嬤和爸爸，都想在十二月十二日星期六坐小火車。')], 0),
 ('s1', 'M', '阿公要去集集，阿嬤要去車埕，爸爸要去水里。', None, 0),
 ('s1', 'F', '他們要搭哪一班車呢？等一下就要靠你們查出來！', None, 0),
 ('s2', 'M', '要買票，先要會看時刻表。', None, 0),
 ('s2', 'EF', 'Timetable.', None, 0),
 ('s2', 'F', '換你說！', None, PAUSE),
 ('s2', 'M', '這張時刻表，是早上 9 點到下午 2 點，從二水出發的小火車。', [('M', '這張時刻表，是早上九點到下午兩點，從二水出發的小火車。')], 0),
 ('s2', 'F', '一共有四班：2707、2711、2713、2715。', [('F', '一共有四班：二七零七、二七一一、二七一三、二七一五。')], 0),
 ('s2', 'M', '我們先來試一題：我要去車埕，10 點 15 分以前到。', [('M', '我們先來試一題：我要去車埕，十點十五分以前到。')], 0),
 ('s2', 'F', '第一步，找抵達站那一欄，車埕到。', None, 0),
 ('s2', 'M', '第二步，往下看時間，哪一班 10 點 15 分以前到車埕？', [('M', '第二步，往下看時間，哪一班十點十五分以前到車埕？')], 0),
 ('s2', 'F', '是哪一班車呢？3、2、1！', [('F', '是哪一班車呢？三、二、一！')], 0.6),
 ('s2', 'M', '答案是 2707！9 點 15 分從二水出發，10 點 08 分到車埕。', [('M', '答案是二七零七！九點十五分從二水出發，十點零八分到車埕。')], 0),
 ('s2', 'EM', 'Point to the train.', None, 0),
 ('s2', 'F', '換你說！', None, PAUSE),
 ('s2', 'M', '找到車次以後，還要核對車票。', None, 0),
 ('s2', 'F', '練習車票上，有六個地方要看。', None, 0),
 ('s2', 'M', 'from 是從哪裡，to 是到哪裡。', [('EM', 'from'), ('M', '是從哪裡，'), ('EM', 'to'), ('M', '是到哪裡。')], 0),
 ('s2', 'F', 'date 是哪一天，train 是哪一班車。', [('EF', 'date'), ('F', '是哪一天，'), ('EF', 'train'), ('F', '是哪一班車。')], 0),
 ('s2', 'M', 'depart 是幾點出發，arrive 是幾點抵達。', [('EM', 'depart'), ('M', '是幾點出發，'), ('EM', 'arrive'), ('M', '是幾點抵達。')], 0),
 ('s2', 'F', '每一欄都要和時刻表對一對，才知道票對不對。', None, 0),
 ('s2', 'EF', 'Is the train number right?', None, 0),
 ('s2', 'EM', 'Yes, it is.', None, 0),
 ('s2', 'M', '兩個人一起說說看！', None, PAUSE + 1.0),
 ('s3', 'F', '現在輪到你們了！兩個人一組，一個當查表員，一個當核對員。', None, 0),
 ('s3', 'M', '每一輪，先查時刻表圈出車次，再在訂票單寫下六欄。', None, 0),
 ('s3', 'F', '接著從甲、乙兩張票選出正確的票，再圈出錯票錯在哪一欄。', None, 0),
 ('s3', 'M', '每一輪結束就交換工作，一共三輪：阿公、阿嬤、爸爸。', None, 0),
 ('s3', 'F', '如果在時段裡找不到車，不要亂選。', None, 0),
 ('s3', 'M', '先寫「沒有車」，再換一個時段查一次。', None, 0),
 ('s3', 'F', '下一節在網站上訂票，也會遇到一樣的情況喔！', None, 0),
 ('s3', 'F', '開始之前，先看看你們這一組會拿到什麼。', None, 0),
 ('s3', 'M', '第一樣，是一張時刻表。', None, 0),
 ('s3', 'F', '第二樣，是任務袋，裡面有阿公、阿嬤、爸爸三張任務卡。', None, 0),
 ('s3', 'M', '每一張任務卡，都配兩張練習車票：甲和乙。', None, 0),
 ('s3', 'F', '第三樣，是「我的訂票單」，三輪的答案都寫在這裡。', None, 0),
 ('s3', 'M', '出口票，等任務做完，老師再發給每個人。', None, 0),
 # ---- 段落四（11/29 教師要求）：兩人示範一輪；示範題沿用前面已公布的例題，不洩漏三輪與出口票答案 ----
 ('s4', 'F', '我們兩個來示範一輪！我當查表員，小哲當核對員。', None, 0),
 ('s4', 'M', '用剛剛那一題當示範卡：我要去車埕，10 點 15 分以前到。', [('M', '用剛剛那一題當示範卡：我要去車埕，十點十五分以前到。')], 0),
 ('s4', 'F', '查表員先念任務卡，再用手指查時刻表。', None, 0),
 ('s4', 'F', '車埕到這一欄，10 點 15 分以前到的是 2707，圈起來！', [('F', '車埕到這一欄，十點十五分以前到的是二七零七，圈起來！')], 0),
 ('s4', 'EM', 'Point to the train.', None, 0),
 ('s4', 'F', '2707，9 點 15 分從二水出發，10 點 08 分到車埕。', [('F', '二七零七，九點十五分從二水出發，十點零八分到車埕。')], 0),
 ('s4', 'M', '核對員把答案寫進「我的訂票單」的六欄。', None, 0),
 ('s4', 'M', 'from 二水，to 車埕，date 12/12，train 2707，depart 9:15，arrive 10:08。',
  [('EM', 'from'), ('M', '二水，'), ('EM', 'to'), ('M', '車埕，'), ('EM', 'date'), ('M', '十二月十二日，'),
   ('EM', 'train'), ('M', '二七零七，'), ('EM', 'depart'), ('M', '九點十五分，'), ('EM', 'arrive'), ('M', '十點零八分。')], 0),
 ('s4', 'M', '接著拿甲、乙兩張票，一欄一欄和訂票單對一對。', None, 0),
 ('s4', 'M', '乙票的 arrive 寫 9:49，那是集集的時間，錯了！把這一欄圈起來。',
  [('M', '乙票的'), ('EM', 'arrive'), ('M', '寫九點四十九分，那是集集的時間，錯了！把這一欄圈起來。')], 0),
 ('s4', 'M', '甲票每一欄都對，在訂票單圈「甲」。', [('M', '甲票每一欄都對，在訂票單圈甲。')], 0),
 ('s4', 'EM', 'Is the train number right?', None, 0),
 ('s4', 'EF', 'Yes, it is.', None, 0),
 ('s4', 'F', '說完核對句，在訂票單打勾，這一輪就完成了！', None, 0),
 ('s4', 'F', '下一輪交換工作：換小哲查表，我來核對。', None, 0),
 ('s4', 'M', '準備好了嗎？訂票任務，開始！', None, 0),
]


async def _stream(path, voice, text):
    with open(path, 'wb') as fh:
        async for ch in edge_tts.Communicate(text, VOICE[voice], rate=RATE[voice]).stream():
            if ch['type'] == 'audio': fh.write(ch['data'])


async def synth(path, voice, text):
    """已有非空檔就沿用（中斷後可續跑）；每次請求 60 秒逾時，最多重試 25 次。"""
    if path.exists() and path.stat().st_size > 0: return
    for k in range(25):
        try:
            await asyncio.wait_for(_stream(path, voice, text), timeout=60)
            if path.stat().st_size > 0: return
            raise RuntimeError('empty audio')
        except Exception as e:
            print('retry', k, type(e).__name__, flush=True); await asyncio.sleep(12)
    raise RuntimeError(text)


def decode(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def trim(a):
    loud = np.where(np.abs(a) > 0.01)[0]
    return a[max(0, loud[0] - int(.03 * SR)):min(len(a), loud[-1] + int(.08 * SR))]


async def main():
    (HERE / 'lines').mkdir(exist_ok=True)
    clips = []
    for i, (sec, who, disp, segs, pause) in enumerate(LINES, 1):
        segs = segs or [(who, disp)]
        parts = []
        for j, (v, t) in enumerate(segs):
            f = HERE / 'lines' / f'{i:02d}-{j}-{VOICE[v]}.mp3'   # 檔名含聲音名，換聲音時不會誤用舊檔
            await synth(f, v, t); parts.append(trim(decode(f)))
            if j < len(segs) - 1: parts.append(np.zeros(int(.08 * SR), np.float32))
        a = np.concatenate(parts)
        clips.append(dict(i=i, sec=sec, who=who, text=disp, audio=a, pause=pause))
        print(i, who, round(len(a) / SR, 2), disp)
    t = 0.0; secs = []; units = []; out = []
    for key, label, head in SECTIONS:
        s0 = t; t += head
        for c in [c for c in clips if c['sec'] == key]:
            dur = len(c['audio']) / SR
            out.append((t, c['audio']))
            units.append(dict(n=c['i'], line=c['i'], sec=key, who=c['who'], name=NAME[c['who']], en=c['who'] in ('EF', 'EM'),
                              text=c['text'], t0=round(t, 3), t1=round(t + dur, 3), pause=c['pause']))
            t += dur + GAP + c['pause']
        t += SECTION_TAIL - GAP
        secs.append(dict(key=key, label=label, t0=round(s0, 3), t1=round(t, 3)))
    total = t + END_TAIL - SECTION_TAIL; secs[-1]['t1'] = round(total, 3)
    buf = np.zeros(int(round(total * SR)) + SR, np.float32)
    for t0, a in out:
        k = int(round(t0 * SR)); buf[k:k + len(a)] += a
    buf = buf[:int(round(total * SR))]
    pcm = (np.clip(buf, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', str(HERE / 'narration.wav')], input=pcm, check=True)
    tl = dict(dur=round(total, 3), voices=VOICE, rate=RATE, sections=secs, units=units, lines=units)
    (HERE / 'timeline.json').write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding='utf-8')
    (HERE.parent / 'engine').mkdir(exist_ok=True)
    (HERE.parent / 'engine' / 'timeline.js').write_text('const TL = ' + json.dumps(tl, ensure_ascii=False) + ';\n', encoding='utf-8')
    print('total', round(total, 2), 'units', len(units)); [print(s) for s in secs]

asyncio.run(main())
