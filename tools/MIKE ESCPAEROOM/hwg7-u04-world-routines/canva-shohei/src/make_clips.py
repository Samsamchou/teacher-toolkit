"""Pages 2-6: square clips from the World Routines story videos (teacher 12/04, RDQ 1B: the action + the 'I ... at ...' line, 8-10 s).
python src/make_clips.py  -> clips/p2_get_up.mp4 ... (1080x1080, original voice and burnt subtitles kept)"""
import subprocess
from pathlib import Path
root = Path(__file__).resolve().parents[1]
V = root.parent / 'web' / 'video'
# page, name, video, [(start, end[, crop x]) ...], default crop x of the 720x720 square in the 1280x720 frame
# 12/04 evening: teacher wants every clip 8-10 s (action + the 'I ... at ...' line), voice and burnt subtitles kept.
# Cuts come from word timestamps (faster-whisper small.en) AND the burnt-subtitle on/off times: subtitles appear
# ~0.3 s before the voice and stay ~1 s after it, so every cut sits where no stale subtitle is on screen
# (no subtitle without its voice at the start, no next line flashing at the end). v1 clips kept in clips/_v1/.
# page None = extra clip not placed in the Canva deck yet -> clips/<name>.mp4
CLIPS = [
    (2, 'get_up', 'kenya', [(5.8, 14.9)], 280),                                   # 9.1 s: It's dark / Good morning / line
    (3, 'go_to_school', 'usa', [(8.3, 17.0)], 300),                               # 8.7 s: waiting at home (shot cut 9.42) / Good morning / bus / line
    (4, 'have_lunch', 'japan', [(2.4, 5.3, 280), (12.4, 19.2, 195)], 280),        # 9.7 s: line / classroom / rice, fish, miso soup
    (5, 'do_homework', 'uk', [(5.95, 15.85)], 280),                               # 9.9 s: This is my homework / I read and write / line
    (6, 'go_to_bed', 'singapore', [(13.4, 21.6)], 280),                           # 8.2 s: Good night / line
    (None, 'have_breakfast', 'egypt', [(10.1, 18.4)], 280),                       # 8.3 s: eating close-up / line
    (None, 'take_a_shower', 'australia', [(5.8, 15.35)], 280),                    # 9.55 s: soccer / four-minute shower / line
    (None, 'go_home', 'india', [(6.7, 14.85)], 280),                              # 8.15 s: tiffin box / Here it comes / line
    (None, 'have_dinner', 'spain', [(10.6, 18.8)], 280),                          # 8.2 s: eating with mum / line / It's late
]
out = root / 'clips'; out.mkdir(exist_ok=True)
for page, name, vid, segs, x in CLIPS:
    ins, parts = [], []
    for k, seg in enumerate(segs):
        a, b = seg[:2]; cx = seg[2] if len(seg) > 2 else x
        ins += ['-ss', str(a), '-t', str(b - a), '-i', str(V / f'{vid}.mp4')]
        d = b - a
        lg = 'delogo=x=6:y=6:w=236:h=50,' if cx < 240 else ''   # the site's country/time tag, top-left
        parts.append(f'[{k}:v]{lg}crop=720:720:{cx}:0,scale=1080:1080:flags=lanczos,setsar=1,fps=30[v{k}];'
                     f'[{k}:a]aresample=48000,afade=t=in:d=0.25,afade=t=out:st={d - 0.35:.2f}:d=0.35[a{k}];')
    n = len(segs)
    fc = ''.join(parts) + ''.join(f'[v{k}][a{k}]' for k in range(n)) + f'concat=n={n}:v=1:a=1[v][a]'
    dest = out / (f'p{page}_{name}.mp4' if page else f'{name}.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', fc, '-map', '[v]', '-map', '[a]',
                    '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(dest)], check=True)
    print(dest.name)
