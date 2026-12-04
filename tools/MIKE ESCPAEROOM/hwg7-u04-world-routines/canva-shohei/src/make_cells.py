"""The 9 routine cells: a short looping action clip and a still, cropped from the World Routines story videos
(subtitles and the top-left country tag are cropped away). python src/make_cells.py -> cells/<key>.mp4 + .png (480x360)."""
import subprocess
from pathlib import Path
root = Path(__file__).resolve().parents[1]
V = root.parent / 'web' / 'video'
# key, label (time of day, routine), video, start, end, crop (x, y, w, h) in the 1280x720 frame (4:3, above the subtitle band), still time
CELLS = [
    ('get_up', 'MORNING', 'Get up', 'kenya', 5.8, 7.8, (330, 140, 600, 450), 6.6),
    ('have_breakfast', 'MORNING', 'Have breakfast', 'taiwan', 12.3, 15.0, (400, 120, 627, 470), 13.0),
    ('go_to_school', 'MORNING', 'Go to school', 'usa', 14.0, 17.0, (300, 80, 627, 470), 15.5),
    ('have_lunch', 'AFTERNOON', 'Have lunch', 'japan', 13.0, 16.0, (110, 80, 600, 450), 14.0),
    ('go_home', 'AFTERNOON', 'Go home', 'india', 15.0, 18.5, (250, 60, 627, 470), 16.0),
    ('do_homework', 'EVENING', 'Do homework', 'uk', 9.7, 12.2, (330, 90, 587, 440), 10.5),
    ('have_dinner', 'EVENING', 'Have dinner', 'spain', 7.0, 11.0, (260, 20, 680, 510), 8.0),
    ('take_a_shower', 'EVENING', 'Take a shower', 'hs/japan', 8.4, 10.9, (330, 40, 627, 470), 9.5),
    ('go_to_bed', 'NIGHT', 'Go to bed', 'hs/japan', 17.2, 20.8, (230, 90, 587, 440), 18.0),
]
if __name__ == '__main__':
    out = root / 'cells'; out.mkdir(exist_ok=True)
    for key, _, _, vid, a, b, (x, y, w, h), st in CELLS:
        src = str(V / f'{vid}.mp4'); vf = f'crop={w}:{h}:{x}:{y},scale=480:360:flags=lanczos,setsar=1'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', str(b - a), '-i', src, '-an', '-vf', vf + ',fps=30',
                        '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', str(out / f'{key}.mp4')], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(st), '-i', src, '-frames:v', '1', '-vf', vf, str(out / f'{key}.png')], check=True)
        print(key)
