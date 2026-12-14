# -*- coding: utf-8 -*-
"""平板（iPad 橫放）：用觸控模擬跑一次（要先開好 node tests/local/stack.mjs --seed）。

  python tests/e2e/touch.py <截圖資料夾> [--size 1024x768]

只用手指（點、捏合）完成：登入 → 捏合縮放 → 佔領一塊地（各題型用點的）→ 小遊戲 → 回地圖。
另外檢查：提示文字沒有鍵盤字眼、直放會請學生轉橫、螢幕鍵盤開著時格子和送出鈕還在看得到的範圍。
這是電腦模擬，不是真的 iPad：Safari 的螢幕鍵盤、效能、聲音要實機才知道。
"""
import argparse, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parent))
from run import doc, patch, uid, GPU, SITE, CLS, _req, DB, MAP

SID, PW = "50123", "eses1234"
fails, errors = [], []
def ok(cond, what):
    print("  ✔" if cond else "  ✘", what)
    if not cond: fails.append(what)
def types_off(kinds):
    _req(f"{DB}/classes/{CLS}?updateMask.fieldPaths=typesOff", "PATCH", {"fields": {"typesOff": {"arrayValue": {"values": [{"stringValue": k} for k in kinds]}}}})
BAD = ("空白鍵", "數字鍵", "按鍵盤", "Enter", "Esc", "滑鼠", "滾輪", "Tab ")
def no_keys(p, sel, what):
    t = " ".join(p.locator(sel).all_inner_texts()); hit = [w for w in BAD if w in t]
    ok(not hit, f"{what}：沒有鍵盤滑鼠字眼" + (f"（看到 {hit}：{t[:80]}）" if hit else ""))
