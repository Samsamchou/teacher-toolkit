"""vismask.py <page> <char> <cut_at> '<json cams>' [--frm 4 --to 10.5]
用畫面實際像素量角色看得到的最低點（有／沒有這個角色各渲一次，差異＝看得到的部分，被牆擋住的不算；角色影子暫時關掉）
Visible-pixel lowest point of one character (render with and without it; shadows off), within the subtitle box x range."""
import sys, json, argparse, pathlib, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('page'); ap.add_argument('char'); ap.add_argument('cut', type=float); ap.add_argument('cams')
ap.add_argument('--frm', type=float, default=4.0); ap.add_argument('--to', type=float, default=10.5); ap.add_argument('--step', type=float, default=0.25)
a = ap.parse_args(); root = pathlib.Path(r'G:/我的雲端硬碟/teacher-toolkit/tools/2026 Christmas')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = '''async ([t, name]) => { await window.coverCheck(t); const gl = document.getElementById('gl'), W = 960, H = 540;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
  const ch = SC.rigged().find(c => c.name === name); if (!ch || !ch.root.visible) return null; const sh = [];
  ch.root.traverse(o => { if (o.isMesh) { sh.push([o, o.castShadow]); o.castShadow = false; } });
  STAGE.render(); g.drawImage(gl, 0, 0, W, H); const A = g.getImageData(0, 0, W, H).data.slice();
  ch.root.visible = false; STAGE.render(); g.drawImage(gl, 0, 0, W, H); const B = g.getImageData(0, 0, W, H).data; ch.root.visible = true;
  sh.forEach(([o, c]) => o.castShadow = c);
  let low = -1, lowAll = -1, x0 = 9999, x1 = -1, top = 9999;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]);
    if (d > 60) { lowAll = y; if (x * 2 >= 190 && x * 2 <= 1730) low = y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < top) top = y; } }
  return { low: low * 2, lowAll: lowAll * 2, x0: x0 * 2, x1: x1 * 2, top: top * 2 }; }'''
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.goto(f'http://127.0.0.1:{port}/engine/read2d.html?page={a.page}')
    for _ in range(240):
        if pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    for cam in json.loads(a.cams):
        pg.evaluate(f'setCuts([[{a.cut}, {json.dumps(cam)}]])'); t = a.frm; rows = []
        while t <= a.to:
            r = pg.evaluate(JS, [t, a.char])
            if r and r['top'] < 9999: rows.append((round(t, 2), r))
            t += a.step
        worst = max(rows, key=lambda x: x[1]['low']) if rows else None
        edge = pg.evaluate('''(() => { const c = STAGE.camera, o = c.position, out = [];
          // 畫面底邊 5 點的視線：先打到地板（地板 |x|<=5.5, z<=4.5）或左右牆（x=±5, z<=4, y<4.6）才算在屋內 / bottom-edge rays must hit the floor or a side wall inside the cabin
          for (const nx of [-1, -0.5, 0, 0.5, 1]) { const v = o.clone().set(nx, -1, 0.5).unproject(c).sub(o); const hits = [];
            const kf = -o.y / v.y; if (kf > 0) hits.push([kf, 'floor']);
            for (const wx of [5, -5]) { const kw = (wx - o.x) / v.x; if (kw > 0) hits.push([kw, 'wall']); }
            { const ke = (4 - o.z) / v.z; if (ke > 0) hits.push([ke, 'end']); }   /* 左右牆前端面 z=4 / front end faces of the side walls */
            hits.sort((p, q) => p[0] - q[0]); let res = 'OUT';
            for (const [k, kind] of hits) { const x = o.x + v.x * k, y = o.y + v.y * k, z = o.z + v.z * k;
              if (kind === 'floor' && Math.abs(x) <= 5.5 && z <= 4.5) { res = 'floor ' + x.toFixed(1) + ',' + z.toFixed(1); break; }
              if (kind === 'wall' && z <= 4 && y >= 0 && y <= 4.6) { res = 'wall z' + z.toFixed(1); break; }
              if (kind === 'end' && Math.abs(x) >= 5 && Math.abs(x) <= 5.5 && y >= 0 && y <= 4.6) { res = 'wallend'; break; } }
            out.push(res); } return out; })()''')
        print('  底邊視線', edge, '露出屋外！' if any(e == 'OUT' for e in edge) else '全部在屋內')
        sub = 776
        print(cam, f"字幕框範圍內最低 {worst[1]['low']}（t={worst[0]}，差 {worst[1]['low'] - sub:+d}）" if worst else '看不到', '｜最高點', min(r['top'] for _, r in rows) if rows else '-')
        print('   ', ' '.join(f"{t}:{r['low']}" for t, r in rows if r['low'] > sub - 30))
    b.close()
srv.shutdown()
