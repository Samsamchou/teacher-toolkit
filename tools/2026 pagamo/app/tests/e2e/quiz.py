# -*- coding: utf-8 -*-
"""線上小考：真的瀏覽器跑一次（要先開好 node tests/local/stack.mjs --seed）。

  python tests/e2e/quiz.py <截圖資料夾> [考卷名稱的一部分，例如 HWG7]

1366x768、1920x1080 各一位學生：開始考試 → 45 題逐題打開，檢查作答區不用捲動 → 作答 → 交卷 → 成績和詳解；
老師：測驗題庫、派考、成績報表、試考。主控台有錯誤、或有題目超出畫面就以代碼 1 結束。
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
SITE = "http://localhost:5179/"
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
PAPER = sys.argv[2] if len(sys.argv) > 2 else ""  # 有兩份以上考卷時，選名稱有這幾個字的那份
FILL = ["get up", "go home", "have lunch"] if "U04" in PAPER and "HWG7" in PAPER else ["bank", "park", "museum"] if "U03" in PAPER and "HWG5" in PAPER else ["watch TV", "ride a bike", "go jogging"] if "HWG7" in PAPER else ["lion", "tiger", "koala"]
bad, errors = [], []
SHOTS = {"L1": 1, "L3": 1, "LC": 1, "L4": 1, "L5": 3, "L7": 2, "R1": 1, "R2": 1, "R3": 3, "R4": 1, "R5": 1, "R6": 1}


def watch(p, tag):
    p.on("console", lambda m: m.type == "error" and errors.append(f"{tag}: {m.text}"))
    p.on("pageerror", lambda e: errors.append(f"{tag}: {e}"))


def student(b, sid, size, tag):
    w, h = size
    p = b.new_page(viewport={"width": w, "height": h}); watch(p, tag)
    p.goto(SITE); p.locator("#sid").fill(sid); p.locator("#pw").fill("eses1234"); p.locator(".login .btn.primary").click()
    p.locator(".test-btn").wait_for(timeout=60000)
    p.wait_for_timeout(1500)
    if p.locator(".modal:not([hidden]) .btn.primary").count():  # 第一次的說明
        p.locator(".modal:not([hidden]) .btn.primary").first.click()
    p.locator(".test-btn").click(); p.locator(".tl-card").first.wait_for()
    p.screenshot(path=OUT / f"{tag}-01-清單.png")
    card = p.locator(".tl-card").filter(has_text=PAPER).first
    resume = "繼續" in card.locator(".tl-act .btn.primary").inner_text()
    card.locator(".tl-act .btn.primary").click()
    if not resume:
        p.locator(".modal h2").wait_for(); p.screenshot(path=OUT / f"{tag}-02-開始前.png")
        p.locator(".modal .btn.primary").click()
    p.locator(".t-paper").wait_for(timeout=30000)
    p.wait_for_timeout(800)
    n = p.locator(".t-dot").count()
    print(f"{tag}: 試卷 {n} 題")
    seen = {}
    for i in range(n):
        p.locator(".t-dot").nth(i).click(); p.wait_for_timeout(250)
        info = p.evaluate("""() => { const b = document.querySelector('.t-body'), d = document.documentElement;
          const r = (s) => document.querySelector(s)?.getBoundingClientRect();
          return { over: b.scrollHeight - b.clientHeight, page: d.scrollHeight - d.clientHeight, sec: document.querySelector('.t-sec b').textContent,
                   kind: b.dataset.kind, foot: r('.t-foot').bottom, h: innerHeight }; }""")
        sec = info["sec"].split("、")[0]
        key = f'{info["kind"]}:{info["sec"]}'
        seen[key] = seen.get(key, 0) + 1
        if info["over"] > 2 or info["page"] > 2 or info["foot"] > info["h"]:
            bad.append(f"{tag} 第 {i + 1} 題（{info['sec']}）超出 {info['over']} px")
        name = info["sec"]
        sid2 = {"一": "1", "二": "2", "三": "3", "四": "4", "五": "5", "六": "6", "七": "7"}
        # 每種大題存一張截圖（第 SHOTS 個）
        part = "L" if i < 27 else "R"
        code = part + ("C" if "韻文" in name else sid2.get(sec, sec))
        print(i + 1, code, key, seen[key], info["over"]) if i < 27 and i % 3 == 0 else None
        if SHOTS.get(code) == seen[key]:
            p.screenshot(path=OUT / f"{tag}-題-{i + 1:02d}-{code}.png")
        # 作答：選擇按 1；卡片一張一張點；填充打字
        k = info["kind"]
        if k in ("choice", "listen"):
            p.keyboard.press("2" if i % 4 == 0 else "1")
        elif k == "fill":
            p.locator(".t-body .lb").first.click(); p.keyboard.type(FILL[i % 3])
        elif i % 5 != 4:  # 留幾題沒寫
            for _ in range(20):
                c = p.locator(".t-body .bank .card-tile")
                free = p.locator(".t-body .slot:not(.filled)").count()
                if not free or not c.count():
                    break
                c.first.click(); p.wait_for_timeout(60)
    p.wait_for_timeout(500)
    p.locator(".t-dot").nth(3).click(); p.wait_for_timeout(300)
    p.screenshot(path=OUT / f"{tag}-03-作答中.png")
    p.locator(".t-hand").click(); p.locator(".t-ask").wait_for()
    p.screenshot(path=OUT / f"{tag}-04-交卷確認.png")
    p.locator(".t-ask .btn.danger").click(); p.locator(".t-result").wait_for(timeout=60000)
    p.wait_for_timeout(800)
    p.screenshot(path=OUT / f"{tag}-05-成績.png")
    p.locator(".r-item").first.scroll_into_view_if_needed(); p.mouse.wheel(0, 500); p.wait_for_timeout(400)
    p.screenshot(path=OUT / f"{tag}-06-詳解.png")
    score = p.locator(".r-score b").inner_text()
    print(f"{tag}: 交卷 {score} 分；錯的題目 {p.locator('.r-item').count()} 題")
    p.locator(".r-bar .btn.primary").click(); p.locator(".test-btn").wait_for()
    p.locator(".test-btn").click(); p.locator(".tl-card").first.wait_for(); p.wait_for_timeout(500)
    p.screenshot(path=OUT / f"{tag}-07-考完的清單.png")
    p.close()


def teacher(b, size, tag):
    w, h = size
    t = b.new_page(viewport={"width": w, "height": h}); watch(t, tag)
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
    t.locator("[data-tab=bank]").click(); t.locator(".b-head").wait_for(timeout=60000)
    t.get_by_role("radio", name="測驗題庫").click(); t.locator(".paper").first.wait_for(timeout=30000)
    t.screenshot(path=OUT / f"{tag}-01-測驗題庫.png", full_page=True)
    t.locator(".paper").filter(has_text=PAPER).first.get_by_role("button", name="看題目").click(); t.wait_for_timeout(300)
    t.screenshot(path=OUT / f"{tag}-02-看題目.png", full_page=True)
    # 派考與報表（501 班）
    t.locator("[data-tab=assign]").click(); t.wait_for_timeout(500)
    side = t.locator("text=501").first
    side.click(); t.locator(".t-assign").wait_for(timeout=30000)
    t.screenshot(path=OUT / f"{tag}-03-派考.png")
    t.locator(".ta-row").filter(has_text=PAPER).first.get_by_role("button", name="看成績").click(); t.locator(".report").wait_for(timeout=60000)
    t.screenshot(path=OUT / f"{tag}-04-成績報表.png", full_page=True)
    with t.expect_download() as dl:
        t.get_by_role("button", name="匯出 Excel（CSV）").click()
    d = dl.value; d.save_as(OUT / f"{tag}-成績.csv")
    # 試考
    t.locator("[data-tab=bank]").click(); t.locator(".b-head").wait_for()
    t.get_by_role("radio", name="測驗題庫").click(); t.locator(".paper").first.wait_for()
    t.locator(".paper").filter(has_text=PAPER).first.get_by_role("button", name="試考（不記分）").click(); t.locator(".t-paper").wait_for(timeout=30000)
    t.wait_for_timeout(600)
    t.screenshot(path=OUT / f"{tag}-05-試考.png")
    t.locator(".t-hand").click(); t.locator(".t-ask .btn.danger").click(); t.locator(".t-result").wait_for(timeout=60000)
    t.screenshot(path=OUT / f"{tag}-06-試考成績.png")
    t.close()


with sync_playwright() as pw:
    b = pw.chromium.launch()
    student(b, "50122", (1366, 768), "1366-學生")
    student(b, "50123", (1920, 1080), "1920-學生")
    teacher(b, (1366, 768), "1366-老師")
    b.close()

print("超出畫面：", bad or "沒有")
print("主控台錯誤：", errors or "沒有")
sys.exit(1 if bad or errors else 0)
