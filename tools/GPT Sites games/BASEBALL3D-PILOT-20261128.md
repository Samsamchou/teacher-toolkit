# Baseball 3D：規則檔與試片（2026-11-28）

**狀態：11/28 13:54 已部署正式站（`2026.11.28-baseball.1`，見 `DEPLOYMENT-BASEBALL-20261128.md`），還沒 commit。** 規格：`rdq/RDQ-spec-baseball-3d-20261128.md`（教師 11/28 確認）。玩法參考 Baamboozle Baseball（`參考遊戲/` 三支影片＋官方說明頁），外觀、角色、名稱以外的素材全部原創。

## 檔案

- `src/baseball-model.mjs`：規則（純資料、固定種子）。`createGame`、`reduce`（ANSWER／ZONE／HIT_DONE／BASE／RUN_DONE／STRIKE_DONE／NEXT／ADD_ROUNDS）、`planTurn`、`baseChances`。
- `tests/baseball.test.mjs`：11 項規則測試（`npm run test:baseball`）。
- `src/baseball3d/`：`field.mjs`（球場尺寸）、`stage.js`（球場、七段外野牆、看台觀眾、球員、地上箭頭、下雨打雷）、`director.js`（三振、打擊、全壘打、跑壘的演出與鏡頭）、`players.js`（**暫用**的程式畫色塊球員）、`audio.js`（暫用合成音效）、`Baseball3DPilot.jsx`＋`baseball3d.css`（試片頁，整場流程）。
- 試片頁：`baseball3d-pilot.html`（`scripts/bowling3d-preview.ps1`，埠 5221），不進正式建置。逐格掛鉤 `window.__baseball3dQA`（`manual`、`engine().step(秒)`、`state()`、`dispatch()`、`set(state)`）。

## 規則（和參考遊戲不同的地方用 ★ 標示）

1. 2–5 隊、1–10 回合；每回合每隊打一次。老師口頭出題，按 CORRECT 或 WRONG。答錯＝三振，0 分。
2. 答對 → 選打擊區 1–7。地上箭頭指向球會打到的外野牆段；牆上每段有分數。
3. 外野牆：前段 `1,1,2,2,3,3,10`；中段 `1,2,2,3,3,5,10`；後段 `2,3,3,5,5,10,HOME RUN`，每棒重新洗牌。**沒有扣分格**。
4. 三位外野手，其中一位一定站在 10 分那一段前面。★ 球落點離守備員越近，跑壘成功率越低（同格 ×0.4、隔一格 ×0.75、隔兩格 ×1、更遠 ×1.08）。
5. 選壘：一壘 +1（基本 95%）、二壘 +2（62%）、三壘 +3（45%）、本壘 +4（33%）。
6. ★ SAFE＝牆分＋壘分；OUT＝1 分。**教師 11/28 指定：只要揮棒就一定有分數，不能有 0 分**（只有答錯沒揮棒才是 0 分）。
7. ★ HOME RUN 那一段：50% 飛出牆外直接 +8，否則在牆邊被接殺、拿 1 分；牆上會寫機率。
8. 強力球（橘色，約四成的打席出現在某一區）：成功率 +15%，火焰尾巴。曲球（約三成，第一棒沒有）：所有箭頭一起偏 1–2 格。下雨（約四分之一，第一棒沒有）：成功率與全壘打機率顯示「?」。三種都可在設定關掉。
9. ★ 沒有做「壘上跑者留到下一棒」（參考遊戲有）；每一棒各自結算，規則比較好懂。要加的話是另一個需求。
10. 結束：分數最高的隊伍獲勝，可加一回合。

測試中的平均值：會看場上情況的隊伍每棒約 4.9 分，固定打中間跑一壘的約 2.8 分。

## 已驗證（本機）

- `test:baseball` 11／11；`npm test` 127／127（C 槽副本）。
- 內建瀏覽器（1500×760，逐格推進）：整場 3 隊 × 3 回合自動打完（含三振、SAFE、OUT、扣分牆、下雨），沒有 console 錯誤；全壘打（強力球、火焰、繞壘）、曲球＋強力球提示、選壘按鈕貼在壘包上方、結束畫面與加回合都看過。重新整理會接續目前進度。截圖：`qa/baseball3d-pilot-20261128/`。

