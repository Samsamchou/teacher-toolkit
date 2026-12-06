# preview.py — 短預覽：只渲染某一段的 [t0, t1]（全曲秒），配原曲同一段。不動正式渲染檔。
# 在 ROOT/3d/engine 下執行：python -I C:/tmp/qa_v6/R4/main/preview.py <scene> <t0> <t1> <out.mp4> [query額外] [初始 js]
import subprocess, sys, pathlib, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
scene, t0, t1, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
extra = sys.argv[5] if len(sys.argv) > 5 else ''; js = sys.argv[6] if len(sys.argv) > 6 else ''
here = pathlib.Path.cwd(); outroot = here.parents[2]; song = here.parents[1] / 'sources' / 'alone.mp3'; FPS = 24
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(outroot))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{port}/alone/3d/engine/player.html?scene={scene}' + (('&' + extra) if extra else '')
silent = out[:-4] + '-silent.mp4'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    if js: pg.add_init_script(js)
    pg.goto(url)
    for _ in range(1200):
        if errs: print('pageerror:', errs[0]); b.close(); sys.exit(1)
        if pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    song0 = pg.evaluate('window.SONG0'); f0, f1 = round(t0 * FPS), round(t1 * FPS)
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', str(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', silent], stdin=subprocess.PIPE)
    for g in range(f0, f1):
        pg.evaluate(f'renderFrame({g / FPS - song0})'); ff.stdin.write(pg.locator('#wrap').screenshot(type='jpeg', quality=94))
    ff.stdin.close(); ff.wait(); b.close()
srv.shutdown()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', silent, '-ss', str(f0 / FPS), '-t', str((f1 - f0) / FPS), '-i', str(song), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', out], check=True)
print(out, f1 - f0, 'frames')
