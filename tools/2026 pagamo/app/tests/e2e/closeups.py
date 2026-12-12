# -*- coding: utf-8 -*-
"""景點、角色、全圖近照（只用地圖引擎＋假資料，不需要模擬器）。

  python tests/e2e/closeups.py --shots 資料夾

會自己開、自己關 vite（連接埠 5179）。看圖檢查：有沒有浮空、埋進地裡、互相穿過。
"""
import argparse, json, os, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parents[2]
URL = "http://localhost:5179/map-dev.html?bare&quality=high"
LOOK = """async([q,r,d,yaw,tilt])=>{const k=map.debug.controls;map.focus(q,r,{instant:true,distance:d});Object.assign(k.goal,{yaw,tilt});Object.assign(k.cur,k.goal);
  map.zoomIn();Object.assign(k.goal,{d});await new Promise(r=>setTimeout(r,900))}"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default=os.path.join(tempfile.gettempdir(), "ershui-land-shots"))
    ap.add_argument("--only", default="")
    o = ap.parse_args()
    out = Path(o.shots)
    out.mkdir(parents=True, exist_ok=True)
    v = subprocess.Popen(["node", "node_modules/vite/bin/vite.js", "--port", "5179", "--strictPort"], cwd=ROOT / "site", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    errs = []
    try:
        for _ in range(100):
            try:
                urllib.request.urlopen("http://localhost:5179/map-dev.html").close()
                break
            except OSError:
                time.sleep(.2)
        with sync_playwright() as pw:
            b = pw.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
            for W, H in ((1366, 768), (1920, 1080)):
                p = b.new_page(viewport={"width": W, "height": H})
                p.on("console", lambda m: errs.append(m.text[:200]) if m.type in ("error", "warning") else None)
                p.on("pageerror", lambda e: errs.append(str(e)))
                t = time.time()
                p.goto(URL)
                p.wait_for_function("window.MAP_READY", timeout=60000)
                print(f"{W}x{H} 地圖載入 {time.time() - t:.1f} 秒")
                snap = lambda n: p.screenshot(path=str(out / f"{W}-map-{n}.png")) if o.only in n else None
                lms = p.evaluate("LANDMARKS.map(l=>({id:l.id,q:l.q,r:l.r}))")
                for l in lms:
                    p.evaluate(LOOK, [l["q"], l["r"], 9, 0, -.12])
                    snap(f"{l['id']}-front")
                    if W == 1366:
                        p.evaluate(LOOK, [l["q"], l["r"], 9, .85, -.24])
                        snap(f"{l['id']}-low-right")
                        p.evaluate(LOOK, [l["q"], l["r"], 9, -.85, -.24])
                        snap(f"{l['id']}-low-left")
                h = p.evaluate("({...SPAWNS[2]})")
                for a in ("ken", "zunbo", "shuiling"):
                    p.evaluate("async([a,q,r])=>{await map.setAvatar(a);map.moveAvatarTo(q,r,{instant:true})}", [a, h["q"], h["r"]])
                    p.evaluate(LOOK, [h["q"], h["r"], 8, 0, -.2])
                    snap(f"avatar-{a}")
                p.evaluate("map.resetView()")
                p.wait_for_timeout(3000)
                snap("overview")
                print(json.dumps(p.evaluate("map.getStats()"), ensure_ascii=False))
                p.close()
            b.close()
    finally:
        v.terminate()
        v.wait()
    print("主控台：", errs or "（沒有錯誤）")
    sys.exit(1 if errs else 0)


main()
