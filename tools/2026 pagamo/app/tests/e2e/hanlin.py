# -*- coding: utf-8 -*-
"""翰林光碟題庫（data/hanlin.js）：學生在地圖上真的抽題，把指定的題目一題一題打開，檢查畫面放得下、圖片載入、音檔讀得到
（要先開好 node tests/local/stack.mjs --seed，再跑 tests/local/add601.mjs 加六年級帳號）。
HWG5 題用 501 班、HWG7 題用 601 班的學生抽（地圖只出自己年級的書）。

  python tests/e2e/hanlin.py <截圖資料夾> <題號清單.txt> [1366x768,1920x1080]

題庫裡其他題都先停用；每次只開放 2 題（抽題會避開剛出過的），抽到就換下一組。每題存一張截圖。
"""
import json, re, sys, time, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from run import DB, GPU, ROOT, doc, patch, uid, _req
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
SITE = "http://localhost:5179/"
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
IDS = [l.strip() for l in Path(sys.argv[2]).read_text(encoding="utf-8").split() if l.strip()]
SIZES = [(int(w), int(h.rstrip("t")), h.endswith("t")) for w, h in (s.split("x") for s in (sys.argv[3] if len(sys.argv) > 3 else "1366x768,1920x1080").split(","))]  # 1024x768t＝iPad 觸控
ANSWER = __import__("os").environ.get("HL_ANSWER") == "1"  # 拖放題也照正解作答、送出，再截一張答完的畫面（第一格用滑鼠拖，其他點卡片）
bad, errors, v = [], [], [100000]


def all_ids():
    page, out = "", []
    while True:
        r = _req(f"{DB}/questions?pageSize=300&mask.fieldPaths=status" + (f"&pageToken={page}" if page else ""))
        out += [(d["name"].rsplit("/", 1)[1], d.get("fields", {}).get("status", {}).get("stringValue")) for d in r.get("documents", [])]
        page = r.get("nextPageToken")
        if not page: return out


def bump():
    v[0] += 1; patch("config/bank", {"v": v[0]})


def only(ids):
    for q in ids: patch(f"questions/{q}", {"status": "live"})
    bump()


