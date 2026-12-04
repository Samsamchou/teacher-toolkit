"""build2d.py — 2D 朗讀版播放器 player2d.html 的素材、混音、時間表和單一離線 HTML（規格卡 rdq/RDQ-spec-christmas-2d-readtwice-20261203.md）
  python -X utf8 -I build2d.py act1           → renders/2d/act1/{assets/, timeline.json, act1.wav, player-act1.html}
  python -X utf8 -I build2d.py act1 --mp4 --tag v2 → 另外從播放器逐格錄 MP4（render.py player2d.html?act=act1&render=1）＋混音 → act1-pilot-v2-{1080p,720p}.mp4
  錄完跑逐格比對（試片每 0.5 秒抽一格，和原片段最像的要是應該的那一格；12/03 踩過整段停在第一格，§26.6）
步驟：①動作片段（read2d.html?clip=1 渲好的 MP4）→ VP9 WebM（crf 40：和原片幾乎看不出差別、約 3 Mbps；-g 12，播放器逐格對準比較快）；靜態頁 PNG → JPEG
      ②配音、配樂循環、叮、翻頁紙聲 → Opus（Playwright 的 Chromium 不能播 H.264／AAC，WebM＋Opus 兩邊都能播）
      ③整幕照「自動模式、標準速度 1.5」排時間、混音：配樂說話時比人聲低 18 dB、第二次播放＝人聲的 1/4（每頁每秒 RMS 校正），
        整幕同一個增益＋alimiter → −16 LUFS（不用 loudnorm，共用規則 §13.1）
      ④timeline.json：播放器用同一組音量（kv／ks／dg／pg／G），所以教室播放和 MP4 聽起來一樣
      ⑤單一離線 HTML：read2d-ov.js、pages2d.js 包成區塊、字型和全部素材 base64（file:// 不能載 ES module）
時間表必須和 player2d.html 一樣：line 頁＝pageSeg(dur, 1.5, 0.5)；片頭、片尾頁＝len＋hold；換幕（manifest 的 scene 改變）翻頁 1.5 秒。
"""
import argparse, base64, json, math, pathlib, re, subprocess, sys, time
import numpy as np, soundfile as sf
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from mix import musicbox, sfx, lufs, db, SR, ROOT

CLIPS = pathlib.Path('C:/tmp/xmas-2d/clips')          # read2d.html?clip=1 渲出來的片段 / rendered action clips
TMP = pathlib.Path('C:/tmp/xmas-2d/build'); TMP.mkdir(parents=True, exist_ok=True)
LEAD, GAP, YT, SLOW, TURN, FPS = 0.5, 0.4, 0.8, 1.5, 1.5, 24
UNDER_VOICE_DB, SILENT_RATIO, DING_DB, PAPER_DB, TC = -18, 0.25, -8, -4, 0.15

# 每一幕的頁：kind＝title（片頭）／line（一句）／end（紙張頁）；clip＝片段名、img＝靜態頁；mute＝有 <id>_mute 片段（第二次播放嘴不動）
ACTS = {
    'act1': [
        dict(id='T01', kind='title', clip='T01', act=1, hold=1.0),
        dict(id='L01', kind='line', clip='L01'),
        dict(id='L02', kind='line', clip='L02'),
        # KIE 頁（kieclip2d.py 合成的片段）＋程式疊的禮物、襪子、星星、拐杖糖（風到 → 抖 → 一個接一個飛走；KIE 提示詞不寫物品，§12.9）
        dict(id='L03', kind='line', clip='L03', sprites=dict(order=['gift', 'sock', 'star', 'cane'])),
        dict(id='END', kind='end', act='end', hold=3.5, lines=[['To be continued...', 120, '#ffd23f'], ['Ken and Shuiling Save Christmas', 60, '#ffffff']]),
    ],
}

