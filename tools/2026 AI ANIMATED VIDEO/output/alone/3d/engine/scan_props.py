# 掃穿透：scan6.py <scene> <t0> <t1> <step> [門檻公分]（本地秒）；印 frame（道具／桌面／對方的手）、hit、手穿身體、IK 誤差
import sys,functools,http.server,socketserver,threading,pathlib,os,json
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
root=pathlib.Path.cwd().parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)));threading.Thread(target=srv.serve_forever,daemon=True).start()
scene,a,b,st=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]);th=float(sys.argv[5]) if len(sys.argv)>5 else .3
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-angle=d3d11','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=br.new_page(viewport={'width':1920,'height':1080});er=[]
    pg.on('pageerror',lambda e:er.append(str(e)))
    if os.environ.get('JS'): pg.add_init_script(os.environ['JS'])
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/alone/3d/engine/player.html?scene={scene}&nosub=1&nocard=1')
    for _ in range(240):
        if er or pg.evaluate('window.READY===true'): break
        pg.wait_for_timeout(500)
    if er: print(er[0])
    s0=pg.evaluate('window.SONG0');pg.evaluate('window.GAP=1');t=a;n=0;bad=0;worst=0
    while t<=b+1e-6:
        d=pg.evaluate(f'(async()=>{{window.TRIAL=null;await renderFrame({t});return window.TRIAL;}})()');n+=1
        if d:
            F=d.get('frame') or 0;F=F if isinstance(F,(int,float)) else 0;P=d.get('pen') or [];P=P if (P and isinstance(P[0],list) and P[0] and isinstance(P[0][0],list)) else [P];pen=[(i,'LR'[j],x[0],x[1]) for i,q in enumerate(P) for j,x in enumerate(q) if x and x[0]>2]
            E=[x for e in (d.get('err') or []) for x in (e if isinstance(e,list) else [e]) if isinstance(x,(int,float)) and x>1.5]
            if F>th or pen or E: bad+=1;print(round(s0+t,2),'frame',F,d.get('hit') if F>th else '','pen',pen or '','err',E or '')
            worst=max(worst,F)
        t+=st
    print('frames',n,'bad',bad,'worst frame',worst)
sys.stdout.flush();os._exit(0)
