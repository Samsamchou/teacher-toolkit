"""stills2d.py — 2D 朗讀版一頁多張靜態圖（一次載入；可換鏡頭試構圖）。
  python -X utf8 -I stills2d.py L01 --t 1 3 5 [--cam "x,y,z,lx,ly,lz,fov" ...] --out C:/tmp/x/L01  → L01-c0-t1.0.png …
"""
import argparse, pathlib, threading, functools, http.server, socketserver, sys
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('page'); ap.add_argument('--t', type=float, nargs='+', required=True); ap.add_argument('--cam', nargs='*', default=[]); ap.add_argument('--out', required=True); ap.add_argument('--clean', action='store_true'); ap.add_argument('--q', default='')
a = ap.parse_args(); root = pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{port}/engine/read2d.html?page={a.page}' + ('&clean=1' if a.clean else '') + a.q)
    for _ in range(240):
        if errs or pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    if errs: print('ERR', errs[:2]); sys.exit(1)
    print('SEG', pg.evaluate('JSON.stringify(window.SEG)'))
    cams = a.cam or [None]
    for ci, c in enumerate(cams):
        if c: v = [float(x) for x in c.split(',')]; pg.evaluate(f'setCam([[{v[0]},{v[1]},{v[2]}],[{v[3]},{v[4]},{v[5]}],{v[6]}])')
        for t in a.t:
            pg.evaluate(f'renderFrame({t})'); pg.evaluate(f'renderFrame({t})')
            f = f'{a.out}-c{ci}-t{t:.1f}.png'; pg.locator('#wrap').screenshot(path=f); print(f)
    b.close()
srv.shutdown()
