"""Cycle pictures: out/p1_cycle5.png (pages 1 and 7, 5 routines) and out/p8_cycle9.png (page 8, 9 routines), from src/cycle.html.
Also writes out/slots9.json (cell positions) for the What is missing? videos.  python src/render_stills.py"""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
U = (root / 'src' / 'cycle.html').as_uri()
out = root / 'out'; out.mkdir(exist_ok=True)


def shot(pg, q, dest, scale=2):
    pg.goto(f'{U}?{q}'); pg.wait_for_timeout(500); pg.evaluate('document.fonts.ready')
    pg.locator('#s').screenshot(path=str(dest), omit_background=True)
    return pg.evaluate('window.SLOTS')


if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1700, 'height': 1000}, device_scale_factor=2)
        shot(pg, 'mode=5', out / 'p1_cycle5.png')
        s = shot(pg, 'mode=9', out / 'p8_cycle9.png')
        (out / 'slots9.json').write_text(json.dumps(s), encoding='utf-8')
        b.close()
    print('ok')
