"""record_site.py — 用網站「本機 QA 模式」(?qa=1，不寫入 Firebase) 拍 7 步驟畫面＋每個要按的元素位置。
用法：先用 preview_start 開 jiji-l4-site-qa（vite dev, port 4174），再
  python -I record_site.py --out <資料夾>
輸出：<out>/NN-<名稱>.png（iPad 橫向寬 1180、整頁長圖，2 倍解析）＋ shots.json（每張圖的框：x,y,w,h，整頁 CSS px）。
示範題：去車埕、10:15 以前到 → 2707（第 3 節影片已公布的例題）。學號用範例 40100（QA 模式不存）。
"""
import argparse, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = 'http://localhost:4174/units/train-tickets?qa=1'
VW, VH = 1180, 820
NO_DISPLAY = "Object.defineProperty(navigator.mediaDevices||{}, 'getDisplayMedia', {value: undefined, configurable: true});"
# 本機 QA 狀態字（正式站沒有）不入鏡
HIDE_QA = """new MutationObserver(()=>{document.querySelectorAll('body *').forEach(e=>{if(e.children.length===0&&/本機QA/.test(e.textContent||'')){(e.closest('div,p,span')||e).style.visibility='hidden'}})}).observe(document,{subtree:true,childList:true,characterData:true});"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    shots = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': VW, 'height': VH}, device_scale_factor=2,
                            locale='zh-TW', timezone_id='Asia/Taipei', has_touch=True)
        ctx.add_init_script(NO_DISPLAY)   # 像 iPad 一樣不支援網頁錄影
        ctx.add_init_script(HIDE_QA)
        pg = ctx.new_page()
        pg.goto(URL, wait_until='networkidle')
        pg.wait_for_timeout(800)
        n = [0]

        def box(loc):   # 整頁座標（CSS px）
            r = loc.bounding_box()
            sy = pg.evaluate('window.scrollY'); sx = pg.evaluate('window.scrollX')
            return [round(r['x'] + sx), round(r['y'] + sy), round(r['width']), round(r['height'])]

        def snap(name, **targets):
            pg.wait_for_timeout(450)
            n[0] += 1
            key = f'{n[0]:02d}-{name}'
            boxes = {k: box(v) for k, v in targets.items()}
            pg.screenshot(path=str(out / f'{key}.png'), full_page=True)
            shots.setdefault('_size', {})[key] = pg.evaluate('[document.documentElement.scrollWidth, document.documentElement.scrollHeight]')
            shots[key] = boxes
            print(key, boxes)

        def settle():   # 過關動畫與訊息消失
            pg.wait_for_timeout(1600)

        # 1 學號
        inp = pg.locator('.student-start input').first
        start = pg.get_by_role('button', name='Start／開始練習')
        snap('step1-empty', input=inp, start=start, note=pg.locator('.recording-option'))
        inp.click(); inp.type('40100', delay=60)
        snap('step1-typed', input=inp, start=start)
        start.click(); settle()

        # 2 日期與時段
        dates = pg.locator('.date-grid label')
        sel = pg.locator('.time-range select')
        query = pg.get_by_role('button', name='查詢這個時段')
        snap('step2-empty', dates=pg.locator('.date-grid'), sat=dates.nth(1), start=sel.nth(0), end=sel.nth(1),
             preview=pg.locator('.range-preview'), query=query)
        dates.nth(1).click()
        snap('step2-sat', sat=dates.nth(1), start=sel.nth(0), end=sel.nth(1), preview=pg.locator('.range-preview'), query=query)
        snap('step2-ready', sat=dates.nth(1), start=sel.nth(0), end=sel.nth(1), preview=pg.locator('.range-preview'), query=query)
        query.click(); settle()

        # 3 起訖站
        che = pg.locator('.destination-grid label', has_text='車埕')
        ok3 = pg.get_by_role('button', name='確認起訖站')
        snap('step3-empty', origin=pg.locator('.fixed-origin'), grid=pg.locator('.destination-grid'), che=che, confirm=ok3)
        che.click()
        snap('step3-che', origin=pg.locator('.fixed-origin'), che=che, confirm=ok3)
        ok3.click(); settle()

        # 4 車次
        t2707 = pg.locator('.train-step label', has_text='2707')
        pick = pg.get_by_role('button', name='選擇這班火車')
        back = pg.get_by_role('button', name='修改時段')
        snap('step4-list', summary=pg.locator('.search-summary'), list=pg.locator('.train-step label').first.locator('xpath=..'),
             t2707=t2707, pick=pick, back=back)
        t2707.click()
        snap('step4-2707', t2707=t2707, pick=pick, back=back)
        pick.click(); settle()

        # 5 核對六欄
        checks = pg.locator('.summary-checks label')
        done5 = pg.get_by_role('button', name='六項都核對完成')
        tg = {f'c{i}': checks.nth(i) for i in range(checks.count())}
        snap('step5-empty', checks=pg.locator('.summary-checks'), prompt=pg.locator('.partner-prompt'), done=done5, **tg)
        for i in range(checks.count()):
            checks.nth(i).click(); pg.wait_for_timeout(120)
        snap('step5-checked', checks=pg.locator('.summary-checks'), prompt=pg.locator('.partner-prompt'), done=done5, **tg)
        done5.click(); settle()

        # 6 練習車票
        ok6 = pg.get_by_role('button', name='Confirm／確認練習車票')
        snap('step6-ticket', ticket=pg.locator('.ticket-step > *').first, safety=pg.locator('.safety-reminder'), confirm=ok6)
        ok6.click(); settle()

        # 7 完成
        fin = pg.get_by_role('button', name='完成並交給老師')
        snap('step7-before', score=pg.locator('.score-card'), finish=fin)
        fin.click()
        pg.get_by_role('button', name='下一位學生').wait_for(timeout=30000)
        pg.wait_for_timeout(1200)
        # QA 模式不會真的同步，正式站同步成功時沒有「重新同步給老師」鈕 → 拍照前藏起來
        pg.evaluate("document.querySelectorAll('button').forEach(b=>{if(/重新同步/.test(b.textContent))b.style.display='none'})")
        snap('step7-done', score=pg.locator('.score-card'), next=pg.get_by_role('button', name='下一位學生'))

        # 沒有車的情況（段落三用）：重新開始一位，12:30–13:00
        pg.get_by_role('button', name='下一位學生').click()
        pg.wait_for_load_state('networkidle'); pg.wait_for_timeout(800)
        inp = pg.locator('.student-start input').first
        inp.click(); inp.type('40100')
        pg.get_by_role('button', name='Start／開始練習').click(); settle()
        sel = pg.locator('.time-range select')
        pg.locator('.date-grid label').nth(1).click()
        sel.nth(0).select_option('12:30'); sel.nth(1).select_option('13:00')
        pg.get_by_role('button', name='查詢這個時段').click(); pg.wait_for_timeout(350)
        snap('step2-notrain', start=sel.nth(0), end=sel.nth(1), preview=pg.locator('.range-preview'),
             message=pg.locator('[role=status]'))
        b.close()
    meta = {'url': URL, 'viewport': [VW, VH], 'scale': 2, 'recorded': time.strftime('%Y-%m-%d %H:%M'), 'shots': shots}
    (out / 'shots.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()
