# -*- coding: utf-8 -*-
"""練習題（data/practice.js）：學生在地圖上真的抽題，35 題每題都打開一次，檢查畫面放得下（要先開好 node tests/local/stack.mjs --seed）。

  python tests/e2e/practice.py <截圖資料夾> [1366x768,1920x1080]

同單元的其他題（內建題、小考題）先停用，只留練習題；每次開題前把能量補滿。每題第一次出現時存一張截圖。
"""
import json, re, sys, time, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from run import DB, CLS, GPU, ROOT, doc, patch, uid, _req
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
SITE = "http://localhost:5179/"
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
SIZES = [tuple(map(int, s.split("x"))) for s in (sys.argv[2] if len(sys.argv) > 2 else "1366x768,1920x1080").split(",")]
IDS = sorted(set(re.findall(r'"id": "(h5u4-\d\d)"', (ROOT / "functions" / "data" / "practice.js").read_text(encoding="utf-8"))))
bad, errors = [], []


def only_practice():
    """HWG5 Unit 4 只留練習題"""
    page, n = "", 0
    while True:
        r = _req(f"{DB}/questions?pageSize=300" + (f"&pageToken={page}" if page else ""))
        for d in r.get("documents", []):
            qid = d["name"].rsplit("/", 1)[1]; pub = d["fields"].get("pub", {}).get("mapValue", {}).get("fields", {})
            if pub.get("book", {}).get("stringValue") == "HWG5" and pub.get("unit", {}).get("stringValue") == "U4" and not qid.startswith("h5u4-"):
                patch(f"questions/{qid}", {"status": "off"}); n += 1
        page = r.get("nextPageToken")
        if not page: break
    patch("config/bank", {"v": 99999})
    print(f"停用同單元其他題 {n} 題，練習題 {len(IDS)} 題")


def run(b, sid, size):
    tag = f"{size[0]}"
    c = b.new_context(viewport={"width": size[0], "height": size[1]}, permissions=["microphone"])
    p = c.new_page()
    p.on("console", lambda m: m.type == "error" and errors.append(f"{tag}: {m.text}"))
    p.on("pageerror", lambda e: errors.append(f"{tag}: {e}"))
    p.goto(SITE); p.locator("#sid").fill(sid); p.locator("#pw").fill("eses1234"); p.locator(".login .btn.primary").click()
    p.get_by_role("button", name="幫我找一格").wait_for(timeout=90000); p.wait_for_timeout(1500)
    while p.locator(".modal:not([hidden]) .btn.primary").count():
        p.locator(".modal:not([hidden]) .btn.primary").first.click(); p.wait_for_timeout(400)
    seen, tries = {}, 0
    while len(seen) < len(IDS) and tries < 160:
        tries += 1
        patch(f"classes/{CLS}/players/{uid(sid)}", {"energy": 300, "energyAt": int(time.time() * 1000)})
        if p.locator(".question").count():
            p.keyboard.press("Escape"); p.wait_for_timeout(400)
            while p.locator(".modal:not([hidden]) .btn.primary").count():
                p.locator(".modal:not([hidden]) .btn.primary").first.click(); p.wait_for_timeout(300)
        try: _req(f"{DB}/pending/{uid(sid)}", "DELETE")  # 關掉的題目會留著接續；刪掉才會抽新的一題
        except Exception: pass
        p.get_by_role("button", name="幫我找一格").click()
        p.locator(".go:not([disabled])").wait_for(timeout=20000); p.wait_for_timeout(500)
        p.locator(".go").dblclick()
        try:
            p.locator(".question:not(.done)").wait_for(timeout=20000)
        except Exception:
            print("沒有開出題目，再試一次"); continue
        p.wait_for_timeout(900)
        qid = doc(f"pending/{uid(sid)}").get("questionId", "")
        if not qid.startswith("h5u4-"):
            bad.append(f"{tag}：抽到不是練習題的 {qid}"); continue
        if qid in seen: continue
        o = p.evaluate("""()=>{const b=document.querySelector('.q-body'),f=document.querySelector('.q-foot')?.getBoundingClientRect();
          return [b.scrollHeight-b.clientHeight,b.scrollWidth-b.clientWidth,document.documentElement.scrollHeight-innerHeight,f?Math.round(f.bottom-innerHeight):0]}""")
        imgs = p.evaluate("()=>[...document.querySelectorAll('.question img')].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)")
        seen[qid] = o
        if max(o) > 1: bad.append(f"{tag} {qid} 超出 {o}")
        if imgs: bad.append(f"{tag} {qid} 圖片沒載入 {imgs}")
        p.screenshot(path=str(OUT / f"{tag}-{qid}.png"))
        print(f"{tag} {len(seen):2d}/{len(IDS)} {qid} {o}", flush=True)
    missing = [x for x in IDS if x not in seen]
    if missing: bad.append(f"{tag}：{tries} 次都沒抽到 {missing}")
    c.close()


only_practice()
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chromium", args=GPU + ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
    for i, size in enumerate(SIZES):
        run(b, ["50124", "50125"][i], size)
    b.close()
print("主控台：", *(errors or ["（沒有）"]), sep="\n  ")
print("問題：", *(bad or ["（沒有）"]), sep="\n  ")
sys.exit(1 if bad or errors else 0)
