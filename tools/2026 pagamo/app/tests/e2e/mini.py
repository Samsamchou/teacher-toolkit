# -*- coding: utf-8 -*-
"""二水怪獸小遊戲＋佔領瞬間：真的瀏覽器跑一次（自己開、自己關試玩環境，連接埠要是空的）。

  python tests/e2e/mini.py <截圖資料夾> [--size 1366x768] [--fx a|b] [--nostack] [--sid 50122] [--video 資料夾]

學生 50121（試玩資料的假同學）：連續佔領 4 塊地 →
  第 1 場：機器人照玩法玩到贏，看獎品有沒有進背包；第 2 場：按「略過」；第 3 場：放著不玩到時間到；第 4 場：再贏一次。
每一場結束都要接著出現「佔領成功」，土地都要真的變成自己的。主控台有錯誤就以代碼 1 結束。
"""
import argparse, subprocess, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parent))
from run import doc, patch, uid, tiles, GPU, SITE, CLS, ROOT, _req, DB

SID, PW = "50121", "eses1234"
MAP = "(await import('/src/student/mapctl.js')).mapState.map"
errors, alllog = [], []


class Stack:
    """node tests/local/stack.mjs --seed；關閉標準輸入它就會自己收乾淨。"""
    def __init__(self):
        self.p = subprocess.Popen(["node", "tests/local/stack.mjs", "--stdin", "--seed"], cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding="utf-8")
        self.ready, self.log = threading.Event(), []
        threading.Thread(target=self._read, daemon=True).start()
        if not self.ready.wait(600) or not any(x.startswith("READY") for x in self.log):
            self.close(); raise SystemExit("試玩環境沒有開起來：\n" + "\n".join(self.log))

    def _read(self):
        for line in self.p.stdout:
            self.log.append(line.rstrip())
            if line.startswith("READY"): self.ready.set()
        self.ready.set()

    def close(self):
        if self.p.poll() is None:
            self.p.stdin.close()
            try: self.p.wait(30)
            except subprocess.TimeoutExpired: subprocess.run(["taskkill", "/PID", str(self.p.pid), "/T", "/F"], capture_output=True)


def ok(cond, what):
    print(("  ✔ " if cond else "  ✘ ") + what, flush=True)
    if not cond: raise AssertionError(what)


def last(outcome, sec=5):
    """等後端記下這一場的結果（回報是背景送出的）。"""
    end = time.time() + sec
    while True:
        g = doc(f"minis/{uid(SID)}")
        if (g.get("last") or {}).get("result", {}).get("outcome") == outcome or time.time() > end: return g
        time.sleep(.2)


def count(b):
    return b.get("coins", 0) + sum((b.get("items") or {}).values())


def answer_right(p):
    """從資料庫查出正確選項（只有測試看得到），用鍵盤作答。"""
    d = doc(f"pending/{uid(SID)}")
    ans = d["x"]["answer"]
    good = d["order"].index(ans[0] if isinstance(ans, list) else ans)
    p.keyboard.press(str(good + 1)); p.wait_for_timeout(120); p.keyboard.press("Enter")
    p.locator(".question.done").wait_for(state="attached")  # 小遊戲一出現面板就收起來，所以只等它存在，不等它看得見
    return d["attemptId"]


def capture(p):
    """找一塊空地，一直答對到佔領。傳回最後一題的 attemptId；這時小遊戲應該要出現了。"""
    patch(f"classes/{CLS}/players/{uid(SID)}", {"energy": 300, "energyAt": int(time.time() * 1000)})
    p.wait_for_timeout(400)
    p.get_by_role("button", name="幫我找一格").click()
    p.locator(".go:not([disabled])").wait_for(); p.wait_for_timeout(500)
    p.locator(".go").click(); p.locator(".question").wait_for()
    for _ in range(6):
        p.wait_for_timeout(350)
        a = answer_right(p)
        if doc(f"attempts/{a}")["result"]["captured"]: return a  # 小遊戲一出現題目面板就收起來，所以看資料庫，不看畫面上的字
        p.wait_for_timeout(500); p.keyboard.press("Enter")  # 再答一題
        p.locator(".question:not(.done)").wait_for()
    raise AssertionError("答了 6 題還沒佔領")


