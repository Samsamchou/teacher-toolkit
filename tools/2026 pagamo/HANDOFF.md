# 二水英語領地爭奪戰｜HANDOFF

先讀：`rdq/RDQ-spec-ershui-english-land-20261211.md`、`開發計畫_v1.md`、`app/docs/CONTRACT.md`、`app/docs/本機試玩.md`。

## 2026-12-12 階段 0 上線

- **正式站**：https://ershuienglishland.web.app （學生）、`/teacher.html`（老師後台）、`/check.html`（電腦教室檢查）。
- **Firebase**：專案 `hwg6u02ouch`（顯示名稱 ershuiEnglishland，Blaze），Hosting site `ershuienglishland`，網頁 App「Ershui English Land Battle」。部署帳號 u9431818。
  - 舊站〈Ouch! 魔法小偵探〉在 `hwg6u02ouch.web.app`，沒動；它的 Firestore 集合 `artifacts` 也沒動，但新規則不允許前端讀寫（舊規則 2026-04-21 已到期，本來就不能讀寫）。
- **已部署**：Firestore 規則、15 個雲端函式（codebase `land`，asia-east1，Node 22）、網站 41 個檔。
- **已設定**：
  - 授權網域加 `ershuienglishland.web.app`、`ershuienglishland.firebaseapp.com`。
  - 函式執行帳號（預設 compute 服務帳號）加「Service Account Token Creator」（給自己），學生登入憑證才簽得出來。
  - 老師名單在 `app/functions/.env.hwg6u02ouch`（TEACHER_EMAILS，不入庫）。
  - 映像檔清理政策 1 天。
  - Google 登入供應商已啟用（2026-12-12，公開名稱 Ershui English Land Battle，支援信箱＝部署帳號）。
- **帳號**：115 學年試玩班級 28 個（學號見 Obsidian 工作筆記），預設密碼、未改、首次登入「關閉」。
- **正式站實測**（臨時帳號 39901，測完已刪）：名單內未開放→擋、名單外→擋、預設密碼→只給換密碼票、0000→擋、改密碼→登入、舊預設密碼→擋、重新登入有上次登入時間、進地圖 7 格 300 能量、規則（自己班 200／別班 403／帳號 403）、出題不含答案、送答有解說。
- **還沒做／還沒驗**：
  - 老師後台在正式站還沒實測（要老師的 Google 帳號）。
  - App Check 沒開；「只鎖打錯的網路來源」在正式環境沒驗證。
  - 電腦教室實機（check.html）還沒測。
  - 沒修：題目每年級 15 題、讀取量約 9.5 萬次／節、二八水水公園模型待老師確認。
- **部署方式**：在 C 槽副本（有 node_modules）執行；先 `site` 裡 `npx vite build`，再分開部署 `--only firestore:rules`、`--only functions`（⚠️ 12/14 起不要加 `--force`：會刪掉 3D 分支另外部署的 miniStart／miniEnd；分支併回 main 前用 `--only functions:land.<名稱>` 或對「刪除」選否）、`--only hosting`，都加 `--project hwg6u02ouch --account <部署帳號>`。G 槽不裝套件。
- **Git**：`app/` 與 `截圖/` 尚未 commit。題庫（含答案）與 `.env*` 設為不入庫，因為 repo 公開。

## 2026-12-12 下午：音效、答對動畫、詳細解答、錯題本（本機完成，尚未部署）

- 規格卡：`rdq/RDQ-spec-sound-feedback-explain-20261212.md`（confirmed）。截圖與試聽檔：`截圖/階段0-v2/`。
- 新增：`site/src/student/{sound,soundbtn,explain,celebrate,mistakes}.js`；新雲端函式 `myMistakes`（共 16 個）；60 題加 `fullEn／fullZh／whyWrong／tipZh`。
- 測試：單元 42、後端模擬器 35、e2e 1366 與 1920 各 67 項全過。
- 沒驗證：聲音只量過數值、沒有人聽過；升級音效沒在流程中觸發過；電腦教室實機沒測。
- 已知限制：錯題本每人最多讀 2000 筆作答紀錄，每次進遊戲讀一次。
- 部署要一起做 `--only functions --force` 與 `--only hosting`（先 functions 再 hosting），規則沒改。等老師同意。

## 2026-12-12 下午：五、六年級題目改成 HWG5／HWG7（本機完成，等老師審題，尚未部署）

- 規格卡：`rdq/RDQ-spec-questions-hwg5-hwg7-20261212.md`（confirmed）。大綱圖在 `HWG 5-8 大綱/`（課本內容，不入庫）。
- 題庫現在 70 題：三、四年級各 15 題沒改；五年級 HWG5、六年級 HWG7 各 20 題（每單元 5 題，有 `unit` 欄）。
- 舊題只留 c032、c034；其餘 c031–c060 已換掉，題號不可再用。新題 c061–c098。
- 審查表 `app/docs/題目審查表.md`（五、六年級排最前面，大綱沒列的字標「用字提醒」）。老師寫意見後，改 `functions/data/questions.js`，再跑 `UPDATE_REVIEW=1 node --test test/questions.test.js`（意見會保留；先把 G 槽那份複製到 C 槽再跑）。
- 測試：單元 43、後端 35、e2e 兩種螢幕全過；70 題答對／答錯共 140 畫面都不用捲動。
- 部署：老師審過後，和音效、動畫、詳細解答、錯題本一起部署（functions＋hosting）。
- 下學期換 HWG6／HWG8 時要再出題；那兩冊的單字句型圖在 `tools/vocabulary web/*/單字資料/`。

## 2026-12-12 16:40 第二次部署（老師同意「直接部署」）

- 已上正式站：音效與音樂、答對／佔領動畫、詳細解答、錯題本、五年級 HWG5＋六年級 HWG7 新題目。規則沒改。
- 函式 16 個全部成功（新增 `myMistakes`）；網站 41 個檔逐一讀回，和建置結果相同；首頁、老師頁沒有主控台錯誤；舊站〈Ouch! 魔法小偵探〉正常。
- 沒做：正式站上登入後的完整答題流程（只在本機模擬器測過）、沒有另外下載雲端上的函式原始碼比對題庫。請老師或一位學生實際答一題確認。
- 上面兩段寫的「尚未部署」以這段為準。

## 2026-12-12 晚上：道具、抽獎、紅包、圖鑑（本機完成，等老師同意部署）

- 規格卡：`rdq/RDQ-spec-items-20261212.md`、`rdq/RDQ-spec-item-badges-20261212.md`（都 confirmed）。截圖：`截圖/階段0-v4道具/`。
- 功能：15 種道具、星星（5 顆抽一次，水車抽獎機）、佔領寶箱、紅包柚子幣、3 種道具包、圖鑑 3 套換帽子、老師後台道具開關。數值都在 `app/functions/shared/items.js`；規則細節在 `app/docs/CONTRACT.md` 最後一段。
- 規格卡以外加的規則：每天最多吃 5 個能量水果（`FRUIT_PER_DAY`，0＝不限）。原因：模擬 12 月白柚機率 ×3 時，全對的學生 98% 能量用不完；加上限後 0%。已告訴老師，老師沒有反對也沒有明確同意。
- 新函式 6 個：`myBag`、`drawPrize`、`buyPack`、`useItem`、`setHat`、`teacherItems`（共 22 個）。新集合 `bags/{uid}` 前端不能讀；Firestore 規則只多一行註解。
- 圖：22 張主圖是 Gemini API 生的（約 US$0.85，之後不可再用）；11 張效果小圖示在 Google Flow 用 Nano Banana 3 生（0 點）。原圖在 `美術/`（大圖不入庫）。去背 `美術/cut_items.py`、疊圖 `美術/badge_preview.py`。
- 測試：單元 61、後端 61、e2e 1366 與 1920 各 93 項全過（1366 主對話另外重跑一次也全過）；1366 約 60 fps，1920 高畫質約 45 fps（同時開兩個瀏覽器）。
- 沒驗證／要留意：自動測試的瀏覽器曾自己關掉 2 次（一次在稀有獎動畫、一次在登入頁），重試 25 次以上都沒再發生，原因不明，試玩時要留意；電腦教室實機、全班同時玩都還沒測。
- 部署：先 `--only functions --force` 再 `--only hosting`。其他題型（聽力、拖放、填充、拼字、口說）延到教師題庫後台一起做。

## 2026-12-12 19:13 第三次部署：道具系統（老師同意「可以，直接部署」）

- 函式 22 個全部成功（新增 6、更新 16）；網站 75 個檔逐一讀回，和建置結果相同；首頁、老師頁沒有主控台錯誤；未登入不能抽獎、用道具或讀背包；舊站〈Ouch! 魔法小偵探〉正常；部署後沒有 ERROR 紀錄。
- Firestore 規則沒有部署（只多註解，原本就擋住 `bags`）。
- 沒做：正式站登入後實際抽獎、用道具（只在本機模擬器測過）；電腦教室實機、全班同時玩。
- 部署指令要帶部署帳號；電腦預設登入的是另一個 Firebase 帳號，沒有權限。帳號不要和讀網頁的程式寫在同一個指令，隱私外掛會擋。
- 上一段寫的「等老師同意部署」以這段為準。

## 2026-12-12 晚上：階段 2 第 1 段（出題編輯器＋5 種新題型）——畫面樣張
- 規格卡 `rdq/RDQ-spec-question-editor-20261212.md` 已 confirmed（老師「1A、2A、3A，照這份開始」）。
- 樣張完成、等老師看：`截圖/階段2-樣張/樣張1～3.jpg`。**還沒接後端、沒部署**，口說的錄音和分數是示範。
- 程式（之後直接沿用，不是假圖）：`app/functions/shared/qtypes.js`（題型規則＋判分）、`app/site/src/student/answer/`（6 種作答區）、`app/site/src/teacher/bank/`（題庫、編輯器、指派）。
- 本機看樣張：在 `app/site` 跑 `npx vite --port 5180`，開 `/samples.html?q=choice｜listen｜blank｜order｜match｜fill｜spell｜speak` 和 `/samples-teacher.html?tab=bank｜assign`。樣張頁不在建置清單，不會上線。
- 下一步（老師同意後）：題庫搬進 Firestore、接上 question.js 和老師頁、後端判分；開啟 TTS／Gemini／Storage 前再問老師。

## 2026-12-12 晚上：階段 2 第 1 段——題庫、出題、指派、6 種題型（本機完成，**尚未部署**）

- 截圖：`截圖/階段2-本機完成/`。規格卡同上；老師看樣張後更正「填充獎勵要最高」→ 填充扣 75 點、2 顆星星（拼字／口說 50、1 顆；其他 25、1 顆）。
- 題庫搬進 Firestore：`questions/{id}`（`status`、學生看的 `pub`、老師改到一半的 `edit`）；`config/bank.v` 是版本號，發布或停用時 +1。第一次使用會自動把程式裡的 70 題搬進去。
- 新集合：`qstats`（答題統計）、`speak/{uid}`（今天口說次數、壞掉次數）、`daily/{日}`（全校口說次數）；`classes/{班}` 多 `units`、`typesOff`。都由後端讀寫。
- 函式共 32 個（新增 10 個）：`submitSpeech`、`micBroken`、`teacherBank`、`teacherQuestionSave／Publish／State`、`teacherAssign`、`teacherUpload`、`teacherSpeak`、`teacherJudge`。
- 上線前要在 `functions/.env.hwg6u02ouch` 設定：`MEDIA_BUCKET`（沒設＝不能上傳圖片音檔）、`VOICE_ON=true`（沒設＝不能自動產生語音，也不出口說題）、`SPEAK_MODEL`（可不設）。語音合成、Gemini、檔案儲存 3 項服務**還沒啟用，開啟前要再問老師**。
- `firebase.json` 多了 `storage` 規則：老師同意開檔案儲存之前，部署不要包含 storage。
- 測試（2026-12-12）：單元 74；後端題庫 8 項；出題到作答 e2e `tests/e2e/bank.py` 1366 通過 56 項（1920 在最後一次小修之前通過 55 項，之後沒重跑）；舊功能回歸 `run.py` 1366 通過 93 項。
- 沒驗證：真的 AI 口說評分和真的語音合成（本機用 Windows 內建聲音、分數固定 92，是假的）；教室麥克風；全班同時作答。
- 本機試玩（`start-local.cmd`）：501 班已指派 HWG5 Unit 4，裡面有每種題型的示範題。
- 下一步：先出 HWG5 U4 題目給老師審 → 再出其他單元 → 問老師開 3 項服務 → 部署。
- **2026-12-12 收工，明天從這裡接**：老師已收到截圖，還沒回覆意見。先問截圖有沒有要改，再出 HWG5 U4 草稿題（命題依據：`tools/English exam/` 的小考命題原則與五冊知識庫；素材見規格卡）。
- 工作副本在暫存區，可能被清掉。不見時把 G 槽 `app/` 複製到 C 槽，在 `functions` 和 `site` 各跑 `npm ci`；G 槽的 `functions/.env.demo-ershui-land` 也要一起複製（不入庫）。
- `截圖/` 不入庫（有教材圖和答案）。

## 2026-12-13：HWG5 U04 線上小考 A（測驗模式）——本機完成，**尚未部署**

- 規格卡 `rdq/RDQ-spec-unit-quiz-test-mode-20261213.md`（confirmed）。審閱稿、Gemini 音檔、聽三改整組念兩遍、Flow 圖都已定案。
- 題目來源 `題目草稿/HWG5-U4-小考A/quizA.json`；`python build_bank.py <app 資料夾>` 產生 `app/functions/data/papers.js`（考卷＋45 題）和 `app/site/public/qmedia/hwg5-u4-a/`（圖、MP3，7.6 MB，放在網站靜態檔，不用 Storage）。**這兩個都有答案，已加進 .gitignore，不入庫**；換電腦時重跑 build_bank.py。
- 後端：`lib/papers.js`（出卷、打亂、計分、詳解）、`lib/testApi.js`（8 個新函式：`myTests`、`testStart`、`testSave`、`testSubmit`、`testResult`、`teacherPapers`、`teacherTestAssign`、`teacherTestReport`）。伺服器計時，時間到＋90 秒寬限自動交卷；可重考取最高分；獎勵只在第一次交卷發（紅包 10/20/50/100 幣或道具，×1–5）；不扣能量、不佔地；錯題寫進錯題本；老師試考不記分。
- 新資料：`classes/{班}/tests/{考卷}`（派考設定）、`.../takers/{uid}`（每人最高分）、`testRuns/{id}`（每次作答）。都由後端讀寫，規則原本就全擋。
- 小考 45 題也自動加進地圖題庫（HWG5 Unit 4，已發布）。指派任務多了「選學習內容」（每單元只開某幾類）。
- 前端：學生地圖右下「小考」按鈕＋清單、全螢幕試卷（左邊 45 題號、20 秒自動存檔、剩 5 分鐘提醒、交卷前列出沒寫完的題號）、成績頁（總分／聽力／讀寫、詳解、只看錯的）。老師：題庫第三種看法「測驗題庫」（看題目＋答案、試考、小考 B 預留）、指派任務頁上方「線上小考」派考設定、成績報表＋匯出 CSV（只有班級、座號）。
- 部分給分：韻文、Read and Label、Read and Copy 每格分開給分；韻文第 1 題 3 格 2 分，對 2 格得 1.33 分，總分四捨五入到小數 1 位。
- 測試（12/13）：後端 71 項全部通過（含 `quiz.test.mjs` 整份流程、指派學習內容）；`tests/e2e/quiz.py`（要先開 `node tests/local/stack.mjs --seed`）1366、1920 各一位學生 45 題逐題檢查都不用捲動、交卷、詳解，老師測驗題庫／派考／報表／CSV／試考都通過，主控台沒有錯誤。截圖 `截圖/小考A-本機-20261213/`（不入庫）。
- 沒驗證：正式站、電腦教室實機、全班同時考、真的跑滿 40 分鐘。
- 下一步：老師看截圖 → 老師同意後部署（函式＋網站；qmedia 跟著網站上去）→ 再出小考 B。

## 2026-12-13 15:5x 第四次部署：題庫後台＋線上小考 A（老師同意「可以，直接部署」）

