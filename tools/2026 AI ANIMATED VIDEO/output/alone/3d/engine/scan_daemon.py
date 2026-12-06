# scan_daemon.py [工作資料夾=C:/tmp/alone_scan]：開一個瀏覽器頁面不關，輪流讀 <工作資料夾>/q/*.json → 寫同名 .txt。q/quit 出現就結束。
# 在 ROOT/3d/engine 下執行。job：{"scene":"s07v4","reload":bool,"plan":[{"label","js","t0","t1"(本地秒),"step","th","near"}],"shots":[{"out","js","t":[全曲秒],"crop":[x0,y0,x1,y1]}],"eval":"..."}
# 掃描用 limb2.js 的 limbScan2（自己：身體／另一隻手臂分開量；鄰居）。每個有問題的格印「全曲秒 JSON」。
import re,sys,functools,http.server,socketserver,threading,pathlib,os,json,time,io,glob
from playwright.sync_api import sync_playwright
from PIL import Image
sys.stdout.reconfigure(encoding='utf-8')
root=pathlib.Path.cwd().parents[2];ME=sys.argv[1] if len(sys.argv)>1 else 'C:/tmp/alone_scan';QD=ME+'/q';os.makedirs(QD,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
    def translate_path(s,path):
        if path.startswith('/r4/'): return ME+'/'+path[4:].split('?')[0]
        return super().translate_path(path)
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)));threading.Thread(target=srv.serve_forever,daemon=True).start()
PORT=srv.server_address[1];cur=[None]
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-angle=d3d11','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=br.new_page(viewport={'width':1920,'height':1080});pg.set_default_timeout(900000);er=[]
    pg.on('pageerror',lambda e:er.append(str(e)))
    def load(scene):
        er.clear();pg.goto(f'http://127.0.0.1:{PORT}/alone/3d/engine/player.html?scene={scene}&nosub=1&nocard=1')
        for _ in range(1800):
            if er or pg.evaluate('window.READY===true'): break
            pg.wait_for_timeout(500)
        if not er: pg.evaluate("(async()=>{await import('/alone/3d/engine/limb2.js?'+Date.now());})()")
        cur[0]=scene;return er[0] if er else 'ready '+scene
    print('daemon up',flush=True);done={}
    while not os.path.exists(QD+'/quit'):
        fs=sorted(f for f in glob.glob(QD+'/*.json') if done.get(f)!=os.path.getmtime(f))
        if not fs: time.sleep(1);continue
        f=fs[0];done[f]=os.path.getmtime(f);out=[]
        try:
            J=json.load(open(f,encoding='utf-8'))
            if J.get('reload') or J.get('scene',cur[0])!=cur[0]: out.append('load: '+load(J.get('scene',cur[0])))
            s0=pg.evaluate('window.SONG0')
            for P in J.get('plan',[]):
                pg.evaluate('window.HOLDWARN={};window.T6=null;window.NODRAW=1;window.LIMBWHO=null;window.LIMBALL=null;'+P.get('js',''))
                t=P['t0'];n=0;bad=0;worst=0;lines=[]
                if P.get('props'):
                    pg.evaluate('window.GAP=1;window.NODRAW=null')
                    while t<=P['t1']+1e-6:
                        d=pg.evaluate(f'(async()=>{{window.TRIAL=null;await renderFrame({t});return window.TRIAL;}})()');n+=1
                        if d:
                            F=d.get('frame') or 0;F=F if isinstance(F,(int,float)) else 0;PP=d.get('pen') or [];PP=PP if (PP and isinstance(PP[0],list) and PP[0] and isinstance(PP[0][0],list)) else [PP];pen=[(i,'LR'[j],x[0],x[1]) for i,q in enumerate(PP) for j,x in enumerate(q) if x and x[0]>2]
                            E=[x for e in (d.get('err') or []) for x in (e if isinstance(e,list) else [e]) if isinstance(x,(int,float)) and x>1.5]
                            if F>P.get('th',.3) or pen or E: bad+=1;lines.append(f"{round(s0+t,2)} frame {F} {d.get('hit') if F>P.get('th',.3) else ''} pen {pen or ''} err {E or ''}")
                            worst=max(worst,F)
                        t+=P.get('step',1/12)
                    pg.evaluate('window.GAP=null')
                while t<=P['t1']+1e-6 and not P.get('props'):
                    d=pg.evaluate(f"(async()=>{{await renderFrame({t});return window.limbScan2({P.get('th',.8)},{P.get('near',1.1)});}})()");n+=1
                    if d: bad+=1;worst=max(worst,d[0]['depth']);lines.append(f"{round(s0+t,3)} "+json.dumps(d,ensure_ascii=False))
                    t+=P.get('step',1/12)
                hw=pg.evaluate('JSON.stringify(window.HOLDWARN||{})')
                out.append(f"== {P.get('label','')}: frames {n} bad {bad} worst {worst} HOLDWARN {hw}");out+=lines
                open(f[:-5]+'.part','w',encoding='utf-8').write('\n'.join(out))
            for S in J.get('shots',[]):
                pg.evaluate('window.NODRAW=null;window.LIMBALL=null;window.T6=null;window.CAMSET=null;'+S.get('js',''))
                ims=[]
                for st in S['t']:
                    pg.evaluate(f'(async()=>{{await renderFrame({st-s0});}})()');pg.evaluate(f'(async()=>{{await renderFrame({st-s0});}})()');pg.wait_for_timeout(150)
                    im=Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
                    if S.get('crop'): im=im.crop(tuple(S['crop']))
                    ims.append(im)
                if S.get('each'):
                    for st,im in zip(S['t'],ims): im.save(S['out'].replace('{t}',str(st)),quality=90)
                else:
                    w,h=ims[0].size;c=min(S.get('cols',2),len(ims));r=-(-len(ims)//c);sh=Image.new('RGB',(w*c,h*r))
                    for i,im in enumerate(ims): sh.paste(im,(i%c*w,i//c*h))
                    sh.save(S['out'],quality=88)
                out.append('shot '+S['out'])
            if J.get('tune'):
                import random
                TU=J['tune'];code=TU['code'];R=TU['ranges'];HOLD=TU.get('hold',[]);best=dict(TU['start']);th=TU.get('th',.4)
                def ev(Pp):
                    pg.evaluate('window.HOLDWARN={};window.NODRAW=1;window.LIMBALL=null;window.LIMBWHO='+json.dumps([code])+';'+TU.get('js','')+';window.T6={...(window.T6||{}),hugp:{...((window.T6||{}).hugp||{}),'+code+':'+json.dumps(Pp)+'}}')
                    m=[]
                    for st in TU['t']:
                        d=pg.evaluate(f"(async()=>{{await renderFrame({st-s0});return window.limbScan2({th},-1);}})()")
                        v=0
                        for x in d:
                            if not x['who'].startswith(code+' '): continue
                            if x['k']=='arm' and any(a<=st<=b for a,b in HOLD): v=max(v,max(0,x['depth']-TU.get('armok',1.6)))
                            else: v=max(v,x['depth'])
                        m.append(v)
                    return max(m)+.25*sum(m),m
                t0=time.time();bs,bm=ev(best);out.append(f'start {round(bs,2)} {bm} {round(time.time()-t0,1)}s')
                for it in range(TU.get('iters',40)):
                    if bs==0: break
                    c=dict(best)
                    if random.random()<.12:
                        for k,(lo,hi) in R.items(): c[k]=round(random.uniform(lo,hi),3)
                    else:
                        for k in random.sample(list(R),random.choice([1,2,2,3])):
                            lo,hi=R[k];c[k]=round(min(hi,max(lo,c.get(k,(lo+hi)/2)+random.gauss(0,.18*(hi-lo)))),3)
                    sc,m=ev(c)
                    if sc<bs: bs,bm,best=sc,m,c;out.append(f'{it} best {round(bs,2)} {m} {json.dumps(best)}');open(f[:-5]+'.part','w',encoding='utf-8').write(chr(10).join(out))
                out.append('FINAL '+json.dumps(best)+' '+str(round(bs,2))+' '+str(bm))
            if J.get('eval'): out.append(json.dumps(pg.evaluate(J['eval']),ensure_ascii=False))
        except Exception as e: out.append('ERR '+repr(e)[:800])
        open(f[:-5]+'.txt','w',encoding='utf-8').write('\n'.join(out)+'\nDONE\n')
    br.close()
os._exit(0)
