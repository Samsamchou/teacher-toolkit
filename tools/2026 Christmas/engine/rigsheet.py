"""rigsheet.py — 骨架人物檢查圖：多個（動作, 秒, 鏡頭）拍成一張總表。
Contact sheet of the rigged character: several (animation, time, camera) shots.
  python -X utf8 rigsheet.py --out ../renders/rig-ken-check.jpg [--page rigtest.html] [--shots shots.json]
"""
import argparse, io, json, pathlib, threading, functools, http.server, socketserver, sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ap = argparse.ArgumentParser(); ap.add_argument('--out', required=True); ap.add_argument('--page', default='rigtest.html')
ap.add_argument('--shots'); ap.add_argument('--proxy', action='store_true'); ap.add_argument('--who'); ap.add_argument('--cols', type=int, default=4); ap.add_argument('--w', type=int, default=640)
a = ap.parse_args(); here = pathlib.Path(__file__).resolve().parent; root = here.parent
FRONT = [0, 1.5, 6.2, 0, 1.15, 0]; BOTH = [-1.2, 1.5, 8.2, -1.2, 1.1, 0]
SHOTS = json.loads(pathlib.Path(a.shots).read_text(encoding='utf-8')) if a.shots else [
    ['新舊並排 T-pose', 'tpose', 0, BOTH], ['右手特寫', 'tpose', 0, [-1.0, 1.9, 1.7, -0.95, 1.25, 0]], ['左手特寫', 'tpose', 0, [1.0, 1.9, 1.7, 0.95, 1.25, 0]], ['背面', 'tpose', 0, [0, 1.5, -6.2, 0, 1.15, 0]],
    ['站姿 idle', 'idle', 1.0, FRONT], ['走路 0.2', 'walk', 0.2, [4.5, 1.4, 4.5, 0, 1.1, 0]], ['走路 0.5', 'walk', 0.5, [4.5, 1.4, 4.5, 0, 1.1, 0]], ['走路 側面', 'walk', 0.8, [6.2, 1.2, 0, 0, 1.1, 0]],
    ['跑 0.2', 'run', 0.2, [4.5, 1.4, 4.5, 0, 1.1, 0]], ['跑 側面', 'run', 0.45, [6.2, 1.2, 0, 0, 1.1, 0]], ['揮手', 'wave', 1.2, FRONT], ['歡呼', 'cheer', 1.0, FRONT],
    ['跳', 'jump', 0.9, FRONT], ['坐', 'sit', 1.0, [4.5, 1.4, 4.5, 0, 0.9, 0]], ['信封', 'idle', 0, [2.4, 1.3, 2.6, 1.7, 0.9, 0.3]], ['冰門', 'idle', 0, [3.0, 2.4, 8.5, 4.6, 2.1, -1.5]],
]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
ims = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(f'http://127.0.0.1:{port}/engine/{a.page}' + (f'?who={a.who}' if a.who else ''))
    for _ in range(240):
        if errs or pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    if errs: print('FAILED', errs[:3]); sys.exit(1)
    pg.evaluate('window.proxies && window.proxies(%s)' % ('true' if a.proxy else 'false')); print('bones', pg.evaluate('window.bonesInfo ? window.bonesInfo().length : 0'))
    for label, anim, t, cam, *fc in SHOTS:
        js = f'renderFrame({json.dumps(anim)},{t},{json.dumps(cam)},{json.dumps(fc[0] if fc else None)})'; pg.evaluate(js); pg.evaluate(js)
        im = Image.open(io.BytesIO(pg.locator('#wrap').screenshot())).convert('RGB').resize((a.w, a.w * 9 // 16))
        ims.append((label, im))
        if errs: print('ERR', errs[:2]); break
    b.close()
srv.shutdown()
from PIL import ImageFont
try: font = ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', 24)
except Exception: font = ImageFont.load_default()
cols = min(a.cols, len(ims)); rows = (len(ims) + cols - 1) // cols; w, h = ims[0][1].size
Sh = Image.new('RGB', (w * cols, h * rows))
for i, (label, im) in enumerate(ims):
    d = ImageDraw.Draw(im); tw = d.textlength(label, font=font); d.rectangle([0, 0, tw + 16, 34], fill=(0, 0, 0)); d.text((8, 3), label, fill=(255, 230, 80), font=font)
    Sh.paste(im, ((i % cols) * w, (i // cols) * h))
Sh.save(a.out, quality=90); print(a.out, len(ims))
