# 3D 單人遊戲第二段：Bowling／Animal Basketball／Baseball（2026-12-05，已部署：liveV2 `livev2-00028-keh`＋Hosting `c08f436301f33d5b`，見 `DEPLOYMENT-3d-phase2-20261205.md`）

規格：`rdq/RDQ-spec-3d-single-games-20261204.md`（12/04 confirmed）。第一段 Soccer 已上線（見 `PILOT-3d-soccer-single-20261205.md`）。
這一段做完規格 ⑤ 剩下三款；Plink-oh 照規格 ⑥ 維持 2D。

## 做了什麼

### Bowling 3D（只改前端）
- `sports3d/bowling-*.js`（從 GPT Sites games 複製，檔頭註明來源）＋`bowling-host.js`、`Bowling3DView.jsx`。
- iPad 上**不跑物理引擎**：`bowling-script.mjs` 依伺服器決定的倒瓶結果寫出逐格動畫，瓶子一定照伺服器倒。
- 瞄準區改成畫面下方的大按鈕；ROLL／POWER UP、卡片、分數文字沿用原本面板。
- 音效 `public/live-3d/bowling/audio-v1/`：13 檔 287 KB。

### Animal Basketball 3D（只改前端）
- `sports3d/basket-*.js`＋`basket-host.js`、`Basket3DView.jsx`；只下載場上那隻動物的圖（與 2D 共用同一批 WebP）。
- 等待時雙手捧球圖 `public/live-3d/basketball/hold-v1.webp`（213 KB）；音效 `audio-v1/` 12 檔 243 KB。
- 1／2／3 分按鈕、選動物、分數留在 `RewardGames.jsx`；3D 演完才自動完成回合。

### Baseball（新遊戲，**伺服器也要改**）
- **規則**（`src/live/reward-sports.mjs`，伺服器與前端共用）：每次機會揮棒一次。開始時伺服器決定外野牆 7 格的分數、3 位外野手、強力打擊區（約 40%）；學生選打擊區 1–7 後，伺服器才決定曲球（第 2 次起約 30%，左右偏 1–2 格）與全壘打是否飛出。
  - 打到數字格＝那格分數；HOME RUN 格：飛出去 8 分（50%，強力區對準時 65%），被接殺 1 分。**每次揮棒至少 1 分**（沿用 11/28 老師規則）。
  - 牆的分數依第幾次機會變化：第 1–2 次 `1,1,2,2,3,3,10`，第 3–4 次 `1,2,2,3,3,5,10`，第 5–6 次 `2,3,3,5,5,10,HR`（打亂排列）。
  - 規格 3B：只選打擊區，不跑壘。
- 遊戲清單：`rewards.mjs` 加 `baseball: "Baseball"`、`assignment-domain.mjs` 加 `'baseball'`；課堂與分配的遊戲下拉選單都會出現 Baseball。
- **3D**：`baseball-field.mjs`、`baseball-paint.mjs`、`baseball-players.js`、`baseball-stage.js`、`baseball-director.js`、`baseball-audio.js`（複製腳本 `scratchpad/port-baseball3d.py`）＋`baseball-host.js`、`Baseball3DView.jsx`。
  - 永遠是右打者（站本壘板左邊，紅隊）對藍隊；不下雨、沒有場邊環境音。
  - 草地上有 7 支箭頭、畫面下方 7 個按鈕（🔥＝強力打擊區），上方一行小字「PICK A HIT ZONE」。
  - 曲球時投球當下顯示「CURVE BALL!」（箭頭是直的，球會偏，所以要說清楚）。
  - 球員圖：老師 11/28 確認的 8 個姿勢轉成 WebP（`public/live-3d/baseball/players-v1/`，339 KB，原圖 1.7 MB）。
  - 音效 `public/live-3d/baseball/audio-v1/`：9 檔 242 KB（擊球、手套、撞牆、兩種歡呼、Power shot／Curve ball／Home run／What a catch）；「噢～」與一般歡呼借用 bowling 資料夾（玩過保齡球就不用再下載）。
- **2D 備援**（沒有 WebGL 2 或 `?no3d=1`）：7 格彩色外野牆＋7 個按鈕，球落點那格亮起，顯示得分。沒有音效。

## 下載量（正式建置）

| 項目 | 大小（壓縮後） |
|---|---|
| three.js 共用檔（四款共用，玩過任一款就有） | 560 KB（139 KB） |
| 各遊戲 3D 程式 | Bowling 25 KB（10 KB）、Basketball 29 KB（12 KB）、Baseball 33 KB（13 KB）、Soccer 35 KB（13 KB） |
| Baseball 圖＋音效 | 339 KB＋242 KB |
| **Baseball 第一次合計** | **約 0.75 MB**（目標 1.5 MB 以內） |

## 已驗證（本機開發伺服器）

- `npm test` 342／342（新增：棒球規則 300 種子 × 6 次 × 3 區都 ≥1 分且同種子同結果、第 1 次沒有曲球、課堂錢包流程不能重送；3D 檔案與雜湊檢查）、`npm run test:functions` 10／10、`vite build` 成功。
- **Bowling**（課堂）：+6 → SPARE（+10），每球演出 3.9 秒，倒的瓶子與伺服器一致。
- **Basketball**（課堂）：2 分 MISS → 1 分 +1，每球 3.6 秒，演完自動完成回合。
- **Baseball 課堂**（學號 50105）：答對後背景已下載 3D 與 26 個檔；第 1 次打 2 區 → 10 分格 +10（演出約 3.8 秒）；第 2 次強力區 2 → 曲球偏到 3 → +3，總分 13；**第二回合沒有任何新的下載**。
- **Baseball 作業**（練習模式，學號 50107）：+10、+1，遊戲總分 11。
- **Baseball 2D**（`?no3d=1`，學號 50106）：沒有下載任何 3D 檔；打 5 區 → 10 分格亮起 +10。
- 全壘打與接殺演出（本機直接播，不送伺服器）：HOME RUN! +8 約 5.3 秒、CAUGHT! +1 約 3.5 秒。
- 修掉的問題：作業頁 3D 球場高度是 0（`assignments.css` 補上 `.lh-baseball-stage`）；揮棒前出現「本次 +0 分」（棒球改成揮完才顯示）。
- 截圖：`preview/qa/3d-phase2-20261205/`。

## 還沒驗證

- 學校 iPad 實機的流暢度、按下到開始的感覺、聲音（內建瀏覽器背景時每秒只有 2 格，演出是逐格推進檢查的）。
- 正式站（未部署）。

## 部署時要做（等老師說「準備部署」）

- 這次**要部署 liveV2（Cloud Functions）＋ Hosting**：Baseball 的規則在伺服器。
  - 先 `cloud.cjs envfile` 保留 7 個 LIVE_* 設定（含 LIVE_AI_MODEL），環境檔不寫進專案或 qa。
  - 依序 `before`／`deploy`／`hosting`／`after`，`http.cjs` 讀回；`--account u9431818@gmail.com`。
  - functions 部署若出現 cleanup policy 錯誤，Hosting 可能沒發布，要再單獨部署 Hosting（Safari Count 踩過）。
- 從 Temp 副本（`%TEMP%\lesson-hub-3d-20261205`）建置；部署前比對正式站版本（現在是 Soccer 的 `4f97d3c3d9354694`）。
- 部署後讀回：`bowling-host-*`、`basket-host-*`、`baseball-host-*`、`/live-3d/{bowling,basketball,baseball}/…`。
