# -*- coding: utf-8 -*-
"""二水英語領地爭奪戰：端對端測試（真的瀏覽器＋真的後端程式＋本機模擬器）。

  python tests/e2e/run.py                     1366x768 和 1920x1080 各跑一次全部流程
  python tests/e2e/run.py --size 1366x768     只跑一種螢幕
  python tests/e2e/run.py --official          後端改用官方 Functions 模擬器（很慢）
  python tests/e2e/run.py --shots 資料夾      截圖放哪裡（預設：系統暫存資料夾）

會自己開、自己關模擬器和網站。任何一步不對，或瀏覽器主控台有不該有的錯誤，就以代碼 1 結束。
"""
import argparse, json, os, re, subprocess, sys, tempfile, threading, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parents[2]
SITE = "http://localhost:5179/"
DB = "http://127.0.0.1:8180/v1/projects/demo-ershui-land/databases/(default)/documents"
CLS = "115_501"
GPU = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-renderer-backgrounding",
       "--disable-backgrounding-occluded-windows", "--disable-background-timer-throttling",
       "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"]


class Stack:
    """開 tests/local/stack.mjs，等到 READY；關閉標準輸入它就會自己收乾淨。"""
    def __init__(self, official):
        args = ["node", "tests/local/stack.mjs", "--stdin"] + (["--official"] if official else [])
        self.p = subprocess.Popen(args, cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding="utf-8")
        self.ready, self.log = threading.Event(), []
        threading.Thread(target=self._read, daemon=True).start()
        if not self.ready.wait(600) or not any(x.startswith("READY") for x in self.log):
            self.close()
            raise SystemExit("試玩環境沒有開起來：\n" + "\n".join(self.log))

    def _read(self):
        for line in self.p.stdout:
            self.log.append(line.rstrip())
            if line.startswith("READY"):
                self.ready.set()
        self.ready.set()

    def close(self):
        if self.p.poll() is None:
            self.p.stdin.close()
            try:
                self.p.wait(30)
            except subprocess.TimeoutExpired:
                subprocess.run(["taskkill", "/PID", str(self.p.pid), "/T", "/F"], capture_output=True)


# ---------- 直接看／改模擬器資料（管理者權限只有模擬器才有） ----------
def _plain(v):
    k, x = next(iter(v.items()))
    if k == "integerValue":
        return int(x)
    if k == "mapValue":
        return {a: _plain(b) for a, b in x.get("fields", {}).items()}
    if k == "arrayValue":
        return [_plain(a) for a in x.get("values", [])]
    return None if k == "nullValue" else x


def _wrap(v):
    if v is None:
        return {"nullValue": None}
    if isinstance(v, bool):
        return {"booleanValue": v}
    if isinstance(v, int):
        return {"integerValue": str(v)}
    if isinstance(v, dict):
        return {"mapValue": {"fields": {a: _wrap(b) for a, b in v.items()}}}
    return {"stringValue": v}


def _req(url, method="GET", body=None):
    r = urllib.request.Request(url, None if body is None else json.dumps(body).encode(), {"authorization": "Bearer owner", "content-type": "application/json"}, method=method)
    with urllib.request.urlopen(r) as f:
        return json.load(f)


def doc(path):
    return {k: _plain(v) for k, v in _req(f"{DB}/{path}").get("fields", {}).items()}


def patch(path, data):
    mask = "&".join(f"updateMask.fieldPaths={k}" for k in data)
    _req(f"{DB}/{path}?{mask}", "PATCH", {"fields": {k: _wrap(v) for k, v in data.items()}})


uid = lambda sid: f"stu_115_{sid}"
player = lambda sid: doc(f"classes/{CLS}/players/{uid(sid)}")
bag = lambda sid: doc(f"bags/{uid(sid)}")


def tiles():
    return {d["name"].split("/")[-1]: {k: _plain(v) for k, v in d["fields"].items()} for d in _req(f"{DB}/classes/{CLS}/tiles?pageSize=300").get("documents", [])}


def bank():
    """整個題庫：題號 → 題目（含答案和詳細解答，只有測試看得到）"""
    js = "import('./functions/data/questions.js').then(m=>process.stdout.write(JSON.stringify(m.QUESTIONS)))"
    return {q["id"]: q for q in json.loads(subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, encoding="utf-8", check=True).stdout)}


MAP = "(await import('/src/student/mapctl.js')).mapState.map"
SOUND = "()=>window.__sound()"
sfx = lambda p: p.evaluate("()=>window.__sfxLog.slice()")