# 12/04 全片：片頭＋第 1–24 句＋片尾（老師要 12/5 前完成；原 KIE 九句先用程式動畫，L03、L09 用已合格的 KIE 片段）
# 說話頁 L06（Ken）、L11（水鈴）、L23（聖誕老人）第二次播放用閉嘴版片段；E01 不放
def _full():
    P = [dict(id='T01', kind='title', clip='T01', act=1, hold=1.0)]
    for k in range(1, 25):
        pid = f'L{k:02d}'; d = dict(id=pid, kind='line', clip=pid)
        if pid == 'L03': d['sprites'] = dict(order=['gift', 'sock', 'star', 'cane'])
        if pid in ('L06', 'L11', 'L23'): d['mute'] = True
        P.append(d)
    P.append(dict(id='END', kind='end', act='end', hold=4.0, lines=[['The End', 130, '#ffd23f'], ['Merry Christmas!', 84, '#ffffff'], ['Ken and Shuiling Save Christmas', 50, '#ffffff']]))
    return P
ACTS['full'] = _full()

def run(*a): subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', *map(str, a)], check=True)
def rms(x): return float(np.sqrt(np.mean(np.asarray(x, float) ** 2)) + 1e-12)
def frames(mp4):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', str(mp4)], capture_output=True, text=True, check=True)
    return int(r.stdout.strip().split(',')[0])
def seg(dur):
    p1 = LEAD; yt = p1 + dur + GAP; p2 = yt + YT; return dict(p1=p1, yt=yt, p2=p2, end=p2 + dur * SLOW)
def newer(out, src): return out.exists() and out.stat().st_mtime >= src.stat().st_mtime

