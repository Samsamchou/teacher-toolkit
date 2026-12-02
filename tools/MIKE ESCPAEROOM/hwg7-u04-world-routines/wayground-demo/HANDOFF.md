# 世界作息之旅 I 版課前示範 6 站（Wayground）交接

- 規格：`../../rdq/RDQ-spec-world-routines-wayground-demo-20261201.md`（confirmed 2026-12-01，6 站都拖放）。範本＝HWG5 示範課（`../../hwg5-u04-safari-count/wayground-demo/HANDOFF.md`，Wayground 操作踩坑看那份）。
- 資料單一來源 `demo.json`；`make_audio.py` → `audio/`（q＝問句＋嗶聲答句、p＝過關）；`gen_images.py` → `images/`（Codex，pupil＝綠幕揮手學生、scene＝過關情境）；`build_slides.py [cards|map|open|pass]` → `slides/<站>-<國>-<k>-*.jpg`（1920×1080，上傳用）＋ `check_*.jpg`。
- 每站 8 張：1 開場（＋q 音檔）、2 謎題、3 Hint 1、4 Hint 2、5 請學生說答案、6 答案卡、7 拖放題（在 Wayground 建，題目見規格卡）、8 過關（＋p 音檔）。另有標題、`slides/0-map.jpg`，共 50 張。

## 狀態（2026-12-01）
- ✅ 音檔 12 個（whisper 聽寫核對）、謎題卡 24 張、開場／說答案 12 張、過關 6 張、地圖 1 張。
- ✅ 圖審過、第 1 站通過、6 站 50 張全部建好（草稿，未發布）；✅ 2026-12-01 老師定案。

## 踩坑
- 「上方 35% 留素面」會讓 Codex 把窗戶、屋頂切成一條水平線 → 用 `-i 原圖` 請它補完整的屋頂、窗簾桿。
- 日本、新加坡室內不穿鞋：要檢查腳（已改成襪子／室內拖鞋）。舊版在 `images/_v1-*`、`_v2-*`。
- 起床伸懶腰不要寫「兩手向兩側張開」（會變 T-pose）。
- 電子鐘卡的對照表會碰到密碼格，`build_slides.py` 另外縮小（沒改網站的 cards.html）。

## 2026-12-01 第 1 站試建完成（等老師預覽）
- 草稿：https://wayground.com/activity/presentation/6b0e1c78dc846b0177a4bd1b/edit （10 張：1 標題、2 地圖、3–8 澳洲站、9 拖放、10 過關）。未發布。
- 圖片頁用「匯入投影片」一次放進：`make_pptx.py <out.pptx> 0 1`（0＝標題＋地圖，數字＝站）→ Wayground 新增 →「匯入投影片」→ 從電腦上傳 → 下一個 → **關掉「AI 生成的問題」** → 下一個。其餘站用 `make_pptx.py out.pptx 2 3 4 5 6` 一次匯入。
- 檔案輸入框是動態產生的：先用 JS 攔截 `HTMLInputElement.prototype.click`（type=file 就接到 body、不開系統視窗），再按按鈕，用 file_upload 上傳。
- 音檔：選投影片 → 麥克風圖示 → file_upload 到 .mp3 輸入框 → 等 5 秒 → 插入 → 從 (575,365) 拖到左下（開場 472,490；過關 395,490）。
- 拖放題：點前一張投影片 → ＋新增 → 問題 → 拖放題（會插在它後面）；打整句 → 用 JS 選字（selW）＋JS 點「空白的」，**從後面的字做起**，最多 5 格；答句前按 Enter 換行；干擾字輸入後用滑鼠點 ↵。
- 拖放題**不放圖**：放圖會把第二句擠到要捲動（老師的 HWG5 版有放圖）。
- Chrome 被最小化時截圖會逾時（outerWidth 160）→ 用 ShowWindow(4) 還原（`C:/Users/User/wrdemo-work/restore.ps1`）。
- 編輯頁的預覽不能實際拖（只有顯示答案）；判分要老師按「現在開始」或學生端測。
- 美國站 q-usa.mp3 的 at 後接嗶聲，whisper 聽成 Ath（單獨念是 at），建第 6 站前再處理。

## 2026-12-01 六站全部建好（50 張、6 題拖放、12 音檔）
- 頁碼：1 標題、2 地圖、澳洲 3–10、日本 11–18、西班牙 19–26、新加坡 27–34、英國 35–42、美國 43–50；拖放題在 9、17、25、33、41、49。重新載入後核對過：順序、音檔長度、6 題「顯示答案」都對。
- 教師用 Google 文件：https://docs.google.com/document/d/1xoOnrz4ZccjdTqGsBDF4zJqJwAW4whxFoxqW4oSOKHg/edit （原始檔 `教師用說明.html`）。
- 還沒測：學生端實際拖曳判分、人耳聽 12 個音檔。
- 踩坑：
  - 匯入的投影片不會接在最後，會插在「最後一張前面」或更前面（題目不算張數）→ 用 JS 右鍵「提升」逐張搬回（每張約 1.5 秒）。
  - 匯入視窗會先顯示上一次的頁面縮圖，要等「已選擇 N/N」變成這次的張數才按選擇。PPT 單檔上傳上限 10 MB，拆兩份。
  - 匯入的圖是鎖住的背景，不能「更換 image」；要換就匯入新頁、搬位置、刪舊頁。
  - 干擾字的 ↵ 用 JS 依序發 pointerdown／mousedown／pointerup／mouseup／click 就能存完整字；先做後面的題目，前面頁碼才不會跑掉。
  - 諧音卡的說明「第一個字」和 8＝喇叭（第二個字）矛盾：示範版改成「其中一個字」；網站 I 版、he/she 版的諧音站都沒用到 8，網站沒改。
