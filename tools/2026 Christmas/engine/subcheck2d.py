"""subcheck2d.py — 字幕擋人檢查：整頁每 0.25 秒量一次，每個角色外框的底邊有沒有超過字幕框上緣（over > 0 就是擋到）。
  python -X utf8 -I subcheck2d.py L01 L11 [--margin 10]
  KIE 頁：python -X utf8 -I subcheck2d.py L09 --tmax 0.55 --step 0.05（0.55 秒後是 KIE 片段，另用 kiesheet.py 量）
外框是骨架動作後的整個角色（含頭髮、手），比實際身體略大，所以 over ≤ 0 一定沒擋到。
12/04 加左右判斷：外框整個在畫面左右外面（x1 < 0 或 x0 > 1920）的那一格不算擋到，最後列出「畫面外幾格」。
Left/right check: a frame where the whole box is off-screen sideways does not count as covering the subtitle."""
import argparse, pathlib, threading, functools, http.server, socketserver, sys, json
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('pages', nargs='+'); ap.add_argument('--margin', type=int, default=10); ap.add_argument('--step', type=float, default=0.25); ap.add_argument('--cam', default=''); ap.add_argument('--tmax', type=float, default=None)   # KIE 頁只量到 kie.at（之後換成 KIE 片段）/ KIE pages: only up to the clip start
a = ap.parse_args(); root = pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for pid in a.pages:
        pg = b.new_page(viewport={'width': 1920, 'height': 1080}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:{port}/engine/read2d.html?page={pid}')
        for _ in range(240):
            if errs or pg.evaluate('window.READY===true'): break
            pg.wait_for_timeout(500)
        if errs: print(pid, 'ERR', errs[:2]); bad += 1; continue
        if a.cam: v = [float(x) for x in a.cam.split(',')]; pg.evaluate(f'setCam([[{v[0]},{v[1]},{v[2]}],[{v[3]},{v[4]},{v[5]}],{v[6]}])')
        dur = pg.evaluate('window.DUR'); worst = {}; t = 0.0; tops = {}; offs = {}
        while t <= (dur if a.tmax is None else min(dur, a.tmax)):
            r = pg.evaluate(f'coverCheck({t})')
            for n, c in r['chars'].items():
                if c['x1'] < 0 or c['x0'] > 1920: offs[n] = offs.get(n, 0) + 1; continue   # 整個在畫面左右外面 / fully off-screen sideways
                tops[n] = min(tops.get(n, 9999), c['top'])
                if c['over'] + a.margin > worst.get(n, {'over': -1e9})['over'] + a.margin: worst[n] = {**c, 'tau': round(t, 2), 'subTop': r['subTop']}
            t += a.step
        for n, c in worst.items():
            ok = c['over'] + a.margin <= 0; bad += (not ok)
            print(f"{pid} {n:9s} {'OK ' if ok else 'BAD'} 最低點 y={c['bottom']} 字幕上緣={c['subTop']} 差 {c['over']:+d} px（t={c['tau']}）；最高點 y={tops[n]}"
                  + (f'；畫面外 {offs[n]} 格不算' if offs.get(n) else ''))
        for n in offs:
            if n not in worst: print(f'{pid} {n:9s} OK  整頁都在畫面左右外面（{offs[n]} 格）')
        pg.close()
    b.close()
srv.shutdown(); sys.exit(1 if bad else 0)
