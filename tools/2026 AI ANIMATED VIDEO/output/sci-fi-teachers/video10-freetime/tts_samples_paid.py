"""tts_samples_paid.py — 男老師中文聲音付費試聽（老師 12/05 同意 1F：OpenAI、Gemini 各 2–3 個男聲，指定台灣口音，花費 < US$0.05）。
金鑰只從使用者環境變數讀，不寫進檔案、不印出。輸出 voice-samples/F*.mp3、G*.mp3，並把用量寫進 voice-samples/paid_usage.json。"""
import json, os, pathlib, subprocess, wave, io
import requests

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / 'voice-samples'; OUT.mkdir(exist_ok=True)
TEXT = 'play baseball 就是「打棒球」。ay 和 a 加字尾不發音的 e，都唸字母 A 的名字。'
STYLE = ('你是台灣的國小英語男老師，用台灣國語口音（不是大陸普通話腔調），語氣溫和、清楚、親切，'
         '說話速度比平常慢一點（約 0.8 倍），英文字母和英文單字用自然的美式發音。')


# Gemini TTS 會把一般的風格說明也唸出來（12/05 兩輪各 30 秒）→ 用 AUDIO PROFILE／DIRECTOR'S NOTES／TRANSCRIPT 分段，只唸 TRANSCRIPT
PROMPT = ("# AUDIO PROFILE: Taiwanese male elementary-school English teacher\n## DIRECTOR'S NOTES\n"
          "Accent: Taiwan Mandarin (Taiwan Guoyu). Pace: a little slow. Tone: warm and clear. Read ONLY the transcript.\n## TRANSCRIPT\n{TEXT}")


def key(name):
    v = os.environ.get(name)
    if not v:
        v = subprocess.run(['powershell', '-NoProfile', '-Command', f"[Environment]::GetEnvironmentVariable('{name}','User')"],
                           capture_output=True, text=True).stdout.strip()
    assert v, name + ' 沒有設定'
    return v


def to_mp3(raw_wav_bytes, dst):
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', '-', '-b:a', '128k', str(dst)], input=raw_wav_bytes, check=True)


usage = []
# OpenAI gpt-4o-mini-tts（男聲 onyx、ash、echo）
ok = key('OPENAI_API_KEY')
if not (ok.isascii() and ok.startswith('sk-')): print('OpenAI 金鑰格式不對（環境變數不是 sk- 開頭的金鑰），略過 OpenAI 試聽', flush=True)
for tag, voice in ([] if not (ok.isascii() and ok.startswith('sk-')) else [('F1', 'onyx'), ('F2', 'ash'), ('F3', 'echo')]):
    r = requests.post('https://api.openai.com/v1/audio/speech', timeout=120,
                      headers={'Authorization': f'Bearer {ok}'},
                      json={'model': 'gpt-4o-mini-tts', 'voice': voice, 'input': TEXT, 'instructions': STYLE, 'response_format': 'mp3'})
    if r.status_code != 200: print(tag, voice, 'HTTP', r.status_code, r.text[:200]); continue
    (OUT / f'{tag}_openai-{voice}.mp3').write_bytes(r.content); usage.append({'tag': tag, 'api': 'openai gpt-4o-mini-tts', 'voice': voice, 'chars': len(TEXT)})
    print('ok', tag, voice, flush=True)

# Gemini TTS（男聲 Charon、Orus、Fenrir）
from google import genai
from google.genai import types
gc = genai.Client(api_key=key('GEMINI_API_KEY'))
for tag, voice in [('G1', 'Charon'), ('G2', 'Orus'), ('G3', 'Fenrir')]:
    try:
        resp = gc.models.generate_content(
            model='gemini-3.8-flash-tts', contents=PROMPT.format(TEXT=TEXT),
            config=types.GenerateContentConfig(response_modalities=['AUDIO'], speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice)))))
        pcm = resp.candidates[0].content.parts[0].inline_data.data
        buf = io.BytesIO()
        with wave.open(buf, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
        to_mp3(buf.getvalue(), OUT / f'{tag}_gemini-{voice}.mp3')
        um = resp.usage_metadata
        usage.append({'tag': tag, 'api': 'gemini-3.8-flash-tts', 'voice': voice, 'in_tokens': um.prompt_token_count, 'out_tokens': um.candidates_token_count})
        print('ok', tag, voice, flush=True)
    except Exception as e:
        print(tag, voice, 'FAIL', str(e)[:200], flush=True)
(OUT / 'paid_usage.json').write_text(json.dumps(usage, ensure_ascii=False, indent=1), encoding='utf-8')
print(json.dumps(usage, ensure_ascii=False))
