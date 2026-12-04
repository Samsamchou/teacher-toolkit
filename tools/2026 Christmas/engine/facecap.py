"""facecap.py — 拍角色頭部正面圖（正交），並印出畫面對應的世界座標，用來量表情貼片的位置。
Orthographic front shot of a character's head plus the world extents of the frame, for placing the face decal.
  python -X utf8 facecap.py ken shuiling santa
"""
import io, json, pathlib, sys, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
from PIL import Image
here = pathlib.Path(__file__).resolve().parent; root = here.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for who in sys.argv[1:]:
        pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.goto(f'http://127.0.0.1:{port}/engine/rigtest.html?who={who}')
        pg.wait_for_function('window.READY===true', timeout=120000)
        info = pg.evaluate('window.faceCap()'); png = pg.locator('#gl').screenshot()
        W = lambda px, py: (info['x0'] + px / 1920 * (info['x1'] - info['x0']), info['y1'] - py / 1080 * (info['y1'] - info['y0']))
        PTS = {'ken': {'skin': (960, 700), 'skin2': (740, 880), 'eye': (800, 740), 'cheek': (765, 805), 'mouth': (960, 845), 'hl': (840, 665)}, 'shuiling': {'skin': (960, 800), 'skin2': (780, 940), 'eye': (835, 820), 'cheek': (785, 890), 'mouth': (957, 903), 'hl': (833, 768)}, 'santa': {'skin': (1000, 700), 'skin2': (760, 690), 'eye': (860, 758), 'beard': (1000, 800), 'nose': (1000, 880)}, 'ysanta': {'skin': (850, 870), 'skin2': (1110, 880), 'low': (900, 918), 'low2': (1060, 918), 'mouthc': (977, 865), 'tongue': (975, 893), 'beard': (980, 960), 'mous': (980, 810), 'side': (800, 900)}}.get(who, {})
        info['albedo'] = {k: pg.evaluate('([x,y]) => window.sampleAlbedo(x,y)', list(W(*v))) for k, v in PTS.items()}
        out = root / 'tripo' / 'face'; out.mkdir(exist_ok=True)
        Image.open(io.BytesIO(png)).convert('RGB').save(out / f'{who}-front.png'); (out / f'{who}-front.json').write_text(json.dumps(info)); print(who, info); pg.close()
    b.close()
srv.shutdown()
