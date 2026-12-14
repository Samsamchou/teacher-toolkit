# -*- coding: utf-8 -*-
"""出題編輯器＋6 種題型：老師真的做題目、試答、發布、指派；學生馬上抽到、用滑鼠和鍵盤作答。

  python tests/e2e/bank.py [--size 1366x768] [--shots 資料夾]

語音和 AI 評分用本機的假服務（tests/local/win-voice.mjs），不連網路、不花錢。
"""
import argparse, re, sys, tempfile, os
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import run as R
from run import Stack, Run, doc, player, uid, GPU, CLS, SITE, ROOT
from playwright.sync_api import sync_playwright

PIC = ROOT / "site" / "samples-media"
TYPES = ["choice", "listen", "drag", "fill", "spell", "speak"]
wrap0 = R._wrap
R._wrap = lambda v: {"arrayValue": {"values": [wrap0(x) for x in v]}} if isinstance(v, list) else wrap0(v)
only = lambda *t: R.patch(f"classes/{CLS}", {"typesOff": [x for x in TYPES if x not in t]})



def put_blank(page, root, i, w, typing=False):
    """填充的第 i 格打字：單字、片語是一格一個字母（點第一格再打字，空白鍵跳下一個字），句子是一個輸入框"""
    box = page.locator(root + " .gapbox").nth(i)
    if box.locator(".lb").count():
        for c in box.locator(".lb").all():
            c.fill("")
        box.locator(".lb").first.click()
        page.keyboard.type(w.strip())
    elif typing:
        box.locator("input").click()
        page.keyboard.type(w)
    else:
        box.locator("input").fill(w)