def tap(p, loc):
    loc.wait_for(); b = loc.bounding_box(); p.touchscreen.tap(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
def inside(p, sel, H, what):
    b = p.locator(sel).first.bounding_box(); ok(b and b["y"] >= -1 and b["y"] + b["height"] <= H + 1, f"{what} 在畫面內（{b and round(b['y'] + b['height'])}／{H}）")

def answer_tap(p):
    """查出正確選項（只有測試看得到），用手指點。只處理選擇類的題目。"""
    d = doc(f"pending/{uid(SID)}"); ans = d["x"]["answer"]; good = d["order"].index(ans[0] if isinstance(ans, list) else ans)
    tap(p, p.locator(".question .opt").nth(good)); p.wait_for_timeout(120); tap(p, p.get_by_role("button", name="送出答案"))
    p.locator(".question.done").wait_for(state="attached"); return d["attemptId"]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("--size", default="1024x768"); o = ap.parse_args()
    W, H = map(int, o.size.split("x")); out = Path(o.out); out.mkdir(parents=True, exist_ok=True); n = [0]
    types_off(("listen", "drag", "fill", "spell", "speak"))
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="chromium", args=GPU)
        c = b.new_context(viewport={"width": W, "height": H}, has_touch=True, locale="zh-TW", timezone_id="Asia/Taipei"); p = c.new_page(); p.set_default_timeout(45000)
        p.on("console", lambda m: errors.append(f"{m.type}: {m.text[:300]}") if m.type == "error" else None); p.on("pageerror", lambda e: errors.append(f"PAGEERROR {e}"))
        def shot(name): n[0] += 1; p.screenshot(path=str(out / f"{W}-{n[0]:02d}-{name}.png"))
        print(f"=== 平板模擬 {W}x{H} ===")
        p.goto(SITE + "?touch=1"); p.locator("#sid").fill(SID); p.locator("#pw").fill(PW); tap(p, p.locator(".login .btn.primary"))
        p.locator(".tools").wait_for(timeout=90000); p.wait_for_timeout(1500)
        ok(p.evaluate("()=>document.documentElement.classList.contains('touch')"), "認得是觸控裝置")
        if p.locator(".modal:not([hidden])").count(): no_keys(p, ".modal:not([hidden])", "歡迎／怎麼玩"); shot("說明"); tap(p, p.locator(".modal:not([hidden]) .btn.primary").first)
        ok(p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight"), "整頁沒有捲軸"); shot("地圖")
        q0 = p.evaluate(f"async()=>{MAP}.getStats().quality"); print("  起始畫質：", q0)

        # 捏合縮放：兩根手指往外張＝放大（鏡頭距離變小），往內捏＝縮小
        cdp = c.new_cdp_session(p); dist = lambda: p.evaluate(f"async()=>{MAP}.debug.controls.goal.d")
        def pinch(a, z):
            cx, cy = W * 0.3, H * 0.6; pts = lambda r: [{"x": cx - r, "y": cy, "id": 1}, {"x": cx + r, "y": cy, "id": 2}]
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": pts(a)})
            for i in range(1, 9): cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": pts(a + (z - a) * i / 8)}); p.wait_for_timeout(30)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); p.wait_for_timeout(700)
        d0 = dist(); pinch(60, 180); d1 = dist(); pinch(180, 60); d2 = dist()
        ok(d1 < d0 * 0.8, f"兩指張開會放大（{d0:.0f} → {d1:.0f}）"); ok(d2 > d1 * 1.2, f"兩指捏合會縮小（{d1:.0f} → {d2:.0f}）")
        ok(p.locator(".question").count() == 0 and p.locator(".pop .go").count() == 0, "捏合不會誤選格子"); shot("捏合後")

        # 佔領一塊地：全部用點的
        patch(f"classes/{CLS}/players/{uid(SID)}", {"energy": 300, "energyAt": int(time.time() * 1000)}); p.wait_for_timeout(400)
        tap(p, p.get_by_role("button", name="幫我找一格")); p.locator(".go:not([disabled])").wait_for(); p.wait_for_timeout(500)
        tap(p, p.locator(".go")); p.locator(".question").wait_for(); p.wait_for_timeout(400)
        no_keys(p, ".question .q-foot", "作答提示"); inside(p, ".question .q-foot", H, "送出鈕那一列"); shot("題目")
        a = None
        for _ in range(6):
            p.wait_for_timeout(350); a = answer_tap(p)
            if doc(f"attempts/{a}")["result"]["captured"]: break
            p.wait_for_timeout(500); no_keys(p, ".question .q-foot", "答完的提示"); tap(p, p.get_by_role("button", name="再答一題")); p.locator(".question:not(.done)").wait_for()
        ok(doc(f"attempts/{a}")["result"]["captured"], "只用手指答題，佔領成功")

        # 小遊戲：只用手指
        p.locator(".mgame").wait_for(timeout=12000); p.wait_for_timeout(600); no_keys(p, ".mini-strip, .mini-pad", "小遊戲說明")
        ok(p.locator(".mini-how").evaluate("e=>e.scrollWidth<=e.clientWidth+1"), "小遊戲說明整句看得完")
        INFO = f"async()=>{{const m={MAP};return m.miniInfo()&&{{...m.miniInfo(),where:m.debug.mini.where()}}}}"; t0 = time.time(); k = 0; seen = set()
        while time.time() - t0 < 60 and not p.locator(".mgame.mini-over").count():
            s = p.evaluate(INFO)
            if not s or s["phase"] != "play": p.wait_for_timeout(80); continue
            if s["mode"] not in seen: seen.add(s["mode"]); inside(p, ".mini-atk" if s["mode"] != "aim" else ".mini-strip", H, f"小遊戲（{s['mode']}）的按鈕"); shot("小遊戲-" + s["mode"])
            atk = p.locator(".mini-atk").bounding_box()
            if s["mode"] == "aim": p.touchscreen.tap(*s["where"]); p.wait_for_timeout(430)
            elif s["mode"] == "button":
                if s["pulse"] > 0.85 or k % 4 == 0: p.touchscreen.tap(atk["x"] + atk["width"] / 2, atk["y"] + atk["height"] / 2); p.wait_for_timeout(150)
                k += 1; p.wait_for_timeout(50)
            elif s["sweet"] or s["gearU"] > 0.96: p.touchscreen.tap(atk["x"] + atk["width"] / 2, atk["y"] + atk["height"] / 2); p.wait_for_timeout(120)
            else: p.wait_for_timeout(8)
        p.locator(".mgame.mini-over").wait_for(timeout=10000); p.wait_for_timeout(1500); g = ((doc(f"minis/{uid(SID)}") or {}).get("last") or {}).get("result") or {}
        ok(g.get("outcome") == "won", f"只用手指打倒怪獸（{g.get('outcome')}）"); shot("小遊戲-結果")
        tap(p, p.locator(".mini-end .btn").first); p.locator(".question.done").wait_for(); p.wait_for_timeout(3400); shot("佔領成功")
        tap(p, p.get_by_role("button", name="回到地圖")); p.wait_for_timeout(600); ok(p.locator(".question").count() == 0, "回到地圖")

        # 螢幕鍵盤（模擬）：填充題，假裝鍵盤佔掉下半部，看格子和送出鈕還看不看得到
        types_off(("choice", "listen", "drag", "spell", "speak")); patch(f"classes/{CLS}/players/{uid(SID)}", {"energy": 300, "energyAt": int(time.time() * 1000)}); p.wait_for_timeout(600)
        tap(p, p.get_by_role("button", name="幫我找一格")); p.locator(".go:not([disabled])").wait_for(); p.wait_for_timeout(500); tap(p, p.locator(".go")); p.locator(".question input").first.wait_for(); p.wait_for_timeout(400)
        no_keys(p, ".question .q-foot", "填充題提示"); shot("填充題")
        KB = round(H * 0.47); p.evaluate(f"()=>{{const r=document.documentElement;r.classList.add('kb');r.style.setProperty('--vvh','{KB}px');r.style.setProperty('--vvt','0px');document.querySelector('.question input').focus();document.querySelector('.question input').scrollIntoView({{block:'center'}})}}"); p.wait_for_timeout(400)
        inside(p, ".question input", KB, "鍵盤開著：打字的格子"); inside(p, ".question .q-foot .btn.primary", KB, "鍵盤開著：送出答案"); inside(p, ".question .q-head", KB, "鍵盤開著：題目標題列"); shot("鍵盤開著")
        p.evaluate("()=>document.documentElement.classList.remove('kb')")

        # 直放：請學生轉橫
        p.set_viewport_size({"width": H, "height": W}); p.wait_for_timeout(400)
        ok(p.evaluate("()=>getComputedStyle(document.body,'::after').display") == "grid", "直放時蓋上「請把平板轉成橫的」"); shot("直放")
        p.set_viewport_size({"width": W, "height": H}); p.wait_for_timeout(300)
        ok(p.evaluate("()=>getComputedStyle(document.body,'::after').display") == "none", "轉回橫放就消失")
        st = p.evaluate(f"async()=>{MAP}.getStats()"); print("  畫面：", st["fps"], "fps", st["quality"])
        c.close(); b.close()
    types_off(())
    print("主控台：", errors[:8] if errors else "沒有錯誤")
    print("\n結果：" + ("全部通過" if not fails and not errors else f"{len(fails)} 項沒有通過")); sys.exit(1 if fails or errors else 0)

if __name__ == "__main__": main()
