"""probe.py — 在場景頁裡跑一段 JS 量東西（姿勢搜尋、尺寸），印出 JSON。
Run a JS snippet inside a scene page and print the JSON result (pose searches, measurements).
  python -X utf8 probe.py snippet.js [scene]
"""
import pathlib, threading, functools, http.server, socketserver, json, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
js = open(sys.argv[1], encoding='utf-8').read(); nm = sys.argv[2] if len(sys.argv) > 2 else 's02n'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.on('pageerror', lambda e: print('ERR', e))
    pg.goto('http://127.0.0.1:%d/engine/film.html?scene=%s&clean=1' % (port, nm))
    for _ in range(240):
        if pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    print(json.dumps(pg.evaluate(js), ensure_ascii=False, indent=1)); b.close()
srv.shutdown()
