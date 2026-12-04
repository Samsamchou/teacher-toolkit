"""camfit.py <page> <cut_at> '<json list of cams>' [--from 1.3 --to 10.5 --late Santa:4.5]
每個候選切鏡鏡頭：量切點之後每個角色最低點／最高點（coverCheck 頂點版），對字幕上緣 / per candidate cut cam: lowest/highest point of each char vs subtitle top"""
import sys, json, argparse, pathlib, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('page'); ap.add_argument('cut', type=float); ap.add_argument('cams')
ap.add_argument('--frm', type=float, default=1.3); ap.add_argument('--to', type=float, default=10.5); ap.add_argument('--late', default='Santa:4.5')
a = ap.parse_args(); late = {k: float(v) for k, v in (x.split(':') for x in a.late.split(',') if x)}
root = pathlib.Path(r'G:/我的雲端硬碟/teacher-toolkit/tools/2026 Christmas')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.goto(f'http://127.0.0.1:{port}/engine/read2d.html?page={a.page}')
    for _ in range(240):
        if pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    for cam in json.loads(a.cams):
        pg.evaluate(f'setCuts([[{a.cut}, {json.dumps(cam)}]])'); worst = {}; t = a.frm
        while t <= a.to:
            r = pg.evaluate(f'coverCheck({t})')
            # 只算字幕框左右範圍（x 190–1730）裡、畫面內的頂點最低點 / lowest on-screen vertex within the subtitle box's x range
            inbox = pg.evaluate('''(() => { const c = STAGE.camera, o = {}; let v = null;
              for (const ch of SC.rigged()) { if (!ch.root.visible) continue; let yb = -1e9; ch.root.updateMatrixWorld(true);
                ch.root.traverse(m => { if (!m.visible || !m.isMesh || /-face$|-backcover$|shadow/.test(m.name)) return; const pos = m.geometry.attributes.position; v = v || m.position.clone();
                  for (let i = 0; i < pos.count; i += 4) { if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(pos, i); v.applyMatrix4(m.matrixWorld).project(c);
                    if (v.z > 1 || v.z < -1) continue; const x = (v.x + 1) / 2 * 1920, y = (1 - v.y) / 2 * 1080; if (x >= 190 && x <= 1730 && y <= 1080 && y > yb) yb = y; } });
                o[ch.name] = Math.round(yb); } return o; })()''')
            for n, c in r['chars'].items():
                if n in inbox: c['over'] = (inbox[n] - r['subTop']) if inbox[n] > -1e8 else -999
            for n, c in r['chars'].items():
                if t < late.get(n, 0) or c['x1'] < 0 or c['x0'] > 1920: continue
                w = worst.setdefault(n, {'over': -9999, 'top': 9999, 'x0': 9999, 'x1': -9999})
                if c['over'] > w['over']: w['over'], w['t'] = c['over'], round(t, 2)
                w['top'] = min(w['top'], c['top']); w['x0'] = min(w['x0'], c['x0']); w['x1'] = max(w['x1'], c['x1'])
            t += 0.25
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
        print(cam, ' | '.join(f"{n} over {w['over']:+d}@{w.get('t')} top {w['top']} x {w['x0']}-{w['x1']}" for n, w in worst.items()), 'subTop', r['subTop'])
    b.close()
srv.shutdown()
