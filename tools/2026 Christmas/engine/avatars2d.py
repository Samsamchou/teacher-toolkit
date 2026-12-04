"""avatars2d.py — 說話頁的頭像（read2d.html 頁面模式算好的 window.AVATAR_URL）存成 PNG，給播放器用（12/04）
  python -X utf8 -I avatars2d.py L06 L11 L23   → C:/tmp/xmas-2d/clips/Lxx_av.png
12/04 全片播放器的說話者標籤一直是書本圖示：build2d.py 沒有把頭像放進素材。頭像和 read2d.html 頁面模式同一套算法（這一頁的鏡頭位置、縮小視角對準臉）。
Saves the speaker avatar computed by read2d.html page mode, so the player shows the speaker's face instead of the book icon.
"""
import base64, functools, http.server, pathlib, socketserver, sys, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; OUT = pathlib.Path('C:/tmp/xmas-2d/clips')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for pid in sys.argv[1:]:
        pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.on('pageerror', lambda e: print('ERR', e))
        pg.goto(f'http://127.0.0.1:{port}/engine/read2d.html?page={pid}')
        for _ in range(240):
            if pg.evaluate('window.READY===true'): break
            pg.wait_for_timeout(500)
        url = pg.evaluate('window.AVATAR_URL')
        assert url and url.startswith('data:image/png;base64,'), f'{pid} 沒有頭像（旁白、信件頁用書本圖示）'
        out = OUT / f'{pid}_av.png'; out.write_bytes(base64.b64decode(url.split(',', 1)[1])); print(pid, out, out.stat().st_size, 'bytes')
        pg.close()
    b.close()
srv.shutdown()