def appear(p, a, shot):
    """等小遊戲出現；沒出現就印出後端和主控台的狀況。"""
    try: p.locator(".mgame").wait_for(timeout=15000)
    except Exception:
        shot("失敗-沒有小遊戲")
        print("  診斷：", doc(f"minis/{uid(SID)}"), doc(f"attempts/{a}").get("result", {}).get("captured"), errors[:6], alllog[-12:], p.evaluate("()=>[document.body.className, !!document.querySelector('.question'), !!document.querySelector('.cele')]"))
        raise


def play_bot(p, shot, tag):
    """照玩法玩到打倒怪獸：button＝光圈亮時按空白鍵、charge＝按住到亮區放開、aim＝點牠。"""
    t0, taken, n = time.time(), set(), 0
    INFO = f"async()=>{{const m={MAP};return m.miniInfo()&&{{...m.miniInfo(),where:m.debug.mini.where()}}}}"
    def snap(k):
        if k not in taken: taken.add(k); shot(f"{tag}-{k}")
    while time.time() - t0 < 60:
        if p.locator(".mgame.mini-over").count(): break
        s = p.evaluate(INFO)
        if not s: p.wait_for_timeout(60); continue
        if s["phase"] == "ready": snap("1-預備"); p.wait_for_timeout(80); continue
        if s["phase"] != "play": snap("3-最後一擊"); p.wait_for_timeout(120); continue
        if s["mode"] == "button":
            if s["pulse"] > 0.85 or n % 4 == 0: p.keyboard.press("Space"); p.wait_for_timeout(150); snap("2-button")
            n += 1; p.wait_for_timeout(50)
        elif s["mode"] == "charge":
            p.keyboard.down("Space")
            for _ in range(90):
                c = p.evaluate(INFO)
                if not c or c["mode"] != "charge" or 0.7 <= c["charge"] <= 0.86: break
                p.wait_for_timeout(15)
            snap("2-charge"); p.keyboard.up("Space"); p.wait_for_timeout(260)
        else:
            p.mouse.click(*s["where"]); p.wait_for_timeout(200); snap("2-aim"); p.wait_for_timeout(230)
    p.locator(".mgame.mini-over").wait_for(timeout=10000); p.wait_for_timeout(500)


