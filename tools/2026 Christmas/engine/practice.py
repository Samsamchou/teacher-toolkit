"""practice.py — 組「全校帶練版」：有圖字卡的 8 句，每句說完（圖字卡特寫結束後）插入一段重播：
大字卡停住＋同一個配音唸一次單字 → 該句重播（「Again! Say it together!」＋目標單字放大跳動）。
Build the whole-school practice version: after each word-card line, a replay = big card + the word, then the line again.
  python -X utf8 practice.py            → renders/practice-v1.mp4（1080p）＋ practice-v1-720p.mp4
  python -X utf8 practice.py --out=practice-body-v3 --no720   → 12/04 v3 的帶練版本體（再用 eggpack.py 接彩蛋）
規格卡 rdq/RDQ-spec-christmas-word-replay-20261202.md。3D 畫面不重算：底片＝各幕字幕版；重播段＝聽力版那一段＋透明疊字。
Seedance 換進各幕之後，改下面 SCENES 的檔名再跑一次就好。
"""
import json, pathlib, subprocess, sys, threading, functools, http.server, socketserver, shutil, re
import numpy as np, soundfile as sf
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import mix as MX
ROOT = pathlib.Path(__file__).resolve().parents[1]; R = ROOT / 'renders'; TMP = pathlib.Path(r'C:\tmp\xmas-practice'); FPS = 24; SR = 48000
# 12/04 v3：換成張開手＋新 Seedance 的定案版各幕（12/02 v1 用的是 s01n-v6、s02n-v6、s03n-v1、s04n-v1、s05n-v1、s06n-v1、s07n-v2、s08n-v1）
SCENES = [('s01n', 's01n-v7'), ('s02n', 's02n-v7'), ('s03n', 's03n-v2'), ('s04n', 's04n-v2'), ('s05n', 's05n-v2'), ('s06n', 's06n-v2'), ('s07n', 's07n-v3'), ('s08n', 's08n-v2')]
OUT = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--out=')), 'practice-v1')   # 12/04 輸出檔名（不覆蓋定案版）/ output name
HOLD, WORD_AT = 2.2, 0.45
man = {m['id']: m for m in json.load(open(ROOT / 'audio/lines/manifest.json', encoding='utf-8'))}
fr = lambda t: round(t * FPS)   # 秒 → 格 / seconds to frames

def plan(scene):
    tl = json.load(open(ROOT / f'timeline/{scene}.json', encoding='utf-8')); cues = tl['cues']
    for k, c in enumerate(cues):
        m = man[c['id']]
        if not m['target']: continue
        end = c['start'] + m['dur']; nxt = cues[k + 1]['start'] if k + 1 < len(cues) else tl['dur']
        card_end = min(end + 1.4, tl.get('cardEnd', {}).get(m['target'], 1e9))   # 和 film.html 的字卡時間一樣 / same window as film.html
        beat_end = max([b['t'] + b['dur'] for b in tl.get('beats', []) if b.get('card') == m['target']] + [0])
        ins = min(max(end + 0.4, card_end, beat_end), tl['dur'] if k + 1 == len(cues) else nxt - 0.3)
        if k + 1 == len(cues) and tl['dur'] - ins < 1.5: ins = tl['dur']   # 幕尾剩一點點就整幕播完再插 / near the end: insert after the scene
        return dict(scene=scene, cue=c['id'], target=m['target'], start=c['start'], end=end, ins=fr(ins) / FPS, r0=fr(max(0, c['start'] - 0.3)) / FPS, r1=fr(min(tl['dur'], end + 0.3)) / FPS, dur=tl['dur'])

