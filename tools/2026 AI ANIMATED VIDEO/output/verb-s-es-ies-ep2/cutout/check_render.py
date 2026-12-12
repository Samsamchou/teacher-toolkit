"""成品檢查：python cutout/check_render.py <mp4> <每幾秒> → 長度、規格、響度、語音辨識（whisper）、抽格圖 renders/<名稱>_frames.jpg"""
import sys, subprocess, re, os
f, step = sys.argv[1], float(sys.argv[2])
print(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_name,width,height,r_frame_rate,duration', '-of', 'compact', f], capture_output=True, text=True).stdout)
r = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-vf', 'blackdetect=d=0.3', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
print(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1], 'LUFS  peak', re.findall(r'Peak:\s+(-?[\d.]+)', r)[-1:], re.findall(r'black_start.*', r))
subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', f, '-vf', f'fps=1/{step},scale=384:216,tile=8x8', '-frames:v', '1', f[:-4] + '_frames.jpg'])
import numpy as np
from faster_whisper import WhisperModel
a = np.frombuffer(subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)   # 自己解碼：PyAV 新版和 faster_whisper 不合
for s in WhisperModel('small.en', compute_type='int8').transcribe(a)[0]: print(f'{s.start:6.1f}', s.text)
