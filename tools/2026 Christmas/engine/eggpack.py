"""eggpack.py — 交件：獨立彩蛋影片＋全校帶練版 v2（帶練版 v1 後面接彩蛋），各出 1080p＋720p。
python -X utf8 eggpack.py
輸入：renders/practice-v1.mp4（全校帶練版，−16 LUFS）、renders/egg-full-v1.mp4（eggfull.py 的結果，−16 LUFS）。
"""
import pathlib, subprocess, re
R = pathlib.Path(__file__).resolve().parents[1] / 'renders'
def run(*a): subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', *a], check=True)
def lufs(f):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(f), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])
def dur(f, kind):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', f'{kind}:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', str(f)], capture_output=True, text=True)
    return float(r.stdout.strip().strip(','))
import sys
arg = lambda k, d: next((x.split('=', 1)[1] for x in sys.argv if x.startswith(f'--{k}=')), d)   # 12/04 v3：python -X utf8 eggpack.py --body=practice-body-v3 --out=practice-v3 --no-egg720
egg, prac = R / 'egg-full-v1.mp4', R / f"{arg('body', 'practice-v1')}.mp4"
v2 = R / f"{arg('out', 'practice-v2')}.mp4"
# 12/04 v3：接起來後整條聲音四倍取樣再壓（AAC 後 true peak ≤ −1 dBTP）/ oversampled limiter on the joined audio
run('-i', str(prac), '-i', str(egg), '-filter_complex', '[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a0];[a0]aresample=192000,alimiter=limit=0.76:attack=1:release=60:level=false,aresample=48000[a]', '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', str(v2))
for src in ((v2,) if '--no-egg720' in sys.argv else (egg, v2)):   # 12/04 v3 彩蛋 720p 已定案，不重做 / keep the accepted egg 720p
    run('-i', str(src), '-vf', 'scale=1280:720', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-c:a', 'copy', str(src.with_name(src.stem + '-720p.mp4')))   # 12/04 v3：0.80 經 AAC 兩次後 TP −0.5，改 0.76＋720p 直接複製音軌 / 0.76 + copy audio to 720p
for f in (egg, egg.with_name('egg-full-v1-720p.mp4'), v2, v2.with_name(v2.stem + '-720p.mp4')):
    print(f.name, f'{f.stat().st_size / 2**20:.1f} MiB', 'video', round(dur(f, 'v'), 2), 'audio', round(dur(f, 'a'), 2), 'LUFS', round(lufs(f), 1))
