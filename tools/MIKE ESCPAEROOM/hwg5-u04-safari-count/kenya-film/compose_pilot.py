"""Zebra pilot: Colab frames (12 fps) + voices + karaoke subtitle + quiet music -> out/kenya_zebra_pilot_{sub,listen}.mp4 and _720.
python kenya-film/compose_pilot.py <qa run dir>"""
import json, shutil, sys, tempfile
from pathlib import Path
K = Path(__file__).resolve().parent; sys.path.insert(0, str(K.parent / 'tabletop' / 'src'))
import safari_compose as C
rd = Path(sys.argv[1]); SHOTS = [('KZ1', 3.92), ('KZ2', 2.2), ('KZ3', 3.0)]; OUT = K / 'out'; OUT.mkdir(exist_ok=True)
tmp = Path(tempfile.mkdtemp()); n = 0
for s, d in SHOTS:
    fs = sorted((rd / 'tout' / s).glob('f*.png')) or sorted((rd / s).glob('f*.png')); need = round(d * 12)
    assert len(fs) >= need, (s, len(fs), need)
    for f in fs[:need]: shutil.copy(f, tmp / f'{n:04d}.png'); n += 1
T = n / 12; k2 = round(3.92 * 12) / 12
V = [('S1_0_girl', 0.60, [('Look!', .107, .69), ('There', 1.676, 1.889), ('are', 1.903, 2.017), ('six', 2.031, 2.372), ('zebras', 2.386, 3.139)], 3.9),
     ('S1_1_girl', k2 + 0.35, [("They're", .107, .377), ('running', .391, .959)], 6.2)]
ev = [C.karaoke(w, st, en, 'zebr') for _, st, w, en in V]
(tmp / 's.ass').write_text("""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Comic Relief,82,%s,&H00FFFFFF,&H00281E14,&H00000000,0,0,0,0,100,100,0,0,1,6,2,2,80,80,174,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
%s
""" % (C.GOLD, '\n'.join(ev)), encoding='utf-8')
for f in C.FONTDIR.glob('ComicRelief*.ttf'): shutil.copy(f, tmp)
gv = [-16.3 - C.lufs(K / 'audio' / f'{v[0]}.mp3') for v in V]; gm = -34.3 - C.lufs(C.MUSIC, ('-ss', '0.3', '-t', str(T)))   # music 18 dB under the voice
# sound and pictures are made in separate ffmpeg runs: one graph with both hung at random (11/30)
fc = ''.join(f"[{i}:a]aresample=48000,volume={gv[i]:.2f}dB,adelay={int(v[1] * 1000)}:all=1,apad=whole_dur={T}[v{i}];" for i, v in enumerate(V))
fc += f"[{len(V)}:a]aresample=48000,volume={gm:.2f}dB,afade=t=out:st={T - 1}:d=1[m];" + ''.join(f'[v{i}]' for i in range(len(V))) + f"[m]amix={len(V) + 1}:normalize=0"
C.run(['ffmpeg', '-nostdin', '-y'] + [x for v in V for x in ('-i', str(K / 'audio' / f'{v[0]}.mp3'))] + ['-ss', '0.3', '-t', str(T), '-i', str(C.MUSIC), '-filter_complex', fc, '-t', str(T), str(tmp / 'mix.wav')])
for tag, sub in (('sub', True), ('listen', False)):
    vf = ('ass=s.ass:fontsdir=.,' if sub else '') + 'fps=24,format=yuv420p'
    C.run(['ffmpeg', '-nostdin', '-y', '-framerate', '12', '-i', '%04d.png', '-vf', vf, '-c:v', 'libx264', '-crf', '16', f'{tag}_v.mp4'], cwd=tmp)
    C.run(['ffmpeg', '-nostdin', '-y', '-i', f'{tag}_v.mp4', '-i', 'mix.wav', '-c', 'copy', f'{tag}.mkv'], cwd=tmp)
    g = -16 - C.lufs(tmp / f'{tag}.mkv')
    for h, name in ((1080, ''), (720, '_720')):
        o = OUT / f'kenya_zebra_pilot_{tag}{name}.mp4'
        C.run(['ffmpeg', '-y', '-i', str(tmp / f'{tag}.mkv'), '-vf', f'scale=-2:{h}', '-af', f'volume={g}dB,alimiter=limit=0.89:level=0', '-c:v', 'libx264', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', str(o)])
        print(o.name, round(o.stat().st_size / 1e6, 1), 'MB', C.lufs(o), 'LUFS')