class Run:
    def __init__(self, browser, size, shots, answers):
        self.b, self.size, self.dir, self.bank = browser, size, shots, answers
        self.answers = {k: q["answer"][0] for k, q in answers.items()}
        self.errors, self.notes, self.n, self.expect = [], {}, 0, []

    # ---------- 小工具 ----------
    def ok(self, cond, what):
        print(("  ✔ " if cond else "  ✘ ") + what, flush=True)
        if not cond:
            raise AssertionError(what)

    def shot(self, p, name, full=False):
        self.n += 1
        p.screenshot(path=str(self.dir / f"{self.size[0]}-{self.n:02d}-{name}.png"), full_page=full, timeout=60000)

    def page(self, who, **opt):
        c = self.b.new_context(viewport={"width": self.size[0], "height": self.size[1]}, screen={"width": self.size[0], "height": self.size[1]}, locale="zh-TW", timezone_id="Asia/Taipei", **opt)
        c.add_init_script("try{sessionStorage.setItem('land-mini','off')}catch(e){}")  # 怪獸小遊戲另外由 tests/e2e/mini.py 測；這裡照原本的流程
        p = c.new_page()
        p.set_default_timeout(45000)

        def log(m):
            if m.type not in ("error", "warning"):
                return
            url = (m.location or {}).get("url", "")
            for part in self.expect:  # 這一步故意製造的拒絕（例如打錯密碼），瀏覽器一定會記一筆
                if part in m.text + " " + url:
                    return
            self.errors.append(f"[{who}] {m.type}: {m.text[:300]} {url}")
        p.on("console", log)
        p.on("pageerror", lambda e: self.errors.append(f"[{who}] PAGEERROR {e}"))
        return c, p

    def login(self, p, sid, pw):
        if not p.locator("#sid").count():
            p.goto(SITE)
        p.locator("#sid").fill(sid)
        p.locator("#pw").fill(pw)
        p.locator(".login .btn.primary").click()

    def note(self, p):
        return p.locator(".login .note[role=alert]").inner_text()

    def answer(self, p, sid, right=True, wait=950):
        """從資料庫查出這一題的正確位置，再用鍵盤作答。"""
        d = doc(f"pending/{uid(sid)}")
        good = d["order"].index(self.answers[d["questionId"]])
        self.last = {"q": self.bank[d["questionId"]], "order": d["order"], "good": good, "pick": good if right else (good + 1) % 4}
        p.keyboard.press(str(self.last["pick"] + 1))
        p.wait_for_timeout(120)
        p.keyboard.press("Enter")
        p.locator(".question.done").wait_for()
        p.wait_for_timeout(wait)
        return p.locator(".r-title b").inner_text()

    def explained(self, p):
        """答完後畫面上的詳細解答，和題庫比對。"""
        q, order, pick = self.last["q"], self.last["order"], self.last["pick"]
        rows = p.locator(".question .why li")
        if p.locator(".question .full-en").inner_text() != q["fullEn"] or p.locator(".question .full-zh").inner_text() != q["fullZh"] or rows.count() != 4:
            return False
        for k, i in enumerate(order):  # 每個選項的原因要跟著洗牌後的位置走
            t, cls = rows.nth(k).inner_text(), rows.nth(k).get_attribute("class") or ""
            if q["options"][i] not in t or ("right" in cls) != (i == q["answer"][0]) or ("mine" in cls) != (k == pick):
                return False
            if i != q["answer"][0] and q["whyWrong"][i] not in t:
                return False
        fits = p.evaluate("()=>{const e=document.querySelector('.explain');return document.documentElement.scrollHeight<=innerHeight&&document.body.scrollHeight<=innerHeight&&e.scrollWidth<=e.clientWidth}")
        return fits and q["tipZh"] in p.locator(".question .tipbox").inner_text() and q["explainZh"] in p.locator(".question .more").inner_text()

    def find_and_start(self, p):
        p.get_by_role("button", name="幫我找一格").click()
        p.locator(".go:not([disabled])").wait_for()
        p.wait_for_timeout(700)

    # ---------- 流程 ----------
    def go(self):
        W, H = self.size
        print(f"\n=== {W}x{H} ===")
        # 這個測試只認得內建題（questions.js）。小考題（papers.js）和練習題（practice.js）先寫成「停用」：
        # 補題時看到已經有了就跳過、載入時沒有題目內容也會略過，所以學生抽不到
        for f, pat in (("papers.js", r'"(hwg\d+u\d+a_\w+)"'), ("practice.js", r'"id": "([\w-]+)"')):
            src = ROOT / "functions" / "data" / f
            if src.exists():
                for qid in sorted(set(re.findall(pat, src.read_text(encoding="utf-8")))):
                    patch(f"questions/{qid}", {"status": "off"})
        # 老師：Google 登入 → 建班 → 開放
        tc, t = self.page("teacher")
        t.goto(SITE + "teacher.html")
        t.get_by_role("button", name="用 Google 帳號登入").wait_for()
        self.shot(t, "teacher-signin")
        with t.expect_popup() as pop:
            t.get_by_role("button", name="用 Google 帳號登入").click()
        g = pop.value
        g.wait_for_load_state("load")
        g.locator("#add-account-button").click()
        g.wait_for_timeout(300)
        g.locator("#email-input").fill("teacher@example.com")
        g.locator("#sign-in, #main-form button[type=submit]").first.click()
        t.locator("#mk-cls").wait_for()
        t.locator("#mk-cls").fill("501")
        t.locator("#mk-seats").fill("1-28")
        self.ok(t.locator(".ids li").count() == 28, "老師登入，預覽 28 個學號")
        self.shot(t, "teacher-create")
        t.get_by_role("button", name="建立 28 個帳號").click()
        t.locator('tr[data-sid="50128"]').wait_for()
        self.ok(t.locator("tr[data-sid]").count() == 28, "建立 501 班 1–28 號")
        self.shot(t, "teacher-class-closed")

        # 學生：標題、還沒開放
        ac, a = self.page("50102")
        t0 = time.time()
        a.goto(SITE)
        a.locator("#sid").wait_for()
        self.notes["login_form_s"] = round(time.time() - t0, 2)
        a.wait_for_timeout(900)
        self.shot(a, "title")
        # 右上角聲音按鈕：三種狀態輪流切換，重新整理後還記得
        snd, mode = a.locator("#sound"), lambda: a.locator("#sound").get_attribute("data-mode")
        self.ok(mode() == "all" and "全開" in snd.inner_text() and a.evaluate(SOUND)["ctx"] == "none", "聲音預設全開；還沒按任何東西之前不會出聲")
        seen = []
        for _ in range(3):
            snd.click()
            a.wait_for_timeout(150)
            seen.append((mode(), snd.inner_text().strip()))
        self.ok(seen == [("sfx", "只留效果音"), ("mute", "靜音"), ("all", "聲音：全開")], "聲音按鈕：全開 → 只留效果音 → 靜音 → 全開")
        self.ok(sfx(a) == ["tick", "tick"], "切換時有輕輕的提示音，切到靜音時沒有")
        a.wait_for_function("()=>window.__sound().music", timeout=15000)
        st = a.evaluate(SOUND)
        self.ok(st["ctx"] == "running" and st["ready"] and not st["dead"], "第一次按下去之後音樂開始播放（AudioContext running）")
        snd.click()
        a.wait_for_function("()=>!window.__sound().music")
        self.ok(mode() == "sfx", "只留效果音：音樂停掉")
        self.shot(a, "volume-sfx")
        a.reload()
        a.locator("#sid").wait_for()
        self.ok(mode() == "sfx" and "只留效果音" in a.locator("#sound").inner_text(), "重新整理後還記得「只留效果音」")
        a.locator("#sound").click()
        a.reload()
        a.locator("#sid").wait_for()
        self.ok(mode() == "mute" and a.evaluate("()=>localStorage.getItem('land-sound')") == "mute", "重新整理後還記得「靜音」")
        a.locator("#sound").click()
        self.ok(mode() == "all" and sfx(a) == ["tick"], "切回全開")
        # 切到別的分頁：聲音整個停住；切回來再繼續
        a.wait_for_function("()=>window.__sound().music", timeout=15000)
        hide = "(v)=>{Object.defineProperty(document,'hidden',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}"
        a.evaluate(hide, True)
        a.wait_for_function("()=>window.__sound().ctx==='suspended'")
        a.evaluate(hide, False)
        a.wait_for_function("()=>window.__sound().ctx==='running'&&window.__sound().music")
        self.ok(True, "切到別的分頁時聲音暫停，回來繼續播")
        # 沒有喇叭／音效裝置壞掉的電腦：安靜地照常運作，不出現任何錯誤
        nc, n = self.page("沒有喇叭")
        n.add_init_script("window.AudioContext=window.webkitAudioContext=class{constructor(){throw new DOMException('no audio device','NotSupportedError')}}")
        n.goto(SITE)
        n.locator("#sid").wait_for()
        n.locator("#sound").click()
        n.locator("#sid").fill("50199")
        n.wait_for_timeout(300)
        st = n.evaluate(SOUND)
        self.ok(st["dead"] and st["ctx"] == "none" and n.locator("#sound").get_attribute("data-mode") == "sfx", "沒有音效裝置：按鈕照樣能切換，遊戲不會壞")
        nc.close()
        self.expect = ["studentLogin"]
        self.login(a, "50102", "eses0000")
        a.locator(".login .note.warn[role=alert]").wait_for()
        self.ok("開放首次登入" in self.note(a), "還沒開放時，預設密碼不能用")
        self.expect = []
        a.wait_for_timeout(7000)
        self.shot(a, "title-live-closed")

        t.get_by_role("button", name="開放首次登入").click()
        t.locator(".first.on").wait_for()
        self.ok(True, "老師開放首次登入")

        # 第一次登入 → 強制改密碼 → 角色 → 遊戲
        self.login(a, "50102", "eses0000")
        a.locator(".change").wait_for()
        a.keyboard.press("Escape")
        a.keyboard.type("0000")
        a.wait_for_timeout(200)
        self.ok("0000" in a.locator(".change .note.bad").inner_text(), "0000 不能當新密碼")
        self.shot(a, "change-0000")
        a.keyboard.type("4837")
        a.keyboard.type("4838")
        a.wait_for_timeout(200)
        self.ok("不一樣" in a.locator(".change .note.bad").inner_text(), "兩次不一樣會提醒")
        a.keyboard.type("4837")
        self.shot(a, "change")
        a.keyboard.press("Enter")
        a.locator(".heroes").wait_for()
        a.wait_for_timeout(500)
        self.shot(a, "avatar")
        a.keyboard.press("1")
        a.locator(".heroes .primary").click()
        a.locator(".sheet").wait_for(timeout=90000)
        a.wait_for_timeout(900)
        self.shot(a, "help")
        a.keyboard.press("Escape")
        a.wait_for_timeout(2500)
        self.shot(a, "game")
        self.ok("第一次登入" in a.locator(".last").inner_text(), "左下角寫「這是你第一次登入」")
        p0 = player("50102")
        self.ok((p0["tiles"], p0["energy"], p0["avatar"]) == (7, 300, "ken"), "起始 7 塊地、能量 300、角色 Ken")

        # 在真的畫面上答題到佔領（先故意答錯一題）
        self.find_and_start(a)
        self.shot(a, "tile-card")
        a.locator(".go").dblclick()
        a.locator(".question").wait_for()
        a.wait_for_timeout(900)
        self.shot(a, "question")
        a.wait_for_function("()=>window.__sound().music&&window.__sound().ducked", timeout=15000)
        self.ok(True, "出題時背景音樂還在播，而且壓小聲")
        self.shot(a, "question")
        t0 = time.time()
        self.ok(self.answer(a, "50102", right=False, wait=250) == "差一點！", "答錯：沒有效果，看到解說")
        wrong_q = self.last["q"]
        got = a.locator(".got-it")
        self.ok(a.evaluate("async()=>%s.debug.avatar.acting" % MAP), "答錯：地圖上的角色搖搖頭")
        self.ok(sfx(a)[-2:] == ["tick", "wrong"] and a.locator(".cele.miss").inner_text() == "差一點！" and a.locator(".question.nudge").count() == 1, "答錯：柔和的音效、差一點！、面板輕輕晃一下")
        self.ok(got.is_disabled() and re.fullmatch(r"我懂了（[12]）", got.inner_text()) is not None, "答錯：「我懂了」先鎖住，看得到倒數 " + got.inner_text())
        a.keyboard.press("Enter")
        a.keyboard.press("Escape")
        a.wait_for_timeout(250)
        self.ok(a.locator(".question.done.was-wrong:not(.got)").count() == 1 and got.is_disabled(), "鎖住的時候 Enter 和 Esc 都跳不過")
        self.ok(self.explained(a), "答錯：中間有完整句子＋翻譯、每個選項的原因（標出你選的）、小訣竅、解說，而且整頁不用捲")
        self.shot(a, "wrong-locked")
        a.locator(".got-it:not([disabled])").wait_for()
        sec = time.time() - t0
        a.wait_for_timeout(150)
        self.ok(sec >= 1.9 and got.inner_text() == "我懂了" and a.evaluate("document.activeElement.textContent") == "我懂了", f"{sec:.1f} 秒後「我懂了」才能按")
        self.shot(a, "wrong")
        a.keyboard.press("Escape")
        a.wait_for_timeout(150)
        self.ok(a.locator(".question.done:not(.got)").count() == 1, "還沒按「我懂了」之前 Esc 不會關掉")
        a.keyboard.press("Enter")
        a.wait_for_function("()=>document.activeElement.textContent==='再答一題'")
        self.ok(a.locator(".question.got").count() == 1, "按了「我懂了」才出現「再答一題」")
        self.shot(a, "wrong-after")
        self.ok(a.locator(".book-btn .badge").text_content() == "1", "錯題本按鈕上的數字變成 1")
        nxt = lambda: (a.keyboard.press("Enter"), a.locator(".question:not(.done)").wait_for(timeout=5000))
        acting = "async()=>%s.debug.avatar.acting" % MAP
        nxt()
        titles = [self.answer(a, "50102", wait=200)]
        self.ok(a.evaluate(acting), "答對：地圖上的角色跳起來歡呼")
        cele = a.locator(".cele.ok")
        self.ok(cele.locator(".cele-title").inner_text() == "答對了！" and cele.locator(".bit").count() >= 10 and sfx(a)[-1] == "correct", "答對：大大的「答對了！」＋星星彩紙＋音效")
        self.ok(self.explained(a) and a.evaluate("document.activeElement.textContent") == "再答一題", "答對：一樣有完整句子和解說，可以直接按「再答一題」")
        self.shot(a, "right")
        a.wait_for_timeout(1900)
        self.ok(a.locator(".cele").count() == 0, "慶祝播完自己消失")
        self.shot(a, "right-after")
        nxt()
        titles.append(self.answer(a, "50102", wait=450))
        nxt()  # 不等動畫：結果出來半秒就按 Enter
        self.ok(a.locator(".cele").count() == 0, "答對後馬上按 Enter：不用等動畫，下一題直接出來")
        # 佔領的那一下：順便量慶祝動畫播放時的流暢度
        a.evaluate("()=>{window.__ft=[];let l=0;const t=n=>{if(l)window.__ft.push(n-l);l=n;if(window.__ft.length<400)requestAnimationFrame(t)};requestAnimationFrame(t)}")
        titles.append(self.answer(a, "50102", wait=200))
        a.wait_for_timeout(300)
        cap = a.locator(".cele.cap")
        self.ok("佔領成功！" in cap.inner_text() and "8 塊領地" in cap.inner_text() and "capture" in sfx(a)[-3:], "佔領：橫幅「佔領成功！你現在有 8 塊領地」＋號角聲")
        self.ok(a.evaluate("async()=>{const m=%s;return m.debug.fx.flag.visible&&m.debug.fx.active}" % MAP), "佔領：地圖上插旗、放煙火")
        self.shot(a, "captured")
        a.wait_for_timeout(1200)
        self.shot(a, "captured-fireworks")
        a.wait_for_timeout(1900)
        ft = sorted(a.evaluate("()=>window.__ft"))
        self.notes["fps_celebration"] = {"fps": round(1000 * len(ft) / sum(ft), 1), "p95ms": round(ft[int(len(ft) * .95)], 1)}
        a.wait_for_timeout(600)
        self.ok(a.locator(".cele").count() == 0 and a.evaluate("async()=>!%s.debug.fx.flag.visible" % MAP), "慶祝大約 3 秒，播完彩紙和旗子都收掉")
        self.ok(titles == ["答對了！", "答對了！", "佔領成功！"], "連續答對 3 題 → 佔領成功")
        self.ok(a.evaluate("document.activeElement.textContent") == "開寶箱" and a.locator(".question .q-foot .btn", has_text="找下一格").is_enabled(), "佔領後 Enter 預設是「開寶箱」，也可以直接按「找下一格」")
        g = bag("50102")
        self.ok((g["stars"], g["chests"]) == (3, 1) and "star" in sfx(a) and a.locator(".loot .st:not(.no)").count() == 3, "答對 3 題＝星星 3 顆（會飛到左上角），佔領 1 塊＝寶箱 1 個")
        a.keyboard.press("Escape")
        a.wait_for_timeout(1800)
        self.ok(not a.evaluate(SOUND)["ducked"], "回到地圖：音樂恢復原本的音量")
        self.shot(a, "game-8-tiles")
        # 錯題本：列出剛剛答錯的那一題，只能看；Esc 關掉
        e0 = player("50102")["energy"]
        a.get_by_role("button", name="錯題本").click()
        book = a.locator(".sheet.book")
        book.locator(".book-item").first.wait_for()
        item = book.locator(f'.book-item[data-id="{wrong_q["id"]}"]')
        self.ok(book.locator(".book-item").count() == 1 and item.locator(".full-en").inner_text() == wrong_q["fullEn"] and wrong_q["fullZh"] in item.inner_text()
                and wrong_q["tipZh"] in item.inner_text() and "錯 1 次" in item.inner_text() and item.locator(".why li").count() == 4, "錯題本：列出答錯的那一題，有正確句子、翻譯、原因、訣竅、錯 1 次")
        self.ok("還要練習 1 題" in book.inner_text() and item.locator(".badge-l").inner_text() == "再練習", "錯題本：還沒學會的題目標「再練習」")
        a.wait_for_timeout(300)
        self.shot(a, "mistakes")
        a.keyboard.press("Escape")
        a.wait_for_timeout(200)
        self.ok(a.locator(".sheet.book").count() == 0 and player("50102")["energy"] == e0, "錯題本：Esc 關掉，沒有扣能量")
        s1, k1 = player("50102"), {k for k, v in tiles().items() if v["owner"] == uid("50102")}
        self.ok((s1["tiles"], s1["correct"], s1["answered"], len(k1)) == (8, 3, 4, 8), f"資料庫：8 塊地、答對 3／答過 4、能量 {s1['energy']}")
        self.ok(s1["energy"] in range(267, 270), "能量＝300−4×15＋3×9＝267")
        # 景點說明
        mine = a.evaluate("async()=>{const m=(await import('/src/student/mapctl.js')).mapState.map;m.focus(5,9,{instant:true,distance:15});return 1}")
        a.wait_for_timeout(1200)
        lm = a.evaluate("async()=>{const m=(await import('/src/student/mapctl.js')).mapState.map,L=(await import('/@fs/'+%s)).LANDMARKS.find(l=>l.id==='market');m.focus(L.q,L.r,{instant:true,distance:15});await new Promise(r=>setTimeout(r,500));return m.screenOf(L.q,L.r)}" % json.dumps((ROOT / "functions/shared/world.js").as_posix()))
        a.mouse.click(lm["x"], lm["y"])
        a.locator(".fact").wait_for()
        a.wait_for_timeout(400)
        self.ok("超市" in a.locator(".fact").inner_text(), "點景點看到介紹")
        self.shot(a, "landmark")
        a.keyboard.press("Escape")
        a.wait_for_timeout(400)
        a.mouse.move(W * .55, H * .55)
        for _ in range(12):
            a.mouse.wheel(0, 400)
            a.wait_for_timeout(60)
        a.wait_for_timeout(1500)
        self.shot(a, "overview")
        hud = a.locator(".me").inner_text()
        ac.close()

        # 關掉瀏覽器 → 用新密碼再登入 → 進度一樣
        ac, a = self.page("50102 再登入")
        t0 = time.time()
        a.goto(SITE)
        a.locator("#sid").wait_for()
        self.login(a, "50102", "eses4837")
        a.locator(".hud").wait_for(timeout=90000)
        self.notes["relogin_to_map_s"] = round(time.time() - t0, 2)
        a.wait_for_timeout(1500)
        s2, k2 = player("50102"), {k for k, v in tiles().items() if v["owner"] == uid("50102")}
        same = all(s1[k] == s2[k] for k in ("tiles", "energy", "energyAt", "correct", "answered", "avatar", "home"))
        self.ok(same and k1 == k2, "重新登入：土地、能量、答題數、角色完全一樣")
        num = lambda s: re.findall(r"領地 (\d+)|答對 (\d+)／答過 (\d+)", s.replace("\n", " "))
        self.ok(num(hud) == num(a.locator(".me").inner_text()), "畫面上的數字也一樣")
        self.ok("上次登入：" in a.locator(".last").inner_text(), "顯示上次登入時間：" + a.locator(".last span").first.inner_text())
        a.locator(".book-btn .badge:not([hidden])").wait_for()
        a.get_by_role("button", name="錯題本").click()
        a.locator(".sheet.book .book-item").first.wait_for()
        self.ok(a.locator(".book-btn .badge").inner_text() == "1" and a.locator(f'.sheet.book .book-item[data-id="{wrong_q["id"]}"]').count() == 1, "重新登入：錯題本從後端讀回來，還是那一題")
        a.keyboard.press("Escape")
        self.shot(a, "relogin")

        # 第二位同學同時在線，看到 2 號佔地
        bc, b = self.page("50103")
        self.login(b, "50103", "eses0000")
        b.locator(".change").wait_for()
        b.keyboard.type("27182718")
        b.keyboard.press("Enter")
        b.locator(".heroes").wait_for()
        b.keyboard.press("3")
        b.locator(".heroes .primary").click()
        b.locator(".sheet").wait_for(timeout=90000)
        b.keyboard.press("Escape")
        rank = lambda p, seat: next((x for x in p.locator(".rank li").all_inner_texts() if f"{seat}號" in x), "")
        self.ok(rank(b, 2).split()[-1] == "8", "3 號進場就看到 2 號有 8 塊地")
        self.find_and_start(a)
        a.locator(".go").click()
        a.locator(".question").wait_for()
        for i in range(3):
            last = self.answer(a, "50102")
            if i < 2:
                a.keyboard.press("Enter")
                a.locator(".question:not(.done)").wait_for()
        self.ok(last == "佔領成功！", "2 號又佔領一塊")
        b.wait_for_function("()=>[...document.querySelectorAll('.rank li')].some(x=>/2號/.test(x.innerText)&&/9$/.test(x.innerText.trim()))", timeout=15000)
        new = next(k for k, v in tiles().items() if v["owner"] == uid("50102") and k not in k1)
        q, r = map(int, new.split("_"))
        owner = b.evaluate("async([q,r])=>{const m=(await import('/src/student/mapctl.js')).mapState.map;m.focus(q,r,{instant:true,distance:17});return m.tileInfo(q,r).owner}", [q, r])
        b.wait_for_timeout(1200)
        self.ok(owner == uid("50102"), "3 號沒有重新整理，地圖上那一格已經是 2 號的")
        self.shot(b, "seat3-sees-seat2")
        a.keyboard.press("Escape")

        # 挑戰同學：把 3 號改成加入 5 天、9 塊地，其中一塊緊貼 2 號
        ks = tiles()
        spot = a.evaluate("""async([own,taken,f])=>{const w=await import('/@fs/'+f);const D=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
          for(const k of own){const [q,r]=k.split('_').map(Number);for(const [a,b] of D){const x=q+a,y=r+b;if(w.ownable(x,y)&&!taken.includes(x+'_'+y))return [x,y]}}}""",
                          [[k for k, v in ks.items() if v["owner"] == uid("50102")], list(ks), (ROOT / "functions/shared/world.js").as_posix()])
        now = int(time.time() * 1000)
        p3 = player("50103")
        patch(f"classes/{CLS}/tiles/{spot[0]}_{spot[1]}", {"q": spot[0], "r": spot[1], "owner": uid("50103"), "seat": 3, "level": 1, "hits": {}, "updatedAt": now})
        patch(f"classes/{CLS}/players/{uid('50103')}", {"tiles": p3["tiles"] + 1, "joinedAt": now - 5 * 86400000})
        a.wait_for_timeout(800)
        pt = a.evaluate("async([q,r])=>{const m=(await import('/src/student/mapctl.js')).mapState.map;m.focus(q,r,{instant:true,distance:15});await new Promise(r=>setTimeout(r,700));return m.screenOf(q,r)}", spot)
        a.mouse.click(pt["x"], pt["y"])
        a.locator(".go:not([disabled])").wait_for()
        a.wait_for_timeout(300)
        self.ok("3號" in a.locator(".tile-card").inner_text(), "點到 3 號的地，可以挑戰")
        self.shot(a, "attack-card")
        a.locator(".go").click()
        a.locator(".question").wait_for()
        for i in range(3):
            last = self.answer(a, "50102")
            if i == 0:
                self.shot(a, "attack-hit")
            if i < 2:
                a.keyboard.press("Enter")
                a.locator(".question:not(.done)").wait_for()
        self.ok(last == "佔領成功！" and player("50102")["tiles"] == 10 and player("50103")["tiles"] == 7, "挑戰成功：2 號 10 塊、3 號剩 7 塊")
        b.locator(".toast", has_text="2號佔領了你的一塊地").wait_for(timeout=8000)
        self.ok(True, "3 號馬上收到「你的地被佔領」的提醒")
        self.ok(sfx(b)[-1:] == ["lost"], "3 號同時聽到輕輕的提醒音")
        self.shot(b, "seat3-lost-tile")
        a.keyboard.press("Escape")

        self.items(a, b, t)

        # 流暢度：遊戲中鏡頭一直移動
        perf = a.evaluate("""async()=>{const m=(await import('/src/student/mapctl.js')).mapState.map;const f=[];let l=performance.now(),s=l;
          await new Promise(ok=>{const t=n=>{f.push(n-l);l=n;const u=(n-s)/8000;m.focus(Math.round(2+16*u),Math.round(8+6*Math.sin(u*6)));u<1?requestAnimationFrame(t):ok()};requestAnimationFrame(n=>{l=s=n;requestAnimationFrame(t)})});
          f.sort((x,y)=>x-y);const st=m.getStats();return {fps:+(1000*f.length/f.reduce((x,y)=>x+y)).toFixed(1),p95ms:+f[Math.floor(f.length*.95)].toFixed(1),drawCalls:st.drawCalls,triangles:st.triangles,quality:st.quality,gpu:st.renderer}}""")
        self.notes["fps"] = perf
        self.ok(perf["fps"] >= float(os.environ.get("MIN_FPS", 30)), f"移動地圖 {perf['fps']} fps（{perf['gpu']}）")

        # 密碼錯 5 次 → 倒數 → 老師解鎖
        cc, c = self.page("50110")
        c.goto(SITE)
        self.expect = ["studentLogin"]
        for i in range(5):
            self.login(c, "50110", f"eses77{i:02d}")
            c.wait_for_function("(i)=>{const b=document.querySelector('.login .btn.primary'),n=document.querySelector('.login .note[role=alert]');return n&&!n.hidden&&b.textContent==='登入'&&(i<4?n.textContent.includes('還可以試 '+(4-i)):n.dataset.lock)}", arg=i)
        x = self.note(c)
        c.wait_for_timeout(2300)
        y = self.note(c)
        self.ok(re.search(r"[45]:\d\d", x) and x != y, "錯 5 次鎖住，倒數在走")
        self.ok(c.locator(".login .btn.primary").is_disabled(), "鎖住時不能按登入")
        self.shot(c, "locked")
        t.get_by_role("button", name="重新整理").click()
        t.locator('tr[data-sid="50110"] .tag.bad').wait_for()
        self.shot(t, "teacher-locked", full=True)
        t.get_by_role("button", name="解鎖 50110").click()
        t.locator('tr[data-sid="50110"] .tag.bad').wait_for(state="detached")
        c.get_by_role("button", name="老師幫我解鎖了").click()
        self.expect = []
        self.login(c, "50110", "eses0000")
        c.locator(".change").wait_for()
        self.ok(True, "老師解鎖後，學生馬上可以登入")
        cc.close()

        # 老師重設密碼 → 學生被登出、進度保留
        before = player("50102")
        self.expect = ["enterGame", "permission-denied", "Missing or insufficient permissions"]
        t.get_by_role("button", name="重設 50102 的密碼").click()
        t.wait_for_timeout(300)
        self.shot(t, "teacher-reset")
        t.locator("dialog").get_by_role("button", name="重設密碼").click()
        a.locator("#sid").wait_for(timeout=20000)
        a.wait_for_timeout(1200)
        self.ok("重設了密碼" in self.note(a), "老師重設密碼 → 學生自動回到登入畫面")
        self.shot(a, "thrown-out")
        self.expect = ["studentLogin"]
        self.login(a, "50102", "eses4837")
        a.wait_for_function("()=>document.querySelector('.login .note[role=alert]')?.textContent.includes('密碼不對')")
        self.ok(True, "舊密碼不能用了")
        self.expect = []
        self.login(a, "50102", "eses0000")
        a.locator(".change").wait_for()
        a.keyboard.type("16181618")
        a.keyboard.press("Enter")
        a.locator(".hud").wait_for(timeout=60000)
        after = player("50102")
        self.ok(all(before[k] == after[k] for k in ("tiles", "energy", "correct", "answered")), "換新密碼後，進度都還在")
        t.get_by_role("button", name="重設地圖").click()
        t.wait_for_timeout(300)
        self.shot(t, "teacher-map-reset")
        t.keyboard.press("Escape")
        # 登出
        a.get_by_role("button", name="登出").click()
        a.locator(".sheet").wait_for()
        self.shot(a, "logout")
        a.locator(".sheet .danger").click()
        a.locator("#sid").wait_for()
        a.reload()
        a.locator("#sid").wait_for()
        self.ok(True, "登出後重新整理，還是在登入畫面")
        for x in (ac, bc, tc):
            x.close()
        self.check()

    # ---------- 道具：抽獎、寶箱、商店、使用、圖鑑、帽子、老師開關 ----------
    def items(self, a, b, t):
        S, f = "50102", lambda k: a.locator(f'[data-f="{k}"]')
        goods = lambda g: (dict(g["items"]), g["coins"])
        num = lambda sel: int(a.locator(sel).inner_text())

        def open_panel(tab):
            a.keyboard.press("i")
            f(f"tab-{tab}").click()
            a.wait_for_timeout(500)

        def taken():  # 等獎品出現、按 Enter 收下
            a.locator(".prize-btns:not(.soon)").wait_for(timeout=20000)
            a.wait_for_timeout(420)
            out = a.locator(".prize").inner_text()
            a.keyboard.press("Enter")
            a.locator(".prize").wait_for(state="hidden")
            return out

        def use(item):
            f("tab-bag").click()
            f(f"item-{item}").click()
            f("use").click()

        g0 = bag(S)
        a.wait_for_function("(n)=>document.querySelector('.loot .more-st').textContent==n", arg=str(g0["stars"]))
        self.ok(g0["stars"] >= 9 and g0["chests"] == 3 and a.locator(".bag-btn .badge").is_visible(), f"左上角：星星 {g0['stars']} 顆、寶箱 {g0['chests']} 個，「道具」按鈕有紅點")
        self.shot(a, "items-hud")

        # 抽獎機：連點兩下只抽一次，停在後端決定的獎品
        open_panel("draw")
        self.shot(a, "items-machine")
        f("draw").dblclick()
        a.wait_for_timeout(900)
        self.shot(a, "items-spin")
        a.locator(".prize-btns:not(.soon)").wait_for(timeout=20000)
        g1 = bag(S)
        self.shot(a, "items-prize")
        taken()
        self.ok(g1["stars"] == g0["stars"] - 5 and g1["draws"] == 1 and g1["chests"] == 3 and goods(g1) != goods(g0), "抽獎機：連點兩下只扣 5 顆星、只抽 1 次，拿到 1 個獎")
        self.ok({"spin", "prize"} <= set(sfx(a)) or {"spin", "coins"} <= set(sfx(a)) or "prize3" in sfx(a) or "prize2" in sfx(a), "抽獎機有轉動和中獎的聲音")

        # 開寶箱：網路斷一下，自動用同一個編號再送一次，只會開一個
        sent = []

        def flaky(route):
            sent.append(route.request.post_data_json["data"].get("opId"))
            route.abort() if len(sent) == 1 else route.continue_()
        self.expect = ["drawPrize", "ERR_FAILED"]
        a.route("**/drawPrize", flaky)
        f("chest").click()
        a.wait_for_timeout(350)
        self.shot(a, "items-chest")
        taken()
        a.unroute("**/drawPrize")
        self.expect = []
        g2 = bag(S)
        self.ok(len(sent) == 2 and sent[0] and sent[0] == sent[1] and g2["chests"] == 2 and goods(g2) != goods(g1), "開寶箱：第一次網路失敗，自動用同一個編號重送，只開掉 1 個")
        f("chest").dblclick()
        taken()
        a.wait_for_timeout(300)
        self.ok(bag(S)["chests"] == 1 and a.locator(".prize").is_hidden(), "開寶箱：連點兩下也只開 1 個")
        a.keyboard.press("Escape")

        # 下面要固定的道具，直接寫進資料庫
        now = int(time.time() * 1000)
        field = {k: now for k in ("guava", "pomelo", "eggplant", "rice", "bittermelon")}
        patch(f"bags/{uid(S)}", {"items": {"guava": 2, "eggplant": 1, "inkstone": 1, "shield": 1}, "coins": 100, "seen": field, "stars": 0, "armed": None, "starBoost": 0, "extraChest": False, "openGate": False, "hat": None})
        patch(f"classes/{CLS}/players/{uid(S)}", {"energy": 120, "energyAt": now})
        a.wait_for_timeout(600)
        open_panel("shop")
        a.locator(".packc").first.wait_for()
        a.wait_for_function("()=>document.querySelector('.items-sheet').innerText.replace(/\\s/g,'').includes('你有100枚')")
        self.ok(f("buy-large").is_disabled() and "還差 200" in a.locator(".items-sheet").inner_text(), "商店：柚子幣不夠的道具包不能買，寫清楚還差多少")
        self.shot(a, "items-shop")
        f("buy-small").click()
        taken()
        g3 = bag(S)
        self.ok(50 <= g3["coins"] < 100 and sum(g3["items"].values()) >= 7, "商店：用 50 枚買小包，拿到 3 個道具")

        # 圖鑑和帽子
        f("tab-dex").click()
        a.wait_for_timeout(300)
        self.ok(f("hat-strawhat").inner_text() == "戴上" and a.locator(".dex .unseen").count() >= 3 and f("hat-stationcap").count() == 0, "圖鑑：田園套集滿可以戴斗笠，沒看過的是剪影")
        f("hat-strawhat").click()
        b.locator('.rank li', has_text="2號").locator('[data-hat="strawhat"]').wait_for(timeout=10000)
        a.wait_for_function("()=>document.querySelector('[data-f=\"hat-strawhat\"]').textContent==='拿下'", timeout=10000)
        self.ok(player(S)["hat"] == "strawhat", "戴上斗笠：3 號馬上在排行榜看到 2 號的斗笠")
        self.shot(a, "items-hat")

        # 吃芭樂
        e0, n0 = player(S)["energy"], bag(S)["items"]["guava"]
        use("guava")
        a.wait_for_function("()=>document.querySelector('.detail .fruit')?.innerText.includes('4')", timeout=10000)
        self.ok(player(S)["energy"] - e0 in (30, 31) and bag(S)["items"]["guava"] == n0 - 1, "吃珍珠芭樂：能量 +30，少 1 個，寫著今天還可以吃 4 個")
        # 一天最多 5 個：畫面還停在「4 個」時，同一個帳號在別處吃滿了 → 後端擋下來，水果不會少
        patch(f"bags/{uid(S)}", {"fruits": 5})
        n1, e1 = bag(S)["items"]["guava"], player(S)["energy"]
        self.expect = ["useItem"]
        f("use").click()
        a.locator(".toast.bad").wait_for()
        a.wait_for_function("()=>document.querySelector('.detail .note')?.innerText.includes('明天再吃')", timeout=10000)
        self.expect = []
        self.ok("最多吃 5 個" in a.locator(".toast.bad").inner_text() and "[" not in a.locator(".toast.bad").inner_text() and f("use").is_disabled() and bag(S)["items"]["guava"] == n1 and player(S)["energy"] == e1, "一天最多吃 5 個水果：第 6 個被擋下來，水果留著、能量不變，按鈕變成不能按並寫原因")
        self.shot(a, "items-fruit-limit")
        a.keyboard.press("Escape")

        # 題目裡用麻糬茄、螺溪石硯
        patch(f"bags/{uid(S)}", {"items": {"eggplant": 1, "inkstone": 1, "shield": 1}})
        open_panel("bag")
        a.wait_for_function("()=>document.querySelectorAll('.items-sheet .cell').length===3")
        a.keyboard.press("Escape")
        self.find_and_start(a)
        a.locator(".go").click()
        a.locator(".question").wait_for()
        a.wait_for_timeout(500)
        self.ok([x.get_attribute("data-item") for x in a.locator(".aid").all()] == ["eggplant", "inkstone"], "題目下面只列出現在能用的道具")
        self.shot(a, "items-aids")
        a.locator('.aid[data-item="eggplant"]').dblclick()
        a.locator(".opt.gone").wait_for()
        d = doc(f"pending/{uid(S)}")
        gone = a.evaluate("()=>[...document.querySelectorAll('.opt')].findIndex(o=>o.classList.contains('gone'))")
        self.ok(gone != d["order"].index(self.answers[d["questionId"]]) and a.locator(".opt.gone").count() == 1 and a.locator(".aid").count() == 0 and "eggplant" not in bag(S)["items"], "麻糬茄：灰掉 1 個錯的選項，一題只能用 1 個，其他道具收起來")
        self.shot(a, "items-eggplant")
        self.ok(self.answer(a, S) == "答對了！", "麻糬茄之後答對")
        a.keyboard.press("Enter")
        a.locator(".question:not(.done)").wait_for()
        a.wait_for_timeout(300)
        a.locator('.aid[data-item="inkstone"]').click()
        a.locator('.aid-on[data-aid="inkstone"]').wait_for()
        d, k0 = doc(f"pending/{uid(S)}"), player(S)["answered"]
        good = d["order"].index(self.answers[d["questionId"]])
        a.keyboard.press(str((good + 1) % 4 + 1))
        a.keyboard.press("Enter")
        a.locator(".once-more:not([hidden])").wait_for()
        a.wait_for_timeout(300)
        self.ok(a.locator(".question.done").count() == 0 and a.locator(".question .why").count() == 0 and a.locator(".opt").nth((good + 1) % 4).is_disabled() and player(S)["answered"] == k0, "螺溪石硯：第一次選錯只說「再選一次」，不公布答案、不算答錯")
        self.shot(a, "items-inkstone")
        self.ok(self.answer(a, S) == "答對了！", "第二次選對，照樣算答對")
        a.keyboard.press("Escape")
        a.wait_for_timeout(900)

        # 護盾：從背包選一塊地，Esc 可以反悔
        open_panel("bag")
        use("shield")
        a.locator(".pickbar:not([hidden])").wait_for()
        a.wait_for_timeout(700)
        self.shot(a, "items-pick")
        a.keyboard.press("Escape")
        self.ok(a.locator(".pickbar").is_hidden() and bag(S)["items"].get("shield") == 1, "護盾：選地的時候按 Esc 取消，道具還在")
        open_panel("bag")
        use("shield")
        a.locator(".pickbar:not([hidden])").wait_for()
        k = next(k for k, v in tiles().items() if v["owner"] == uid(S))
        q, r = map(int, k.split("_"))
        go = "async([q,r])=>{const m=%s;m.focus(q,r,{instant:true,distance:17});await new Promise(r=>setTimeout(r,800));return m.screenOf(q,r)}" % MAP
        pt = a.evaluate(go, [q, r])
        a.mouse.click(pt["x"], pt["y"])
        a.locator(".tile-card", has_text="圳水護盾保護中").wait_for()
        left = (tiles()[k].get("shieldUntil") or 0) - time.time() * 1000
        self.ok(23.9 * 3600000 < left <= 24.1 * 3600000 and "shield" not in bag(S)["items"], "護盾：點自己的地就放上去，保護 24 小時")
        a.wait_for_timeout(500)
        self.shot(a, "items-shield")
        b.wait_for_function("async()=>%s.debug.itemFx.counts.shields>0" % MAP, timeout=10000)
        pt = b.evaluate(go, [q, r])
        b.mouse.click(pt["x"], pt["y"])
        b.locator(".tile-card", has_text="圳水護盾").wait_for()
        self.ok(b.locator(".go:not([disabled])").count() == 0, "3 號的地圖上看得到那個護盾，點下去寫著有護盾，不能挑戰")
        b.wait_for_timeout(400)
        self.shot(b, "items-seat3-sees-shield")
        b.keyboard.press("Escape")
        a.keyboard.press("Escape")

        # 老師關掉道具：學生畫面馬上變，答對也不給星星；打開後東西都還在
        before = goods(bag(S))
        sw = t.locator("#items-switch")
        self.ok(sw.get_attribute("aria-checked") == "true" and "都會留著" in t.locator(".items-card", has=t.locator("#items-switch")).inner_text(), "老師後台：「道具：開放」，寫明道具會留著")
        sw.click()
        a.locator(".chips .off").wait_for(timeout=10000)
        self.ok(sw.get_attribute("aria-checked") == "false" and "道具：關閉" in sw.inner_text(), "老師關閉道具，學生不用重新整理就看到「道具暫停中」")
        self.shot(t, "items-teacher-off")
        open_panel("draw")
        self.ok(f("draw").is_disabled() and f("chest").is_disabled() and "老師" in a.locator(".items-sheet").inner_text(), "關閉時：抽獎和寶箱不能按，面板上寫清楚原因")
        self.shot(a, "items-off")
        a.keyboard.press("Escape")
        stars = bag(S)["stars"]
        self.find_and_start(a)
        a.locator(".go").click()
        a.locator(".question").wait_for()
        a.wait_for_timeout(300)
        self.ok(a.locator(".aid").count() == 0, "關閉時：題目下面沒有道具")
        self.answer(a, S)
        self.ok(bag(S)["stars"] == stars and a.locator(".gain.star").count() == 0, "關閉時：答對也不會得到星星")
        a.keyboard.press("Escape")
        sw.click()
        a.locator(".chips .off").wait_for(state="detached", timeout=10000)
        self.ok(goods(bag(S)) == before, "老師再打開：道具和柚子幣一個都沒有少")
        patch(f"classes/{CLS}/players/{uid(S)}", {"energy": 200, "energyAt": int(time.time() * 1000)})

    def check(self):
        cc, p = self.page("check", permissions=["microphone", "clipboard-read", "clipboard-write"])
        # 檢查頁只看這幾個網址「有沒有回應」，首頁本來就是 404（firebase-config.js 填了專案之後多一個 cloudfunctions.net）
        self.expect = ["https://identitytoolkit.googleapis.com/", "https://firestore.googleapis.com/", "https://securetoken.googleapis.com/", ".cloudfunctions.net/"]
        p.goto(SITE + "check.html")
        p.get_by_role("button", name="開始檢查").wait_for()
        self.shot(p, "check-start")
        p.get_by_role("button", name="開始檢查").click()
        p.locator(".mapbox[data-phase=run]").wait_for(timeout=100000)
        p.wait_for_timeout(4000)
        self.shot(p, "check-map")
        p.get_by_role("button", name="播放測試音").wait_for(timeout=120000)
        p.get_by_role("button", name="播放測試音").click()
        p.locator(".btn.yes:not([disabled])").click()
        p.get_by_role("button", name="打開麥克風").click()
        p.get_by_role("button", name="錄音 3 秒").click()
        p.locator(".btn.yes:not([disabled])").wait_for(timeout=20000)
        self.shot(p, "check-mic")
        p.locator(".btn.yes").click()
        p.locator(".result").wait_for()
        p.locator("#pc").fill("12")
        self.shot(p, "check-result")
        rows = {x.get_attribute("data-id"): (x.get_attribute("data-state"), x.locator("div span").inner_text()) for x in p.locator(".result li").all()}
        self.notes["check"] = rows
        self.ok(len(rows) == 8 and all(rows[k][0] == "ok" for k in ("gpu", "net", "load", "fps", "speaker", "mic")), f"檢查頁跑到結果卡：載入 {rows['load'][1]}、{rows['fps'][1]}")
        self.expect = []
        cc.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--size", default="1366x768,1920x1080")
    ap.add_argument("--shots", default=os.path.join(tempfile.gettempdir(), "ershui-land-shots"))
    ap.add_argument("--official", action="store_true")
    o = ap.parse_args()
    shots = Path(o.shots)
    shots.mkdir(parents=True, exist_ok=True)
    answers, bad, notes = bank(), 0, {}
    for size in o.size.split(","):
        st = Stack(o.official)
        print(next(x for x in st.log if x.startswith("READY")))
        try:
            with sync_playwright() as pw:
                b = pw.chromium.launch(channel="chromium", args=GPU)
                run = Run(b, tuple(map(int, size.split("x"))), shots, answers)
                try:
                    run.go()
                    run.ok(not run.errors, "瀏覽器主控台沒有錯誤")
                except Exception as e:
                    bad += 1
                    print(f"失敗：{type(e).__name__} {str(e)[:1500]}")
                    for i, p in enumerate([p for c in b.contexts for p in c.pages]):
                        try:
                            p.screenshot(path=str(shots / f"FAIL-{size}-{i}.png"), timeout=15000)
                        except Exception:
                            pass
                print("主控台：", *(run.errors or ["（沒有）"]), sep="\n  ")
                notes[size] = run.notes
                b.close()
            print("\n".join(x for x in st.log if x.startswith("[")))
        finally:
            st.close()
    print("\n量測：" + json.dumps(notes, ensure_ascii=False, indent=1))
    print("結果：" + ("全部通過" if not bad else f"{bad} 次沒有通過"))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
