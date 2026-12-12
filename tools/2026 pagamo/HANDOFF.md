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
- **部署方式**：在 C 槽副本（有 node_modules）執行；先 `site` 裡 `npx vite build`，再分開部署 `--only firestore:rules`、`--only functions --force`、`--only hosting`，都加 `--project hwg6u02ouch --account <部署帳號>`。G 槽不裝套件。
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