- 部署前確認正式站還是 12/12 19:13 版（22 個函式）。小考要靠題庫系統，所以 12/12 的題庫、出題編輯器、指派、6 種題型這次一起上線。
- 函式 40 個全部成功（新增 18、更新 22）；網站 120 個檔逐一讀回，和建置結果完全相同（含 `qmedia/hwg5-u4-a/` 44 個圖檔音檔）；建置檔裡搜尋不到任何答案文字，也沒有樣張頁。
- 首頁、老師頁沒有主控台錯誤；沒登入呼叫 `myTests`、`testStart`、`teacherPapers`、`teacherTestReport`、`teacherBank` 都回 401。
- Firestore 規則、Storage 沒有部署（小考資料都在後端，原本規則就全擋）。`.env.hwg6u02ouch` 只有老師信箱：口說、自動語音、上傳圖片音檔都還是關的。
- 正式站第一次打開題庫時會自動放進原本 70 題＋小考 45 題（都已發布）。
- 沒驗證：正式站用老師帳號實際派考、學生實際考一次；函式紀錄（`functions:log` 讀不到，Google Cloud 回錯誤）；電腦教室實機、全班同時考。
- 老師要做：老師後台 →「指派任務」→ 選班級 → 上面「線上小考」打開、設時間／次數／獎勵 → 儲存；學生地圖右下就會出現「小考」。
- 12/13 補：學生登入框右下角加「老師登入」小字連結（到 `/teacher.html`，按 Tab 不會跳到），只部署網站；120 個檔讀回相符，正式站點連結會到老師後台。
- 12/13 補：背景音樂——練習時有錄音的題目（聽力、口說、附音檔）配樂降到無聲，其他題 30%；考試和看成績時配樂全關。已部署網站（120 檔讀回相符）。
- 12/13 補：**已部署**（12/13：函式 40 個全部更新＋網站 120 檔讀回相符）填充題的單字、片語改成一格一個字母（watch TV → □□□□□ □□，空白鍵跳下一個字、退格回前一格、可貼上），句子長的照舊一個輸入框。改到 `functions/shared/qtypes.js`（`letterSizes`，公開資料多 `size`），所以函式＋網站都要部署。後端 71 項、`quiz.py` 兩種螢幕、`bank.py` 1366 57 項都通過（`bank.py` 會先停用小考題，才抽得到它自己做的題）。
- HWG7 U03 線上小考 A（規格卡 `rdq/RDQ-spec-hwg7-u03-quiz-a-20261213.md`，12/13 老師「審閱稿確認」，surf the Internet 不放干擾字母）：**已部署**（12/13：函式 40 個全部更新＋網站 164 檔讀回相符）。待老師派考、學生試考。
  - 題目來源 `題目草稿/HWG7-U3-小考A/quizA.py`（45 題 100 分）；圖：課本活動圖 8 張＋Flow Nano Banana 3 新畫 9 張（0 點，總覽 `圖片/HWG7-U3-小考A_9張人物圖_總覽.jpg`）。
  - 音檔：`gemini_tts.py` 27 題（Leda／Puck、0.8 倍、每題兩遍），`gemini_check.py` 盲聽核對 27／27（study English 第一次被聽成 steady，重做一次就對）；帳本約 US$0.03。
  - `build_bank.py <app>` 會把這份「加進」papers.js（HWG5 那份保留；HWG5 的 build_bank.py 也改成只換自己那份），媒體放 `qmedia/hwg7-u3-a/`。
  - 系統改動：拼字的多餘字母可 0～4 個、字母卡最多 18 張（qtypes LETTERS_MAX 15／CARDS_MAX 18、編輯器說明）；測試 helpers 加 rightFor（任何題型都能答對，因為六年級地圖現在也抽得到考卷題）、25 人測試改成「一次佔下的也算」。
  - 驗證：後端 72／72、bank.py 57 項全過、quiz.py HWG7 與 HWG5 兩種螢幕都 45 題不超出、主控台無錯誤。12/13 老師說「可以，部署」後部署完成。

## 2026-12-13 收工
- 練習模式（地圖）會抽到小考題：`poolOf`——班級有指派單元就只抽那些單元（含小考題，例如 HWG5 U4＝原本 5 題＋小考 45 題）；沒指派就抽同年級全部題目（年級看學號第一碼）。小考前後都抽得到。
- 明天（老師指定）：① HWG7 U04 小考 ② HWG5 U03 小考 ③ 審「35 題」——（12/14 老師說明，見下段）（程式內建題每年級只有 U1–U4 各 5 題＝20 題；正式站資料庫可能有老師自己加的題）。
- 新一份小考照 `題目草稿/HWG7-U3-小考A/` 的 quizA.py → make_docx.py（審閱稿）→ Flow 圖 → gemini_tts.py／gemini_check.py → build_bank.py（加進 papers.js）→ quiz.py <資料夾> <考卷名稱> 兩種螢幕。

## 2026-12-14 HWG7 U04 線上小考 A
- 規格卡 `rdq/RDQ-spec-hwg7-u04-quiz-a-20261214.md`（老師 1B、2B、3A、聽四 6 題含 have breakfast、建議①～⑤全採 → confirmed）。
- 審閱稿 v1：`題目草稿/HWG7-U4-小考A/`（quizA.py → quizA.json → make_docx.py），45 題 100 分；聽四 6 題、聽二減為 2 題；韻文各加 1 張多餘字卡。等老師審。
- 審定後：Flow 畫 18 張（檔名已訂在 quizA.py，聽五／讀四／讀五要程式疊數位鐘 clock 欄位）→ Gemini 音檔（照 U03 的 gemini_tts.py）→ build_bank.py（PID hwg7-u4-a，R4 用 images 欄位）→ 本機測試。

## 2026-12-14 收工
- 「35 題」＝`題目草稿/HWG5-U4/HWG5 U4 35 題文字審閱稿 v2.docx`（來源 questions.mjs、圖 make_pics.py；12/13 做的，老師還沒審完）。老師 12/14 指定：**這 35 題當練習題**（地圖練習用，不是小考）。審定後要上地圖題庫（HWG5 Unit 4，已發布）。
- 明天：① 老師確認 HWG7 U04 小考 A 審閱稿 v1 → 畫圖、音檔、上系統 ② 老師審 HWG5 U4 35 題 v2 → 改稿、上地圖題庫 ③ HWG5 U03 小考（還沒開始）。

## 2026-12-14 HWG7 U04 線上小考 A：本機完成，等老師同意部署
- 老師 12/14「確認審閱稿」。我改了一處：聽力五-4 問句改成 What time does your sister get up?（原本問 go to bed、答 gets up 對不上；答案仍是 X），審閱稿 v1.1。
- 圖：Flow Nano Banana 3 新畫 18 張（0 點，提示詞 flow_prompts.json，原圖 圖片/flow原圖/）；make_clocks.py 在 9 張圖右上角疊數位鐘（輸出 圖片/）。Flow 改用 Claude in Chrome 操作（chrome-devtools 連不上）；下載用頁面 JS 把 asb 網址的 =s512-rw 換成 =s0 再存檔，Downloads 會變 <uuid>.tmp，依檔案大小對回檔名。
- 音檔：gemini_tts.py 27 題 44 段；gemini_check.py 盲聽，時間被寫成數字會誤判 → _recheck.py 要求時間用英文字；聽力七-5 第一句被聽成 come home 兩次 → 重做後 go home ✔。音檔總計約 US$0.035。
- build_bank.py（PID hwg7-u4-a）→ papers.js 三份考卷、qmedia/hwg7-u4-a 45 檔（不入庫）。後端 72/72；quiz.py "HWG7 U04" 1366／1920 各 45 題、不超出畫面、主控台無錯誤；截圖 題目草稿/HWG7-U4-小考A/截圖_本機測試/。
- 3D 畫面升級＋小遊戲（規格卡 rdq/RDQ-spec-3d-visual-minigame-20261214.md confirmed）已交給另一個工作階段，在分支 feature/land-3d-minigame（C:/Users/User/dev/land-3d）。
- 12/14 中午：老師要 O／X 固定「O 在左、X 在右」→ qtypes.js 加 oxOrder()（兩個選項剛好是 O 和 X 就不打亂，小考與地圖練習都套用）＋後端測試 73/73。
- 部署前 Firebase 部署帳號登入過期：用 `firebase login:add`（不帶 email）在瀏覽器登入同一帳號就會更新登入資料；`firebase login --reauth` 只會重登預設帳號（不是部署帳號）。第一次 functions 部署遇到 cloudbilling 請求失敗，重試就好。
- ✅ 12/14 部署正式站：functions 40 個更新成功、hosting 209 檔，讀回 SHA-256 209／209 相符。HWG7 U04 小考 A 上線，待老師派考。

## 2026-12-14 下午 HWG5 U03 線上小考 A：審閱稿 v1 交出，等老師審
- 規格卡 rdq/RDQ-spec-hwg5-u03-quiz-a-20261214.md confirmed（1A、2A、3A、建議①～④；補充字 tea shop、restaurant、train station 只放題幹和選項）。
- 題目草稿/HWG5-U3-小考A/：quizA.py → quizA.json（45 題 100 分，檢查通過）、make_map.py（程式畫街道地圖 圖片/map-town.jpg）、make_docx.py → 審閱稿 v1.docx／.pdf。地點圖從 12/09 單字文法小考複製到 圖片/。
- 四類來源：知識庫 tools/English exam/teachingmaterial-backup-20261017/knowledge/HWG5/（units/U3.md 課本＋習作文字、listening/04_Unit 3.md 聽力題庫 57 筆、_converted/題庫/04_試題、02_試題素養題、_converted/期末考考卷範本/114學年度）。
- 審定後：Flow 新畫 7 張（聽五 2、讀四 4、讀五 1）→ Gemini 音檔 → build_bank.py（PID hwg5-u3-a，照 HWG7-U4 版，R4 用 images 欄位）→ 本機測試 → 老師同意才部署。

## 2026-12-14 收工
- HWG5 U03 小考 A 審閱稿 v1 已交（PDF＋街道地圖），老師說「等等確認」→ 明天第一件：老師回覆審閱稿（改題號或「審閱稿確認」）→ Flow 7 張 → Gemini 音檔 → build_bank.py（PID hwg5-u3-a）→ quiz.py FILL 加 bank、park、museum → 本機兩種螢幕測試 → 問老師才部署。
- 3D 畫面升級＋小遊戲（另一個工作階段，分支 feature/land-3d-minigame，C:/Users/User/dev/land-3d，最新 commit 4442294，未 push）：第三種玩法「擋回去」完成，預覽 https://ershuienglishland--land-3d-2k78tp9c.web.app（和正式站共用資料庫，用測試帳號）。等老師試玩；獎勵分級要改後端，部署前先問。
- 其他待辦不變：HWG7 U04 小考 A 已上線待老師派考；HWG5 U4 35 題 v2 老師還沒審完（當地圖練習題）。

## 2026-12-14 晚 HWG5 U03 線上小考 A：本機完成，等老師同意部署
- 老師 12/14「審閱稿 v1 通過」。
- 圖：Flow Nano Banana 3 新畫 7 張（0 點；提示詞 `題目草稿/HWG5-U3-小考A/flow_prompts.json`，原圖 `圖片/flow原圖/`，總覽 `圖片/HWG5-U3-小考A_7張圖_總覽.jpg`）。讀五博物館圖的空白路牌用 `make_sign.py` 透視貼上 White Street（Comic Relief）。下載：頁面 JS 把 asb 網址的 =s512-rw／=s1600-rw 換成 =s0，fetch 後用 a.download 存，Downloads 仍是 <uuid>.tmp，依大小對回檔名。
- 音檔：gemini_tts.py 27 題 49 段（約 US$0.019），gemini_check.py 盲聽 25／27；兩題「不符」是同音字（tow＝toe、Poe＝Po、rows＝rose），不用重做。帳本總計約 US$0.030。
- build_bank.py（PID hwg5-u3-a）→ papers.js 四份、qmedia/hwg5-u3-a 43 檔（不入庫，已複製到 G 槽 app）。quiz.py FILL 加 bank／park／museum。
- 系統改動：test.css——有圖的聽力題配 3 個句子選項（聽七-3 看地圖）原本套到 O／X 用的兩欄 44px 大按鈕，1366 超出 71 px；改成一欄、27px（大螢幕 34px）。
- 驗證：後端 73／73；quiz.py HWG5 U03 1366／1920 各 45 題、不超出、主控台無錯誤；另外三份（HWG5 U04、HWG7 U03、HWG7 U04）重跑也都不超出、無錯誤。截圖 `題目草稿/HWG5-U3-小考A/截圖_本機測試/`。
- 部署要 functions（papers.js）＋hosting（qmedia、test.css）；老師同意才部署。
- 埠 8180 被 3D 工作階段留下的模擬器佔住時，傳訊息請那個工作階段自己關（不要殺別人的程序）。
- ✅ 12/14 老師「可以，部署」→ 部署正式站：functions 40 個更新成功、hosting 252 檔（新上傳 48），讀回 SHA-256 252／252 相符（hwg5-u3-a 43 檔）。HWG5 U03 小考 A 上線，待老師派考。沒有登入正式站實際作答。
- ⚠️ 12/14 17:28 這次 functions 部署用了 `--force`，把 3D 分支部署的 miniStart／miniEnd 從 hwg6u02ouch 刪掉（log 有 Successful delete），預覽網址的小遊戲壞了約 17 分鐘；3D 工作階段 17:45 經老師同意重新部署，現在 42 支函式都在（functions:list 確認 miniStart／miniEnd 存在）。正式站沒有用到這兩支，不受影響。之後部署 functions 一律不加 `--force`，或用 --only 指定函式。

## 2026-12-14～15 HWG5 U4 練習題 35 題上地圖題庫＋口說 AI：本機完成，等老師兩個同意
- 規格卡 `rdq/RDQ-spec-hwg5-u4-practice-35-20261214.md`（confirmed：1A 練習題放進地圖題庫、2A 第 17–24 題重畫、3A 部署前先把 main 合到正式站版本；建議①②③④都採納）。老師 12/14「v3 通過，繼續」。
- 題目與媒體：`題目草稿/HWG5-U4/build_practice.mjs` 產生 `app/functions/data/practice.js`（35 題，id h5u4-01～35，有答案，**不入庫**，已加進 .gitignore）＋ `app/site/public/qmedia/hwg5-u4-p/` 43 檔 7.0 MB（不入庫）。圖用 Flow Nano Banana 3（0 點），音檔 Gemini TTS Leda／Puck 0.8 倍念兩遍。第 35 題口說句 There is one horse.
- 程式（分支 **feature/hwg5-u4-practice**，從正式站版本 3ecf32f 開，工作資料夾 `C:/Users/User/dev/land-practice`，sparse 只放這個資料夾；node_modules、practice.js、qmedia 都在裡面）：
  - bank.js／service.js／index.js：`practice` 跟 papers 一樣只在題目不存在時寫入題庫。
  - 新環境變數 `SPEAK_ON=true`＝只開口說評分（judge），不開自動語音（TTS）、不存錄音；`VOICE_ON` 維持原意（兩個都開）。
  - bankApi.teacherBank 回傳 `speak:{on,today,limit:600}`（today＝daily/{台北日期}.speak）；老師題庫頁標題下顯示「🎤 今天全校口說 AI 評分 N／600 次」，沒開就顯示「口說 AI 評分沒有開，學生不會抽到口說題」。
  - 測試：新增 tests/backend/practice.test.mjs、tests/e2e/practice.py（35 題逐題抽、量超出、圖片載入）；bank.py、run.py 先把 papers／practice 題目關掉再測；run.py 的道具卡改用 `.items-card:has(#items-switch)`（3D 分支小遊戲卡也用 items-card，舊寫法抓到兩張）。
- 驗證（合併後）：後端 81／81；practice.py 1366／1920 各 35／35 不超出、無錯誤；run.py 186 ✔；bank.py 58 ✔（含口說次數那行）；mini.py、quiz.py、touch.py、until.py 全過。
- Vertex AI：`gcloud services list --enabled --project hwg6u02ouch` 只有 storage、bigquerystorage，**aiplatform 沒開、texttospeech 也沒開**。
- ⏸ 等老師同意兩件事：①把 G 槽 main 快轉到 feature/hwg5-u4-practice（含 3D 分支已上線的 3ecf32f；自動模式擋過 `git merge --ff-only`，要老師親口說）②在 hwg6u02ouch 啟用 aiplatform.googleapis.com。之後：worktree 的 `functions/.env.hwg6u02ouch` 加 `SPEAK_ON=true`（不入庫）→ **再問一次**才部署：functions 不加 `--force`（42 支都要留）→ hosting（site 裡 `node node_modules/vite/bin/vite.js build`）→ SHA-256 讀回 → 正式站檢查小遊戲／iPad／4 份小考／截止時間 → 老師自己唸一題口說拿到分數。
- 部署前先告訴 3D 工作階段，避免同時部署。

## 2026-12-15 部署：HWG5 U4 練習題 35 題＋口說 AI 上正式站（老師「可以，部署」）
- 老師 12/15 同意：G 槽 main 快轉到 5a4d897（含 3D 小遊戲、截止時間），已 push；hwg6u02ouch 啟用 aiplatform.googleapis.com（texttospeech 沒開），gemini-3.5-flash 測試一次正常。
- `functions/.env.hwg6u02ouch` 加 `SPEAK_ON=true`（只在 C:/Users/User/dev/land-practice 的工作資料夾裡，不入庫）。
- functions：43 支全部 Successful update，部署前後 functions:list 清單完全相同（沒有刪除，沒加 --force）。
- hosting：303 檔（新上傳 46），讀回 SHA-256 303／303 相符（hwg5-u4-p 43 檔），首頁 index-8E1T5593.js，主控台無錯誤；部署後 Cloud Run 沒有 ERROR 紀錄。
- 踩坑：剛開機時本機 IPv6 連不出去、部分 Google API 首次連線逾時（runtimeconfig、cloudbilling）→ firebase deploy 報 "Cloud Runtime Config is currently experiencing issues"。等網路穩定再部署即可；不要加 `NODE_OPTIONS=--dns-result-order=ipv4first`（會讓登入權杖更新失敗、誤報 Authentication Error）。
- 待做：老師用學生帳號唸一題口說確認拿到分數、老師題庫頁次數 +1；練習題要在地圖上實際抽到（HWG5 U4 單元）。

