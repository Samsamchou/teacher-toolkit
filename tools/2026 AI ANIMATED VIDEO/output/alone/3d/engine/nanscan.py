# nanscan.py — 骨頭壞值掃描：python -I nanscan.py <scene> [t0 t1]（本地秒；不給就整段、每格都查）
# 12/06 老師截圖：第 16 句抱枕頭那一幕 Mandy 身體和手臂不見。原因是手臂骨頭算出 NaN（非數字），那些頂點畫不出來。
# limb2.js 的穿透掃描遇到 NaN 會算成「沒有穿透」→ 回報 0，所以這種壞格要另外查。出片前每段都跑，最後一行要是 bad 0。
import sys, functools, http.server, socketserver, threading, pathlib, os
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path.cwd().parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root))); threading.Thread(target=srv.serve_forever, daemon=True).start()
scene = sys.argv[1]; FPS = 24
JS = '''(async (t) => { await renderFrame(t); const out = []; window.ACTORS.forEach((A, i) => { const bad = []; for (const [k, b] of Object.entries(A.B || {})) { if (b.matrixWorld.elements.some(x => !isFinite(x)) || !isFinite(b.quaternion.x + b.position.x + b.scale.x)) bad.push(k); } if (bad.length) out.push((A.code || i) + ':' + bad.length + ' ' + bad[0]); }); return out; })'''
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pg = br.new_page(viewport={'width': 1920, 'height': 1080}); er = []
    pg.on('pageerror', lambda e: er.append(str(e)))
    if os.environ.get('JS'): pg.add_init_script(os.environ['JS'])
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/alone/3d/engine/player.html?scene={scene}&nosub=1&nocard=1')
    for _ in range(1200):
        if er or pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    if er: print('pageerror', er[0])
    s0 = pg.evaluate('window.SONG0'); dur = pg.evaluate('window.DUR')
    t0 = float(sys.argv[2]) if len(sys.argv) > 2 else 0; t1 = float(sys.argv[3]) if len(sys.argv) > 3 else dur
    n = bad = 0
    for g in range(round(t0 * FPS), round(t1 * FPS)):
        d = pg.evaluate(JS + f'({g / FPS})'); n += 1
        if d: bad += 1; print(round(s0 + g / FPS, 3), ' | '.join(d), flush=True)
    print(scene, 'frames', n, 'bad', bad, flush=True)
sys.stdout.flush(); os._exit(0)
