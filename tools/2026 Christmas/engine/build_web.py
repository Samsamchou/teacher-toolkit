"""build_web.py — 聖誕方塊繪本 2D 朗讀版「學生 iPad 版」網頁（規格卡 rdq/RDQ-spec-christmas-read-aloud-web-20261204.md）
Student iPad web version of the 2D read-aloud player, published to the talktofriends site.

  python -X utf8 -I build_web.py              → 轉素材、產生 index.html，複製到網站 public/festivals/christmas-story-read-aloud/
  python -X utf8 -I build_web.py --no-site    → 只輸出到 C 槽暫存（%TEMP%/xmas-web/out/）
  python -X utf8 -I build_web.py --site <網站根目錄>（預設 tools/monster-in-my-mind-site）

來源 / sources：renders/2d/full/（v1.1 定案素材 assets/＋timeline.json）、engine/player2d-web.html、read2d-ov.js、pages2d.js、fonts/
  影片 webm（VP9 1080p）→ MP4（H.264 720p；關鍵格在 0、0.5 秒和每 2 秒，第二次播放跳回 0.5 秒不必等）
  聲音 ogg（Opus）→ m4a（AAC）；先用 soundfile 解碼再交給 ffmpeg（ffmpeg 9.0.1 解某些 ogg 會截斷：12/04 L01 只剩 1 秒）
  圖片 png 照搬；timeline.json 換成新檔名後直接寫進 index.html（window.TIMELINE）
部署：只部署 hosting，步驟見 HANDOFF.md「學生 iPad 版」一段（C 槽暫存 build、先比對線上版本）。
"""
import argparse, hashlib, io, json, pathlib, re, shutil, subprocess
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent
SRC = ROOT / 'renders' / '2d' / 'full'
TMP = pathlib.Path.home() / 'AppData' / 'Local' / 'Temp' / 'xmas-web'
SLUG = 'christmas-story-read-aloud'
SITE = ROOT.parent / 'monster-in-my-mind-site'

