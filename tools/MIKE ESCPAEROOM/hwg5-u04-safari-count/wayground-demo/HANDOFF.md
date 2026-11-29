# Safari Count 課前示範版（Wayground）交接

- 規格：`../rdq/RDQ-spec-wayground-demo-6-stations-20261129.md`（confirmed）；分配表 `分配表_示範版_草稿_20261129.md`。
- 素材：`demo.json`（題目與英文）、`make_audio.py` → `audio/`（q＝嗶聲情境問題、a＝過關英文）、`gen_scenes.py` → `images/`（毛氈風，每題 hidden／reveal／action）、`make_map.py` → `images/map.png`、謎題卡 `../puzzles/src/cards.html?v=demo`（`render.py --demo` → `../puzzles/out_demo/`）。
- 上傳用 JPG：場景裁成 16:9（crop 1536x864 y=80）；hidden／action 另有上方白色字條版 `*-b.jpg`（放文字用）。放在 scratchpad `up/`，可重做。
- Wayground 課程：草稿「HWG5 U04 How many __ are there? 示範版 6 站」
  https://wayground.com/activity/presentation/6b0be8830b40aa43aa96a146/edit

## 狀態（11/29）
- ✅ 6 站 8 題全部建好：投影片 1 標題、2 地圖，3–11 台灣、12–20 日本、21–38 肯亞（2 題）、39–47 印度、48–56 新加坡、57–74 澳洲（2 題），共 74 張，未發布。
- ✅ 教師用 Google 文件：https://docs.google.com/document/d/15zE4hxeH-TQybO4cQM6Vk_BHamQt_b1iM2-OmLBSVJk/edit（本機副本 `教師用說明.html`）。
- 待老師：Wayground 預覽實際播音檔、拖放判分；確認後自己發布。
- 多站建法：先把一站 9 張用 JS（複製＋右鍵「下移」）整組複製到最後，再逐張「更換image」、改文字、改音檔（音檔：選取→鉛筆→垃圾桶→上傳 MP3→插入，位置不變）、重做拖放題（打整句→JS 選字＋「空白的」；最後的 are 與數字改用雙擊手動）。拖放題投影片的「下移」JS 會失敗，需手動右鍵調。

## 每站投影片順序（台灣站 = 投影片 3–11，11/29 試建）
1. 情境問題：躲藏圖（字條版）＋文字 Look! How many ___ are there?＋音檔（左下）
2. 謎題卡 Puzzle → 3. Hint 1 → 4. Hint 2
5. What animals are they?（躲藏圖字條版＋文字）
6. 答案卡 Answer → 7. 揭曉圖（數量，不加數字）
8. 拖放題：How (many) (elephants) (are) there? There (are) (five) elephants.；干擾 much／elephant／is／four；題目附揭曉圖
9. 過關：動作圖（字條版）＋文字（32px）＋音檔
開場：投影片 1 標題、投影片 2 路線地圖。

## Wayground 操作踩坑（Claude in Chrome）
- 換圖：選圖 → 「更換image」要真的滑鼠點（JS click 打不開）→ 對話框內「取代」可用 JS → file_upload 到 hidden file input → **等 5 秒再按保存**（太快保存會沒換成，縮圖仍是舊圖）。
- 取消畫布選取：點投影片筆記框、打一個空白再刪掉，工具列才回到 A／圖片／音檔。
- 文字框移動：拖文字框的**上邊框線**才會移動；拖框內只會選字。
- 拖放題：先打完整句子，再雙擊單字 → 點「＋空白的」變空格（打 __ 不穩）。干擾選項輸入後要點旁邊的 ↵ 按鈕（按 Enter 只存第一個字母）。
- 複製投影片：JS 點 `button[aria-label="複製這道題目"]`（第 n 個＝第 n 張）；調順序用縮圖右鍵「下移」。
- MP3 可直接上傳（插入音檔 → 上傳 MP3 → 插入），播放鍵預設在中央，拖到左下。
- 不按「發布」。老師自己的分頁會過期，編輯前請重新整理。