## 還沒做／還沒驗證

- 更多角色造型（目前五隊共用同一個小男孩，只換球衣顏色）、滑壘姿勢。
- 音效與播報的音量平衡、實際聽感（我只看過波形，沒有人聽過）。
- 實際流暢度（內建瀏覽器在背景時每秒 2 格，不能判斷）、教室大螢幕、iPad、喇叭。
- 接進正式站（首頁入口、存檔、教師登入後畫面）、Reduce motion 的完整檢查、鍵盤操作。

## 正式角色（11/28 下午）

- 教師看樣張後指出握棒要「右手在上、左手在下」（右打者）；上網查證後重畫，教師選 A 版（兩隻手都看得到）。生圖模型分不清左右，A 版是把畫成左打的那張左右鏡射得來的；之後的姿勢表附上 A 版當參考圖才畫對。
- 原圖與提示詞：`generated-images/baseball-characters-20261128/`（樣張 v1–v3、`reference-A.png`、三張姿勢表 `sheet1–3-v1.png`）。Codex CLI，共 6 次生圖。
- `scripts/prepare-baseball-players.py`：去掉洋紅底、切成 8 個姿勢（ready、swing、stand、catch、throw、run、cheer、sad），另存球衣遮罩 → `public/baseball3d/players/`（16 張 PNG＋manifest，約 1.8 MB）。
- `players.js` 載入後用遮罩把帽子、球衣、襪子換成各隊顏色（頭髮、嘴巴、手套不變色）；圖還沒載入或載入失敗時用程式畫的替身。
- 內建瀏覽器看過：打擊預備、揮棒、守備、接球、跑壘、SAFE 歡呼都換成正式角色，沒有 console 錯誤。截圖 `qa/baseball3d-pilot-20261128/art-*.jpg`、換色檢查 `players-green-check.jpg`。

## 音效（11/28 下午）

- 教師同意 `qa/baseball3d-audio-20261128/LIST.md` 後下載 13 個 Freesound CC0 試聽 MP3（8 個使用、5 個備選未用），原檔在 `qa/baseball3d-audio-20261128/source/`。
- `scripts/prepare-baseball3d-audio.mjs` 剪成 9 個球場音效（擊球、手套、打牆、滑壘、打雷、歡呼、全壘打歡呼、球場環境聲循環、雨聲循環）＋ 10 句 edge-tts 播報 → `public/baseball3d/audio/`（19 個檔，約 0.9 MB，`manifest.json` 記來源、剪輯與 SHA-256）。
- `audio.js`：錄音優先、載入失敗退回合成音；環境聲與雨聲是小聲循環（`park()`、`rain()`）。投球咻聲、揮棒落空仍是合成音。OUT 時播「Out」再播「Nice swing」。
- 已驗證：內建瀏覽器按 NEW GAME 後 45 個音檔全部載入（含 9 個球場音效、10 句播報），環境聲循環啟動，沒有 console 錯誤。剪輯位置是看波形決定的，**沒有人實際聽過**。

## 左打與右打（11/28 下午，教師回饋）

- 教師指出原本的打者圖是左打者，卻站在右打區。改為：`baseball-model.mjs` 每隊有 `bats`（第 1、3、5 隊 `R`，第 2、4 隊 `L`，測試 12 項）；`stage.js` 的 `batterSpot()`／`batterPose()` 讓打者站對邊、用對應的圖。
- 右打者新圖 `sheet4-v1.png`（Codex，附鏡射版當版面參考 `sheet4-layout.png`）→ `readyR.png`、`swingR.png`。左打者沿用 `ready.png`、`swing.png`。
- 守則：從捕手後方看，右打者在本壘板左邊、球棒在畫面左側、揮完收在右側；左打者相反。
- 「Pick a hit zone!」與 1–7 按鈕縮小並貼底，不擋打擊區。
- 內建瀏覽器對照：`qa/baseball3d-pilot-20261128/hand-1-right-ready.jpg`、`hand-3-left-ready.jpg`（揮棒圖後來重畫，見下一段），沒有 console 錯誤。

