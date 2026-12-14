# -*- coding: utf-8 -*-
"""截止時間：真的瀏覽器跑一次（要先開好 node tests/local/stack.mjs --seed）。

  python tests/e2e/until.py <截圖資料夾>

老師：小考設 1 星期後截止、指派任務設 1 天後截止 → 學生看得到 → 把時間改成已過期（直接改模擬器的資料）→
老師看到「已截止」和「延長 1 天」、學生不能開始 → 延長 1 天 → 取消指派。有一項不對或主控台有錯誤就以代碼 1 結束。
"""
import json, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
SITE = "http://localhost:5179/"
DOCS = "http://127.0.0.1:8180/v1/projects/demo-ershui-land/databases/(default)/documents/"
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
bad, errors, ok = [], [], []


def check(name, cond, more=""):
    (ok if cond else bad).append(name); print(("✔ " if cond else "✖ ") + name + (f"　{more}" if more and not cond else ""))


def watch(p, tag):
    p.on("console", lambda m: m.type == "error" and errors.append(f"{tag}: {m.text}"))
    p.on("pageerror", lambda e: errors.append(f"{tag}: {e}"))


def patch(path, field, ms):
    """直接改模擬器裡的一個數字欄位（用管理者身分）"""
    req = urllib.request.Request(DOCS + path + f"?updateMask.fieldPaths={field}", method="PATCH", data=json.dumps({"fields": {field: {"integerValue": str(ms)}}}).encode(),
                                 headers={"content-type": "application/json", "authorization": "Bearer owner"})
    urllib.request.urlopen(req).read()


def teacher(b):
    t = b.new_page(viewport={"width": 1366, "height": 768}); watch(t, "老師")
    t.goto(SITE + "teacher.html")
    with t.expect_popup() as pop:
        t.get_by_role("button", name="用 Google 帳號登入").click()
    g = pop.value; g.wait_for_load_state("load")
    if g.locator("text=teacher@example.com").count():
        g.locator("text=teacher@example.com").first.click()
    else:
        g.locator("#add-account-button").click(); g.wait_for_timeout(300)
        g.locator("#email-input").fill("teacher@example.com"); g.locator("#sign-in, #main-form button[type=submit]").first.click()
    t.locator("header.top").wait_for(timeout=30000)
    return t


def open_assign(t):
    t.locator("[data-tab=assign]").click(); t.wait_for_timeout(500)
    t.locator("text=501").first.click(); t.locator(".t-assign .ta-row").first.wait_for(timeout=60000)
    t.locator(".assign .step").first.wait_for(timeout=60000)


def student(b):
    p = b.new_page(viewport={"width": 1366, "height": 768}); watch(p, "學生")
    p.goto(SITE); p.locator("#sid").fill("50123"); p.locator("#pw").fill("eses1234"); p.locator(".login .btn.primary").click()
    p.locator(".test-btn, .hero").first.wait_for(timeout=60000); p.wait_for_timeout(2500)
    if p.locator(".modal:not([hidden]) .btn.primary").count():
        p.locator(".modal:not([hidden]) .btn.primary").first.click()
    return p