def overlays(P):
    """用 film.html?ovonly=1 拍透明疊字 PNG / transparent overlay PNGs from film.html"""
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x): pass
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for x in P:
            d = TMP / x['scene']; shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True)
            pg = b.new_page(viewport={'width': 1920, 'height': 1080}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(f'http://127.0.0.1:{port}/engine/film.html?scene={x["scene"]}&ovonly=1')
            for _ in range(240):
                if errs or pg.evaluate('window.READY===true'): break
                pg.wait_for_timeout(500)
            if errs: raise SystemExit(f'{x["scene"]}: {errs[0]}')
            for kind, n, base, t0 in [('hold', fr(HOLD), 0, 0), ('replay', fr(x['r1']) - fr(x['r0']), x['r0'] - x['start'], HOLD)]:
                for i in range(n):
                    t = base + i / FPS; pg.evaluate(f'practice({json.dumps(kind)}, {t}, {json.dumps(x["cue"])}, {t0 - base})')
                    pg.locator('#ov').screenshot(path=str(d / f'{kind}_{i:04d}.png'), omit_background=True)
            pg.close(); print(x['scene'], 'overlays ok', flush=True)
        b.close()
    srv.shutdown()

def ff(*a): subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', *map(str, a)], check=True)
ENC = ['-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-an']
def piece(src, f0, f1, out):   # 第 f0–f1 格（不含 f1），重新編碼 / frames f0..f1-1, re-encoded
    ff('-i', src, '-vf', f"select='between(n\\,{f0}\\,{f1 - 1})',setpts=N/{FPS}/TB", *ENC, out)

def scene_audio(scene):
    """這一幕最後的混音（和渲染檔同一條）＋配音的響度，用來算插入段的音量 / the scene's final mix, and the gain used by mix.py"""
    mixw, _ = sf.read(ROOT / f'audio/mix/{scene}.wav'); mixw = mixw if mixw.ndim == 1 else mixw.mean(1)
    tl = json.load(open(ROOT / f'timeline/{scene}.json', encoding='utf-8')); n = int(SR * tl['dur']); voice = np.zeros(n)
    for c in tl['cues']:
        a, _ = sf.read(ROOT / f"audio/lines/{c['id']}.wav"); a = a if a.ndim == 1 else a.mean(1); i = int(c['start'] * SR); voice[i:i + len(a)] += a[:n - i]
    vr = np.sqrt(np.mean(voice[np.abs(voice) > 1e-3] ** 2))
    # 整幕的增益＝最後混音 ÷ 原始混音（用配音段落比）/ the scene gain = final mix over the raw voice, measured where the voice is loud
    loud = np.abs(voice[:len(mixw)]) > vr; G = np.sqrt(np.mean(mixw[:len(voice)][loud[:len(mixw)]] ** 2)) / np.sqrt(np.mean(voice[:len(mixw)][loud[:len(mixw)]] ** 2))
    return mixw, vr, G, tl

def hold_audio(x, vr, G, tl):
    """大字卡停住那 2.2 秒：配樂＋叮一聲＋同一個配音唸單字 / music bed, a ding, and the word from the same voice"""
    n = int(round(SR * fr(HOLD) / FPS)); m = MX.musicbox(HOLD + 1.5)[:n]   # 和畫面一樣長（整數格）/ exactly the video length; m = m * (vr / (np.sqrt(np.mean(m ** 2)) + 1e-9)) * MX.db(tl['music']['vol_db'])
    m[:int(0.15 * SR)] *= np.linspace(0, 1, int(0.15 * SR)); m[-int(0.2 * SR):] *= np.linspace(1, 0, int(0.2 * SR))
    ding = MX.sfx('ding'); ding = ding / (np.sqrt(np.mean(ding ** 2)) + 1e-9) * vr * MX.db(-16 + 6)
    a, _ = sf.read(ROOT / f"audio/lines/{x['cue']}.wav"); a = a if a.ndim == 1 else a.mean(1)
    words = man[x['cue']]['words']; tw = x['target'].lower().split(); idx = [i for i in range(len(words)) if [w['w'].lower().strip('.,!?"') for w in words[i:i + len(tw)]] == tw][0]
    w0, w1 = words[idx]['t0'] - 0.04, words[idx + len(tw) - 1]['t1'] + 0.08; wclip = a[int(w0 * SR):int(w1 * SR)].copy(); f = int(0.012 * SR); wclip[:f] *= np.linspace(0, 1, f); wclip[-f:] *= np.linspace(1, 0, f)
    out = m.copy(); out[:min(n, len(ding))] += ding[:n]; i = int(WORD_AT * SR); out[i:i + len(wclip)] += wclip[:n - i]
    return out * G

def fade(a, ms=15):
    f = int(ms / 1000 * SR); a = a.copy(); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f); return a