def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', *map(str, a)], check=True)
def newer(out, src): return out.exists() and out.stat().st_mtime >= src.stat().st_mtime
def frames(f): return int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', str(f)], capture_output=True, text=True, check=True).stdout.strip())
def secs_m4a(f):   # ffmpeg 解 AAC 沒問題（有問題的是 ogg）/ AAC decodes fine in ffmpeg
    a, sr = sf.read(io.BytesIO(subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', str(f), '-f', 'wav', '-'], capture_output=True, check=True).stdout)); return len(a) / sr

def convert(A):
    A.mkdir(parents=True, exist_ok=True); names = {}
    for f in sorted((SRC / 'assets').iterdir()):
        if f.suffix == '.webm':
            o = A / (f.stem + '.mp4')
            if not newer(o, f):
                ff('-i', f, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-pix_fmt', 'yuv420p',
                   '-crf', 23, '-preset', 'slow', '-g', 48, '-keyint_min', 48, '-sc_threshold', 0, '-force_key_frames', '0,0.5', '-an', '-movflags', '+faststart', o)
                n0, n1 = frames(f), frames(o); assert n0 == n1, (f.name, n0, n1)
        elif f.suffix == '.ogg':
            o = A / (f.stem + '.m4a')
            if not newer(o, f):
                a, sr = sf.read(f, dtype='float32'); w = TMP / 'wav' / (f.stem + '.wav'); w.parent.mkdir(parents=True, exist_ok=True); sf.write(w, a, sr, subtype='FLOAT')
                ff('-i', w, '-c:a', 'aac', '-b:a', '96k' if f.stem in ('ding', 'paper') else '64k', '-ac', 1, '-ar', 48000, o)
                d = secs_m4a(o) - len(a) / sr; assert abs(d) < 0.03, (f.name, d)   # 長度要對（防截斷）/ length must match
        elif f.suffix == '.png':
            o = A / f.name
            if not newer(o, f): shutil.copy2(f, o)
        else: raise SystemExit(f'不認得的素材 {f.name}')
        names[f.name] = o.name
    for o in A.iterdir():   # 刪掉來源已經沒有的舊檔 / drop outputs whose source is gone
        if o.name not in names.values(): o.unlink()
    return names

def timeline(names, A):
    TL = json.load(open(SRC / 'timeline.json', encoding='utf-8'))
    ren = lambda n: names[n]
    mi = sf.info(SRC / 'assets' / TL['music']['src'])
    TL['music']['len'] = mi.frames / mi.samplerate   # 循環長度（AAC 尾端補的靜音不算）/ loop length without AAC padding
    TL['music']['src'] = ren(TL['music']['src']); TL['sfx'] = {k: ren(v) for k, v in TL['sfx'].items()}
    used = {TL['music']['src'], *TL['sfx'].values()}
    for p in TL['pages']:
        for k in ('clip', 'clipMute', 'voice', 'avatar'):
            if p.get(k): p[k] = ren(p[k]); used.add(p[k])
        for s in p.get('sprites', []): s['src'] = ren(s['src']); used.add(s['src'])
    missing = [n for n in used if not (A / n).exists()]; assert not missing, missing
    extra = sorted(set(names.values()) - used); assert not extra, f'沒用到的素材 {extra}'
    h = hashlib.sha1()
    for n in sorted(used): h.update(n.encode()); h.update((A / n).read_bytes())
    TL['ver'] = h.hexdigest()[:10]   # 素材網址加 ?v=，換素材時快取不會拿到舊檔 / cache-busting query
    return TL

def page(TL):
    html = (HERE / 'player2d-web.html').read_text(encoding='utf-8')
    def inline(m):
        names = [x.strip() for x in m.group(1).split(',') if x.strip()]; code = (HERE / m.group(2)).read_text(encoding='utf-8')
        code = re.sub(r'^export\s+', '', code, flags=re.M); assert not re.search(r'^import\s', code, flags=re.M) and '</script' not in code, m.group(2)
        return f"const {{ {', '.join(names)} }} = (() => {{\n{code}\nreturn {{ {', '.join(names)} }};\n}})();   /* {m.group(2)} */"
    html, k = re.subn(r"import \{([^}]*)\} from '\./([\w.-]+\.js)';", inline, html); assert k == 2, k
    assert html.count('url(../fonts/ComicRelief-Bold.ttf)') == 1; html = html.replace('url(../fonts/ComicRelief-Bold.ttf)', f'url(ComicRelief-Bold.ttf?v={TL["ver"]})')
    assert html.count('<meta charset="utf-8">') == 1; html = html.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n<base href="/festivals/{SLUG}/">')   # 網址少了結尾斜線也不壞 / works without the trailing slash
    js = json.dumps(TL, ensure_ascii=False, separators=(',', ':')); assert '</script' not in js
    assert html.count('<script type="module">') == 1; html = html.replace('<script type="module">', f'<script>window.TIMELINE={js};</script>\n<script type="module">')
    return html

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--site', default=str(SITE)); ap.add_argument('--no-site', action='store_true'); a = ap.parse_args()
    A = TMP / 'assets'; names = convert(A); TL = timeline(names, A)
    out = TMP / 'out' / SLUG; (out / 'assets').mkdir(parents=True, exist_ok=True)
    (out / 'index.html').write_text(page(TL), encoding='utf-8', newline='')
    shutil.copy2(ROOT / 'fonts' / 'ComicRelief-Bold.ttf', out / 'ComicRelief-Bold.ttf')
    for f in A.iterdir():
        o = out / 'assets' / f.name
        if not (o.exists() and o.stat().st_size == f.stat().st_size and o.stat().st_mtime >= f.stat().st_mtime): shutil.copy2(f, o)
    for o in (out / 'assets').iterdir():
        if not (A / o.name).exists(): o.unlink()
    files = [f for f in out.rglob('*') if f.is_file()]; total = sum(f.stat().st_size for f in files)
    p0 = TL['pages'][0]; first = [out / 'index.html', out / 'ComicRelief-Bold.ttf'] + [out / 'assets' / n for n in (p0['clip'], TL['music']['src'], *TL['sfx'].values())]
    print(f'  {len(files)} 個檔案、{total / 1e6:.1f} MB；開始播片頭前要下載 {sum(f.stat().st_size for f in first) / 1e6:.2f} MB → {out}')
    assert total <= 60e6, '超過規格卡的 60 MB'
    if a.no_site: return
    # 複製到網站：直接覆蓋，再刪掉多的舊檔（G 槽同步中刪整個資料夾會失敗，感恩卡 11/17 踩過）/ overwrite, then delete stale files
    dst = pathlib.Path(a.site) / 'public' / 'festivals' / SLUG; assert (pathlib.Path(a.site) / 'firebase.json').exists(), a.site
    n = 0
    for f in files:
        o = dst / f.relative_to(out); o.parent.mkdir(parents=True, exist_ok=True)
        if not (o.exists() and o.stat().st_size == f.stat().st_size and o.read_bytes() == f.read_bytes()): shutil.copy2(f, o); n += 1
    for o in [x for x in dst.rglob('*') if x.is_file()]:
        if not (out / o.relative_to(dst)).exists(): o.unlink(); print('  刪掉舊檔', o.relative_to(dst))
    print(f'  網站：更新 {n} 個檔案 → {dst}')

if __name__ == '__main__':
    main()
