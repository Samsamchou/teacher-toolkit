"""check_boxes.py — 每 0.25 秒畫一格，列出超出 iPad 螢幕的框（WARN），附第一次出現的秒數"""
import pathlib, json
from playwright.sync_api import sync_playwright
here = pathlib.Path(__file__).resolve().parent
dur = json.loads((here.parent / 'narration' / 'timeline.json').read_text(encoding='utf-8'))['dur']
seen = {}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1920, 'height': 1080})
    pg.goto((here / 'player.html').as_uri()); pg.wait_for_function('window.READY===true', timeout=120000)
    t = 0.0
    while t < dur:
        for w in pg.evaluate(f'(()=>{{WARN.clear(); renderFrame({t}); return [...WARN];}})()'):
            seen.setdefault(w, t)
        t += .25
    b.close()
for w, t in sorted(seen.items(), key=lambda x: x[1]): print(f'{t:7.2f}  {w}')
print(len(seen), 'warnings')
