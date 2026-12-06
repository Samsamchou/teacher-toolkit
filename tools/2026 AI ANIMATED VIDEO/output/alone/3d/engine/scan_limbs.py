# 手臂互穿掃描：python scan_limbs.py <scene> <t0> <t1> <step> [門檻公分=.8] [near=1.1]（本地秒）
# 每格呼叫 window.limbScan2（engine/limb2.js，12/06 起）：自己的「身體／頭」(body) 和「另一隻手臂」(arm) 分開量、鄰居 (nb)。印「全曲秒 深度 [類別] 誰」。
# 舊的 limbScan（limbcheck.js）每人每邊只回報最深一件，手臂貼手臂會蓋掉同一格的身體穿透。分割畫面裡不同場景的人座標重疊，nb 會誤報（用 JS="window.LIMBWHO=[...]" 只量同一個畫面的人）。
# 容許值：抱好時 arm ≤2.0、牽手手指碰鄰居手腕／前臂末端 nb ≤1.2 算正常接觸；body 與其他 nb 要 0。
import sys,functools,http.server,socketserver,threading,pathlib,os,json
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
root=pathlib.Path.cwd().parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)));threading.Thread(target=srv.serve_forever,daemon=True).start()
scene,a,b,st=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]);th=float(sys.argv[5]) if len(sys.argv)>5 else .8;near=float(sys.argv[6]) if len(sys.argv)>6 else 1.1
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-angle=d3d11','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=br.new_page(viewport={'width':1920,'height':1080});er=[]
    pg.on('pageerror',lambda e:er.append(str(e)))
    if os.environ.get('JS'): pg.add_init_script(os.environ['JS'])
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/alone/3d/engine/player.html?scene={scene}&nosub=1&nocard=1')
    for _ in range(240):
        if er or pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    if er: print(er[0])
    pg.evaluate("(async()=>{await import('/alone/3d/engine/limb2.js');})()")
    s0=pg.evaluate('window.SONG0');t=a;n=0;bad=0;worst=0
    while t<=b+1e-6:
        d=pg.evaluate(f'(async()=>{{await renderFrame({t});return window.limbScan2({th},{near});}})()');n+=1
        if d: bad+=1;worst=max(worst,d[0]['depth']);print(round(s0+t,2),' | '.join(f"{x['depth']} [{x['k']}] {x['who']}" for x in d[:6]),flush=True)
        t+=st
    print('frames',n,'bad',bad,'worst',worst)
sys.stdout.flush();os._exit(0)