## 2026-12-15 翰林光碟題庫（HWG5＋HWG7 1,135 題）：本機完成，圖與音檔重做中（老師關機前交接）
- 規格卡三張都 confirmed：`rdq/RDQ-spec-hanlin-hwg5-7-bank-20261215.md`（全部上線、①64 kbps ②一次匯入 ③標來源 ④自動解析 ⑤老師題庫頁壓測）、`rdq/RDQ-spec-hanlin-r03-spell-20261215.md`（R03 改「拼字」letters 模式，已有拼字題的 21 字不收、只收 35 字）、`rdq/RDQ-spec-hanlin-media-rebuild-20261215.md`（音檔 Gemini、圖 Codex 黑白線稿、先用光碟原版上線再分批換）。
- **工作資料夾（C 槽，不入庫）** `C:\Users\User\dev\hanlin115\`：extract.py → parse.py → media.py（out/hanlin.json＋out/qmedia）→ `build_hanlin.mjs <app 路徑>`（寫 hanlin.js 並複製 qmedia）。程式備份在 `題目草稿/翰林光碟題庫/程式/`。
- **平台程式（分支 feature/hanlin-bank，C:\Users\User\dev\land-practice，未 commit）**：bank.js／service.js／index.js 一次匯入（config/bank.imports.hanlin 版本不同才補寫缺的題目，不改不刪）；question.js＋student.css 長短文縮到最小還放不下就在框內捲（data-long）；測試 hanlin.test.mjs、e2e/hanlin.py、local/add601.mjs（模擬器 601 班）、helpers.mjs 圖片選項比對修正。`app/functions/data/hanlin.js` 不入庫（已加進 .gitignore）。
- ⚠️ 現在的 hanlin.js 是**本機測試版**（`SKIP_NO_AUDIO=1`，1,132 題，少 3 題缺音檔的拼字題）**不能部署**。3 個音檔補好後不加旗標重建（應為 1,135 題）。
- 驗證：後端 83／83；e2e 132 題 ×1366／1920 全過（長短文已修）；拼字 32 題兩種螢幕都過；老師題庫頁 1,455 題載入 1.1–1.5 秒、捲動 52 fps，不用分頁。審閱稿 v2：`題目草稿/翰林光碟題庫/翰林光碟題庫_審閱稿_v2.docx`。截圖 `截圖/翰林光碟題庫-本機-20261215/`。
- 不收的 13 題：12 題 R12 答案是圖或表格、05050809（短文內嵌符號圖）。

### 圖重做（老師 12/15「可以，開始分批重畫」，四類分法已同意）
- 428 張去重後 185 組交 Codex（一組畫一張）、49 組有字（留白後程式疊字）；日曆 45＋大數字 5 程式畫（calendar_draw.py，已逐張對過原圖 ✅）；國旗、符號、圖表、地圖、2 張類比時鐘（時間是答案）保留原圖 79 張；表格內小圖示 137 張保留。
- 檔案：redraw_plan.py（分類，產生 redraw/todo_all.json、draw_groups.json、calendars.json、bignums.json、keep.json、text_keys.json）、redraw.py（Codex，已畫的跳過，記錄 redraw/redraw_log.jsonl）、overlay.py（組首圖複製給組員＋疊字，設定 redraw/overlay.json，輸出 redraw/final/）、gridsheet.py（有字的圖加格線找留白位置）、compare.py（原圖／新圖對照）。media.py 的 blob() 已改成：bignums → calendars → redraw/final → 光碟原圖。
- **關機時進度：185 組畫好約 97 組**（15:53）。1 組 HWG7_040-rId7 被 Codex 安全審查擋（moderation_blocked）→ 最後換說法重畫，再擋就保留原圖。
- **開機後接續**：
  1. `cd C:\Users\User\dev\hanlin115` → `python redraw.py redraw/todo_all.json`（背景跑，已畫的自動跳過；約 1 分鐘一張，剩約 88 張）。
  2. 畫完：gridsheet.py 逐批看 49 組有字的圖 → 寫 overlay.json 的 box（0–1 比例；叉叉用 {"mark":"x"}）→ `python overlay.py` → compare.py 全部對照逐張檢查（人數、動物數量、動作；畫錯的移到 redraw/old 重畫）。
  3. `python media.py` → 刪 app 的 qmedia/hanlin-hwg5、hwg7 → `node build_hanlin.mjs "C:/Users/User/dev/land-practice/tools/2026 pagamo/app"`（版本號應不變，只換圖）→ e2e 抽測 → 交老師看對照頁＋遊戲截圖。

### 音檔重做（Gemini，每天 100 次）
- 拼字 35 字已做 32 字（Leda、0.8 倍、念兩遍）；缺 spell-have-lunch、spell-go-home、spell-get-up。原本排程 16:07 自動補做，**關機會取消** → 開機後手動 `python spell_tts.py`（會產生 out/拼字發音_試聽.mp3 35 字版，交老師並複製到 `題目草稿/翰林光碟題庫/`）。
- 對話樣本：`python dialogue_tts.py out/audio_samples hl-05050088 hl-05070141 hl-05070668`（multi-speaker A=Puck、B=Leda；女生名字用 Leda；印出每段基頻檢查男女聲有沒有換錯——論壇回報 3.8 TTS 有這個問題）→ 交老師聽，確認後才大量做 416 軌（約 5 天）。
- 帳本 `spell_audio/音檔_帳本.json`；進度表 `題目草稿/翰林光碟題庫/重做進度.md`。

### 之後
- 平台程式 commit 到 feature/hanlin-bank（不含資料與媒體）→ 合 main → **問老師**才部署 functions（不加 --force）＋hosting（先用光碟原版上線，之後換圖只要 hosting）。

### 12/15 晚：圖全部重畫完（Codex 120 組＋Google Flow 65 組）
- Codex 17:10 額度用完後，老師改用 Google Flow 畫剩下 65 組（`rdq/RDQ-spec-hanlin-flow-redraw-20261215.md` confirmed：每張附原圖＋Codex 畫風圖 `redraw/new/HWG7_046-rId19.png` 當 style_sample、Flow 不畫字、程式疊字、補白邊不裁切）。
- Flow 專案「翰林光碟題庫重畫 HWG7」（Nano Banana 3、2k、x1、0 點）；程式：`flow_job.py <i> --all` 寫頁面腳本到 `%TEMP%\flow_upload\flow_job.js`（chrome-devtools 的上傳與 sourcePath 只能用這個資料夾）→ evaluate_script 執行（等上一張畫好並下載、放原圖與畫風圖、設比例、填提示詞）→ press_key Enter 送出（程式 click 生成鈕不會送）。`flow_collect_batch.py` 依下載檔大小收進 redraw/new 並記 source=flow。
- 踩坑：滑鼠停在圖上的浮動卡片也有「素材」按鈕 → 素材計數要限定在提示框內；Flow 安全審查擋過 1 次（洗澡圖），按「重試」就過。
- 16 組 Flow 有字圖疊字完成；185 組（299 張）逐張對照檢查完，無需重畫（`題目草稿/翰林光碟題庫/重畫對照_1215/`）。
- 重建：1,135 題、問題 0、hanlin.js 版本 a5853ffa0b3c（**已是完整 1,135 題，不是 SKIP_NO_AUDIO 測試版**）；e2e 抽 24 題（Flow 圖 21＋拼字 3）1366／1920 都正常（`遊戲截圖_Flow抽查_1215/`）。
- **剩下**：416 軌對話音檔等老師聽 3 支樣本（`音檔樣本/`）後才做；平台程式 commit、部署都等老師說。
- **12/15 晚 對話音檔開工**（老師聽過樣本說可以）：`cd C:\Users\User\dev\hanlin115` → `python dialogue_batch.py`（每天台灣 16:00 後額度重置，一天約 100 支，已做的跳過；新檔 redo_audio/，media.py 優先用）。12/15 做好 84／416；4 支男女聲待老師聽（`題目草稿/翰林光碟題庫/音檔樣本/待確認男女聲_1215/`）。每批做完：`python media.py` → `node build_hanlin.mjs "C:/Users/User/dev/land-practice/tools/2026 pagamo/app"`（應為 1,135 題；12/15 修過 media.py 少 import 讓題目掉到 683 題的錯）。男女聲表、檢查方法見 `題目草稿/翰林光碟題庫/重做進度.md`。
- **排程**：Windows 工作排程器「hanlin-audio-daily」每天 16:30 自動跑（daily_audio.cmd），電腦要開著並登入。看進度：`redo_audio/daily_<日期>.log` 最後的「摘要」行；做完會自己刪排程。要停：`schtasks /delete /tn hanlin-audio-daily /f`。

### 12/15 深夜：略過的 13 題閱讀測驗 → 24 小題＋新題型「圖上標籤」（審閱稿 v1 等老師看）
- 規格卡 `rdq/RDQ-spec-hanlin-skipped-label-20261215.md`（confirmed：1C、2B 一題最多 4 格、3B 先上 1,135 題、建議 1–5 全採納）。
- **新題型 drag/label（標籤題）**：`{type:"drag", mode:"label", image, ratio, labels:[{x,y,w,h,text}]（0–1 比例，最多 6 格）, extra:[≤4]}`；全部格子對才算對。改了 qtypes.js（cardsOf／toPublic 給 boxes＋ratio／problems）、bank.js（cleanQuestion 夾 0–1）、學生端 cards.js（圖上空格、字太長自動縮小）、answer.js、question.js、answer.css、老師題庫頁顯示（編輯器只顯示格子答案，**拖框編輯器是第 2 階段**，老師試過標籤題後直接做、不用再問）。測試：tests/backend/label.test.mjs（3 個純函式）、bank.test.mjs 拖放加 label；整套後端測試全過（http.test 抽到拼字扣 50 的假設已修）。
- 24 小題：標籤 10（05050603 a/b、05070395、05070392、05070856 a/b、05070773 a/b、05070244 a/b）、字卡填空格 3（05070772、05070245 a/b）、圖字配對 3（05050725、05070623-a、05070624）、選擇 8（05050815 ×3、05050809 ×4 短文用 ★●◆▲、05070623-b）。
- 程式：`C:\Users\User\dev\hanlin115\skipped_build.py`（圓餅圖、表格、班級圖、長條圖程式畫，空格比例由畫圖座標算；招牌中文程式疊字）→ `out/skipped/skipped_extra.json`＋`out/skipped/qmedia/`；`HANLIN_EXTRA=1 node build_hanlin.mjs <app>` 才會加進去（**沒設就是正式 1,135 題，版本 a5853ffa0b3c；目前 app 裡就是正式版**）。審閱稿 `make_skip_review.py`。備份在 `題目草稿/翰林光碟題庫/程式/` 與 `略過題轉換/資料/`。
- 小圖 30 張 Codex 重畫（`redraw/new/SK-*`），洗澡圖被安全審查擋 → 改畫成沒有人的蓮蓬頭＋毛巾＋肥皂。
- e2e：`HL_ANSWER=1 python tests/e2e/hanlin.py <截圖> <題號> 1366x768,1920x1080`（拖放題照正解作答、第一格用滑鼠拖；`1024x768t`＝iPad 觸控）。三種螢幕照正解都判對。iPad 上 05050809、05070772、05070245-b 要捲 22–55 px；1366 上 05050809 捲 22 px。**3 組的圖字配對（data-n=3）在 1366 會把字卡擠出畫面**——05070245-b 因此改成填空格；平台這個版面之後要修。
- 審閱稿：`題目草稿/翰林光碟題庫/略過題轉換/翰林略過題_審閱稿_v1.pdf／.docx`（23 頁）已交老師。**老師說「審閱稿通過」後**：build_hanlin.mjs 改成一直加 skipped_extra（或 HANLIN_EXTRA=1 進 daily_audio.cmd）→ 1,159 題 → 部署前問老師。
- 平台程式 commit 在 feature/hanlin-bank（不含 hanlin.js、qmedia）。
- **12/16 老師：「13 題的審閱稿 v1 通過」** → build_hanlin.mjs 改成一律加 out/skipped/skipped_extra.json（`HANLIN_EXTRA=0` 才不加；檔案不見會停下來）。重建：**1,159 題、問題 0、版本 20e19cdbefba**（就是實測過的版本），qmedia 多 23 張 sk-*；hanlin.test 2／2 過。每天 16:30 的音檔排程重建也會帶到。**還沒部署**，部署前問老師。4 支待確認男女聲 12/16 已傳給老師聽。
- **12/16 老師：4 支待確認男女聲（t086、t095、t100、t251）都沒問題** → 12/15 那批 9 支待查全部確認（另 5 支是音色比對確認）；redo_audio/要人聽.json 每支加 resolved。之後排程新做的若又有基頻分不清、音色比對也分不清的，一樣放 音檔樣本/待確認男女聲_<日期>/ 給老師聽。

## 2026-12-16 部署：翰林光碟題庫上正式站（老師「審閱稿 v3 通過，部署到正式站；有音檔的題目只要部署音檔是新做的（Gemini）」）
- build_hanlin.mjs：聽力、聽音排序題的音檔若還是光碟原音（redo_audio 沒有新檔）先不收（HANLIN_ALL_AUDIO=1 才全收，本機測試用、不能部署）；只複製題目真的用到的圖和音檔。拼字 35 個發音都是 Gemini。
- 上線 **799 題**（版本 d0bada11c7d7）：選擇 536、拖放 96（含標籤 10）、填充 40、拼字 35、聽力 92；先不收 360 題（聽力 340、聽音排序 20），**每天 16:30 排程做好新音檔、重建後，要再部署才會上線（部署前問老師）**。
- 核對：上線的 84 個對話音軌全部和 redo_audio 的 Gemini 檔一模一樣；網站建置檔裡沒有題目文字。hanlin.test 門檻改成 >700 題，並檢查每個圖音檔都在 site/public（未 commit）。
- functions：43 支 Successful update，部署前後 functions:list 相同（沒加 --force）。hosting：698 檔（新上傳 335），讀回 SHA-256 698／698 相符（翰林 395 檔）。
- 題目匯入：第一次有人抽題或開老師題庫頁時才會把 799 題寫進 Firestore（status live，老師改過的不覆蓋）；部署後還沒人用、沒有 ERROR 紀錄。之後可查 `firebase functions:log` 的「bank: hanlin d0bada11c7d7 added」。
- 踩坑：剛開機第一次 functions:list 報 Authentication Error、deploy 報「Error generating the service identity for eventarc」，都是網路還沒穩，過一兩分鐘再跑就好（第 3 次成功）。
- 平台程式跑在 feature/hanlin-bank（d74da37＋測試修改），G 槽 main 還沒合；要合 main 先問老師。

## 2026-12-16 部署：老師後台側欄改版＋選擇題 2–4 個選項（只部署網站）
- 規格卡：`rdq/RDQ-spec-teacher-sidebar-20261216.md`、`rdq/RDQ-spec-choice-options-20261216.md`（都 confirmed）。老師看過截圖後說「部署到正式站」。
- 側欄 8 項：班級、指派任務、指派小考、目前指派總覽、小考成績、題庫、出新題目、設定。派任務／派小考改成先選範圍、最後勾好幾班（全五／全六年級快速鍵）；已有任務的班一班一班問取代或合併；派過的小考再派會提醒成績保留。總覽可取消、延長 1 天、關閉、看成績；設定一次改好幾班的首次登入、道具、小遊戲；網址 #頁名，重新整理停在原頁；寬度 <1280 或開編輯器時側欄縮成圖示列。
- 選擇題：新的選擇／聽力題先給 2 格，按「＋ 加選項」最多 4 格；學生端一律隨機（原本就是），O／X 照舊 O 左 X 右；鍵盤提示照選項數（1–2、1–3）；選項寫「以上皆是」「A 和 B」、all of the above 等會黃字提醒（可發布）。
- 修好：一登入先按「出新題目」沒開題庫時，存草稿、發布會失敗（題庫清單還沒讀）。
- 新測試：`tests/e2e/sidebar.py`（38 項）、`tests/e2e/options.py`、`functions/test/options.unit.test.js`（2/3/4 個選項各抽 200 次、O／X 200 次）。run.py、bank.py、quiz.py、until.py 改成新側欄點法；run.py、bank.py 測試前也停用翰林光碟題（學生才抽得到測試自己的題）。全部通過（run.py 檢查頁的「登入網址」項目受本機網路影響，網路好時才過）。
- 舊的單元測試有 2 個沒過、和這次無關（12/15 以前就這樣）：qtypes「發布前檢查」的標籤題測試資料沒有圖；「第一版 70 題轉新格式」被判還沒選學習內容。
- 部署：只有 hosting，後端沒動。部署前確認正式站是早上翰林版（舊分頁 UI、最後修改 08:00）。hosting 698 檔，讀回 SHA-256 698／698 相符；首頁 index-B_Q-0jWP.js、老師頁 teacher-D8g8Wi7Y.js；兩頁主控台無錯誤。
- 程式仍在 C 槽 feature/hanlin-bank，未 commit。

## 2026-12-16 下午 部署：老師後台上傳圖片／音檔＋自動語音在正式站打開
- 規格卡 `rdq/RDQ-spec-media-upload-20261216.md`（老師 1A 台灣地區、2A 自動語音、建議①②③④）。原因：正式站從沒開過 Storage、沒設 `MEDIA_BUCKET`，所有上傳都回「這個檔案不能用」。
- 開了 Firebase Storage 預設桶 `hwg6u02ouch.firebasestorage.app`（asia-east1，地區不能改）和 Text-to-Speech API（Chirp3-HD）；storage.rules 已部署（全部禁止直接讀寫）。`.env.hwg6u02ouch` 加 `MEDIA_BUCKET`、`VOICE_ON=true`（檔案不入庫）。
- 程式：新錯誤 `media-off`、`voice-off`（功能沒開）；`bad-media` 只用在格式或大小不對。編輯器範例字前面加「例：」、淡灰斜體。新測試 `tests/e2e/upload.py`。
- 測試：後端 86／86、bank.py 全過、upload.py 用老師的 02.png 全過；單元 80／82（同樣是那 2 個舊的）。
- 部署：functions 43 支更新、清單不變、沒加 --force；hosting 698 檔讀回 698／698（teacher-BAzAXjY-.js、index-B_Q-0jWP.js）。正式桶用 02.png 測：有權杖 200 且內容相同、沒權杖 403、不能列出資料夾，測試檔已刪。
- **還沒做**：在正式站老師頁實際按一次上傳、試答、學生端看圖（老師頁要老師的 Google 登入）。
- 踩坑：`Failed to make request to …googleapis.com`＝網路斷一下，等 30–45 秒重跑。
- 每月 Storage 用量（建議④，每月第一次開工查一次，記在這裡）：2026-12-16 開通，0 個檔案。

## 2026-12-16 晚：自動寫解說＋出題修正（本機完成，**等老師同意部署**）
- 規格卡 `rdq/RDQ-spec-auto-explain-20261216.md`、`rdq/RDQ-spec-remaining-stages-20261216.md`（都 confirmed；後者第 1 段完成，接著第 2 段班級報表 → 第 3 段二水特色 → 第 4 段收尾）。
- 自動解說：新函式 `teacherExplain`（`functions/lib/explain.js`，Gemini 3.5 Flash，圖片一起給）；只補空格、不改老師的答案；AI 寫的格子記在 `q.ai`／選項 `whyAi`，沒看過不能發布（後端也擋）。實測每次輸入約 1,500、輸出約 1,200 token。`tests/local/explain-try.mjs` 可用真 AI 試題目（會花錢）。
- 出題：一位學生把能抽的題都看過一輪才重複（pending.recent 最多 1,500 題）；teacherClass／teacherAssign 多回傳 `pool`，總覽顯示「可抽 N 題」，少於 20 標黃、不擋。
- 2 個舊單元測試修好（標籤題測試資料補圖；第一版 HWG 題本來就沒有學習內容）。單元 85／85、後端 87／87、`tests/e2e/explain.py` 全過。
- 翰林 799 題的「為什麼」有 704 題只是「答案是 ○○」：10 題重寫樣本在 `題目草稿/解說重寫樣本/`（不入庫），等老師審。
- 老師 12/16 已在正式站成功上傳圖片（截圖看得到）。
- 「刪除題目」規格卡 `rdq/RDQ-spec-delete-question-20261216.md` 等老師選。
- 部署要：functions（新增 1 支）＋hosting。

### ▶ 12/16 晚老師關機前的答覆，開機後從這裡接
老師：「可以部署；樣本可以；1A、2A、3A；建議採納①②」。**還沒部署**（怕關機中斷）。依序做：
1. **部署自動寫解說＋出題修正（已同意，不用再問）**：C 槽 `land-practice/…/app`，先確認正式站老師頁還是 `teacher-BAzAXjY-.js`（沒被別人改過）→ `npx vite build` → functions（不加 --force，新增 teacherExplain，43→44 支）→ hosting → 逐檔讀回 SHA-256 → 看函式紀錄有沒有錯誤。
2. **翰林 704 題解說重寫（樣本已通過，費用約 NT$300）**：用 `functions/lib/explain.js` 同一套提示詞批次寫，先交審閱稿，老師審過才寫進題庫；老師改過的題不覆蓋。
3. **刪除題目**（`rdq/RDQ-spec-delete-question-20261216.md` confirmed）：只刪老師自己出的；先放「已刪除」30 天可救回；答過的也能刪；可勾好幾題一次刪；永久刪除時清掉沒人用的圖音檔。做好給截圖、問過才部署。
4. 地圖練習班級報表 → 二水特色 → 收尾（`RDQ-spec-remaining-stages-20261216.md`）。
程式都在 C 槽 feature/hanlin-bank，未 commit（老師 3B：課堂驗收後才 commit）。

## 2026-12-16 夜：自動寫解說＋出題修正已上正式站；解說重寫、刪除題目、練習報表等老師看
**上一段第 1 項已完成**，不用再部署一次。
- 部署（約 17:00）：functions 44 支成功（新增 teacherExplain、沒加 --force）；hosting 讀回 698／698 相符。正式站現在是 `teacher-0M47XQaR.js`、`index-3DDgc4S2.js`。
- **翰林 704 題解說重寫：寫完、檢查完，等老師審，還沒放進題庫。** 審閱稿 `題目草稿/解說重寫樣本/翰林解說重寫_HWG5_審閱稿_v1`（407 題、99 頁）、`…_HWG7_審閱稿_v1`（297 題、77 頁），各有 docx、pdf。定稿資料 `題目草稿/解說重寫_704_定稿.json`（explain＝新解說，question＝題目修正）。費用約 US$8.04。
  - 放進題庫時：保留原本的 fullEn／fullZh（題目修正的除外），只換 explainZh、tipZh、補 whys；老師改過的題不覆蓋；`functions/data/hanlin.js` 也要同步。
  - 題目本身要修 10 題：05050799、05050510-4（答案也改）、05050479、05050715、05070210、05070394-2、05070396-1～4。
  - 檢查只看文字和圖，沒有聽音檔。
- **2 張圖漏了人名（正式站 7 題學生分不出誰是誰）**：05070478（4 題）、05070621（3 題）。已在本機補好（檔名不變，部署 hosting 才會生效）。原因：`hanlin115/media.py` 的 table() 在同一格有圖也有字時漏掉字，已修；全部表格掃過，只有這 2 張。
- **刪除題目（本機完成，等老師看截圖、同意部署）**：勾選多題、確認視窗、「已刪除」30 天內可救回；只能刪老師自己出的（id 開頭 q_）。超過 30 天的，在老師打開題庫時清掉，沒人用的圖和音檔一起清。
- **練習報表（本機完成，等老師看截圖、同意部署）**：老師頁新增「練習報表」，可選今天／這週／全部，可下載 CSV，只有座號。
- 截圖：`截圖/刪題與練習報表_20261216/`（1～4 png、練習報表範例.csv）。
- 測試：單元 87／87；後端整套 88／89，唯一失敗是測試本身把 403 寫成 404，改好後 bank.test.mjs 11／11（整套沒有重跑）；manage.py、sidebar.py、bank.py 全過。
- 部署這兩項時要做：
  1. 先確認正式站還是上面那兩個 js 檔名。
  2. 先建索引，等到 READY：`gcloud firestore indexes composite create --project hwg6u02ouch --collection-group=attempts --field-config field-path=classDoc,order=ascending --field-config field-path=at,order=descending`
  3. `npx vite build` → functions（44→46：teacherQuestionDelete、teacherReport，不加 --force）→ hosting → 逐檔讀回。
- 之後：二水特色（先做搗蛋獼猴魔王；校史要附來源給老師查證）→ 收尾。程式仍未 commit（課堂驗收後才 commit）。

## 2026-12-16 夜：刪除題目＋練習報表＋2 張補人名的圖已上正式站（老師「部署到正式站」）
- 索引 attempts（classDoc ASC, at DESC）READY；functions 46 支（新增 teacherQuestionDelete、teacherReport，沒加 --force）；hosting 讀回 698／698 相符。正式站現在是 `teacher-Djtkkyka.js`、`index-Dr0S5gQn.js`。部署後沒有錯誤紀錄。
- 單元 87／87（這次先部署了後端才正確跑完測試；指令要用 `node --test test/*.test.js`，不是 `test/`）。
- 還沒在正式站用老師帳號實際按過刪除和報表。
- **還在等老師**：審 704 題解說＋10 題題目修正，審過才寫進題庫。
- 下一步：二水特色，先做搗蛋獼猴魔王。

## 2026-12-16 夜：「已刪除」獨立成左側欄一頁（已上正式站）
- 規格卡 `rdq/RDQ-spec-trash-page-20261216.md`（confirmed，1A 2A ①②③）。老師反映：已刪除藏在題庫篩選列最後、還要先選冊別，太難找。
- 左側欄第 10 項「🗑️ 已刪除」（`site/src/teacher/bank/trash.js`）：全部冊別、快到期的在前、剩 3 天內紅字、可勾多題救回。刪除後提示在畫面下方，有「復原」按鈕停 10 秒。題庫篩選列拿掉已刪除。
- 側欄要顯示題數，所以登入後台就會在背景讀題庫。
- 只改老師後台前端，後端不動；只部署 hosting，讀回 698／698 相符；正式站現在是 `teacher-CtVmh2MB.js`、`index-Dr0S5gQn.js`。
- 測試：manage.py、sidebar.py、bank.py 全過。截圖 `截圖/已刪除頁_20261216/`。

## 2026-12-16 夜：審題網頁上正式站，等老師審 132 題
- 規格卡 `rdq/RDQ-spec-review-704-20261216.md`（confirmed）。functions 48 支（新增 teacherReview、teacherReviewMark），hosting 讀回 698／698 相符；正式站現在是 `teacher-DGmY2Kwx.js`、`index-Dr0S5gQn.js`。還沒用老師帳號在正式站實際按過。
- **10 題題目修正已寫進正式站題庫**（連同新解說）；`config/bank.v`＝7；寫入前備份在 `題目草稿/`。
- AI 先自己作答再核對 704 題，約 US$5.4：作答和標準答案不同只有 5 題（1 題是比對程式分不清大小寫）；解說核對找出 42 處，多半是用詞不準，已改好並重查。仍有 2 題圖可能要換：05070550（Fay 是 she，圖像男生）、05070701（上床像起床）。
- 審題頁：左側欄「✅ 審題」，有題目要審時才出現。必看 89（題目有修正的排最前面）＋抽查 43；抽查同單元 2 題要改會自動再加 20 題。資料在 Firestore `reviews/{id}`（704 筆，verdict ok／fix、note）。審題不會動到學生看到的題庫。
- 又有 9 題題目本身建議修正（05050558、05050559、05050722-3、-4、05050600-3、-4、05070360、05070098、05050479），只放在審題頁，老師通過才上線。
- **老師說「審完了」之後**：讀 reviews 裡 verdict＝fix 的 → 改 `題目草稿/解說重寫_704_定稿.json` → 給老師看 → 同意後 `node tests/local/hanlin-apply.mjs <定稿> <ids> --write` 寫進全部 704 題 → **把同樣內容寫進 `hanlin115/applied.json`**（重建 hanlin.js 會套用，不然會回到舊解說）→ `reviews` 的 kind 清空。
- 還沒做：學生「這題怪怪的」按鈕＋老師清單（先給老師看截圖，再問部署）；之後二水特色（搗蛋獼猴魔王）。
- 測試：單元 87／87；後端 12 個檔 90 項全過（整套一次跑會超過 10 分鐘，要分檔跑）；review.py、sidebar.py、manage.py 全過。程式仍未 commit。
- **Gemini 音檔 179／416，還剩 237 支**。12/16 排程沒跑：16:59 才開機、錯過 16:30，17:07 被 Windows 擋下（0x800710E0；排程設定用電池時不啟動、錯過不補跑）；已手動補跑 95 支，額度用完。新音檔可讓題庫變 898 題，還沒部署，`functions/data/hanlin.js` 還是線上版 d0bada11c7d7；**每天 16:30 的排程會把它重建成新版，之後部署 functions 前要先問老師新聽力題要不要一起上線**。12 支自動檢查有疑問，記在 `hanlin115/redo_audio/要人聽.json`。
- 12/16 夜老師同意：排程 hanlin-audio-daily 已改成錯過會自動補跑、沒插電也能跑（讀回確認）；電腦關機或睡眠時仍不會跑，開機登入後才補。

## 2026-12-16 夜：「這題怪怪的」本機完成，等老師看截圖、同意部署
- 學生：答題後詳解（答對、答錯）、錯題本、小考詳解都有「🤔 這題怪怪的」，選答案怪／圖怪／聲音怪／看不懂，不能打字；一人一題一次，每天最多 10 題。老師：左側欄第 10 項「🚩 回報的題目」，只顯示班級座號，可「打開題目來改」「處理好了」。
- 程式：`functions/lib/flagApi.js`（flagQuestion、teacherFlags、teacherFlagDone）、`functions/shared/flags.js`、`site/src/student/flag.js`、`site/src/teacher/flags.js`。資料在 Firestore `flags`、`flagDays`，不用建索引。
- 測試：單元 87／87、`tests/backend/flag.test.mjs`、`tests/e2e/flag.py`（先跑 `tests/local/flag-seed.mjs`）、sidebar.py、review.py、quiz.py 全過；其他後端檔這次沒重跑。截圖 `截圖/這題怪怪的_20261216/`。
- 部署時：先確認正式站還是 `teacher-DGmY2Kwx.js`；**確認 `functions/data/hanlin.js` 還是 d0bada11c7d7**（每天 16:30 排程會重建成含新聽力題的版本，不同就先問老師）；functions 48→51（不加 --force）→ hosting → 逐檔讀回。
- ✅ **12/16 夜已上正式站**（老師同意）：functions 51 支（新增 flagQuestion、teacherFlags、teacherFlagDone，沒加 --force）；hosting 讀回 698／698 相符；正式站現在是 `teacher-BESYC04l.js`、`index-DBwSRPdP.js`；部署後沒有錯誤紀錄。還沒用真帳號在正式站實際按過；小考詳解裡的按鈕沒有實際送出測過。下一步：搗蛋獼猴魔王（先截圖再部署）；老師說「審完了」就處理 704 題解說。

## 12/16 夜：搗蛋獼猴魔王（做到一半，暫停；未部署、未 commit）
- 已完成：`functions/shared/boss.js`、`functions/lib/bossApi.js`（teacherBoss／startBoss／bossPrize）、`game.js` 打魔王結算、`tests/backend/boss.test.mjs`；單元 87／87、boss 2、game 14、items 25 全過。模型 `site/public/models/mon_boss_monkey.glb`（258 KB，壓縮工具 `tools/pack-boss-monkey.mjs`）。
- 寫好但**還沒建置、沒看過畫面**：`site/src/map/boss.js`（動作）和 `map/index.js` 的 bossShow／bossFight／bossRatio／bossDo。
- 還沒做：學生畫面（`student/game.js`、`question.js`：血量條、「去打魔王」、答題分支、打敗和領獎）、老師側欄開關頁、`tests/e2e/boss.py`、特寫檢查、截圖。
- 注意：functions 的程式已經含魔王，之後部署其他功能時會一起帶上去（沒有老師開場就不會出現）；要先跟老師說。
- 老師同時提出三個新需求：標籤題編輯器、從題庫組小考、AI 出題（RDQ 進行中）。

## 12/16 深夜收工：標籤題、組小考、AI 出題、獼猴魔王四段都在本機完成，**全部還沒部署、還沒 commit**，等老師看截圖
規格卡：`rdq/RDQ-spec-label-quiz-ai-20261216.md`、`rdq/RDQ-spec-remaining-stages-20261216.md`。上面「做到一半」那段已經做完，以這段為準。程式在 C 槽 worktree `C:\Users\User\dev\land-practice`（分支 feature/hanlin-bank，未 commit）。
- **標籤題**（截圖 `截圖/標籤題_20261216/`）：老師可自己畫框 1–4 個、字卡最多 8 張（至少 1 張干擾字卡）。舊標籤題 hl-05070244-a 沒有干擾字卡，照樣可以作答；老師重新編輯它時才要補一張。
- **組小考**（`截圖/組小考_20261216/`）：左側欄「🧩 組小考」；可混單元，只收已發布的題目；口說題可放，錄 3 次取最高、交卷後才看得到分數。
- **AI 出題**（`截圖/AI出題_20261216/`）：「出新題目」上面打一句話，一次最多 20 題，全部存成草稿；先用題庫的圖，不合才用 AI 畫新圖（每天最多 40 張，可重畫）。真的 AI 試過「出 10 題 HWG5 U4 選擇題」：10 題草稿、7 張題庫圖、3 張新圖、2 題提醒老師檢查。測試畫圖 3 張約 US$0.10，文字另計（約 60k in／38k out）。
- **獼猴魔王**（`截圖/獼猴魔王_20261216/`）：老師左側欄「🐒 獼猴魔王」選班、人數、長短後開場；學生地圖上方有搗蛋力橫條和「去打魔王」。打敗後牠鞠躬道歉、有答對過的人每人 2 個寶箱。新檔：`site/src/student/boss.js`、`site/src/teacher/boss.js`、`tests/e2e/boss.py`。
  - 修正：彎腰原本往旁邊倒（模型骨頭的軸是斜的），`map/boss.js` 的 turn() 改成以身體方向轉。打魔王時學生資料卡縮小，才看得到獼猴的臉。
- **測試**：單元 87／87；後端 16 個檔全過（hanlin 測試因新規則加了上面那題的例外）；瀏覽器測試：sidebar、options、label、hanlin（舊 10 題標籤題）、quiz、mine、manage、aimake、flag、boss、touch、mini、run（1366×768）全部通過
- 沒做到的：沒有用真的 28 人同時打；沒有在教室舊電腦、實體 iPad 上試。AI 出題測試時瀏覽器曾當掉兩次，後來都正常，原因沒查出來。
- **老師同意部署後**：① 確認正式站還是 `teacher-BESYC04l.js`、`index-DBwSRPdP.js` ② 確認 `functions/data/hanlin.js` 還是 d0bada11c7d7（每天 16:30 排程會重建，不同就先問老師）③ functions 51 支＋新增的（不加 --force）→ hosting → 逐檔讀回。四段的後端在同一份程式裡，會一起上線。④ 正式站的畫圖功能要先試一張。
- 之後：花旗木季／跑水節 → 校史區 → 收尾；老師說「審完了」就處理 704 題解說。

## 2026-12-17 標籤題：框不擋人、不擋字（本機完成，未部署、未 commit）

- 規格卡 `rdq/RDQ-spec-label-box-position-20261217.md`（confirmed）。截圖 `截圖/標籤題_不擋圖_20261217/`。
- 題目格式多三個欄位：`line`（貼底線的框）、`under`（排在圖片下方）、`via`（線從左邊或右邊繞）。位置一律由 `shared/qtypes.js` 的 `labelSpots()` 算；舊題目沒有這些欄位，位置不變。
- 老師端：`teacher/bank/underline.js`（找底線、找空位、算線要從哪邊繞）、`labels.js`（自動移開、放回原位、提醒）。
- 後端多一個函式 `teacherSpots`（AI 看圖，同一張圖只看一次，存 `spots/`，一天最多 200 張）→ 部署後正式站是 52＋個函式。
- 測試：`tests/backend/spots.test.mjs`、`tests/e2e/labelbox.py`（用真的 AI；需要老師給的兩張圖，圖不入庫）。
- 這次的修改和 12/16 的四段要一起部署（步驟見上一段），等老師同意。

## 2026-12-17 上午：標籤題修改＋12/16 四段已上正式站（老師「部署到正式站」）

- functions 51→61 支（新增 startBoss、bossPrize、teacherBoss、teacherDraft、teacherDraw、teacherSpots、teacherPaperSave、teacherPaperDelete、teacherTestGrade、testSpeech；沒加 --force）；hosting 讀回 699／699 相符。正式站現在是 `teacher-ComiWrvt.js`、`index-1VyTMn72.js`。`hanlin.js` 仍是 d0bada11c7d7。程式還沒 commit。
- **踩坑**：這台電腦的 Node 連 Google 偶爾逾時（firebase 會誤報「Cloud Runtime Config is currently experiencing issues」）。先設 `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=5000` 再部署，仍可能要重試。
- **踩坑**：新函式建立後若 `Failed to set invoker`，再部署一次不會補，瀏覽器會拿到 403。要用 `gcloud run services add-iam-policy-binding <小寫函式名> --member=allUsers --role=roles/run.invoker` 補，再逐支 POST 確認是 401／400、不是 403。
- AI 看圖和畫圖：用正式專案的 Vertex AI 直接測過都能用（`tests/local/try-vertex.mjs`）；**還沒用老師帳號在正式站的網頁上實際按過**。部署後沒有錯誤紀錄。

## 2026-12-17：老師實測回報兩點，✅ 已修好並上正式站（老師「部署到正式站」；只部署 hosting，699／699 相符，現在是 `teacher-Gwyf3CRj.js`、`index-1VyTMn72.js`；未 commit）

- 框沒貼齊底線：正式站的圖在 Firebase Storage，沒有 CORS，網頁讀不到像素（本機測不出來）→ 改用 AI 找到的空格（blank）貼齊；AI 看完才補貼；舊草稿多一個「貼齊底線」按鈕。
- 不能發布：AI 寫的解說沒按「✔ 看過了」。頁尾加「去看解說」按鈕；按「看過了」不再需要重新試答。
- 測試 `tests/e2e/labellive.py`（模擬讀不到像素）。部署前正式站應是 `teacher-ComiWrvt.js`。

## 2026-12-17 傍晚：對話音檔 272／416（還剩 144），本機題庫重建到 1,003 題，未部署

- 排程 17:08 開機補跑，做好 93 支，17:31 今日額度用完。每天最多約 100 次呼叫，12/18、12/19 的 16:30 各接一批，應可做完；做完會自刪排程。帳本累計約 US$0.25。
- 本機 `hanlin.js` 現在是 **95eca1115b43**（線上仍是 d0bada11c7d7，備份 `C:/Users/User/dev/hanlin115/out/hanlin_live_d0bada11c7d7.js`）：比線上多 204 題（聽力 196、聽音排序 8），沒有少題。**此時部署 functions＋hosting 會連新題一起上線，要先問老師**；只想改別的就先還原備份（qmedia 也要重建）。
- 重建曾失敗：`hl-05070244-a`（已上線舊題）沒有干擾字卡，撞到 12/16 新規則 → `build_hanlin.mjs` 的 NO_EXTRA 只放過這一題。
- 待聽 36 支（`redo_audio/要人聽.json`）：7 支單字題是誤報（念對了）；29 支對話台詞正確，只是程式分不清男女聲。最可疑 5 支接成 `題目草稿/翰林光碟題庫/試聽_男女聲_20261217.mp3`（t360、t037、t080、hwg7 t034、t363；應是 A 男 B 女）。

## 2026-12-17 晚：204 題新聽力題已部署（functions 61 全部更新、hosting 973／973 相符）；闖關升級建議稿等老師選方向

- 題目匯入要等老師開一次「題庫」或學生抽題（config/bank.imports.hanlin 從 d0bada11c7d7 變成 95eca1115b43 才算真的進題庫）。老師已試聽男女聲，說都對。
- 闖關升級：`研究/闖關升級_研究與模型盤點_20261217.md`、`截圖/闖關升級_20261217/候選模型.jpg`；RDQ 第一輪問題已送出，還沒動工。

## 2026-12-17 夜：《Zibo 的太空船》闖關第一批本機完成，⚠ 未部署、未 commit，等老師看截圖

- 規格卡 `rdq/RDQ-spec-zibo-adventure-20261217.md`（confirmed）；截圖 `截圖/闖關_20261217/`（十種闖關動作.jpg、總覽_電腦.jpg、總覽_平板.jpg）。動工前備份 `C:/Users/User/dev/land-backup/app_before_zibo_20261217.tgz`。
- 程式（land-practice／feature/hanlin-bank）：規則 `functions/shared/story.js`、`lib/storyApi.js`（新函式 storyPick、teacherStory）；場景 `site/src/map/stage.js`、`stageacts.js`、`stageparts.js`；學生端 `student/quest.js`、`quest.css`；老師端 `teacher/task.js`（5 種組合）、`settings.js`（闖關／原本模式，班級欄位 `storyOff`）；模型打包 `tools/pack-story.mjs`。學生進度在 `stories/{uid}`。
- 測試：單元 87／87；後端 18 組全過；`tests/e2e/story.py`（1366×768、1024×768 觸控）全過；`run.py` 94 項改在原本模式下跑，全過；boss.py、mini.py 全過。模擬慢 4 倍的處理器：場景 60 fps、約 2.4 萬面（地圖 12.7 萬面），開關 40 次記憶體不增加。
- **還沒驗證**：真的 iPad（記憶體、發熱）、舊教室電腦、28 人同時、「掃描太空船」（標籤題）只在試作頁和效能測試跑過，沒有在真正答題流程裡走過；口說題用原本畫面，也沒在這次重測。故事配音還沒錄（等題目音檔 12/19 左右做完，先報價）。
- 部署建議：先把各班 `storyOff` 設成 true 再部署（hosting → functions 全部，不加 --force；新函式若 403 要補 allUsers），老師只開一個測試班用學校 iPad 試玩，沒問題再全開。部署前查 `hanlin.js` 是不是線上的 95eca1115b43。
- **踩坑**：同名 Mixamo 骨架的原始角度不一定相同，走路動作不能直接抄數字（肩膀歪、手穿腿）；要換算「離開 T 字姿勢的世界旋轉」＋先對齊手臂方向，作法在 `pack-story.mjs`。

## 2026-12-17 夜：✅《Zibo 的太空船》闖關第一批已上正式站（老師「把闖關部署到正式站」；未 commit）

- hosting 977／977 讀回相符（`index-BT1QrlzL.js`、`teacher-Cw77dNnc.js`）；functions 61→63 支（新增 storyPick、teacherStory，都能呼叫，沒有 403）。hanlin.js 仍是 95eca1115b43。
- **部署前已把 501、502、601、602 全部設成原本模式（storyOff=true）**，學生目前看不到闖關。老師要到「設定 → 玩法」勾一個測試班 →「用闖關模式」，用學校 iPad 試玩，順了再全開。之後新建的班級預設是闖關模式。
- 待老師實測：iPad 發熱與記憶體、舊教室電腦、28 人同時、標籤題動作、口說題。出狀況就把那班切回「用原本模式」。
- 還沒用老師真的帳號在正式站按過開關和組合按鈕。

## 2026-12-17 深夜：老師電腦實測回報三個問題，本機修好、**還沒部署**

1. 小遊戲停在「Ready…」：怪獸還在載入時按了「再答一題」，新題目的闖關場景先開，把小遊戲蓋住。修法：演出時就先問 miniStart、面板鎖到怪獸出來（最多多等 2 秒）；`starting` 時怪獸不再出來；`showQuestion` 一定先 `miniGame.stop()`；`map/mini.js` 載完模型再看一次 `alive()`。
2. 答對後全部按鈕按不動：放大圖片的 `<dialog class="zoom">` 和地圖的 `.zoom` 同名，被 `body.asking .zoom{visibility:hidden}` 藏起來，看不見卻鎖住整頁（**原本模式也有**，按 Esc 可解）。改名 `pic-zoom`；平板也顯示「點一下放大」。
3. 圖＋句子的選項擠在一起：新增 `.opts.mixed`（圖上句下）；05050722 的 6 張符號圖（原本只有 23–43 px）重畫成 480 px，檔名不變。

新測試 `tests/e2e/minirace.py`（三種載入順序）。踩坑：新 class 名稱先 grep 全站 CSS；`showModal()` 的視窗一定要測「看得見」。
待改題庫文字：hl-05050722-4 的完整句少了主詞，中文翻譯也一樣（原文看本機題庫）。

檢查結果：單元 87、mini.py、minirace.py、story.py（電腦）、run.py 188 項全過；story.py 平板尺寸沒有確認到結尾行，開工補跑。網站已建置（`index-BXBZWGEV.js`、`teacher-eNZ_bvsi.js`），**只需部署 hosting**。正式站 501 目前是闖關模式，其他三班是原本模式。

## 2026-12-18：三個修正上正式站＋單題修正

- 只部署 hosting：977／977 讀回相符，`index-BXBZWGEV.js`、`teacher-eNZ_bvsi.js`；functions 沒動（63 支）。第一次部署請求失敗、線上沒變，重試成功。平板尺寸 story.py 20 項補跑通過。
- hl-05050722-4：用 `hanlin-apply.mjs` 把完整句、中文、解說、小訣竅、錯誤選項說明寫進正式站（config/bank v 11→12），同樣內容已寫進 `hanlin115/applied.json`（舊檔 `.bak_20261218`）；單題定稿與寫入前備份在 `題目草稿/單題修正_05050722-4*.json`。
- 題目的線索句（銀行、家各在哪個地點旁邊）老師 12/18 同意後也加了：新工具 `app/tests/local/hanlin-prompt-one.mjs <id> <舊片段> <新片段> [--write]`（只改 pub.prompt，config/bank v 12→13），applied.json 這題已是定稿完整三項。之後套用整份定稿時 `hanlin-apply.mjs` 對這題會回「已經是新的」或略過，不用再處理；重建 hanlin.js 會自動帶入。加長後的題目沒有在平板尺寸看過版面。
- 測試環境剛關掉馬上重開會失敗（連接埠還沒放掉），等 8 秒再開。

## 2026-12-18 下午：背景音樂降到四分之一（已上正式站）

- 規格卡 `rdq/RDQ-spec-bgm-volume-20261218.md`。`site/src/student/sound.js` 加 `S.vol`（預設 0.25）、`MUSIC_VOL`、`musicVolume(v)`；`renderOffline` 多第 4 個參數 vol。量測：音樂 −29.4 → −41.5 dB（−12.1），音效不變。`tests/e2e/audio.py` 的音樂門檻跟著調低。
- 只部署 hosting：977／977，`index-DWSbiGFc.js`。聲音檢查、story.py 26 項、run.py 188 項全過。老師還沒實際聽過。
- 老師實測：答對後馬上按再答一題不卡、放大圖關掉後按鈕能按 ✅。
- 接下來：第 2 段全班音樂音量設定（班級欄位，要部署 functions＋hosting，先問）→ 故事配音（先報費用）→ 闖關後續分支（另開規格卡）。

## 2026-12-18 14:30：全班音樂音量設定上正式站

- 班級文件新欄位 `music`（off｜min｜low｜full，沒有＝min）；新函式 `teacherMusic`（functions 63 → 64，全部 Successful，新函式回 401 不是 403）；老師設定頁多「背景音樂」一列與一欄；學生端 cls 監聽即時套用。新測試 `tests/e2e/musicvol.py`、`tests/backend/mini.test.mjs` 加三行。
- hosting 977／977，`index-BQuXGKzE.js`、`teacher-GuI00sgY.js`。剛部署完馬上讀回會有幾個檔 404，等十幾秒再讀就相符。
- 第二批闖關規格卡草稿 `rdq/RDQ-spec-zibo-batch2-20261218.md`（等老師確認，還沒動工）。

## 2026-12-18 傍晚：闖關第二批本機進度（未部署、未 commit）

規格卡 `rdq/RDQ-spec-zibo-batch2-20261218.md`（confirmed）。順序：動作 ✅ → 分支 ✅ → 魔王模型（等老師同意 Tripo 點數）→ 搶地對決小故事 → 配音（先報費用）。

- **8 種新動作**（`site/src/map/stageacts.js`）：button、mailbox（選擇）、gate、drum（聽力）、shelf（拖放）、stones（拼字）、pipe（填充）、radio（口說）。`shared/story.js` 的 ACTS 共 18 種，新增 `PICK_ACTS`（用選項編號的動作，quest.js 的 THINGS 改讀它）。口說題現在有場景（radio），不再用舊畫面。規格卡寫的「把缺的齒輪補上」和原本的機器太像，改成「接好水管」。
- **8 條分支**（`shared/story.js` BRANCHES 共 10 條，每個景點一條）：library、post、market、lintemple、yuanquan、waterpark、fengbo、baobao。和規格卡草稿不同的地方：地圖上沒有體育館、源泉車站、市場、親水公園這四個獨立景點，實際是八堡圳公園、源泉國小、二水超市、二八水水公園，故事跟著改（八堡圳＝水流太急排石頭；源泉國小＝校鐘不響）。
- **魔王**：SOLO 每筆多 `mon`（dragon｜bookworm｜windbird｜rockgiant｜mudcrab）；模型檔名 `mon_boss_<mon>.glb`，沒有檔案時自動用蒸汽鐵龍。畫面上的魔王名稱都改成讀 SOLO[id].zh。
- 場景：`stage.js` PLACES 加 8 個景點的配色，背景建築用 `<id>:bld_<id>`；`stageparts.js` ITEM 加 book、letter、apple、banana、drop、bell、stone、lunch、tool；日誌分支卡片按鈕移到右邊（10 條才不會太長）。
- 測試：單元 87 過；`story.py` 1366×768 26 項、1024×768 觸控 20 項全過（測試改成 10 條分支）。**還沒跑** run.py（原本模式）、mini.py、minirace.py、後端測試；口說題的 radio 場景只在單獨場景頁看過，沒有在真的口說流程走過。
- 單獨看場景的方法：把 scratchpad 的 `lab-stage.html` 複製到 `site/`，`npx vite --port 5190`，跑 `lab_stage2.py`／`lab_places.py`；看完要刪掉 `site/lab-stage.html`。截圖在 `截圖/闖關第二批_20261218/`。
- story.py 偶爾會在截圖時瀏覽器自己關掉（TargetClosedError），重跑就過。

### 12/18 晚：四隻新魔王、搶地對決、魔王加進小遊戲（本機，未部署、未 commit）
- **四隻魔王模型**：參考圖用 Flow Nano Banana 3（0 點，`美術/魔王參考圖_20261218/`），Tripo HD Model／Private／H3.5 各 60 點，共 240 點，餘額 8,395 → 8,155（帳本 `美術/魔王參考圖_20261218/tripo-ledger.json`）。原始 GLB（每個約 170 MB、約 500 萬面）在 `C:\Users\User\dev\land-3d\boss2\`（不入庫）。壓縮：`app/tools/pack-boss-new.mjs`（8 千面、貼圖 512 WebP，109–173 KB）；gltf-transform 等套件裝在 `C:\Users\User\dev\land-3d\packer\`（app 裡沒有 node_modules 給 tools 用，要在 packer 資料夾執行）。闖關場景大小：`stageacts.js` boss.load 依魔王調整（螃蟹 2.5、鳥 2.9、其他 3.3）。
- **搶地對決小故事**（規格卡第 5 點）：`shared/story.js` 新增 `DUEL`（ask／got／miss 三句），`stepOf` 搶地＝`{ line: "duel", place: 最近的景點 }`，`advance` 不算進度。場景（`stage.js` duelFlag／duelEnd）：開場同學的橘旗從天上插下來；搶到了旗子倒下、換 Zibo 綠旗＋彩紙；沒搶到旗子晃一晃。搶地規則、能量、道具都沒動。截圖 `截圖/闖關第二批_20261218/搶地對決.jpg`。**要部署後端**（stepOf 在伺服器上）。
- **魔王加進小遊戲**（規格卡 `rdq/RDQ-spec-minigame-new-bosses-20261218.md`，confirmed：1C 2A 3B、建議全採納）：`shared/mini.js` 魔王 6 隻、一般怪獸 7 隻（新的一般版 bookworm／windbird／rockgiant／mudcrab 借用魔王模型，`map/mini.js` MONSTERS 的 `file`；玩法 button／aim／block／button），名稱有 `say` 的出場時在上方字條多一句英文＋中文（`student/mini.js` `.mini-line`，1100 px 以下只留英文）。全部班都有。截圖 `截圖/闖關第二批_20261218/小遊戲13隻怪獸.jpg`。**要部署後端**（抽怪獸在 miniStart）。
- 故事配音還沒錄：要錄的英文句 142 句（主線 14、分支 100、魔王 22、對決 3、小遊戲 4），約 3,400 字元。注意 Gemini TTS 每日額度和翰林對話音檔排程（16:30）共用。
- **測試（12/18 晚，全部本機）**：單元 87／87；後端 18 組全過（story.test 改成 10 條分支＋搶地對決檢查）；story.py 1366 與 1024 觸控全過；musicvol、minirace 全過；mini.py 兩次主控台沒有錯誤（抽到小石頭人、小旋風鳥、小泥巴螃蟹）；run.py 原本模式全部通過。小遊戲台詞原本會把玩法說明擠掉，改成只在開場倒數顯示。
- 還沒驗證：學校 iPad、舊電腦、28 人同時；搶地對決只在場景試驗頁和後端測試看過，沒在真的瀏覽器搶同學的地走過一次；新魔王在小遊戲裡只用機器人打過。
- 部署前要做：比對正式站有沒有被別的工作階段改過、`functions/data/hanlin.js` 版本＝正式站 `config/bank.imports.hanlin`；先 hosting 再 functions（不加 --force）。

### 12/18 17:00 第二批闖關＋搶地對決＋小遊戲新魔王上正式站（老師同意）
- 網站：`index-CDgPgQoI.js`、`teacher-DRouELuq.js`，讀回 1,113／1,113。後端：64 個函式 Successful（沒加 --force），startQuestion／miniStart／startBoss／teacherMusic 都回 401，正式站首頁和老師頁主控台沒有錯誤。
- **翰林題庫版本**：今天 16:30 排程做了 94 支對話音檔（剩 50 支），而且把本機 `hanlin.js` 重建成 `53ab4995c621`（多了有新音檔的聽力題）。正式站還是 `95eca1115b43`，新聽力題要老師同意才上，所以這次部署先換回舊版（從 `C:\Users\User\dev\land-backup\app_batch2_wip_20261218.tgz` 取出），部署完再放回新版（新版備份 `land-backup\hanlin_53ab4995c621.js`）。部署後正式站 config/bank 還是 95eca、v 13。新增唯讀工具 `app/tests/local/bank-version.mjs` 查正式站版本。
- 新分支、搶地對決只在開闖關的 501；小遊戲新魔王全部班。
- 待老師：試玩（搶同學的地看插旗、新分支、新魔王）；看 80 句分支英文；決定故事配音用 Gemini 還是 Colab；有新音檔的聽力題要不要上。

- **故事配音（12/18 老師決定）**：等翰林排程做完（12/19 16:30 應剩 0），**12/20 用 Gemini 語音錄**；清單 `配音/故事配音清單_20261218.md`（143 列、實錄 142 句），✅ 老師 12/18 看過，清單內容通過（英文不改）。12/20 直接照清單錄：Zibo 用 Puck，小遊戲 4 句怪獸台詞用 Algenib（清單開頭的建議）；錄好先給老師試聽，再接進遊戲、部署前再問。

### 12/18 晚：翰林 704 題新解說寫進正式站（老師：「審完了」「全部通過，直接寫進題庫」）
- 審題頁和 Word／PDF 審閱稿都沒有標記，老師確認全部通過。審題結果備份 `題目草稿/reviews_20261218.json`（新唯讀工具 `app/tests/local/review-dump.mjs`）。
- `hanlin-apply.mjs` 寫入 694 題（另 10 題 12/16 已寫），連同 9 題題目修正（定稿 question 共 18 題）；寫入前備份 `題目草稿/解說重寫_704_定稿_寫入前備份_1797585932106.json`；讀回 704／704 都是新的；config/bank v 13→14（imports.hanlin 仍 95eca1115b43）。寫入時暫時換回正式站版 hanlin.js 當比對基準。
- `hanlin115/applied.json` 改成 explain 704／question 18（備份 applied.json.bak_20261218_704；05050479 以定稿為準）→ 重建本機 hanlin.js **e9d73c041f7a**（含新音檔聽力題，還沒上線）；新工具 `app/tests/local/hanlin-compare.mjs` 比對本機和正式站 704 題一致。
- `reviews` 的 kind 清空 132 筆（`app/tests/local/review-close.mjs`），老師頁審題選項會消失。
- 圖可能要換的 2 題（05070550、05070701）沒動。

### 12/18 晚：搶地對決瀏覽器實測、新聽力題盤點
- 新測試 `app/tests/e2e/duel.py`（25 號搶 26 號的地；開本機 stack 後跑）：地圖卡寫搶地對決、開場插旗、答錯「旗子還在」、搶到換綠旗「現在是我們的地」、不算分支進度、主控台沒錯，**全部通過**。截圖 `截圖/闖關第二批_20261218/搶地對決_實際流程.jpg`。
- 新聽力題（唯讀工具 `app/tests/local/hanlin-new.mjs`）：本機 e9d73c041f7a 比正式站多 **100 題**（HWG7：R1 31、U1 2、U2 31、U3 30、U4 6；聽力 94、拖放 6），都有音檔和舊式解說，**沒有小訣竅、沒經過解說重寫**。12/19 16:30 剩下 50 支音檔做完後要再數一次。上線要部署後端（hanlin.js），先問老師；建議先照 704 題的方式重寫解說（約 US$0.011／題）。
- 下一段闖關（花旗木季／跑水節／校史區）RDQ 第一輪問題 12/18 晚送出，還沒動工。

### 12/18 晚：校史區（闖關第三批）規格卡 confirmed、事實表給老師核對
- 規格卡 `rdq/RDQ-spec-school-history-20261218.md`（confirmed：1A 2C 3A 4A、建議全採納；節慶下一輪）。
- 事實表與 11 張卡片 `研究/校史區_事實表與卡片_20261218.md`：校友 4 位都在學校官方「傑出校友菁英錄」（kux-eses.github.io/alumni，名單用腳本載入，要用瀏覽器開才看得到）；1941 校名只有維基一個來源，先不放；125 週年主軸「百年樹人、卓越傳承」出自聯合報 2026-12-05。
- 等老師核對 → 12 句英文併入 12/20 故事配音 → 再做進遊戲。

### 12/18 晚：校史區做進遊戲（本機完成，未部署、未 commit；老師「核對沒問題」）
- 玩法：地圖上點**二水國小**→ 景點卡多一塊「🏫 校史區」（已翻開 n／11 頁）→「進校史區」→ 學校場景（後面是二水國小建築、中間偏後一塊**程式畫字的校名木招牌**，0 點）→ 答題就是闖關動作；答對 3 題翻開一頁，招牌轉一圈換成新校名、撒紙花 → 回地圖跳出那一頁的卡片（英文句＋中文＋介紹；紀念碑卡用藍色安全提醒框）→「繼續翻下一頁」。
- Zibo 日誌新增「校史區：二水國小」區塊：11 格（翻開的可以點開重看卡片，下一頁橘框）、「去校史區／接著翻」按鈕。11 頁都翻完後景點卡改成「看收集到的卡片」。
- 規則照規格卡：能量和訓練自己的地一樣（扣 15、答對退 9），星星照常；**不佔地、不掉道具、不開寶箱**；只有開闖關的班（storyOff 同一個開關）；小遊戲、道具、紅包、搶地、能量都沒改。進度存在 `stories/{uid}.hist`（0–33）。
- 程式：`functions/shared/story.js`（HISTORY 11 頁、HIST_STEP 3、histPages、histSign、loadStory 加 hist）；`functions/lib/bossApi.js`（startBoss 收 `{ hist: true }`，沿用同一個函式、不加新函式）；`functions/lib/game.js`（mode "hist" 結算、tale `{ hist, page }`、note "hist-over"）；`functions/lib/board.js`（題目回傳翻頁進度）；`functions/lib/errors.js`（hist-done）；網站 `student/quest.js`（字幕、場景、翻頁卡、日誌頁、景點卡區塊）、`student/game.js`（startHist、續答、景點卡）、`student/question.js`（標題「二水國小」、翻頁進度條、按鈕）、`student/tileinfo.js`、`map/stage.js`（招牌與翻牌）、`student/quest.css`。
- 測試：後端 `story.test.mjs` 新增校史區一項（5／5）；新畫面測試 `app/tests/e2e/history.py <資料夾> [尺寸] [學號]`（開本機 stack 後跑）：1366×768 與 1024×768 觸控都全部通過。截圖 `截圖/校史區_20261218/`。
- 故事配音：校史區 12 句已在 `配音/故事配音清單_20261218.md`（#144–155），12/20 一起錄；錄好前遊戲裡是字幕。
- 12/18 深夜完整測試（校史區＝第一次上線的內容）：後端 18 檔全過、原本模式 run.py 全部通過、校史區 501（HWG5）與 601（HWG7，新帳號要先選角色，測試已補）全部通過、單元 87／87。快照 `phase1_src_20261218b.tgz`（暫存資料夾），部署第一次上線前要把工作區還原成這份（第二次的修改已經放進工作區）。

### 12/18 深夜：公平與防亂猜（規格卡 `rdq/RDQ-spec-fairness-anti-guess-20261218.md` confirmed：「1b 2d 3a 3b 3c 3d 4a 建議全部採納」「照這份開始」）
- 分兩次上線：**第一次**＝校史區＋其他三班在老師頁切成闖關（不用改程式）；**第二次**＝下面的保護、補救、防亂猜規則。兩次都要老師說好才部署。
- 唯讀查正式站：目前只有 1 個帳號真的答過題（181 題、74%），學生還沒開始玩，所以數字先用規格卡的預設值。
- 第二次的內容（本機寫好，未部署、未 commit）：
  - 規則數字存在班級資料 `classes/{id}.rules`（`functions/shared/rules.js` 的 RULES／rulesOf／protectedBy），老師頁「設定 → 公平與防亂猜」可改、填 0＝關掉、學生端即時套用：保護（加入 30 天內而且 ≤15 塊；≤7 塊永遠保護；祝福照舊）、同一天被搶 3 塊自動送 1 個圳水護盾（一天一次）、太快門檻（選擇／標籤 3 秒、拖放／填空／拼字 4 秒；聽力加上音檔長度；口說不算）、冷卻 10 秒、連錯 3 題訂正、連對 3 題起星星 ×2。
  - 後端：新檔 `functions/lib/fair.js`（冷卻、訂正題 mode "fix"、連對、被搶送護盾；狀態存 `stories/{uid}.guard`）；`game.js`／`bossApi.js` 開題先擋冷卻、要訂正就先出訂正題（不扣能量、沒有星星、不算題數、報表不算）；作答紀錄多 `secs`、`fast`；老師端沿用舊函式：`teacherStory {cls, rules}` 改數字、`teacherItems {cls, give:{seats,item}}` 送護盾／祝福；`report.js` 加平均秒數、太快答錯、標紅（答 ≥20 題且 <50%，或太快答錯 ≥5 次）。
  - 網站：地圖卡寫「剛加入、領地還不多，受到保護」、答太快的「我懂了」要等冷卻、「先想一想」提示、訂正題標題「答對這一題才能繼續」、連對星星 ×2、送道具的通知、說明頁新規則；老師頁數字表單、送道具、報表紅色列＋兩欄＋CSV 多三欄。
  - 舊後端測試用老師可調的數字還原成舊規則（`tests/backend/helpers.mjs` 的 OLD_RULES）；新測試 `tests/backend/fair.test.mjs`（5 項：保護邊界 29／31 天、15／16 塊、冷卻、訂正、連對、自動送護盾一天一次、老師送道具）；畫面測試 `tests/e2e/fair.py`。
  - 測試結果（12/18 深夜）：單元 89／89；後端 19 檔全過（含 fair 5／5）；畫面 `fair.py` 1366×768 全部通過（25 項，含老師頁）、1024×768 觸控全部通過（18 項）；截圖 `截圖/公平防亂猜_20261218/`（23 張）。
  - 測試抓到並修好：①搶地時讀對方背包會和對方同時放護盾互卡（Transaction is invalid）→「今天被搶幾塊」改記在對方玩家資料、背包只合併寫入不讀；②老師頁送道具按鈕讀到舊座號 → 按下時才讀輸入框；③進地圖沒回傳「要先訂正」。
  - 舊畫面測試配合 30 天保護：run.py、duel.py 的對手、本機種子資料的假同學改成加入 31 天前。
  - 部署前程式審查（4 個角度＋反向驗證，只讀），確認並修好：①欠訂正時題目被刪或停用，挑戰同學的地會出錯（交易先寫後讀）→ openFix 不寫、讀完才寫；②訂正題可以用獼猴換題卡跳過 → 訂正題不能用道具（後端 cant-help、前端不顯示道具）；③停用的題目、老師把「連錯要訂正」或冷卻設成 0 時，已經欠的訂正／冷卻立即取消；④訂正題不算進題目答對率（qstats）；⑤老師送道具超過 9 個改成換柚子幣、自動送的護盾讀取時最多算 9 個；⑥訂正題從魔王、校史區開時畫面不顯示魔王戰；⑦訂正題不扣紅頭巾次數；⑧超過一天的送道具通知不再跳；⑨說明頁設 0 的規則不寫；⑩音檔長度最多算 30 秒；⑪duel.py 括號被我改壞（已修）。沒改：老師一次勾好幾班存數字＝同一組數字存到每一班（設計如此）。
  - 修完後端測試：fair 6／6（新增「訂正題不能用道具、關掉規則立即取消、冷卻設 0 放行」一項）、items 25、game 14、boss 2、story 5；單元 89／89。
- 踩坑：完整測試還在跑的時候就開始改程式，跑到一半的 run.py 讀到改到一半的檔案而失敗。之後**測試沒跑完前不改工作區**，第二階段先在暫存副本寫。

### 12/18 深夜：校史區＋公平與防亂猜上正式站（老師：「完整測試結果出來後，直接部署 / 部署完成，就收工 / 收工完成，就幫我將電腦關機」）
- 原本規格卡寫兩次上線；老師說測完直接部署，所以**合成一次**（校史區＋保護／補救／防亂猜）。
- 修完審查問題後的完整測試全部通過：後端 19 檔（fair 6／6）；畫面 story 1366／1024t、musicvol、minirace、duel、history 501 1366／1024t、history 601、fair 1366／1024t、mini、run.py 全部通過；單元 89／89。
  - 三支舊測試配合新規則改過（程式沒錯）：musicvol 老師表格最後一欄變成「公平規則」→ 讀倒數第二欄；run.py 機器人答很快又答錯會冷卻 10 秒（「我懂了（10）」也算）；run.py 連對 3 題第 3 題星星加倍 → 背包 4 顆。
- 部署（12/18 約 23:55）：部署前查正式站還是 17:00 版（index-CDgPgQoI.js、teacher-DRouELuq.js）、題庫 hanlin 95eca1115b43 v14。
  - 網站：**index-CTyBcM-l.js、teacher-B88yrC5i.js**，讀回 1113／1113 相符，學生頁與老師頁主控台沒有錯誤。
  - 後端：64 個函式（沒有 --force），部署時暫時換回 95eca 的 hanlin.js、部署完換回本機 e9d73；沒登入呼叫回 401（useItem 先檢查道具名稱回 400，原本就這樣）。
  - Firestore 規則沒動。
- 502、601、602 用 `node tests/local/class-modes.mjs --quest 502,601,602` 切成闖關（只改 storyOff，和老師頁開關同一個欄位）；讀回四班都是闖關、rules 都是預設（null）。
- 程式仍在 `C:\Users\User\dev\land-practice` 分支 feature/hanlin-bank，**未 commit**（照慣例等課堂驗收、老師說好再 commit／合併）。
- 下一步：老師實測（訂正題、冷卻、連對加倍、校史區、老師頁「公平與防亂猜」與送道具、練習報表「可能在猜」）；12/20 Gemini 錄故事配音 154 句；12/19 16:30 翰林音檔排程（電腦要開著）後重數新聽力題（上線要先問老師）；花旗木季／跑水節。

### 12/19 上午：老師實測
- 老師在正式站試玩，**訂正題與太快答錯的 10 秒冷卻、連對 3 題星星加倍、校史區**三項都完成，沒有回報問題。
- 還沒驗：老師頁「公平與防亂猜」數字設定與送道具、練習報表「可能在猜」、學校 iPad、真實課堂多人搶地。

### 12/19 下午：強制小考＋過關分數、二水節慶（✅ 15:00 上正式站；程式未 commit，等課堂驗收）
- 規格卡兩張都 confirmed（老師：「1b 2b 3a 4d；建議全部採納」「照這份開始」）：`rdq/RDQ-spec-quiz-pass-score-20261219.md`、`rdq/RDQ-spec-festivals-20261219.md`。
- **強制小考**（後端 `functions/lib/testApi.js`、`papers.js`、`game.js` 的 warmStart；學生 `site/src/student/game.js`、`test/test.js`、新檔 `test/cheer.js`；老師 `teacher/bank/papers.js`、`main.js`）：
  - 派考第 4 步「過關分數」：每個座號 60–90（預設 70），沒設完不能送；考卷資料多 `forced`、`pass`、`assignedAt`；班級 `quizHold`＝暫停強制。
  - 學生登入先在自己的地答 3 題暖身（同冊同單元、不在考卷裡、不扣能量、不算公平規則）→ 小考；沒過關看錯題頁（只有解說和小訣竅、不給答案），滑到底出現 Zibo 加油動畫＋「再次作答（只考錯的 N 題）」；分數＝每題取最高；最多重考 2 次；過關或重考滿才發獎勵；關網頁再登入接著考；舊的強制小考沒考完不能考新的；學生頁標「小考一 12/19」。
  - 老師班級頁：線上小考放第一個，每份一個按鈕（通過／重考中／還沒考人數），點了直接看成績＋可改開放狀態；報表多「過關分數、進度、第幾次」欄；「暫停強制小考」按鈕。
- **二水節慶**（新檔 `functions/shared/fest.js`、`site/src/map/festival.js`、`site/src/student/fest.js`、`site/src/teacher/festPreview.js`；改 `storyApi.js`、`game.js` settle、`items.js` loadBag、`teacher.js`、`terrain.js`、`props.js`、`stage.js`、`map/index.js`、`settings.js`、`quest.js`）：
  - 老師「設定 → 二水節慶」逐班開始／結束花旗木季、跑水節（可同時開），表格多「節慶」欄看進度；「節慶預覽」在老師電腦開一張空地圖，切換兩個節慶和收滿的樣子，不寫資料庫。
  - 花旗木季：地圖上的圓樹全部換成粉紅花旗木（同位置、0 點）、鐵道兩旁一排花旗木、花瓣飄落；收滿＝鐵道旁粉紅花海。跑水節：八堡圳水流變快變亮、白浪往下游、南北向那段圳道有水閘（紅布條、閘門升起）、闖關場景的 Zibo 綁紅頭巾；收滿＝圳上漂著水燈（有光暈）。
  - 答對一題全班 +1（地圖、魔王、闖關、校史區；訂正題、小考、暖身不算），記在各自的 players 文件 `fest.<id>`，學生端加總；目標＝開始時全班人數 × 20（501 是 560）。
  - 上方進度條（全班／我）、Zibo 開場一句（英文＋中文，同一輪只說一次，iPad 尺寸放下方）；收滿時學生端呼叫 `storyPick { claim }`，第一個人把班級標成收滿，每人拿一次「花旗木花瓣／跑水紅頭巾」（滿 9 個換金幣）＋徽章（程式畫的 SVG，收在 Zibo 日誌）。
  - Zibo 四句台詞在 `functions/shared/fest.js`（老師審過可以加進 12/20 Gemini 錄音，沒審先用字幕）。
- 測試：後端 `forced.test.mjs`、`fest.test.mjs` 都過；畫面 `tests/e2e/forced.py`、`tests/e2e/fest.py` 電腦 1366×768 與 iPad 1024×768 觸控都全部通過。
- 畫面測試抓到並修好：老師設定列按鈕太多擠壞說明（按鈕改兩排）、兩個節慶開場句只顯示一句（合在同一個框）、對話框關閉鈕點不到（HUD 不接滑鼠）、iPad 尺寸開場框蓋到資料卡（移到下方）、水燈太小（加大＋光暈）、水閘在東西向圳道看起來只剩一根柱子（改放南北向那段）。
- **部署前程式審查（12/19 傍晚，5 個方向＋反向驗證，確認 21 個問題全部修好）**：
  - 自組小考（mine_）當強制小考時暖身找不到題目、全班卡住 → 暖身改用考卷題目裡最多的冊／課；還是找不到就跳過暖身直接考。
  - 還要重考時答案外洩 → 錯題本先不放「還沒考完的強制小考」的題目；「看最高分的詳解」也不給答案（不只最後一份）。
  - 老師補口說分數（teacherTestGrade）在重考卷上會把分數算成只有重考那幾題 → 和 carry 合併重算，是最新一份就重算過關、補發獎勵。
  - 「去看看」toast、道具快捷鍵 I、魔王／小遊戲按鈕會關掉強制小考的鎖定對話框 → `closeModal(true)` 才能關鎖定的那一個。
  - 考到一半的小考優先接著考；小考一／二改用伺服器 `seq`（全部派過的、關掉的也算），關掉前面的不會改名；暖身蓋掉的龍眼蜜退回；成績頁答對率改用 carry。
  - 節慶：收滿後老師才關掉，伺服器改成照樣收滿、能領（原本會讓全班一直重問）；清除地圖前把沒收滿的進度存進班級 `fest.<id>.carry`；開場句等學生在地圖畫面才說；登出停計時、地圖回平常。
  - 地圖：節慶樹與花海照 heightAt 種；clearView 也收節慶樹（小遊戲、魔王）；低畫質閘門直接開、花瓣收；閘門升到頂重畫影子；紅頭巾掛在 Zibo 身上一起晃（模型重用，先拿掉舊的）。
  - 老師頁：設定列「[object HTMLSpanElement]」修好；節慶預覽不能重複開、關掉清掉 window.FEST_PREVIEW。
  - 新測試：`fest.test.mjs` 第 2 個、`forced.test.mjs` 第 2 個、`minequiz.test.mjs` 第 3 個（自組強制小考暖身＋補分過關）。
- **部署（12/19 約 15:00，老師：「測試全部通過就直接部署，部署完收工」）**：
  - 完整回歸 fulltest2.sh 全過：後端 22 檔、闖關／音樂／小遊戲賽跑／對決／校史區（501 電腦＋iPad、601）／公平（電腦＋iPad）／節慶（電腦＋iPad）／強制小考（電腦）／小遊戲／原本模式整輪、單元 89 項。
  - 部署前檢查：正式站還是 index-CTyBcM-l.js／teacher-B88yrC5i.js；正式站翰林 95eca1115b43 v14（後端部署時換回 oldhanlin，部署完還原本機 e9d73c041f7a）。
  - 網站 → **index-BaGGp6Sv.js／teacher-D5TJwPXG.js**，讀回 1114／1114；後端 64 函式全部 Successful update，沒有刪除；15 個 callable 未登入都回 401。
  - 下次部署前比對的正式站資產名稱改成上面這兩個（S/deploy_fair.sh 裡的檢查要跟著改）。
- **16:30 錄音排程改了（老師 12/19：「先製作HWG7 期末考整卷音檔，再製作此網站音檔」）**：`C:\Users\User\dev\hanlin115\daily_audio.py`（舊版 `.bak_20261219`）先在 English exam 的 `HWG7_115_期末聽力_20261219\_紀錄\audio` 跑 `audio_build.py tts clips_full.json` → `assemble ... HWG7_115期末聽力_整卷_0.8倍速`（主檔在 `音檔_0.8倍速\`，還差 43 段），做好以後每天跳過，再做網站對話音檔（同一份 Gemini 每日 100 次額度）。「115 期中末考聽力卷」工作階段已取消它自己的自動錄音，主檔做好後由它檢查長度、停頓、爆音再交付；看 `redo_audio\daily_20261219.log` 的「HWG7 期末聽力整卷：完成／還沒完成」。
  - 注意：排程最後仍會執行 build_hanlin.mjs 重建本機 hanlin.js；下次部署後端前照舊用 bank-version.mjs 比對。
- **下一步**：老師課堂驗收強制小考（先用「暫停強制小考」控制時機）與節慶；Zibo 節慶 4 句台詞老師審過可加進 12/20 Gemini 故事錄音；驗收後再 commit 程式（feature/hanlin-bank，光碟題庫檔不入庫）。

### 12/19 16:30 排程結果
- HWG7 期末聽力整卷錄完（53 段，`音檔_0.8倍速\HWG7_115期末聽力_整卷_0.8倍速.mp3` 7:51），等「115 期中末考聽力卷」工作階段聽檢後交付。
- 網站對話音檔 **416／416 全部做完**（今天 50 支，帳本累計約 US$0.38）；media.py 重建本機 hanlin.js → **4225f3a6e30f**（1,159 題、問題 0）。正式站仍是 95eca1115b43。
- 今天標⚠ 5 支（hwg7 t323 男女聲音高差小、t339–t342 聽音排序辨識只聽到一遍）→ **老師 12/19 聽 MP3：1–5 都可以**；`redo_audio/要人聽.json` 已加 resolved。試聽檔在 `截圖/試聽_20261219/`（不入庫）。
- （更正：實際要上線的是 **156 題**＝HWG7 聽力 144＋聽音排序 12，不是 360；其餘當初暫緩的題目早已隨音檔陸續進題庫。）已在 12/19 傍晚和雜音修正一起部署，見下一段。

### 12/19 傍晚 音檔背景雜音修正＋156 題上線
- **起因**：老師試聽 5 支說「都有背景雜音」。原因是 ffmpeg 插空白用的 `anullsrc` 預設 **u8（8-bit）**，和 Gemini 配音 concat 後整支被降成 8-bit，停頓處約 −46 dB 低頻嗡聲（原始錄音約 −69 dB）。受影響：翰林 451 支中約 428 支、小考 A 126 支中 119 支；期末聽力整卷、雲端自動語音沒事。
- **規格卡**：`rdq/RDQ-spec-audio-noise-fix-20261219.md`（老師 1A 2A 3A、建議全部採納；「修後可以，整批換上去」）。
- **修法**：7 支錄音程式（`hanlin115/spell_tts.py`＋G 槽備份、5 支小考 `gemini_tts.py`；舊版都存 `.bak_20261219_8bit`）空白加 `,aformat=sample_fmts=s16`，串好先出 16-bit WAV 跑 `bit_guard()`（被降成 8-bit 就停）再轉 MP3。
- **重做 577 支**（翰林 451＋小考 126），全部用保留的原始錄音離線重串，**0 次 Gemini、0 元**。證明：用舊寫法從同一批原始錄音重串，和舊檔 577／577 逐位元相同 → 唯一差別就是格式修正。舊檔 1,154 個備份在 `C:\Users\User\dev\backup_audio_8bit_20261219\{source,live}`。
- 修前修後 3 組（t323、t339、HWG5-U3 聽力五-1）放 `截圖/試聽_20261219/修前修後/`（不入庫），老師聽過說可以。
- 換檔後 media.py＋build_hanlin.mjs 重建：1,159 題、問題 0、媒體 874 個（mp3 451）；hanlin.js 版本**仍是 4225f3a6e30f**（版本雜湊不含音檔）。
- 完整回歸 fulltest2.sh（換檔後 fulltest5）全部通過：後端 21 檔、闖關 13 項、小遊戲、原本模式、單元 89 項。（換檔前那輪 items.test 與 history 601 各一次失敗，是同時重做音檔負荷太重，單獨重跑都過。）
- **部署（12/19 傍晚）**：部署前檢查正式站仍 index-BaGGp6Sv.js／teacher-D5TJwPXG.js、翰林 95eca1115b43。網站資產名稱不變，**讀回 1187／1187**（qmedia 新音檔一起換掉）；後端 64 函式全部成功（沒有 --force、沒有刪除），8 個 callable 未登入回 401。
  - 正式站翰林版本暫時還是 95eca1115b43 v14：要等老師打開題庫頁或學生抽題才會匯入新的 4225f3a6e30f（**只新增 156 題**，老師改過的題目、重寫的解說不覆蓋）。
- **預防（所有專案）**：`tools/動畫共用踩坑規則.md` 第 33 類；共用工具 `tools/共用音訊工具/audio_safe.py`（`concat_safe()`、`bit_guard()`、`check`）＋README；teacher-toolkit `CLAUDE.md`、`agent.md` 各一條；18 個 Claude skill＋9 個 Codex skill 開頭加同一段規則；Claude 記憶 audio-concat-16bit-rule。
- **下一步**：老師打開題庫頁確認版本變 4225f3a6e30f、HWG7 聽力新題可抽；課堂驗收強制小考與節慶；全站掃描（其他工具有沒有同樣寫法）結果回報老師，只報不改。

### 12/19 晚 全站 8-bit 掃描結果（只報不改，等老師決定）
- 範圍：teacher-toolkit 全部工具＋C:\Users\User\dev；程式逐一打開 anullsrc，音檔量測 16,886 個＋拆開 hwg5-clock-tower 9 個 bank .pak 的 269 支；反向驗證全部成立（有重做實驗：不加 s16 停頓 −44.8 dB、加了 −62.8 dB）。
- **受影響（已上線）**：
  1. Ken's Jump Island SF3 聽力 40 支＋慢速 40 支（`2026 REA Games/godot-jump-island/tools/make_sf3_listen_audio.py`；11/11 老師在 iPad 聽到「微微雜音」就是這個）→ hwg5-clock-tower `ershui-3d-quest-jump` bank。
  2. English exam 小考 8 份（`teachingmaterial-backup-20261017/output/` 的 HWG5 Starter-U1、U02、Review1、U03單字文法，HWG7 U01、U02、Review1、U03單字文法，各自 `_紀錄/audio/assemble.py`）→ 全部在 Wayground；其中 6 份也逐位元相同地在 hwg5-clock-tower 闖關 bank（hwg5u01、hwg5u02、hwg5r1、hwg7u01、hwg7u02、hwg7r1）。
  - 原始錄音（work_08、raw_1x）都乾淨 → 可以和領地爭奪戰一樣 0 元離線重串。
- 低影響：`G5_listening_computer_class/檢視用`（速度比較樣本）、HWG5 Review1 `試聽_OpenAI` 2 支（試聽用）。
- 沒事：ershui-3d-quest／-hwg7 原本闖關、感恩節、Lesson Hub、GPT Sites、影片配音、期末聽力整卷、各 skill 只有規則段沒有舊範本。
- 沒掃到：G 槽 json 設定檔、Godot .pck 內部（來源量過乾淨）、每檔只解前 120 秒。

### 12/19 夜 全站 8-bit 修正完成（老師：「好，照這個作法修，先給我試聽」→「可以，整批換上去」）
- 186 支從原始錄音離線重串（0 元，無 TTS）：舊程式重串與線上逐位元相同 186/186；新版全過 bit_guard、長度差 0；雜音頻段幀數各組降約 70%。舊檔備份 `C:\Users\User\dev\backup_audio_8bit_20261219\ext\<組>\`。
- G 槽來源已換：`godot-jump-island/data/sf3/listen_audio/`（40）、8 份小考 `音檔_0.8倍速_每題/`（146）；9 支產音程式（含 G5_listening_computer_class）都加了 s16＋bit_guard（備份 `.bak_20261219_8bit`）。
- **hwg5-clock-tower**：7 個題庫包只換 mp3（非 mp3 0 改變），從 C 槽暫存副本 `C:\Users\User\dev\stage_clocktower_20261219\` 部署（因為 G 槽 jump3d 有未上線的 Ken v2），讀回 423/423；舊 pak 備份在 `backup_audio_8bit_20261219\clocktower_paks\`。**之後若從 G 槽部署時鐘塔站，會一併推上 jump3d Ken v2**。
- **Wayground 8 份小考**：全部換檔並受限制發布；8 份已發布版本逐支下載比對，154 個音檔位置全是新檔（HWG7 U01／U02、HWG5 Starter-U1／U02 各 24，兩份 Review1 各 19，HWG5 U03 9、HWG7 U03 11）。
  - 踩坑：L5 對話題組（6 份各 4 題）與 HWG5 U03 Q8–Q9 的音檔除了附件欄，還嵌在題目文字的 `<audio src>` 裡；只換附件欄會漏掉 → 一律用整題文字搜尋取代，發布後用「每個 audioQuestions 網址都必須在附件欄」檢查。
  - API：上傳 POST media.quizizz.com `/_mdserver/upload/v1/uploadFile`（不帶 cookie，FormData 順序 destination→folder→mimeType→file，否則網址少 `_audio/`）；存題 PATCH `/v3/quiz/<id>/version/<draftVersion>/questions` `{updates:[整題]}`；開編輯頁幾秒後才有草稿；發布按右上「發布」。

### 12/19 深夜 小遊戲加三種新玩法（本機完成，⚠ 未上預覽、未部署、未 commit；等老師看截圖和錄影）
- 規格卡 `rdq/RDQ-spec-minigame-three-modes-20261219.md`（confirmed：老師「1a 1b 1c 2c 3c」、建議①–⑤全採、「這份可以照著開始做」）。動工前備份 `C:\Users\User\dev\land-backup\mini_before_3modes_20261219.tgz`。
- **6 種玩法**：原本 button／block／aim，加 **mash 連打爆發**（按 8 下衝滿一次；最近 1 秒按 6 下以上＝會心一擊；按住和鍵盤自動重複不算）、**dodge 左右閃躲**（東西丟向主角站的那一邊，← → 或 ◀ ▶ 換邊，閃過自動反擊；飛到 66% 以後才閃＝會心一擊）、**mole 打地鼠**（縮小的怪獸從 4 個草叢輪流冒出來，滑鼠點或按 1–4；停留中段跳最高＝會心一擊；小雞點到不扣愛心、0.6 秒不能再點；小雞和草叢都是程式做的，0 點）。
- 玩法不綁怪獸：`student/mini.js` 的 `pickModes()` 每場從 6 種抽（一般 1 種、魔王 4 種不重複），第一段不和上一場一樣（記在 localStorage `land-mini-last-<uid>`）。魔王四段、`MINI_BOSS_LIMIT_MS` 35 → 45 秒（`functions/shared/mini.js`，**上正式站要部署後端**；網站端取 max(後端給的, 45 秒)，所以預覽網址不用先改後端）。
- 新玩法開場有示範（力量條自己衝滿、主角自己閃開、怪獸冒出來＋「點牠！」圈）；每種第一次出現多 2 秒「怎麼玩」卡片（`land-mini-seen-<uid>`；打到一半才遇到時卡片放上方、不暫停）。
- 測試用：網址加 `?mm=mash` 或 `?mm=mash,dodge,mole,aim`（好幾段）指定玩法；`tests/e2e/mini.py --mm …`，機器人會玩 6 種。
- 改的檔：`site/src/map/mini.js`、`site/src/student/mini.js`、`mini.css`、`student/game.js`（多傳 uid）、`functions/shared/mini.js`、`tests/e2e/mini.py`、`tests/backend/mini.test.mjs`（只改標題）。
- 個別測試（1366×768，各 4 場）：mash、dodge、mole 各一輪、四段連續兩輪、1024×768 兩輪，全部通過、主控台沒有錯誤。截圖與 2 段錄影在 `截圖/小遊戲三種新玩法_20261219/`（不入庫），12/19 23:15 已傳給老師。
- **還沒做／已知問題**：
  1. 閃躲的落點圈在截圖裡看不到（可能被主角身體擋住）→ 明天改成畫在主角頭上或換成 HUD 箭頭提示。
  2. 真的魔王（升到最高級才出現）沒實際打過，只用一般怪獸＋`?mm=` 四段模擬；觸控（iPad 手指點 ◀ ▶、連點）只測了 1024×768 的滑鼠和鍵盤，沒用觸控模式跑。
  3. 驗收條件「連續 10 場不重複」沒有專門測（只有 fulltest 的隨機 4 場）。
  4. 老師看過截圖和錄影 → 修 → 上預覽網址（`firebase hosting:channel:deploy`，和正式站共用資料庫，用測試帳號）→ 老師電腦＋iPad 試玩 → 問過才上正式站（網站＋後端，不加 --force；部署前照舊比對正式站 index-BaGGp6Sv.js／teacher-D5TJwPXG.js 與翰林版本）。
- 另外待做：老師 12/19 要的「進度總覽網頁」還沒做；156 題解說重寫、2 張圖（05070550、05070701）、3 組圖字配對版面三項建議還沒動工（老師貼過這三項但沒有明說要做，開工先問）。
- **完整回歸（12/19 23 時，fulltest2.sh）**：後端 22 檔全過（mini 5／5）；闖關 1366／1024t、音樂、minirace、對決、校史區 501（1366／1024t）、公平（1366／1024t）、節慶（1366／1024t）、強制小考、小遊戲隨機玩法整輪、原本模式 run.py 全部通過；單元 89／89。校史區 601 在整輪裡有 1 項沒過（「答對 1 題：進度 1／3」），單獨重跑全部通過（和 12/19 傍晚同一種負荷造成的偶發，沒有改程式）。
- 12/19 深夜收工：只 commit 文件；程式仍在 C 槽 feature/hanlin-bank 未 commit。

### 12/20 上午 小遊戲新玩法修正與補測（本機，⚠ 仍未上預覽、未部署、未 commit）
- **閃躲落點圈看不到＝程式錯**：`map/mini.js` 建立 `mark` 那一行，中文註解寫在行中間，後面的 `mark.visible=false; scene.add(mark)` 全變成註解，圈從沒加進場景 → 註解移到行尾。圈立在主角位置、保留深度測試（畫在主角身後，不擋臉；試過關掉深度測試會蓋住臉）。紅＝會被丟到、綠＝已閃開。**踩坑：一行多句的寫法，註解只能放行尾。**
- `tests/e2e/mini.py` 新增 `--touch`（網址 `?touch=1`＋觸控螢幕；機器人用手指點 Attack!、◀ ▶、草叢）與 `--boss`（把自己一塊 1 級地改成 4 級 → 答對升到 5 級 → 後端派魔王；檢查 boss=true、limitMs=45000、四段四種不同玩法、打贏有記錄）。
- 結果（全部主控台沒有錯誤）：閃躲 1366 ✔；觸控 1024×768（mash,dodge,mole／dodge,mole,mash）✔；真的魔王 電腦 ✔（書蟲大王、石頭巨人）、觸控 ✔；隨機玩法整輪 13 項 ✔；`pickModes` 模擬 2 萬場，0 次連續同玩法、6 種次數平均。
- 注意：`?mm=` 在一般怪獸上指定 4 段時，每段只有 1–2 格血，會心一擊可能直接跳過最後一段（只是測試指定造成；真的魔王 10 格血沒有這個問題）。
- 新截圖與魔王錄影在 `截圖/小遊戲三種新玩法_20261220/`（不入庫），已傳老師。**下一步**：老師看過 → 問過才上預覽網址 → 電腦＋iPad 實機試玩 → 問過才上正式站（網站＋後端 45 秒）。上線前要再跑一次完整回歸（今天只跑了小遊戲相關）。

### 12/20 上午 小遊戲新玩法上預覽網址（老師：「放上預覽網址」）
- 預覽頻道 `mini6`：https://ershuienglishland--mini6-u2cthz33.web.app（到 2027-01-03）；資產 index-CPQEBdAU.js／teacher-CUDMbuGa.js；只有 hosting，正式站沒動（仍 index-BaGGp6Sv.js）。預覽網址和正式站共用資料庫，用測試帳號試。
- 進度總覽網頁：`進度總覽/index.html`（可入庫，沒有學生資料），也建立成 Claude artifact（slug d27e8384-f54c-4d83-85c1-de4e6e0fcee0，https://claude.ai/artifact/SzaWga8EoK7SrQife6bhRH，只有老師看得到）。

### 12/20 中午 故事配音、解說重寫、2 張圖、3 組配對版面、節慶台詞（老師：「接著錄故事配音 154 句／156 題解說重寫／2 張圖要換／圖字配對 3 組的版面／Zibo 節慶 4 句台詞」）
- **正式站題庫已是 4225f3a6e30f v17（共 1,445 題）**：老師 12/20 打開題庫頁，156 題 HWG7 聽力已匯入（bank-version.mjs 讀回）。
- **解說重寫：實際是 360 題不是 156 題**（12/16 之後陸續進題庫、解說只有「錄音：…」的聽力 335＋排序 25；1,159 − 799 = 360）。`explain-batch.mjs` 全部寫完，0 失敗，約 **US$3.85**。
  - 結果每題一檔 `題目草稿/解說重寫_360/`；定稿 `題目草稿/解說重寫_360_定稿.json`（explain 360、question 0）；產生程式 scratchpad `final360.py`（照 704 題的 final.py）；正式站題目倒出 scratchpad `live_q_20261220.json`、`h156.json`（檔名沿用，內容 360 題）。
  - 審閱稿 `題目草稿/解說重寫樣本/翰林新進題目解說重寫_HWG5_審閱稿_v1`（133 題、30 頁）、`…_HWG7_審閱稿_v1`（227 題、52 頁），docx＋pdf。開頭標 1 題「圖可能要換」：05050359（圖是聖誕樹、錄音講拐杖糖和冰淇淋，答案 X 沒錯）。
  - **還沒寫進題庫**。老師審完 → `node tests/local/hanlin-apply.mjs 題目草稿/解說重寫_360_定稿.json <ids> --write` → 同樣內容寫進 `hanlin115/applied.json`（重建 hanlin.js 才不會回到舊解說）。寫入前照舊用正式站版 hanlin.js 當比對基準。
- **故事配音**（`配音/story_tts.py`，Gemini gemini-3.8-flash-tts；Zibo＝Puck、#140–143 怪獸＝Algenib；1× 不變速、裁頭尾、-16 LUFS、16-bit bit_guard 後轉 MP3 64k）：158 句＝清單 154 句（#136 和 #114 同一句）＋節慶 4 句（f1–f4，`配音/節慶台詞.json`）。
  - 音檔 `配音/音檔/`（已加進 .gitignore；raw_1x 原始錄音保留、mp3/、work/、clips.json、帳本.json、試聽_全部.mp3）。
  - **Gemini TTS 每日 100 次（過去 24 小時滾動）**：昨天 16:30 排程用完，今天上午只錄到 6 句（f1–f4、s001、s002，faster-whisper 逐字核對全對）。背景迴圈 scratchpad `story_loop.sh` 每 30 分鐘接著錄，做完 158 句或到 12/21 20:00 停（應用程式重啟會停 → 再跑 `python story_tts.py` 同一行接續）。每句約 US$0.001。
  - 試聽 `截圖/試聽_20261220/Zibo_節慶4句＋主線2句_試聽.mp3`（不入庫）。錄好全部 → 給老師試聽 → 接進遊戲（目前遊戲裡是字幕）→ 部署前再問。
- **2 張圖重畫**（Google Flow「編輯圖像」快速流程＝Nano Banana 3，0 點；原圖直接改，畫風不變）：
  - 05070550（HWG7 U3，Fay）：男生 → 綁馬尾的女生，書桌書架不變。
  - 05070701（HWG7 U4，go to bed）：女孩躺在床上打哈欠、窗外月亮星星、時鐘 11:30 清楚；兩個男生不變。
  - 換進 `site/public/qmedia/hanlin-hwg7/05070550-rid14.jpg`、`05070701-rid16.jpg` 和 `hanlin115/out/qmedia/…`（同檔名，800×600）；重建用原檔 `hanlin115/redraw/final/HWG7_053-rId14.png`、`HWG7_054-rId16.png` 也換掉。舊圖備份 `C:\Users\User\dev\backup_redraw_20261220\`。Flow 原始大圖 scratchpad `redraw2/new_*.jpg`。
  - **要部署網站才會上線**（qmedia 預設快取 1 小時）。05070701 的解說「女孩正要躺下蓋被子」可改成「女孩躺在床上打哈欠、窗外有月亮」——等老師看圖同意再寫進題庫。
- **3 組圖字配對版面**（`site/src/student/test/test.css`）：目前題庫其實沒有 3 組題（05070245-b 早改成填空格、另外三題都是 4 組），老師自己出 3 組題才會遇到。重現：卡片字長（>14 字，例如 Juliet and Ashely）時 `[data-long]` 規則把 3 欄蓋成 2 欄、圖固定 190 px → 1366 超出 258 px、iPad 363 px。修法：`.pairs[data-long][data-n="3"] { --cols: 3 }`、3 組圖高 `min(170px, 17vh)`、長字卡圖高 `min(190px, 21vh)`。本機模擬器把 hl-05070623-a 改成 3 組長字卡測：1366 不超出、iPad 只剩短文自己捲 15 px（和其他閱讀題一樣）；hl-05050725 改 3 組短字卡 1366／1920 都正常。4 組的規則沒動。
- **Zibo 節慶 4 句台詞**（`functions/shared/fest.js`）：①The pink trees are blooming! Answer right to collect petals. ②We did it! Look at the sea of pink flowers! ③The canal water is running! Answer right to fill the buckets. ④We did it! The water lanterns are glowing! —— 已先錄好（f1–f4），等老師看文字＋聽音檔；要改字只要重錄那一句。
- 這次程式改動（未 commit、未部署）：test.css；qmedia 2 張圖。上正式站要跑完整回歸 fulltest2.sh，問過老師。

### 12/20 下午 360 題解說上正式站、小遊戲高低差修正上預覽
- **360 題新解說已寫進正式站**（老師同意）：`node tests/local/hanlin-apply.mjs 題目草稿/解說重寫_360_定稿.json <ids> --write`，讀回 360／360「已經是新的」，config/bank v18（hanlin 4225f3a6e30f）。寫入前備份在 `題目草稿/解說重寫_360_定稿_寫入前備份_*.json`；同內容併進 `C:\Users\User\dev\hanlin115\applied.json`（explain 704→1,064，舊檔 `applied.json.bak_20261220_360`），之後重建 hanlin.js 不會蓋回舊解說。
- **小遊戲高低差**（規格 `rdq/RDQ-spec-minigame-height-flatten-20261220.md`，confirmed：1A 2A 3A＋建議全採納）：原因是主角、怪獸站位超出自己那塊地，旁邊較高的地把身體埋住；`clearView` 原本只收樹房子。
  - 做法：`terrain.js` 記每塊地的頂點範圍，新增 `flatten(hit, y0)`（範圍內比 y0 高的地整塊往下移、同高的地帶 32% 泥土色；水、橋、鐵路、地標不動；側牆往下多留到 LAND_Y−0.6 免得露洞；壓平中 heightAt 讀 FLAT）；`index.js` 的 `clearView` 加第 6 個參數 `{x,z,y,rad}`，壓平範圍內樹房子、節慶樹全收，overlay 重放（`overlay.refresh()`）；`mini.js` rad 2.4（魔王 ×1.35）、`boss.js`（獼猴魔王）rad 2.6。
  - ⚠️ 踩坑：在一行很長的程式中間加 `//` 註解，會把同一行後面的程式（放怪獸、`holder.visible`）一起註解掉 → 長行裡只能用 `/* */`。
  - 測試：新 `tests/e2e/mini_height.py <截圖> [--size] [--touch] [--mv a|b] [--n 10]`：找高低差最大的 10 塊地，每塊開小遊戲（前 3 塊再開魔王），從鏡頭看主角、怪獸腳到頭 6 點有沒有被地擋住＋腳底 5 點有沒有陷進地裡，再暫時恢復地形看「修正前」，結束後比對地形與樹房子恢復。測試用掛鉤：`terrain.reliefList()`、`mini.blocked()`、`mini.unflat()`。
  - 結果：1366（b 鏡頭）、1024 觸控、1366 a 鏡頭 5 塊 → **修正前每塊都抓到「怪獸陷進地裡」（最深 0.99）、修正後 0 個問題、全部恢復原樣、主控台 0 錯誤**。獼猴魔王 1366／1024：全身看得到、收起後地形恢復。闖關、校史區是另外的舞台（自己的平地），沒有這個問題。`mini.py --boss --video` 全過（魔王四段 button/mole/dodge/block）。截圖、比較圖、魔王戰錄影在 `截圖/高低差_20261220/`。
- **預覽網址 mini6 已更新**：https://ershuienglishland--mini6-u2cthz33.web.app（到 2027-01-03），資產 index-DmhOR5A2.js／teacher-dCkS_Co-.js，含小遊戲新玩法＋高低差修正＋2 張新圖＋3 組版面；正式站沒動（仍 index-BaGGp6Sv.js）。部署要 `--account <老師帳號>`（預設登入帳號沒權限）。
- **下一步**：等老師電腦＋iPad 試玩預覽 → 跑 fulltest2.sh → 比對正式站資產與翰林版本（tests/local/bank-version.mjs）→ 網站＋後端（MINI_BOSS_LIMIT_MS 45000，不加 --force）→ 讀回。05070701 解說可順便改成符合新圖（女孩躺在床上打哈欠、窗外月亮、11:30）。
- 故事配音：背景迴圈仍在跑（每 30 分鐘試一次，到 12/21 20:00），目前 7／158，被 Gemini 每天 100 次的額度擋住（滾動 24 小時）。

### 12/20 14:00 小遊戲新玩法＋高低差修正＋2 圖＋3 組版面上正式站
- 老師試玩預覽 mini6 說「沒問題」→ 完整回歸 fulltest2.sh：後端 21 檔全過、functions 單元 89／0、闖關／音樂／minirace／對決／校史區（501 1366、1024t、601）／公平／節慶／強制小考／小遊戲全過；run.py 一次「Could not reach Cloud Firestore backend（本機模擬器 10 秒沒回應）」→ 單獨重跑 188 項全過。
- 部署前比對：正式站仍 index-BaGGp6Sv.js、翰林 4225f3a6e30f（本機相同）、MINI_BOSS_LIMIT_MS 45000。
- 部署（`--account <老師帳號>`，不加 --force）：functions 64 個全部 update；hosting 讀回 **1,187／1,187 相符**，正式站 **index-DmhOR5A2.js、teacher-dCkS_Co-.js**；學生頁、老師頁主控台 0 錯誤；05070550 新圖大小與本機相同。
- 05070701 解說改成符合新圖（躺在床上打哈欠、窗外月亮、11:30；get up 的說明改「晚上準備睡覺」）：`題目草稿/解說_05070701_新圖_定稿.json`，寫入讀回「已經是新的」，config/bank v19；同內容併進 hanlin115/applied.json。
- 進度總覽 `進度總覽/index.html` 更新成上線後狀態，也更新了 claude.ai 網頁版本（slug d27e8384-…，版本 1797746745-6a6e）。
- 程式仍未 commit（課堂驗收後才 commit）。待：課堂驗收（強制小考、節慶、小遊戲新玩法）、學校 iPad 實機、故事配音 7／158（Gemini 每日額度，背景迴圈到 12/21 20:00）、Zibo 節慶 4 句老師審。