class Bank(Run):
    def fits(self, p, name, pick=".q-body"):
        """整頁不用捲；作答區放得下"""
        o = p.evaluate("""(s)=>{const b=document.querySelector(s),f=document.querySelector('.q-foot')?.getBoundingClientRect();
          return [b.scrollHeight-b.clientHeight,b.scrollWidth-b.clientWidth,document.documentElement.scrollHeight-innerHeight,f?f.bottom-innerHeight:0]}""", pick)
        self.ok(max(o) <= 1, f"{name}：畫面放得下，不用捲動 {o}")

    # ---------- 老師出題 ----------
    def new(self, t, zh, unit="U4"):
        t.get_by_role("button", name="＋ 出新題目").click()
        t.locator(".type", has_text=zh).click()
        t.locator("label.f", has_text="冊次").locator("select").select_option("HWG5")
        t.locator("label.f", has_text="單元").locator("select").select_option(unit)

    def f(self, t, label, value):
        t.locator("label.f").filter(has=t.locator("b", has_text=re.compile("^" + re.escape(label)))).locator("input,textarea").fill(value)

    def up(self, t, loc, name):
        loc.locator("input[type=file]").set_input_files(str(PIC / name))

    def explain(self, t, en, zh, why):
        self.f(t, "完整的正確句子", en)
        self.f(t, "中文意思", zh)
        self.f(t, "為什麼（中文）", why)

    def publish(self, t, name, answer):
        pub = t.locator(".ed-foot .primary")
        self.ok(pub.is_disabled(), f"{name}：還沒試答，不能發布")
        t.locator(".ed-foot").get_by_role("button", name="試答", exact=True).click()
        t.locator(".question.trial").wait_for()
        answer()
        self.shot(t, f"ed-{name}")
        t.locator(".question.trial .q-foot .primary").click()
        t.locator(".question.trial .result.good").wait_for()
        pub.click()
        t.locator(".bank-page").wait_for()
        self.ok("發布了" in t.locator(".toast").inner_text(), f"{name}：試答正確，發布成功")

    def cards(self, p, *texts):
        for x in texts:
            p.locator(".question .bank .card-tile").filter(has_text=re.compile(f"^{re.escape(x)}$")).first.click()

    def drag(self, p, text, slot):
        a = p.locator(".question .bank .card-tile").filter(has_text=re.compile(f"^{re.escape(text)}$")).first.bounding_box()
        b = p.locator(f".question [data-slot='{slot}']").bounding_box()
        p.mouse.move(a["x"] + a["width"] / 2, a["y"] + a["height"] / 2)
        p.mouse.down()
        p.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2 + 6, steps=8)
        p.mouse.up()

    def teacher(self, t):
        t.goto(SITE + "teacher.html")
        with t.expect_popup() as pop:
            t.get_by_role("button", name="用 Google 帳號登入").click()
        g = pop.value
        g.wait_for_load_state("load")
        g.locator("#add-account-button").click()
        g.wait_for_timeout(300)
        g.locator("#email-input").fill("teacher@example.com")
        g.locator("#sign-in, #main-form button[type=submit]").first.click()
        for _ in range(8):  # 電腦很忙時，模擬器的小視窗第一下可能沒反應
            t.wait_for_timeout(2000)
            if g.is_closed():
                break
            try:
                g.locator("#sign-in, #main-form button[type=submit]").first.click(timeout=3000)
            except Exception:
                pass
        t.locator("#mk-cls").fill("501")
        t.locator("#mk-seats").fill("1-4")
        t.get_by_role("button", name="建立 4 個帳號").click()
        t.locator('tr[data-sid="50104"]').wait_for()
        t.get_by_role("button", name="開放首次登入").click()
        t.locator(".first.on").wait_for()
        self.shot(t, "class")

        t.locator("[data-tab=bank]").click()
        t.locator(".bank-page").wait_for()
        self.ok("共 40 題" in t.locator(".b-head p").inner_text() or re.search(r"共 \d+ 題，已發布 \d+ 題", t.locator(".b-head p").inner_text()), "題庫分頁打開：" + t.locator(".b-head p").inner_text())
        self.ok(re.search(r"今天全校口說 AI 評分 \d+／600 次", t.locator(".speak-today").inner_text()), "題庫頁看得到今天全校口說 AI 評分次數：" + t.locator(".speak-today").inner_text())
        self.shot(t, "bank-start")

        # 1 選擇題：圖片＋2 個選項
        self.new(t, "選擇")
        self.f(t, "題目說明", "How many elephants are there?")
        self.up(t, t.locator(".f > .drop"), "h5u4-02.jpg")
        t.locator(".f > .drop.has").wait_for()
        for i, (x, why) in enumerate([("There are two elephants.", ""), ("There is two elephants.", "兩隻要用 are。"), ("There are two elephant.", "elephant 要加 s。"), ("There is one elephant.", "圖裡有兩隻。")]):
            t.locator(f'[aria-label="選項 {i+1}"]').fill(x)
            if why:
                t.locator(f'[aria-label="選項 {i+1} 為什麼不對"]').fill(why)
        t.locator(".op input[type=radio]").first.check()
        self.explain(t, "There are two elephants.", "有兩隻大象。", "兩隻是複數，所以用 There are。")
        t.wait_for_timeout(500)
        self.publish(t, "choice", lambda: t.locator(".question.trial .opt", has_text="There are two elephants.").click())
        self.ok(t.locator(".q-row", has_text="There are two elephants.").count() == 1, "發布後題庫列表看得到這一題")

        # 2 聽力：打字產生語音＋2 張圖片選項
        self.new(t, "聽力")
        t.get_by_label("要唸的英文").fill("There are three lions.")
        t.get_by_role("button", name="產生語音").click()
        t.locator(".a-now").wait_for()
        self.ok(t.evaluate("()=>new Promise(ok=>{const a=document.querySelector('.a-now audio');const f=()=>ok(a.duration>1);a.readyState?f():(a.onloadedmetadata=f,a.onerror=()=>ok(false))})"), "聽力：打英文就自動產生語音，真的播得出來")
        while t.locator(".op").count() > 2:
            t.locator('[aria-label^="刪除選項"]').last.click()
        for i, name in enumerate(["lions.jpg", "lion.jpg"]):
            self.up(t, t.locator(".op").nth(i), name)
            t.locator(".op").nth(i).locator(".drop.has").wait_for()
        t.locator('[aria-label="選項 2 為什麼不對"]').fill("這裡只有一隻。")
        t.locator(".op input[type=radio]").first.check()
        self.explain(t, "There are three lions.", "有三隻獅子。", "聽到 three lions，所以選三隻。")
        good = t.locator(".op").nth(0).locator("img").get_attribute("src")
        self.publish(t, "listen", lambda: t.locator(f'.question.trial .opt:has(img[src="{good}"])').click())

        # 3 拖放：填空格
        self.new(t, "拖放")
        self.up(t, t.locator(".f > .drop"), "h5u4-12.jpg")
        t.locator(".f > .drop.has").wait_for()
        self.f(t, "句子（一行一句）", "A: How many lions [are] there?\nB: There are six [lions].")
        self.f(t, "多餘的字卡", "is / lion")
        self.explain(t, "How many lions are there? There are six lions.", "有幾隻獅子？有六隻獅子。", "六隻是複數，用 are。")
        self.publish(t, "blank", lambda: (self.drag(t, "are", 0), self.drag(t, "lions", 1)))

        # 4 拖放：圖字配對
        self.new(t, "拖放")
        t.get_by_role("radiogroup", name="拖放種類").get_by_role("radio").nth(2).click()
        for i, (pic, word) in enumerate([("zebras.jpg", "zebras"), ("turtle.jpg", "turtle"), ("koala.jpg", "koala"), ("monkeys.jpg", "monkeys")]):
            self.up(t, t.locator(".pair").nth(i), pic)
            t.locator(".pair").nth(i).locator(".drop.has").wait_for()
            t.locator(".pair").nth(i).locator("input.field").fill(word)
        self.explain(t, "zebras, turtle, koala, monkeys", "斑馬、烏龜、無尾熊、猴子", "兩隻以上，單字後面加 s。")
        def match():
            for i, w in enumerate(["zebras", "turtle", "koala", "monkeys"]):
                self.drag(t, w, i)
        self.publish(t, "match", match)

        # 5 填充
        self.new(t, "填充")
        self.up(t, t.locator(".f > .drop"), "h5u4-14.jpg")
        t.locator(".f > .drop.has").wait_for()
        self.f(t, "句子（一行一句）", "A: How many pandas are there?\nB: There [is] one [panda].")
        ta = t.locator("label.f", has_text="句子（一行一句）").locator("textarea")
        ta.evaluate("e=>e.setSelectionRange(12,18)")
        t.get_by_role("button", name="把選取的字變成空格").click()
        self.ok(ta.input_value().startswith("A: How many [pandas] are there?"), "填充：選取單字按一下就變成空格")
        self.explain(t, "How many pandas are there? There is one panda.", "有幾隻貓熊？有一隻貓熊。", "只有一隻，所以用 There is one panda。")
        def fill():
            for i, w in enumerate(["pandas", "is", "panda"]):
                put_blank(t, ".question.trial", i, w)
        self.publish(t, "fill", fill)

        # 6 拼字：一張卡一個字母，自動配多餘的字母
        self.new(t, "拼字")
        self.up(t, t.locator(".f > .drop"), "elephant.jpg")
        t.locator(".f > .drop.has").wait_for()
        self.f(t, "單字", "elephant")
        # 新題目預設 Spell the word（一張卡一個字母）：自動配 4 個容易搞混的多餘字母（這種要有發音才能發布，線上小考的測試會測）
        extra = t.locator("label.f", has_text="多餘的字母").locator("input").input_value().split(" / ")
        self.ok(len(extra) == 4 and all(len(x) == 1 for x in extra), f"拼字：自動配好 4 個多餘的字母 {extra}")
        # 改成音節卡：自動拆
        t.get_by_role("radio", name="音節卡（一張卡幾個字母）").click()
        tiles = t.locator("label.f", has_text="字母卡").locator("input").input_value().split(" / ")
        self.ok("".join(tiles) == "elephant" and len(tiles) > 2, f"拼字：音節卡自動拆好 {tiles}")
        self.explain(t, "elephant", "大象", "ph 唸 /f/。")
        self.publish(t, "spell", lambda: t.keyboard.type("elephant", delay=40))

        # 7 口說
        self.new(t, "口說")
        self.f(t, "學生看著唸", "How many koalas are there?")
        self.explain(t, "How many koalas are there?", "有幾隻無尾熊？", "koalas 的 s 唸 /z/。")
        def talk():
            t.locator(".question.trial .mic").click()
            t.locator(".question.trial .mic.on").wait_for()
            t.wait_for_timeout(1500)
            t.locator(".question.trial .mic.on").click()
            t.locator(".question.trial .mic-msg.ok").wait_for()
        self.publish(t, "speak", talk)
        self.shot(t, "bank-done")

        # 草稿：沒存檔會先問；存了以後學生抽不到
        self.new(t, "填充")
        self.f(t, "句子（一行一句）", "DRAFT [one].")
        t.locator("[data-tab=class]").click()
        t.locator("dialog[open]").wait_for()
        self.ok("還沒有存檔" in t.locator("dialog[open]").inner_text(), "還沒存檔就離開：先問一聲")
        t.locator("dialog[open]").get_by_role("button", name="取消").click()
        t.get_by_role("button", name="存草稿").click()
        t.get_by_role("button", name="已存檔").wait_for()
        t.get_by_role("button", name="回題庫").click()
        self.ok(t.locator(".q-row.draft").count() == 1, "草稿存好了，列表標「草稿」")

        # 指派：只開 HWG5 Unit 4
        t.locator("[data-tab=assign]").click()
        t.locator(".assign").wait_for()
        t.locator(".assign .books button", has_text="HWG5").click()
        t.locator(".assign .unit", has_text="Unit 4").click()
        self.shot(t, "assign")
        t.get_by_role("button", name="儲存並開放").click()
        t.get_by_role("button", name="已經儲存").wait_for()
        self.ok(doc(f"classes/{CLS}").get("units") == ["HWG5-U4"], "指派：501 班只開放 HWG5 Unit 4")

    # ---------- 學生作答 ----------
    def begin(self, p):
        """從地圖開始一題"""
        if p.locator(".question").count():
            p.keyboard.press("Escape")
            p.wait_for_timeout(300)
        p.get_by_role("button", name="幫我找一格").click()
        p.locator(".go:not([disabled])").wait_for()
        p.wait_for_timeout(700)
        p.locator(".go").dblclick()
        p.locator(".question:not(.done)").wait_for()
        p.wait_for_timeout(700)

    def result(self, p):
        p.locator(".question.done").wait_for()
        p.wait_for_timeout(400)
        return p.locator(".r-title b").inner_text()

    def student(self, a, t):
        a.goto(SITE)
        self.login(a, "50102", "eses0000")
        a.locator(".change").wait_for()
        a.keyboard.type("4837")
        a.keyboard.type("4837")
        a.wait_for_timeout(200)
        a.keyboard.press("Enter")
        a.locator(".heroes").wait_for()
        a.keyboard.press("1")
        a.locator(".heroes .primary").click()
        a.locator(".sheet").wait_for(timeout=90000)
        a.keyboard.press("Escape")
        a.wait_for_timeout(2000)
        pend = lambda: doc(f"pending/{uid('50102')}")
        energy = lambda: player("50102")["energy"]
        # 線上小考的題目也在 HWG5 Unit 4：這個測驗只要抽到老師剛剛做的題目，先把小考題停用
        # 練習題（data/practice.js，例如 h5u4-01）也一樣
        for f, pat in (("papers.js", r'"(hwg5u4a_\w+)"'), ("practice.js", r'"id": "(h5u4-\d+)"')):
            src = ROOT / "functions" / "data" / f
            if src.exists():
                for qid in sorted(set(re.findall(pat, src.read_text(encoding="utf-8")))):
                    R.patch(f"questions/{qid}", {"status": "off"})
        R.patch("config/bank", {"v": 99999})

        # 填充最高：一題 75 點，直接佔領空地
        only("fill")
        self.begin(a)
        self.shot(a, "stu-fill")
        self.fits(a, "填充")
        self.ok("扣 75 點" in a.locator(".q-head").inner_text(), "填充題上面寫「扣 75 點」")
        for i, w in enumerate(["PANDAS", " is ", "panda"]):
            put_blank(a, ".question", i, w, typing=True)
        a.keyboard.press("Enter")
        self.ok(a.evaluate("()=>[...document.querySelectorAll('.question .gap')].every(i=>i.scrollWidth<=i.clientWidth+1)"), "填充：打大寫也看得到整個字")
        self.ok(self.result(a) == "佔領成功！", "填充：只用鍵盤作答，大小寫和空白不計較，一題就佔領")
        self.ok(doc(f"bags/{uid('50102')}")["stars"] == 2, "填充：得到 2 顆星星")
        self.fits(a, "填充解說")
        self.shot(a, "stu-fill-done")

        # 答錯：標出哪一格錯
        self.begin(a)
        for i, w in enumerate(["pandas", "are", "panda"]):
            put_blank(a, ".question", i, w)
        a.locator(".question .submit").click()
        self.ok(self.result(a) == "差一點！" and a.locator(".question .gapbox:has(.wrong)").count() == 1 and "第 2 格" in a.locator(".question .why.gaps").inner_text(), "填充答錯：標出第 2 格，寫出正確答案")
        self.shot(a, "stu-fill-wrong")
        a.locator(".got-it:not([disabled])").click()

        # 聽力
        only("listen")
        self.begin(a)
        self.ok("three lions" not in a.locator(".question").inner_text() and "audio" in pend()["x"], "聽力：畫面沒有洩漏聽力原文")
        a.keyboard.press("Space")
        a.locator(".question .play.on").wait_for()
        self.shot(a, "stu-listen")
        self.fits(a, "聽力")
        a.keyboard.press(str(pend()["order"].index(0) + 1))
        a.keyboard.press("Enter")
        self.ok(self.result(a) == "答對了！", "聽力：空白鍵播放、數字鍵選圖，答對")
        self.fits(a, "聽力解說")
        self.shot(a, "stu-listen-done")

        # 拖放（填空格和配對各做一次；兩題輪流出）
        only("drag")
        seen = set()
        for _ in range(4):
            self.begin(a)
            mode = pend()["x"]["mode"]
            if mode not in seen:
                self.fits(a, f"拖放 {mode}")
            if mode == "blank":
                self.drag(a, "are", 0)
                self.shot(a, "stu-blank")
                self.drag(a, "lions", 1)
            else:
                for i, w in enumerate(["zebras", "turtle", "koala", "monkeys"]):
                    self.drag(a, w, i)
                self.shot(a, "stu-match")
            a.locator(".question .submit").click()
            got = self.result(a)
            if mode not in seen:
                self.ok(got in ("答對了！", "佔領成功！"), f"拖放 {mode}：用滑鼠拖，答對")
                self.fits(a, f"拖放 {mode} 解說")
                self.shot(a, f"stu-{mode}-done")
            seen.add(mode)
            if len(seen) == 2:
                break
        self.ok(seen == {"blank", "match"}, "兩種拖放題都抽得到，不會一直重複同一題")

        # 拼字：鍵盤打字
        only("spell")
        self.begin(a)
        self.fits(a, "拼字")
        a.keyboard.type("elephant", delay=40)
        self.shot(a, "stu-spell")
        a.keyboard.press("Enter")
        self.ok(self.result(a) in ("答對了！", "佔領成功！"), "拼字：直接用鍵盤打，答對")
        self.fits(a, "拼字解說")
        self.shot(a, "stu-spell-done")

        # 口說
        only("speak")
        self.begin(a)
        self.fits(a, "口說")
        self.shot(a, "stu-speak")
        a.locator(".question .mic").click()
        a.locator(".question .mic.on").wait_for()
        a.wait_for_timeout(1500)
        self.shot(a, "stu-speak-rec")
        a.locator(".question .mic.on").click()
        a.locator(".question .mic-msg.ok").wait_for()
        a.locator(".question .submit").click()
        self.ok(self.result(a) in ("答對了！", "佔領成功！") and "92" in a.locator(".question .score").inner_text(), "口說：錄音、送出、看到分數")
        self.fits(a, "口說解說")
        self.shot(a, "stu-speak-done")
        self.ok(len(str(doc(f"attempts/{self.last_attempt()}"))) < 4000, "口說：資料庫沒有存錄音")

        # 麥克風拔掉：兩次都找不到 → 自動換一題，能量不變
        only("speak", "fill")
        for _ in range(6):
            self.begin(a)
            if pend()["x"]["type"] == "speak":
                break
            for i, w in enumerate(["pandas", "is", "panda"]):
                put_blank(a, ".question", i, w)
            a.locator(".question .submit").click()
            self.result(a)
        self.ok(pend()["x"]["type"] == "speak", "又抽到口說題")
        e0 = energy()
        a.evaluate("()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('no mic','NotFoundError')}}")
        a.locator(".question .mic").click()
        a.locator(".question .mic-msg.bad").wait_for()
        self.shot(a, "stu-nomic")
        self.ok("找不到麥克風" in a.locator(".question .mic-msg").inner_text(), "麥克風拔掉：說明找不到麥克風，可以再試或換一題")
        a.locator(".question").get_by_role("button", name="換一題").click()
        a.locator(".question .gapbox").first.wait_for()
        self.shot(a, "stu-swapped")
        self.ok(pend()["x"]["type"] == "fill" and energy() == e0 and doc(f"speak/{uid('50102')}")["broken"] == 1, f"麥克風拔掉：自動換成填充題，能量沒有變（{e0}）")
        a.keyboard.press("Escape")

        # 指派的單元：抽 12 題都是 HWG5 Unit 4；草稿不會出現
        only(*TYPES)
        ids = {q["id"]: q for q in t.evaluate("""async()=>{const {call}=await import('/src/common/api.js');return (await call('teacherBank',{})).questions.map(({id,book,unit,status,type})=>({id,book,unit,status,type}))}""")}
        rec = [ids[k] for k in pend()["recent"]]
        self.ok(len(rec) >= 6 and all(q["book"] == "HWG5" and q["unit"] == "U4" and q["status"] == "live" for q in rec), f"這位學生抽到的 {len(rec)} 題都是 HWG5 Unit 4，沒有草稿")

        # 錯題本看得到填充題
        a.get_by_role("button", name="錯題本").click()
        a.locator(".book-item").first.wait_for()
        a.wait_for_timeout(300)
        self.ok(a.locator(".book-item", has_text="panda").count() == 1, "錯題本：填充題也在裡面")
        a.locator(".book-item summary").first.click() if a.locator(".book-item[open]").count() == 0 else None
        self.shot(a, "stu-book")
        a.keyboard.press("Escape")

    def last_attempt(self):
        rows = R._req(f"{R.DB}/attempts?pageSize=300").get("documents", [])
        return max(rows, key=lambda d: d["createTime"])["name"].split("/")[-1]

    def teacher_again(self, t):
        """改已發布的題目：先存著不影響學生，發布修改才換；停用後抽不到"""
        t.locator("[data-tab=bank]").click()
        t.locator(".bank-page").wait_for()
        t.locator(".find").fill("pandas")
        row = t.locator(".q-row", has_text="[pandas]")
        self.ok("答過" in row.inner_text(), "題庫看得到答題統計：" + row.locator(".q-stat small").inner_text())
        row.get_by_role("button", name="編輯").click()
        self.f(t, "中文意思", "有幾隻貓熊？只有一隻。")
        t.get_by_role("button", name="先存起來").click()
        t.get_by_role("button", name="已存檔").wait_for()
        t.get_by_role("button", name="回題庫").click()
        self.ok("有修改沒發布" in t.locator(".q-row", has_text="[pandas]").inner_text(), "改了已發布的題目：標「有修改沒發布」，學生先看到舊的")
        t.locator(".q-row", has_text="[pandas]").get_by_role("button", name="停用").click()
        t.locator(".q-row.off", has_text="[pandas]").wait_for()
        self.ok(True, "停用題目")
        self.shot(t, "bank-off")

    def go(self):
        print(f"\n=== {self.size[0]}x{self.size[1]} ===")
        tc, t = self.page("teacher", permissions=["microphone"])
        self.teacher(t)
        ac, a = self.page("50102", permissions=["microphone"])
        self.student(a, t)
        self.teacher_again(t)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--size", default="1366x768")
    ap.add_argument("--shots", default=os.path.join(tempfile.gettempdir(), "ershui-land-bank"))
    o = ap.parse_args()
    Path(o.shots).mkdir(parents=True, exist_ok=True)
    bad = 0
    for size in o.size.split(","):
        st = Stack(False)
        try:
            with sync_playwright() as pw:
                b = pw.chromium.launch(channel="chromium", args=GPU)
                r = Bank(b, tuple(map(int, size.split("x"))), Path(o.shots), {})
                try:
                    r.go()
                    r.ok(not r.errors, "瀏覽器主控台沒有錯誤")
                except Exception as e:
                    bad += 1
                    print(f"失敗：{type(e).__name__} {str(e)[:1500]}")
                    import traceback; traceback.print_exc(limit=-3)
                    for i, p in enumerate([p for c in b.contexts for p in c.pages]):
                        p.screenshot(path=str(Path(o.shots) / f"FAIL-{size}-{i}.png"))
                print("主控台：", *(r.errors or ["（沒有）"]), sep="\n  ")
                b.close()
            print("\n".join(x for x in st.log if x.startswith("[")))
        finally:
            st.close()
    print("結果：" + ("全部通過" if not bad else f"{bad} 次沒有通過"))
    sys.exit(1 if bad else 0)