def main():
    global SID
    ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("--size", default="1366x768"); ap.add_argument("--fx", default="b"); ap.add_argument("--mv", default="b", help="小遊戲的鏡頭 a｜b"); ap.add_argument("--nostack", action="store_true", help="試玩環境已經開著（node tests/local/stack.mjs --seed）"); ap.add_argument("--sid", default="50121"); ap.add_argument("--video", default="", help="把整段過程錄成 webm，放這個資料夾")
    o = ap.parse_args(); out = Path(o.out); out.mkdir(parents=True, exist_ok=True); W, H = map(int, o.size.split("x"))
    SID = o.sid; st = None if o.nostack else Stack(); n = [0]
    try:
        _req(f"{DB}/classes/{CLS}?updateMask.fieldPaths=typesOff", "PATCH", {"fields": {"typesOff": {"arrayValue": {"values": [{"stringValue": k} for k in ("listen", "drag", "fill", "spell", "speak")]}}}})  # 測試只出選擇題
        with sync_playwright() as pw:
            b = pw.chromium.launch(channel="chromium", args=GPU)
            rec = {"record_video_dir": o.video, "record_video_size": {"width": W, "height": H}} if o.video else {}
            c = b.new_context(viewport={"width": W, "height": H}, locale="zh-TW", timezone_id="Asia/Taipei", **rec); p = c.new_page(); p.set_default_timeout(45000)
            p.on("console", lambda m: errors.append(f"{m.type}: {m.text[:300]}") if m.type in ("error", "warning") else alllog.append(f"{m.type}: {m.text[:200]}"))
            p.on("pageerror", lambda e: errors.append(f"PAGEERROR {e}"))
            def shot(name): n[0] += 1; p.screenshot(path=str(out / f"{W}-{o.mv}-{n[0]:02d}-{name}.png"))
            p.goto(SITE + f"?fx={o.fx}&mv={o.mv}"); p.locator("#sid").fill(SID); p.locator("#pw").fill(PW); p.locator(".login .btn.primary").click()
            p.locator(".tools").wait_for(timeout=90000); p.wait_for_timeout(1500)
            if p.locator(".modal:not([hidden]) .btn.primary").count(): p.locator(".modal:not([hidden]) .btn.primary").first.click()
            print(f"=== {W}x{H}  fx={o.fx}  mv={o.mv} ===")
            mine0 = sum(1 for t in tiles().values() if t.get("owner") == uid(SID))

            # 第 1 場：玩到贏
            b0 = count(doc(f"bags/{uid(SID)}") or {}); a1 = capture(p)
            appear(p, a1, shot); ok(True, "佔領成功後，怪獸小遊戲出現")
            ok(p.locator(".q-slot").evaluate("e=>getComputedStyle(e).visibility") == "hidden", "玩的時候題目面板收起來")
            ok(p.locator(".mini-strip").evaluate("e=>e.getBoundingClientRect().bottom") < H * 0.1, "說明只佔最上方一行")
            play_bot(p, shot, "場1"); shot("場1-4-結果")
            g = doc(f"minis/{uid(SID)}")
            ok(True, f"機器人打倒怪獸（{g['last']['result']}）")
            res = g["last"]["result"]
            ok(res["outcome"] == "won" and res["counted"] and res["prize"], "後端記下「贏」並發了獎")
            ok(count(doc(f"bags/{uid(SID)}")) > b0, "獎品進了背包")
            ok(p.locator(".mini-prize").count() == 1, "畫面上看得到獎品")
            p.keyboard.press("Enter"); p.locator(".cele.cap").wait_for(timeout=5000); ok(True, "小遊戲結束後接著「佔領成功」")
            p.wait_for_timeout(350); shot("場1-4-佔領瞬間"); p.wait_for_timeout(500); shot("場1-5-佔領慶祝")
            ok(p.locator(".q-slot").evaluate("e=>getComputedStyle(e).visibility") == "visible" and p.locator(".question.done").count() == 1, "題目面板回來了，可以按下一步")
            p.wait_for_timeout(2600)

            # 第 2 場：略過
            p.keyboard.press("Escape"); p.wait_for_timeout(500); a2 = capture(p)
            appear(p, a2, shot); p.wait_for_timeout(2600); shot("場2-1-玩法提示")
            p.locator(".mini-skip").click(); p.locator(".cele.cap").wait_for(timeout=5000)
            g = last("skip"); ok(g["last"]["result"]["outcome"] == "skip" and g["played"] == 1, "略過：不算一場、沒有獎，照樣慶祝佔領")
            p.wait_for_timeout(3200)

            # 第 3 場：放著不玩 → 時間到
            p.keyboard.press("Escape"); p.wait_for_timeout(500); a3 = capture(p)
            appear(p, a3, shot); t0 = time.time()
            p.wait_for_timeout(21500); shot("場3-1-快沒時間")
            p.locator(".mgame.mini-over").wait_for(timeout=20000); used = time.time() - t0; p.wait_for_timeout(400); shot("場3-2-自動打完")
            g = last("won"); ok(24 <= used <= 34 and g["last"]["result"]["outcome"] == "won" and g["played"] == 2, f"放著不玩：{used:.1f} 秒後時間到，自動把剩下的打完，一樣算成功")
            p.locator(".cele.cap").wait_for(timeout=9000)  # 不按也會自己繼續
            p.wait_for_timeout(3200)

            # 第 4 場：再贏一次（今天第 3 場有獎勵的）
            p.keyboard.press("Escape"); p.wait_for_timeout(500); a4 = capture(p)
            appear(p, a4, shot); play_bot(p, shot, "場4"); shot("場4-4-結果")
            g = last("won"); ok(g["played"] == 3, "第 4 次佔領：再贏一場，今天有獎勵的 3 場用完")
            p.keyboard.press("Enter"); p.locator(".cele.cap").wait_for(timeout=5000); p.wait_for_timeout(3200)

            mine1 = sum(1 for t in tiles().values() if t.get("owner") == uid(SID))
            ok(mine1 - mine0 >= 4 and len({a1, a2, a3, a4}) == 4, f"4 塊地都真的佔領了（{mine0} → {mine1} 塊）")
            st8 = p.evaluate(f"async()=>{MAP}.getStats()"); print("  畫面：", st8["fps"], "fps", st8["quality"])
            c.close(); b.close()  # 先關分頁，錄影才會寫完
    finally:
        if st: st.close()
    bad = [e for e in errors if "DevTools" not in e]
    print("主控台：", bad[:8] if bad else "沒有錯誤")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
