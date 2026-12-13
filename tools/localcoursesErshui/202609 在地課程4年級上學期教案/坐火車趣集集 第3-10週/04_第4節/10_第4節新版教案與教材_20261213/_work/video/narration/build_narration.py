"""build_narration.py — 第 4 節教學影片旁白：小晨／小哲（edge-tts 台灣口音）＋英文聲音，排成全片時間軸。
腳本來源：Google 文件〈坐火車趣集集 第4節教學影片｜腳本〉v1（教師 2026-12-13 確認）。
每一行＝一個句意單位（畫面以行為單位）。顯示文字（字幕）和送 TTS 的文字分開：數字顯示成 2707、TTS 唸「二七零七」；
行內英文字（from、to…）切成英文聲音片段，不讓中文聲音硬唸。
輸出：lines/*.mp3、narration.wav、timeline.json、../engine/timeline.js
用法：python -I build_narration.py"""
import asyncio, json, pathlib, subprocess
import numpy as np
import edge_tts

HERE = pathlib.Path(__file__).resolve().parent
SR = 48000
# 小哲＝zh-TW-YunJheNeural（12/13 測試 4/4 成功，改回台灣口音；第 3 節當時暫用 Yunxi）
VOICE = {'F': 'zh-TW-HsiaoChenNeural', 'M': 'zh-TW-YunJheNeural',
         'EF': 'en-US-AnaNeural', 'EM': 'en-US-AndrewNeural'}
RATE = {'F': '-5%', 'M': '-5%', 'EF': '-15%', 'EM': '-15%'}
NAME = {'F': '小晨', 'M': '小哲', 'EF': '小晨', 'EM': '小哲'}
SECTIONS = [('s1', '今天的任務與兩人分工', 1.0), ('s2', '網站訂票七步驟', 1.5), ('s3', '交換與遇到問題怎麼辦', 1.5)]
GAP, SECTION_TAIL, END_TAIL, PAUSE = 0.55, 1.0, 2.0, 3.2

# (段落, 說話者, 顯示文字, TTS 片段[(聲音, 文字)] 或 None＝同顯示文字, 之後停頓秒數)
LINES = [
 ('s1', 'F', '嗨！上次我們在紙上當售票小幫手。', None, 0),
 ('s1', 'M', '今天要在 iPad 上，用老師做的網站練習訂票！', [('M', '今天要在'), ('EM', 'iPad'), ('M', '上，用老師做的網站練習訂票！')], 0),
 ('s1', 'F', '兩個人一組，用一台 iPad。', [('F', '兩個人一組，用一台'), ('EF', 'iPad.')], 0),
 ('s1', 'M', '一個人當操作員，負責按 iPad。', [('M', '一個人當操作員，負責按'), ('EM', 'iPad.')], 0),
 ('s1', 'EM', 'Operator.', None, 0),
 ('s1', 'F', '另一個人當核對員，拿著任務卡，每一步都幫忙檢查。', None, 0),
 ('s1', 'EF', 'Checker.', None, 0),
 ('s1', 'M', '核對員說「好」，操作員才按確認。', [('M', '核對員說好，操作員才按確認。')], 0),
 ('s1', 'F', '第一輪做完，換同伴用自己的學號，再做一輪。', None, 0),
 ('s1', 'EF', "It's your turn.", None, 0),
 ('s1', 'M', '換你說！', None, PAUSE),
 ('s1', 'F', '記得，這是課堂練習，不用付錢，也不會真的買到車票喔。', None, 0),
 ('s2', 'M', '我們用這張示範卡做一次：我要去車埕，10 點 15 分以前到。', [('M', '我們用這張示範卡做一次：我要去車埕，十點十五分以前到。')], 0),
 ('s2', 'F', '第一步，輸入你的五位數學號，按「開始練習」。', [('F', '第一步，輸入你的五位數學號，按開始練習。')], 0),
 ('s2', 'M', 'iPad 如果寫「不支援網頁錄影」，沒關係，直接開始。', [('EM', 'iPad'), ('M', '如果寫不支援網頁錄影，沒關係，直接開始。')], 0),
 ('s2', 'F', '第二步，選日期。選這個週末的星期六。', None, 0),
 ('s2', 'M', '再選搭車時段：開始 9 點，結束下午 2 點。', [('M', '再選搭車時段：開始九點，結束下午兩點。')], 0),
 ('s2', 'F', '畫面會說這個時段有幾班車，按「查詢這個時段」。', [('F', '畫面會說這個時段有幾班車，按查詢這個時段。')], 0),
 ('s2', 'M', '第三步，出發站一定是二水，抵達站選車埕。', None, 0),
 ('s2', 'EF', 'Can you find the station?', None, 0),
 ('s2', 'EM', 'Yes, I can.', None, 0),
 ('s2', 'F', '按「確認起訖站」。', [('F', '按確認起訖站。')], 0),
 ('s2', 'M', '第四步，畫面上有四班車。看到車埕的時間，10 點 15 分以前到的是哪一班？', [('M', '第四步，畫面上有四班車。看到車埕的時間，十點十五分以前到的是哪一班？')], 0.4),
 ('s2', 'F', '是 2707，10 點 08 分到車埕。點它，按「選擇這班火車」。', [('F', '是二七零七，十點零八分到車埕。點它，按選擇這班火車。')], 0),
 ('s2', 'M', '第五步，核對員拿著任務卡，一欄一欄對。', None, 0),
 ('s2', 'F', '日期、車次、從哪裡、到哪裡、出發時間、抵達時間，對了就打勾。', None, 0),
 ('s2', 'EM', 'Is the train number right?', None, 0),
 ('s2', 'EF', 'Yes, it is.', None, 0),
 ('s2', 'M', '兩個人一起說說看！', None, PAUSE + 1.0),
 ('s2', 'F', '六項都打勾，按「六項都核對完成」。', [('F', '六項都打勾，按六項都核對完成。')], 0),
 ('s2', 'M', '第六步，看練習車票。這是練習票，不要拍照，也不要傳給別人。', None, 0),
 ('s2', 'F', '按「確認練習車票」。', [('F', '按確認練習車票。')], 0),
 ('s2', 'M', '第七步，按「完成並交給老師」。', [('M', '第七步，按完成並交給老師。')], 0),
 ('s2', 'F', '看到 100 分，這一輪就完成了！', [('F', '看到一百分，這一輪就完成了！')], 0),
 ('s3', 'M', '做完一輪，按「下一位學生」，換同伴輸入自己的學號。', [('M', '做完一輪，按下一位學生，換同伴輸入自己的學號。')], 0),
 ('s3', 'EM', "It's your turn.", None, 0),
 ('s3', 'F', '如果畫面說「這個時段沒有合適的火車」，不要緊張。', [('F', '如果畫面說這個時段沒有合適的火車，不要緊張。')], 0),
 ('s3', 'M', '看看任務卡，換一個時段再查一次。', None, 0),
 ('s3', 'F', '第四步發現時段選錯了，可以按「修改時段」回去改。', [('F', '第四步發現時段選錯了，可以按修改時段回去改。')], 0),
 ('s3', 'M', '網路斷了或 iPad 怪怪的，就舉手，老師會給你紙本任務包。', [('M', '網路斷了或'), ('EM', 'iPad'), ('M', '怪怪的，就舉手，老師會給你紙本任務包。')], 0),
 ('s3', 'F', '要付錢、要填身分證，或跳出陌生連結，就停下來，找大人。', None, 0),
 ('s3', 'M', '準備好了嗎？網站訂票任務，開始！', None, 0),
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