## 揮棒完成姿勢重畫（11/28，教師回饋）

- 教師指出左右打者「揮完棒」的腳和手都錯（舊圖是手臂伸直、球棒橫在身側、後腳甩開，像還在揮）。
- 上網查到的收棒要點（Twins Hitting Tips、Science Insights、Mojo、TeamSnap 等）：後腳被髖部帶起、腳跟離地只剩腳尖點地、鞋帶朝投手；重心在站穩打直的前腳；髖部和胸口轉向投手、身體平衡；雙手可以都留在棒上，收在前肩旁約肩膀高度，像抱住自己，球棒繞到背後。
- 從捕手後方看右打者收棒：看到整個背面；畫面左邊是打直的前腳，右邊是腳跟抬起的後腳；雙手在畫面左肩旁；球棒斜躺在背後、棒頭朝右下。左打者完全相反。
- 新圖 `sheet5-v1.png`（Codex 一次生成左右兩人）→ `swing.png`、`swingR.png`，取代 sheet1／sheet4 的揮棒圖。畫面截圖 `qa/baseball3d-pilot-20261128/finish-*.jpg`。**教師 11/28 確認「對了」。**

## 接進正式遊戲（11/28）

- `src/baseball3d/BaseballBoard.jsx`：球場＋所有比賽中的按鈕與字卡（原本寫在試片頁裡），正式遊戲與試片頁共用。`paint.mjs`：球衣換色，3D 球員與設定頁的隊伍卡共用。
- `src/BaseballGame.jsx`＋`src/baseball.css`：遊戲外殼。設定頁（2–5 隊、1–10 回合、隊名、左右打標示、曲球／強力球／下雨開關、音量）、說明視窗（中英對照）、靜音、全螢幕、回設定頁。比賽進度存 `localStorage`（`classroom-club-baseball-v1`、`-settings`），回到設定頁或重新整理後可按 RESUME GAME 接續。沒有 WebGL 2 時顯示說明畫面。
- 首頁：`main.jsx` 加入 `BASEBALL_GAME`（遊戲架卡片「Baseball／歡樂棒球」、路徑 `/baseball`、延後載入）；`model.mjs`、`backup.js` 的內建遊戲清單加入 `baseball`；首頁卡片樣式在 `candy.css`。
- 比賽畫面調整：CORRECT／WRONG 放在打者左右兩側、提示句放到隊名下方，不擋打者；選打擊區的字與按鈕縮小。
- 測試：`tests/baseball-integration.test.mjs`（3 項）；`npm run test:baseball` 共 15 項。

### 已驗證（本機）

- `npm test` 127／127、`test:baseball` 15／15、`test:worldpup` 25／25（既有的首頁整合測試沒被改壞）。
- 內建瀏覽器走正式流程：首頁卡片 → 設定頁 → PLAY BALL → 用畫面上的按鈕打完 3 隊 × 3 回合（含答錯三振、左右打輪替）→ 冠軍畫面 → NEW GAME 回設定頁（顯示 VIEW RESULTS）→ 說明視窗 → 回首頁。重新整理後出現 RESUME GAME 並能接續。沒有 console 錯誤。截圖 `qa/baseball-game-20261128/`。
- `npx vite build` 試建置成功：`BaseballGame` 程式包 50 KB（壓縮後 19 KB），three.js 用其他 3D 遊戲共用的那一包。

### 還沒做／還沒驗證

- **還沒部署**。部署前要更新 `public/release.json`：新版本、`main.jsx`／`model.mjs`／`backup.js`／`candy.css` 的雜湊、新增 `baseball-model.mjs`、`BaseballGame.jsx`、`baseball.css`、`baseball3d/*`（試片頁除外），記錄 `public/baseball3d/audio/*` 與 `players/*`；讀回腳本加入 `/baseball3d/` 與 `BaseballGame`。
- 實際聽感與音量、實際流暢度、教室大螢幕、iPad／Safari、登入後的正式站畫面、「減少動態」模式。
- 鍵盤操作只靠原生按鈕的 Tab／Enter，沒有額外快捷鍵。Unscramble／Phonics 獎勵接入是第二階段。
