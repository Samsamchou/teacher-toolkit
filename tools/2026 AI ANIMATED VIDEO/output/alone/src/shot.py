"""shot.py — 用 Playwright 打開 output/ 下的一個頁面，等 window.READY 後截圖。
用法: python -I src/shot.py alone/src/lineup.html characters/models-lineup.png [寬 高]
"""
import functools, http.server, pathlib, socketserver, sys, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parents[1]; outroot = root.parent
page, out = sys.argv[1], root / sys.argv[2]
w, h = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (2400, 1200)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(outroot)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': w, 'height': h})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/{page}')
    for _ in range(120):
        if errs: print('error:', errs[0]); break
        if pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    pg.wait_for_timeout(500); pg.screenshot(path=str(out))
    info = pg.evaluate('window.FACE ? JSON.stringify(window.FACE) : null')   # facecap.html：頭部方框
    if info: out.with_suffix('.json').write_text(info, encoding='utf-8')
    b.close()
srv.shutdown(); print('saved', out)