def run(b, sid, size, IDS):
    if not IDS: return
    tag = f"{size[0]}{'t' if size[2] else ''}"; CLS = f"115_{sid[:3]}"
    c = b.new_context(viewport={"width": size[0], "height": size[1]}, has_touch=size[2], is_mobile=False)
    p = c.new_page()
    p.on("console", lambda m: m.type == "error" and errors.append(f"{tag}: {m.text}"))
    p.on("pageerror", lambda e: errors.append(f"{tag}: {e}"))
    p.goto(SITE); p.locator("#sid").fill(sid); p.locator("#pw").fill("eses1234"); p.locator(".login .btn.primary").click()
    pick = p.get_by_role("button", name="就選這個角色")  # 第一次進場的新帳號要先選角色
    p.get_by_role("button", name="幫我找一格").or_(pick).first.wait_for(timeout=90000)
    if pick.count() and pick.is_visible(): p.get_by_text("喜歡探險的男孩").click(); pick.click()
    p.get_by_role("button", name="幫我找一格").wait_for(timeout=90000); p.wait_for_timeout(1500)
    while p.locator(".modal:not([hidden]) .btn.primary").count():
        p.locator(".modal:not([hidden]) .btn.primary").first.click(); p.wait_for_timeout(400)
    seen = {}
    for k in range(0, len(IDS), 2):
        group = IDS[k:k + 2]
        if k: [patch(f"questions/{q}", {"status": "off"}) for q in IDS[k - 2:k]]
        only(group)
        tries = 0
        while any(g not in seen for g in group) and tries < 8:
            tries += 1
            patch(f"classes/{CLS}/players/{uid(sid)}", {"energy": 300, "energyAt": int(time.time() * 1000)})
            for _ in range(3):  # 佔領後可能跳出打史萊姆小遊戲：按略過
                sk = p.get_by_role("button", name=re.compile("Skip"))
                if sk.count() and sk.first.is_visible(): sk.first.click(); p.wait_for_timeout(800)
                else: break
            if p.locator(".question").count():
                p.keyboard.press("Escape"); p.wait_for_timeout(400)
                while p.locator(".modal:not([hidden]) .btn.primary").count():
                    p.locator(".modal:not([hidden]) .btn.primary").first.click(); p.wait_for_timeout(300)
            try: _req(f"{DB}/pending/{uid(sid)}", "DELETE")
            except Exception: pass
            try: p.get_by_role("button", name="幫我找一格").click(timeout=15000)
            except Exception: p.screenshot(path=str(OUT / f"{tag}-stuck.png")); raise
            p.locator(".go:not([disabled])").wait_for(timeout=20000); p.wait_for_timeout(400)
            p.locator(".go").dblclick()
            try:
                p.locator(".question:not(.done)").wait_for(timeout=20000)
            except Exception:
                print("沒有開出題目，再試一次"); continue
            p.wait_for_timeout(1200)
            qid = doc(f"pending/{uid(sid)}").get("questionId", "")
            if qid not in group:
                bad.append(f"{tag}：抽到不在這組的 {qid}"); continue
            if qid in seen: continue
            o = p.evaluate("""()=>{const b=document.querySelector('.q-body'),f=document.querySelector('.q-foot')?.getBoundingClientRect();
              return [b.scrollHeight-b.clientHeight,b.scrollWidth-b.clientWidth,document.documentElement.scrollHeight-innerHeight,f?Math.round(f.bottom-innerHeight):0]}""")
            imgs = p.evaluate("()=>[...document.querySelectorAll('.question img')].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)")
            au = (doc(f"pending/{uid(sid)}").get("x") or {}).get("audio") or {}  # 前端用 new Audio() 播，不在畫面上；照後端出的題目抓
            aud = p.evaluate("""async(u)=>{if(!u)return [0,[]];const x=await fetch(u);const n=(await x.arrayBuffer()).byteLength;return [1,x.ok&&n>1000?[]:[u+' '+x.status+' '+n]]}""", au.get("url"))
            seen[qid] = o
            if max(o) > 1: bad.append(f"{tag} {qid} 超出 {o}")
            if imgs: bad.append(f"{tag} {qid} 圖片沒載入 {imgs}")
            if aud[1]: bad.append(f"{tag} {qid} 音檔讀不到 {aud[1]}")
            p.screenshot(path=str(OUT / f"{tag}-{qid}.png"))
            x = doc(f"pending/{uid(sid)}").get("x") or {}
            if ANSWER and x.get("type") == "drag":
                if x["type"] == "choice": p.locator(".opt").nth(p.evaluate("()=>0")).click()  # 選擇題只確定能送出
                else:
                    need = [l["text"] for l in x.get("labels", [])] or [pp["text"] for pp in x.get("pairs", [])] or re.findall(r"\[([^\]/]*)", x.get("text", ""))
                    for i, t in enumerate(need):
                        card = p.locator(".bank .card-tile", has_text=re.compile(f"^{re.escape(t)}$")).first
                        if i == 0 and not size[2]:  # 第一格用滑鼠拖過去（測空格位置對不對得上）
                            slot = p.locator(f'.slot[data-slot="0"]'); a, bb = card.bounding_box(), slot.bounding_box()
                            p.mouse.move(a["x"] + a["width"] / 2, a["y"] + a["height"] / 2); p.mouse.down()
                            p.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2, steps=12); p.mouse.up()
                        elif size[2]: card.tap()
                        else: card.click()
                        p.wait_for_timeout(150)
                    got = p.evaluate("()=>[...document.querySelectorAll('.slot')].map(s=>s.textContent.trim())")
                    if got != need and x.get("mode") != "blank": bad.append(f"{tag} {qid} 卡片放的位置不對 {got} ≠ {need}")
                p.locator(".submit").click(); p.locator(".result").wait_for(timeout=15000, state="attached"); p.wait_for_timeout(800)  # 佔領時會直接跳小遊戲，解答畫面被蓋住
                ok = p.locator(".result.good").count() > 0
                if x["type"] == "drag" and not ok: bad.append(f"{tag} {qid} 照正解作答卻判錯")
                p.screenshot(path=str(OUT / f"{tag}-{qid}-done.png"))
            print(f"{tag} {len(seen):3d}/{len(IDS)} {qid} {o} 音檔{aud[0]}", flush=True)
        for g in group:
            if g not in seen: bad.append(f"{tag}：{g} 抽 {tries} 次都沒出現")
    patch(f"questions/{IDS[-1]}", {"status": "off"})
    if len(IDS) % 2 == 0: patch(f"questions/{IDS[-2]}", {"status": "off"})
    c.close()


rows = all_ids()
units = {c: doc(f"classes/{c}").get("units") for c in ("115_501", "115_601")}  # 測試資料只派了 U4；檢查期間全部單元都開
ALLU = lambda b: [f"{b}-{u}" for u in ("SU", "U1", "U2", "R1", "U3", "U4", "R2")]
def set_units(c, lst):  # run.py 的 patch 不支援清單；None＝刪掉欄位（還原成原本沒有指派）
    body = {"fields": {} if lst is None else {"units": {"arrayValue": {"values": [{"stringValue": x} for x in lst]}}}}
    _req(f"{DB}/classes/{c}?updateMask.fieldPaths=units", "PATCH", body)
set_units("115_501", ALLU("HWG5")); set_units("115_601", ALLU("HWG7"))
keep = {q for q, s in rows if s == "live"}
missing = [q for q in IDS if q not in {r[0] for r in rows}]
if missing: sys.exit(f"資料庫裡沒有：{missing[:5]}（翰林題庫還沒匯入？）")
for q in keep: patch(f"questions/{q}", {"status": "off"})
print(f"先停用 {len(keep)} 題，逐題檢查 {len(IDS)} 題")
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="chromium", args=GPU + ["--autoplay-policy=no-user-gesture-required"])
        for i, size in enumerate(SIZES):
            run(b, ["50126", "50127"][i], size, [q for q in IDS if q.startswith("hl-0505")])
            run(b, ["60101", "60102"][i], size, [q for q in IDS if q.startswith("hl-0507")])
        b.close()
finally:
    for q in keep: patch(f"questions/{q}", {"status": "live"})
    for c, u in units.items(): set_units(c, u)
    bump()
print("主控台：", *(errors or ["（沒有）"]), sep="\n  ")
print("問題：", *(bad or ["（沒有）"]), sep="\n  ")
sys.exit(1 if bad or errors else 0)
