"""probe2d.py — 在 2D 朗讀頁（read2d.html?page=…）裡跑一段 JS（找構圖、量東西），印出 JSON。
  python -X utf8 -I probe2d.py snippet.js L09
"""
import pathlib, threading, functools, http.server, socketserver, json, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
js = open(sys.argv[1], encoding='utf-8').read(); pid = sys.argv[2]; pre = sys.argv[3] if len(sys.argv) > 3 else ''   # pre：先執行的 JS（例如 window.FIT_LIM={…}）
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.on('pageerror', lambda e: print('ERR', e))
    pg.goto(f'http://127.0.0.1:{port}/engine/read2d.html?page={pid}')
    for _ in range(240):
        if pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    if pre: pg.evaluate(pre)
    print(json.dumps(pg.evaluate(js), ensure_ascii=False, indent=1)); b.close()
srv.shutdown()
