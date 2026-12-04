"""make_egg_voice.py — 彩蛋：年輕 Santa 的一句台詞（老師 12/02：用片中聖誕老公公的聲音＝Christopher −12Hz、0.8 倍）。
Easter egg: young Santa's one line, in the film's Santa voice. Writes audio/lines/E01.wav and adds E01 to manifest.json;
then run voice_env.py so the mouth follows the voice.
  python -I make_egg_voice.py
顯示的字（HO! HO! HO!）和送 TTS 的字（Ho! Ho! Ho!）分開：全大寫可能被唸成字母。/ shown text and TTS text are kept apart.
"""
import asyncio, json, pathlib, subprocess
from make_voices import tts, V, OUT

SHOW = 'HO! HO! HO! Merry Christmas and Happy New Year!'
SAY = 'Ho, ho, ho! Merry Christmas and Happy New Year!'   # 用驚嘆號每個 Ho 之間停 1.7 秒，太慢；逗號連成一串笑聲 / commas keep the laugh together
voice, pitch = V['santa']
mp3 = OUT / 'E01.mp3'; words = asyncio.run(tts(SAY, voice, pitch, mp3))
wav = OUT / 'E01.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mp3), '-ar', '48000', '-ac', '1', str(wav)], check=True); mp3.unlink()
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(wav)], capture_output=True, text=True).stdout)
shown = SHOW.split(' ')   # 卡拉 OK 顯示用大寫 / karaoke shows the capitals
for i, w in enumerate(words):
    if i < len(shown): w['w'] = shown[i]
P = OUT / 'manifest.json'; man = json.load(open(P, encoding='utf-8')); man = [m for m in man if m['id'] != 'E01']
man.append({'id': 'E01', 'n': 25, 'scene': 9, 'who': 'santa', 'text': SHOW, 'target': None, 'dur': round(dur, 3), 'words': words})
json.dump(man, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('E01', round(dur, 2), [(w['w'], round(w['t0'], 2)) for w in words])