def build(act, mp4=False, tag='v1'):
    out = ROOT / 'renders' / '2d' / act; A = out / 'assets'; A.mkdir(parents=True, exist_ok=True)
    man = {m['id']: m for m in json.load(open(ROOT / 'audio' / 'lines' / 'manifest.json', encoding='utf-8'))}
    pages = []
    # ---- ① 畫面素材 / picture assets ----
    for spec in ACTS[act]:
        p = dict(spec); pid = p['id']
        if p['kind'] == 'line':
            M = man[pid]; p.update(act=M['scene'], who=M['who'], text=M['text'], target=M['target'], dur=M['dur'], words=M['words'])
        if p.get('clip'):
            for suf in ([''] + (['_mute'] if p.get('mute') else [])):
                src = CLIPS / f"{p['clip']}{suf}.mp4"; dst = A / f"{p['clip']}{suf}.webm"
                if not newer(dst, src):
                    t = time.time(); run('-i', src, '-c:v', 'libvpx-vp9', '-crf', 40, '-b:v', 0, '-row-mt', 1, '-g', 12, '-deadline', 'good', '-cpu-used', 3, '-pix_fmt', 'yuv420p', '-an', dst)
                    print(f'  {dst.name}: {dst.stat().st_size / 1e6:.2f} MB（{time.time() - t:.0f} 秒）')
            p['len'] = frames(CLIPS / f"{p['clip']}.mp4") / FPS; p['clip'] = f"{p['clip']}.webm"
            if p.get('mute'): p['clipMute'] = p['clip'].replace('.webm', '_mute.webm')
        av = CLIPS / f'{pid}_av.png'   # 12/04 說話者頭像（avatars2d.py 從 read2d.html 頁面模式存出來；沒有就用書本圖示）/ speaker avatar
        if p['kind'] == 'line' and av.exists():
            dst = A / av.name
            if not newer(dst, av): dst.write_bytes(av.read_bytes())
            p['avatar'] = dst.name
        if p.get('img'):
            src = CLIPS / f"{p['img']}.png"; dst = A / f"{p['img']}.jpg"
            if not newer(dst, src): run('-i', src, '-q:v', 2, dst)
            p['img'] = dst.name; p['len'] = 0.0
        if p.get('sprites'):   # 程式疊的物件：sprites2d.py 的透明圖＋位置、kieclip2d.py 量的風到秒數 / code-drawn props
            D = ROOT / 'h3' / '2d' / pid; cj = json.load(open(D / 'clip.json', encoding='utf-8')); wind = cj['wind']; order = p['sprites']['order']; lst = []
            Z = cj.get('zoom') or dict(s=1.0, cx=960, cy=540)   # KIE 比首幀放大的比例：物件位置跟著放大 / follow the KIE zoom
            for s in json.load(open(D / 'sprites.json', encoding='utf-8')):   # 已照前後排好（後面的先畫）/ back to front
                i = order.index(s['name']); src = D / 'sprites' / f"{s['name']}.png"; dst = A / s['src']
                if not newer(dst, src): dst.write_bytes(src.read_bytes())
                # 量到的「風到」是樹頂剛開始晃（12/03 第 3 句 720p：0.83 秒量到，樹彎下來約 1.25 秒）→ 0.15 秒後開始抖、0.4 秒後第一個起飛，
                # 之後每 0.28 秒一個；1.25 秒飛出右上角；順時針轉約一圈；變小到 0.85（0.12 秒起飛時禮物比樹彎早約 0.3 秒，試片 v2 改）
                zx, zy = round(Z['cx'] + (s['x'] - Z['cx']) * Z['s'], 1), round(Z['cy'] + (s['y'] - Z['cy']) * Z['s'], 1)
                lst.append(dict(src=s['src'], x=zx, y=zy, w=round(s['w'] * Z['s'], 1), h=round(s['h'] * Z['s'], 1), tr=round(wind + 0.15, 3), t0=round(wind + 0.4 + 0.28 * i, 3), dur=1.25,
                                dx=round(2180 - zx, 1), dy=-(220 + 90 * i), lift=120, rot=round(5.6 + 0.6 * i, 2), s1=0.85))
            p['sprites'] = lst
            print(f"  {pid} 物件：風到 {wind} 秒；" + '、'.join(f"{x['src']} {x['t0']}–{x['t0'] + x['dur']:.2f}" for x in lst))
        p.setdefault('len', 0.0); p.setdefault('hold', 0.0); p.pop('mute', None)
        pages.append(p)

    # ---- ② 聲音素材 / audio assets ----
    def opus(arr, name, kbps):
        w = TMP / f'{act}_{name}.wav'; sf.write(w, arr, SR, subtype='FLOAT'); run('-i', w, '-c:a', 'libopus', '-b:a', f'{kbps}k', '-ac', 1, A / f'{name}.ogg'); w.unlink()
    loop = musicbox(124)[40 * SR:120 * SR]       # 音樂盒一輪 40 秒；取中間兩輪＝可以無縫循環 / two full 40-s periods loop seamlessly
    loop = loop * (0.9 / np.abs(loop).max()); mr = rms(loop); opus(loop, 'music', 96)
    ding = sfx('ding'); ding = ding * (0.9 / np.abs(ding).max()); drms = rms(ding[:int(0.3 * SR)]); opus(ding, 'ding', 96)
    paper = sfx('paper'); paper = paper * (0.9 / np.abs(paper).max()); prms = rms(paper); opus(paper, 'paper', 96)
    voices = {}
    for p in pages:
        if p['kind'] != 'line': continue
        v, sr = sf.read(ROOT / 'audio' / 'lines' / f"{p['id']}.wav"); assert sr == SR
        voices[p['id']] = v.mean(1) if v.ndim > 1 else v
        dst = A / f"{p['id']}.ogg"
        if not newer(dst, ROOT / 'audio' / 'lines' / f"{p['id']}.wav"): run('-i', ROOT / 'audio' / 'lines' / f"{p['id']}.wav", '-c:a', 'libopus', '-b:a', '64k', '-ac', 1, dst)
        p['voice'] = dst.name
        sec = [voices[p['id']][k:k + SR] for k in range(0, len(voices[p['id']]), SR)]
        p['vr'] = float(np.median([rms(x) for x in sec if len(x) and rms(x) > 0.01]))

    # ---- ③ 時間表（和播放器一樣）/ timetable, same as the player ----
    items = []
    for i, p in enumerate(pages):
        if i > 0 and p['act'] != pages[i - 1]['act']: items.append(dict(type='turn', frm=i - 1, to=i))
        items.append(dict(type='page', i=i))
    t = 0.0
    for it in items:
        it['start'] = t
        if it['type'] == 'turn': L = TURN
        else:
            p = pages[it['i']]; L = seg(p['dur'])['end'] if p['kind'] == 'line' else p['len'] + p['hold']
            p['start'] = t
        it['len'] = L; t += L
    DUR = t; n = int(round(DUR * SR)); N = round(DUR * FPS)
    lines = [p for p in pages if p['kind'] == 'line']
    for p in lines: p['kv'] = p['vr'] * db(UNDER_VOICE_DB); p['ks'] = p['vr'] * SILENT_RATIO; p['dg'] = p['vr'] * db(DING_DB) / drms
    dg0 = float(np.median([p['dg'] for p in lines])); pg = dg0 * drms / prms * db(PAPER_DB)

    voice = np.zeros(n); fx = np.zeros(n)
    def put(buf, arr, t0, g=1.0):
        i = int(round(t0 * SR)); buf[i:i + len(arr)] += g * arr[:max(0, n - i)]
    for p in lines:
        S = seg(p['dur']); put(voice, voices[p['id']], p['start'] + S['p1']); put(fx, ding, p['start'] + S['yt'], p['dg'])
    for it in items:
        if it['type'] == 'turn': put(fx, ding, it['start'], dg0); put(fx, paper, it['start'] + 0.05, pg)
    music_raw = np.tile(loop, n // len(loop) + 1)[:n] / mr      # RMS＝1 的配樂 / music at unit RMS

    def music_gain(ks0):   # 播放器 musicTarget()＋setTargetAtTime(…, 0.15) 的同一條曲線 / the player's music curve
        dt = 0.001; tc = np.arange(0, DUR, dt); tgt = np.zeros(len(tc))
        for it in items:
            a, b = int(round(it['start'] / dt)), int(round((it['start'] + it['len']) / dt)); tau = tc[a:b] - it['start']
            if it['type'] == 'turn': tgt[a:b] = pages[it['to']].get('ks', ks0); continue
            p = pages[it['i']]
            if p['kind'] == 'line': S = seg(p['dur']); tgt[a:b] = np.where(tau < S['p2'] - 0.4, p['kv'], p['ks'])
            elif p['kind'] == 'title': tgt[a:b] = ks0 * np.minimum(1, tau / 1.0)
            else: tgt[a:b] = ks0 * np.clip((it['len'] - tau) / 1.5, 0, 1)
        y = np.zeros(len(tc)); c = 1 - math.exp(-dt / TC); v = 0.0
        for i in range(len(tc)): v += (tgt[i] - v) * c; y[i] = v
        return np.interp(np.arange(n) / SR, tc, y)

    for _ in range(4):   # 每頁每秒 RMS 校正到 −18 dB 和 1/4 / per-page correction to the targets
        ks0 = float(np.median([p['ks'] for p in lines])); music = music_raw * music_gain(ks0)
        for p in lines:
            S = seg(p['dur']); a = p['start'] + S['p1']; wins = []
            while a + 1 <= p['start'] + S['yt'] - GAP:
                i, j = int(a * SR), int((a + 1) * SR)
                if rms(voice[i:j]) > 0.01: wins.append(20 * math.log10(rms(music[i:j]) / rms(voice[i:j])))
                a += 1
            p['under'] = float(np.mean(wins)); p['ratio'] = rms(music[int((p['start'] + S['p2'] + 0.3) * SR):int((p['start'] + S['end'] - 0.2) * SR)]) / p['vr']
            p['kv'] *= db(UNDER_VOICE_DB - p['under']); p['ks'] *= SILENT_RATIO / p['ratio']
    ks0 = float(np.median([p['ks'] for p in lines])); music = music_raw * music_gain(ks0)
    mix = voice + music + fx
    raw = TMP / f'{act}_raw.wav'; sf.write(raw, mix, SR, subtype='FLOAT')
    gdb = -16 - lufs(raw); final = out / f'{act}.wav'
    for _ in range(3):   # 量寫出來的檔案，差超過 0.3 dB 就補（§13.2a）/ measure the written file and correct
        run('-i', raw, '-af', f'volume={gdb:.2f}dB,aresample=192000,alimiter=limit=0.80:attack=1:release=60:level=false,aresample={SR}', '-ar', SR, final)   # 12/04 四倍取樣再壓：原本 limit 0.94 在換幕的叮＋翻頁聲 true peak 到 +1.0 dBTP；12/04 v1.1 limit 0.84 的 wav 是 −1.1，壓成 AAC 192k 後升到 −0.7 → 改 0.80（AAC 後 −1.4、−16.7 LUFS） → 現在 −1.1 / oversampled limiter keeps true peak under −1 dBTP
        err = -16 - lufs(final)
        if abs(err) <= 0.3: break
        gdb += err
    raw.unlink()
    print(f'{act}: {DUR:.2f} 秒、{N} 格；增益 {gdb:+.1f} dB → {lufs(final):.1f} LUFS')
    for p in lines:
        S = seg(p['dur'])
        print(f"  {p['id']}（{p['start']:.2f}–{p['start'] + S['end']:.2f}）說話時配樂比人聲 {p['under']:.1f} dB；第二次播放配樂＝人聲 {p['ratio']:.2f} 倍")

    # ---- ④ timeline.json ----
    keep = ('id', 'act', 'kind', 'clip', 'clipMute', 'img', 'len', 'hold', 'dur', 'who', 'text', 'target', 'words', 'voice', 'kv', 'ks', 'dg', 'lines', 'sprites', 'avatar')
    TL = dict(act=act, fps=FPS, speed=SLOW, lead=LEAD, turn=TURN, dur=DUR, frames=N, G=db(gdb), G_db=gdb, ks0=ks0, dg0=dg0, pg=pg,
              music=dict(src='music.ogg', rms=mr), sfx=dict(ding='ding.ogg', paper='paper.ogg'),
              pages=[{k: p[k] for k in keep if k in p} for p in pages])
    (out / 'timeline.json').write_text(json.dumps(TL, ensure_ascii=False, indent=1), encoding='utf-8')

    # ---- ⑤ 單一離線 HTML / single offline HTML ----
    html = (HERE / 'player2d.html').read_text(encoding='utf-8')
    def inline(m):
        names = [x.strip() for x in m.group(1).split(',') if x.strip()]; code = (HERE / m.group(2)).read_text(encoding='utf-8')
        code = re.sub(r'^export\s+', '', code, flags=re.M); assert not re.search(r'^import\s', code, flags=re.M) and '</script' not in code, m.group(2)
        return f"const {{ {', '.join(names)} }} = (() => {{\n{code}\nreturn {{ {', '.join(names)} }};\n}})();   /* {m.group(2)} */"
    html, k = re.subn(r"import \{([^}]*)\} from '\./([\w.-]+\.js)';", inline, html); assert k == 2, k
    font = base64.b64encode((ROOT / 'fonts' / 'ComicRelief-Bold.ttf').read_bytes()).decode()
    assert html.count('url(../fonts/ComicRelief-Bold.ttf)') == 1; html = html.replace('url(../fonts/ComicRelief-Bold.ttf)', f'url(data:font/ttf;base64,{font})')
    files = {f.name: base64.b64encode(f.read_bytes()).decode() for f in sorted(A.iterdir())}
    bundle = '<script>window.BUNDLE=' + json.dumps(dict(timeline=TL, files=files), ensure_ascii=False) + ';</script>\n'
    assert html.count('<script type="module">') == 1; html = html.replace('<script type="module">', bundle + '<script type="module">')
    off = out / f'player-{act}.html'; off.write_text(html, encoding='utf-8', newline='')
    print(f'  素材 {sum(f.stat().st_size for f in A.iterdir()) / 1e6:.1f} MB → {off.name} {off.stat().st_size / 1e6:.1f} MB')

    # ---- MP4：播放器逐格錄影＋同一份混音 / record the player frame by frame and add the same mix ----
    if mp4:
        silent = TMP / f'{act}-silent.mp4'
        subprocess.run([sys.executable, '-X', 'utf8', '-I', str(HERE / 'render.py'), 'player2d.html', '--query', f'act={act}&render=1', '--fps', str(FPS), '--out', str(silent)], check=True, cwd=HERE)
        assert frames(silent) == N, (frames(silent), N)
        stem = f'christmas-2d-readtwice-{tag}' if act == 'full' else f'{act}-pilot-{tag}'   # 全片不叫 pilot / the full film is not a pilot
        v1080 = out / f'{stem}-1080p.mp4'; v720 = out / f'{stem}-720p.mp4'   # 版本號由 --tag 指定，不覆蓋交過的版本 / versioned, never overwrite a delivered take
        assert not v1080.exists(), f'{v1080.name} 已存在，換 --tag'
        run('-i', silent, '-i', final, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k', '-t', f'{N / FPS:.4f}', '-movflags', '+faststart', v1080)
        run('-i', v1080, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-crf', 20, '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', v720)
        for v in (v1080, v720): print(f'  {v.name}: {v.stat().st_size / 1e6:.1f} MB、{lufs(v):.1f} LUFS')

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('act'); ap.add_argument('--mp4', action='store_true'); ap.add_argument('--tag', default='v1'); a = ap.parse_args()
    build(a.act, a.mp4, a.tag)
