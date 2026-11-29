"""contact_scan.py — 逐格量骨架人物互相穿透（rig.js 的 contactReport）。
用法: python -I src/contact_scan.py <scene> [本地秒起] [本地秒止] [每秒幾格=8] [門檻公分=1]
印出：超過門檻的每一格（全曲秒、誰的哪裡→誰的哪裡、深度公分、點數），最後依「誰×誰×部位」彙整最深的一格。
結果也存 3d/renders/qa/contact-<scene>.json。
"""
import functools, http.server, socketserver, threading, sys, json, pathlib
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(__file__).resolve().parents[1]; outroot = root.parent
scene = sys.argv[1]; t0 = float(sys.argv[2]) if len(sys.argv) > 2 else 0; t1 = float(sys.argv[3]) if len(sys.argv) > 3 else None
fps = float(sys.argv[4]) if len(sys.argv) > 4 else 8; thr = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(outroot)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
rows = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 480, 'height': 270}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/alone/3d/engine/player.html?scene={scene}&nosub=1&nocard=1')
    for _ in range(400):
        if errs or pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    if errs: sys.exit('page error: ' + errs[0])
    dur = pg.evaluate('window.DUR'); song0 = pg.evaluate('window.SONG0') or 0
    t1 = dur if t1 is None else min(t1, dur)   # 11/29 踩坑：t1 超過片長會一直重掃最後一格
    n = int((t1 - t0) * fps) + 1
    for i in range(n):
        if i % 30 == 0: print(f'.. {t0 + i / fps + song0:.1f}', flush=True)
        t = min(t0 + i / fps, dur - 1e-3)
        r = pg.evaluate(f'(async () => {{ window.__rigFrame = {i + 1}; await window.renderFrame({t}); return window.contactReport ? window.contactReport() : null; }})()')
        if r is None: sys.exit('contactReport missing (scene does not import rig.js?)')
        for x in r:
            x['t'] = round(t, 3); x['st'] = round(t + song0, 3); rows.append(x)
            if x['depth'] >= thr: print(f"{x['st']:7.2f}  {x['a']}的{x['part'].split('→')[0]} → {x['b']}的{x['part'].split('→')[1]}  {x['depth']:4.1f} 公分  ({x['n']} 點)", flush=True)
    try: b.close()
    except Exception: pass
(root / '3d/renders/qa' / f'contact-{scene}.json').write_text(json.dumps(rows, ensure_ascii=False), encoding='utf-8')
worst = {}
for x in rows:
    k = (x['a'], x['b'], x['part'])
    if x['depth'] >= thr and (k not in worst or x['depth'] > worst[k]['depth']): worst[k] = x
print(f'== {scene} {t0}–{t1} s @ {fps} fps：{len(worst)} 組超過 {thr} 公分')
for k, x in sorted(worst.items(), key=lambda kv: -kv[1]['depth']):
    print(f"  {x['a']}的{x['part'].split('→')[0]} → {x['b']}的{x['part'].split('→')[1]}：最深 {x['depth']} 公分 @ 全曲 {x['st']} 秒")
srv.server_close()
sys.stdout.flush(); import os; os._exit(0)   # 11/29：b.close()／srv.shutdown() 在多個同時跑時會卡住