def main():
    TMP.mkdir(parents=True, exist_ok=True); P = [plan(s) for s, _ in SCENES]
    for x in P: print(f"{x['scene']} {x['target']}: 句子 {x['start']:.2f}–{x['end']:.2f}，重播段 {x['r0']:.2f}–{x['r1']:.2f}，插在 {x['ins']:.2f}（全幕 {x['dur']}）")
    if '--plan' in sys.argv: return
    if '--skip-overlays' not in sys.argv: overlays(P)
    parts, audio = [], []
    for (scene, base), x in zip(SCENES, P):
        sub, lis, d = R / f'{base}.mp4', R / f'{base}-listen.mp4', TMP / scene
        nframes = lambda f: int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', str(f)], capture_output=True, text=True).stdout.strip().strip(','))
        nall, nlis = nframes(sub), nframes(lis)   # 12/04 第 4 幕聽力版比字幕版少 3 格：大字卡底圖取聽力版有的最後一格 / the listening version can be a few frames shorter
        assert fr(x['r1']) <= nlis, (scene, 'replay past the end of the listening version')
        fi = min(fr(x['ins']), nall)
        a_ = d / 'a.mp4'; piece(sub, 0, fi, a_); parts.append(a_)
        # 大字卡：插入點那一格（聽力版，沒有字幕）變暗變模糊，疊上大字卡 / the big card over a dimmed, blurred still
        h_ = d / 'h.mp4'; ff('-i', lis, '-framerate', FPS, '-i', d / 'hold_%04d.png', '-filter_complex', f"[0:v]select='eq(n\\,{max(0, min(fi, nlis) - 1)})',setpts=N/{FPS}/TB,tpad=stop_mode=clone:stop_duration={HOLD + 1},trim=end_frame={fr(HOLD)},boxblur=10:2,eq=brightness=-0.16:saturation=0.8[b];[b][1:v]overlay=0:0:shortest=1", *ENC, h_); parts.append(h_)
        # 重播：聽力版那一段＋新的字幕和 Again! / the replay: the listening-version segment with the new captions
        r_ = d / 'r.mp4'; ff('-i', lis, '-framerate', FPS, '-i', d / 'replay_%04d.png', '-filter_complex', f"[0:v]select='between(n\\,{fr(x['r0'])}\\,{fr(x['r1']) - 1})',setpts=N/{FPS}/TB[b];[b][1:v]overlay=0:0:shortest=1", *ENC, r_); parts.append(r_)
        if fi < nall: b_ = d / 'b.mp4'; piece(sub, fi, nall, b_); parts.append(b_)
        mixw, vr, G, tl = scene_audio(scene); cut = lambda t0, t1: fade(mixw[int(round(t0 * SR)):int(round(t1 * SR))])
        audio += [cut(0, fi / FPS), fade(hold_audio(x, vr, G, tl)), cut(fr(x['r0']) / FPS, fr(x['r1']) / FPS)]
        if fi < nall: audio.append(cut(fi / FPS, nall / FPS))
        print(scene, 'pieces ok', flush=True)
    lst = TMP / 'list.txt'; lst.write_text(''.join(f"file '{p.as_posix()}'\n" for p in parts), encoding='utf-8')
    vid = TMP / 'video.mp4'; ff('-f', 'concat', '-safe', 0, '-i', lst, '-c', 'copy', vid)
    a = np.concatenate(audio); raw = TMP / 'audio_raw.wav'; sf.write(raw, a / max(1, np.abs(a).max() / 0.95), SR)
    # 12/04 v3：四倍取樣再壓（AAC 後 true peak ≤ −1 dBTP；2D 版踩過：limit 0.94 沒有四倍取樣會爆）/ oversampled limiter
    g = -16 - MX.lufs(raw); wav = TMP / 'audio.wav'; ff('-i', raw, '-af', f'volume={g:.2f}dB,aresample=192000,alimiter=limit=0.80:attack=1:release=60:level=false,aresample={SR}', '-ar', SR, wav)
    vd = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(vid)], capture_output=True, text=True).stdout)
    out = R / f'{OUT}.mp4'; ff('-i', vid, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-t', f'{vd:.4f}', out)   # 12/04 不用 -shortest / no -shortest
    if '--no720' not in sys.argv: ff('-i', out, '-vf', 'scale=1280:720', '-c:v', 'libx264', '-crf', '21', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', R / f'{OUT}-720p.mp4')   # 12/04 音軌直接複製，不再二次 AAC / copy audio, no second AAC pass
    print(out, f'video {vd:.2f}s audio {len(a) / SR:.2f}s LUFS {MX.lufs(out):.1f}')

if __name__ == '__main__': main()
