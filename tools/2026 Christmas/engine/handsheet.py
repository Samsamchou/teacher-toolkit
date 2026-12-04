"""handsheet.py — 3D 影片版 4×4 檢查圖：上兩排＝場景鏡頭 8 格（照成片的樣子，含字幕），下兩排＝手部特寫 8 格。
4x4 check sheet for the 3D film: top two rows are 8 frames through the scene camera (as in the film, subtitles included),
bottom two rows are hand close-ups (a camera in front of each character, aimed at the hands).
  python -X utf8 handsheet.py s02n --t0 13.5 --t1 16.4 --out ../renders/hands/s02n-L06-v1.jpg [--who Ken,Shuiling] [--query open=0]
  --times 14.6,15.0,…   特寫的時間（預設在 t0–t1 平均取 4 個）/ close-up times (default: 4 evenly spaced)
  --back                特寫改從手背那一側拍（張開的手從手背看很像拳頭，兩邊都要看，§23.75）/ shoot the close-ups from behind
紅虛線＝兩行字幕框上緣（y≈820）。特寫不畫字。開手是 film.html 的預設（&open=0 可以對照舊版）。
"""
import argparse, io, pathlib, threading, functools, http.server, socketserver, sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument('scene'); ap.add_argument('--t0', type=float, required=True); ap.add_argument('--t1', type=float, required=True)
ap.add_argument('--out', required=True); ap.add_argument('--who', default='Ken,Shuiling'); ap.add_argument('--times')
ap.add_argument('--query', default=''); ap.add_argument('--back', action='store_true'); ap.add_argument('--title', default='')
ap.add_argument('--dist', type=float, default=1.15); ap.add_argument('--up', type=float, default=0.28)   # 特寫鏡頭比兩手中點高多少（坐在地上的角色給 0.8 從上面往下看）/ camera height above the hands
a = ap.parse_args()
here = pathlib.Path(__file__).resolve().parent; root = here.parent
W, H, CW, CH, SUB_TOP = 1920, 1080, 480, 270, 820
FONT = ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', 20); BIG = ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', 26)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass


# 特寫鏡頭：角色正前方（--back＝正後方），對準兩手中間，稍微往下看 / a camera in front of the character aimed at the hands
CLOSE_JS = r"""async ([t, who, back, dist, upH]) => {
  await window.renderFrame(t);
  const T = window.THREE, ch = SC.rigged().find(c => c.name === who); if (!ch || !ch.root.visible) return false;
  const L = ch.bones.LeftHand.getWorldPosition(new T.Vector3()), R = ch.bones.RightHand.getWorldPosition(new T.Vector3()), m = L.clone().add(R).multiplyScalar(0.5);
  const q = ch.root.getWorldQuaternion(new T.Quaternion()), f = new T.Vector3(0, 0, 1).applyQuaternion(q); f.y = 0; f.normalize(); if (back) f.negate();
  const span = L.distanceTo(R), d = Math.max(dist, span * 1.25), c = STAGE.camera;
  /* 近裁切面推到角色前 0.5 公尺：中間擋住的別人、背包不會蓋住手 / near plane just in front of the character so whoever stands between is clipped */
  const n0 = c.near; c.position.copy(m).addScaledVector(f, d).add(new T.Vector3(0, upH, 0)); c.lookAt(m); c.fov = 40; c.near = Math.max(n0, Math.hypot(d, upH) - 0.5); c.updateProjectionMatrix();
  STAGE.scene.updateMatrixWorld(true); STAGE.render(); c.near = n0; c.updateProjectionMatrix(); return true; }"""


def grab(pg):
    return Image.open(io.BytesIO(pg.locator('#wrap').screenshot(type='png'))).convert('RGB')


def tag(im, text, sub=False):
    d = ImageDraw.Draw(im); w = d.textlength(text, font=FONT) + 12; d.rectangle([0, 0, w, 28], fill=(0, 0, 0)); d.text((6, 2), text, fill=(255, 230, 90), font=FONT)
    if sub:
        y = round(SUB_TOP * im.height / H)
        for x in range(0, im.width, 14): d.line([x, y, x + 8, y], fill=(255, 40, 40), width=2)
    return im


def main():
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    who = [w for w in a.who.split(',') if w]
    n = 8; full_t = [round(a.t0 + (a.t1 - 0.04 - a.t0) * i / (n - 1), 3) for i in range(n)]
    ct = [float(x) for x in a.times.split(',')] if a.times else [round(a.t0 + (a.t1 - 0.04 - a.t0) * (i + 0.5) / 4, 3) for i in range(4)]
    cells = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-accelerated-video-decode'])
        def page(extra):
            pg = b.new_page(viewport={'width': W, 'height': H}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(f'http://127.0.0.1:{port}/engine/film.html?scene={a.scene}' + extra + (('&' + a.query) if a.query else ''))
            for _ in range(240):
                if errs or pg.evaluate('window.READY===true'): break
                pg.wait_for_timeout(500)
            if errs or not pg.evaluate('window.READY===true'): print('FAILED', errs[:2]); sys.exit(1)
            return pg, errs
        pg, errs = page('')
        for t in full_t:
            pg.evaluate(f'renderFrame({t})'); pg.evaluate(f'renderFrame({t})')
            cells.append(tag(grab(pg).resize((CW, CH)), f'{t:.2f} 秒', sub=True))
        pg.close()
        pg, errs = page('&clean=1')
        pg.add_script_tag(type='module', content="import * as T from 'three'; window.THREE = T;"); pg.wait_for_function('window.THREE !== undefined')
        close = []
        for t in ct:
            for w in who[:2]:
                ok = pg.evaluate(CLOSE_JS, [t, w, a.back, a.dist, a.up])
                im = grab(pg).resize((CW, CH)) if ok else Image.new('RGB', (CW, CH), (40, 40, 40))
                close.append(tag(im, f'{t:.2f} 秒 {w} 手部' + ('（背面）' if a.back else '')))
        cells += close[:8]
        if errs: print('pageerror', errs[0])
        b.close()
    srv.shutdown()
    while len(cells) < 16: cells.append(Image.new('RGB', (CW, CH), (30, 30, 30)))
    top = 40; S = Image.new('RGB', (CW * 4, CH * 4 + top), (20, 20, 20)); d = ImageDraw.Draw(S)
    d.text((10, 6), f'{a.scene}  {a.t0}–{a.t1} 秒  {a.title}  ·  上兩排：成片鏡頭（紅虛線＝字幕框上緣）·  下兩排：手部特寫' + ('  ·  ' + a.query if a.query else ''), fill=(255, 255, 255), font=BIG)
    for i, im in enumerate(cells[:16]): S.paste(im, ((i % 4) * CW, top + (i // 4) * CH))
    out = pathlib.Path(a.out); out.parent.mkdir(parents=True, exist_ok=True); S.save(out, quality=90); print(out)


if __name__ == '__main__':
    main()