with sync_playwright() as pw:
    b = pw.chromium.launch()
    t = teacher(b); open_assign(t)
    row = t.locator(".ta-row").first
    title = row.locator(".ta-title b").inner_text()
    paper_id = None
    # ── 小考：預設沒有最後期限 ──
    sw = row.locator(".until .kind")
    check("小考預設是「沒有最後期限」", sw.get_attribute("aria-checked") == "true" and row.locator(".until .seg").count() == 0)
    if row.locator(".ta-sw .kind").get_attribute("aria-checked") != "true":
        row.locator(".ta-sw .kind").click()
    row.locator(".until .kind").click()  # 關掉「沒有最後期限」→ 預設 1 天
    check("關掉後出現快捷鈕和日期時間", row.locator(".until .seg button").count() == 3 and row.locator(".until input[type=datetime-local]").count() == 1)
    check("預設 1 天後", "還剩 23 小時" in row.locator(".u-left").inner_text() or "還剩 1 天" in row.locator(".u-left").inner_text(), row.locator(".u-left").inner_text())
    row.locator(".until .seg button", has_text="1 星期").click()
    left = row.locator(".u-left").inner_text()
    check("按「1 星期」顯示還剩 6～7 天", "還剩 6 天" in left or "還剩 7 天" in left, left)
    t.screenshot(path=OUT / "老師-01-小考設截止.png")
    row.locator(".ta-act .btn.primary").click()
    t.locator(".ta-row").first.locator(".ta-act .btn.primary", has_text="已經儲存").wait_for(timeout=30000)  # 第一次呼叫比較慢
    row = t.locator(".ta-row").first
    check("儲存後按鈕變「已經儲存」、截止時間還在", "已經儲存" in row.locator(".ta-act .btn.primary").inner_text() and "截止" in row.locator(".u-left").inner_text(), row.locator(".u-left").inner_text())
    test_until = int(row.locator(".u-left").get_attribute("data-until"))
    # 自己改日期時間
    row.locator(".until input[type=datetime-local]").fill(time.strftime("%Y-%m-%dT%H:%M", time.localtime(time.time() + 3 * 86400 + 3600)))
    row.locator(".until input[type=datetime-local]").dispatch_event("change"); t.wait_for_timeout(300)
    row = t.locator(".ta-row").first
    check("自己挑日期時間：還剩 3 天", "還剩 3 天" in row.locator(".u-left").inner_text(), row.locator(".u-left").inner_text())
    row.locator(".ta-act .btn.primary").click(); t.wait_for_timeout(2500)
    test_until = int(t.locator(".ta-row").first.locator(".u-left").get_attribute("data-until"))

    # ── 指派任務 ──
    box = t.locator(".assign")
    if box.locator(".unit[aria-checked=true]").count() == 0:
        box.locator(".unit:not([disabled])").first.click()
    box.locator(".until").wait_for()
    if box.locator(".until .kind").get_attribute("aria-checked") == "true":
        box.locator(".until .kind").click()
    box.locator(".until .seg button", has_text="1 天").click()
    t.screenshot(path=OUT / "老師-02-指派設截止.png", full_page=True)
    box.locator(".sum .btn.primary").click(); t.wait_for_timeout(2500)
    box = t.locator(".assign")
    check("指派任務儲存後顯示截止時間", "截止" not in box.locator(".sum .btn.primary").inner_text() and "還剩" in box.locator(".u-left").inner_text(), box.locator(".u-left").inner_text())
    check("有「取消指派」按鈕", box.locator("#unassign").count() == 1)
    task_until = int(box.locator(".u-left").get_attribute("data-until"))
    t.screenshot(path=OUT / "老師-03-都設好.png", full_page=True)

    # ── 學生看得到 ──
    p = student(b)
    task = p.locator(".task")
    check("學生資料卡顯示指派到什麼時候", task.is_visible() and "指派題目到" in task.inner_text() and p.evaluate("(() => { const a = document.querySelector('.task').getBoundingClientRect(), b = document.querySelector('.me-main').getBoundingClientRect(); return a.right <= b.right + 1; })()"), task.inner_text() if task.count() else "沒有")
    p.screenshot(path=OUT / "學生-01-地圖.png")
    p.locator(".test-btn").click(); p.locator(".tl-card").first.wait_for()
    card = p.locator(".tl-card").filter(has_text=title).first
    check("學生小考清單顯示截止時間", card.locator(".tl-until").count() == 1 and "截止" in card.locator(".tl-until").inner_text() and card.locator(".tl-act .btn.primary").is_enabled(), card.inner_text())
    p.screenshot(path=OUT / "學生-02-小考清單.png")

    # ── 把時間改成已經過期 ──
    paper_id = json.loads(urllib.request.urlopen(urllib.request.Request(DOCS + "classes/115_501/tests", headers={"authorization": "Bearer owner"})).read())["documents"]
    paper_id = [d["name"].split("/")[-1] for d in paper_id if d["fields"].get("until", {}).get("integerValue") == str(test_until)][0]
    past = int(time.time() * 1000) - 60000
    patch(f"classes/115_501/tests/{paper_id}", "until", past); patch("classes/115_501", "unitsUntil", past)
    p.reload(); p.locator(".test-btn").wait_for(timeout=60000); p.wait_for_timeout(2500)
    check("過期後學生資料卡不再顯示指派期限", not p.locator(".task").is_visible())
    p.locator(".test-btn").click(); p.locator(".tl-card").first.wait_for()
    card = p.locator(".tl-card").filter(has_text=title).first
    check("過期後學生不能開始，按鈕寫「已經截止」", card.locator(".tl-act .btn.primary").is_disabled() and "已經截止" in card.locator(".tl-act .btn.primary").inner_text() and "已經截止" in card.locator(".tl-until").inner_text(), card.inner_text())
    p.screenshot(path=OUT / "學生-03-已截止.png")

    t.reload(); t.locator("header.top").wait_for(timeout=30000); open_assign(t)
    row = t.locator(".ta-row").first; box = t.locator(".assign")
    check("老師看到小考「已截止」和「延長 1 天」", "已截止" in row.locator(".u-left").inner_text() and row.get_by_role("button", name="延長 1 天").count() == 1, row.locator(".until").inner_text())
    check("老師看到指派任務「已截止」和「延長 1 天」", "已截止" in box.locator(".u-left").inner_text() and box.get_by_role("button", name="延長 1 天").count() == 1, box.locator(".until").inner_text())
    t.screenshot(path=OUT / "老師-04-已截止.png", full_page=True)
    row.get_by_role("button", name="延長 1 天").click(); t.wait_for_timeout(2500)
    row = t.locator(".ta-row").first
    check("小考延長 1 天", "還剩 23 小時" in row.locator(".u-left").inner_text() or "還剩 1 天" in row.locator(".u-left").inner_text(), row.locator(".u-left").inner_text())
    t.locator(".assign").get_by_role("button", name="延長 1 天").click(); t.wait_for_timeout(2500)
    box = t.locator(".assign")
    check("指派任務延長 1 天", "還剩 23 小時" in box.locator(".u-left").inner_text() or "還剩 1 天" in box.locator(".u-left").inner_text(), box.locator(".u-left").inner_text())
    p.reload(); p.locator(".test-btn").wait_for(timeout=60000); p.wait_for_timeout(2500)
    check("延長後學生又看得到指派期限", p.locator(".task").is_visible())
    p.locator(".test-btn").click(); p.locator(".tl-card").first.wait_for()
    check("延長後學生又可以開始小考", p.locator(".tl-card").filter(has_text=title).first.locator(".tl-act .btn.primary").is_enabled())

    # ── 取消指派、改回沒有最後期限 ──
    t.locator("#unassign").click(); t.wait_for_timeout(2500)
    box = t.locator(".assign")
    check("取消指派：沒有勾選的單元、按鈕消失", box.locator(".unit[aria-checked=true]").count() == 0 and box.locator("#unassign").count() == 0 and box.locator(".until").count() == 0)
    row = t.locator(".ta-row").first
    row.locator(".until .kind").click(); row.locator(".ta-act .btn.primary").click(); t.wait_for_timeout(2500)
    row = t.locator(".ta-row").first
    check("小考改回「沒有最後期限」", row.locator(".until .kind").get_attribute("aria-checked") == "true" and row.locator(".u-left").count() == 0)
    t.screenshot(path=OUT / "老師-05-取消後.png", full_page=True)
    over = t.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
    check("老師頁沒有左右捲動", not over)
    b.close()

print(f"\n通過 {len(ok)}、沒過 {len(bad)}、主控台錯誤 {len(errors)}")
for e in errors[:10]: print("  主控台：", e)
sys.exit(1 if bad or errors else 0)
