# Plink-oh! 3D 試片 / Plink-oh 3D pilot（2026-11-27）

規格：`rdq/RDQ-spec-soccer-plinkoh-3d-20261127.md`（confirmed；4A：分數由 3D 釘板真實彈跳決定）。本檔記錄試片與接進正式遊戲；規則檔 `plinkoh-model.mjs`、`plinkoh-cards.mjs` 沒有改。**11/27 晚上已接進 `PlinkOhGame.jsx`，16:42 部署正式站（`2026.11.27-plinko-3d.1`，見 `DEPLOYMENT-PLINKO-3D-20261127.md`）。**

## 怎麼看試片

1. 執行 `scripts/bowling3d-preview.ps1`（埠 5221，C 槽暫存副本）。
2. 打開 <http://127.0.0.1:5221/plinko3d-pilot.html>。左邊選回合（盤面）、放球區數、放球位置、球款，按 DROP!，或六張功能卡（揭曉後按畫面上的 OKAY）。
3. 總覽圖：`qa/plinko3d-pilot-20261127/frames.png`（內建瀏覽器實際 GPU 畫面）。

## 做法

- `src/plinko3d/physics.mjs`：Rapier 3D 物理。盤面沿用遊戲的 `makeBoard`（柱子數、位置、粉紅柱、兩側緩衝塊、槽分完全一樣）。球在板面內彈跳、會自轉；碰到的柱子先亮起、0.05 秒後爆掉（和 2D 遊戲「碰到就消失」同一規則），所以每根柱子只算一次。落槽：球心低於槽壁頂端後就出不去，那一刻（`lockTime`）公布槽分。
- 和 2D 的差別：重力改為真實重力（2D 是慢動作世界），速度上限等比例放大；槽壁比 2D 高（0.34 m），球明確掉進一格；2D 柱子會小幅晃動，3D 柱子固定。
- `src/plinko3d/stage.js`：遊戲節目攝影棚、藍色點點釘板（同 2D）、紫色柱子與粉紅柱、兩側紫色緩衝塊、跑馬燈外框與「Plink-oh!」招牌、彩色槽與槽分、放球區光柱、隊伍球款（愛心／橢圓／星星）。
- `src/plinko3d/director.js`：鏡頭跟著球往下、每碰一根柱子跳出 +1／+2、落槽後拉到槽前；最高分槽有彩帶、煙火、全場燈光與「Jackpot」；有功能卡或最高分槽時加慢動作重播。掉落畫面以 1.3 倍播放（軌跡不變）。
- `src/plinko3d/audio.js`：沿用 Plink-oh 原本的碰柱、揭曉、音樂音檔，加上共用的觀眾、煙火、卡牌音效；每碰一根柱子音高升一階（五聲音階）。卡名與 Jackpot 播報目前用瀏覽器語音（錄音檔還沒做）。
- 六張卡：沿用原卡片插圖（`public/plinkoh/cards/*.svg`）與規則，3D 翻卡＋OKAY。Double Pegs 柱子閃金光、Double Slot 槽閃光、Big Ball 球變大並發光、Bonus 10 球發光、Second Chance 連丟兩球取高分、Safe Landing 不足 20 補到 20（公式照 `applyCard`）。

## 和 2D 的分數比較（`scripts/plinko3d-compare.mjs`，每格 80 球）

| 回合 | 球 | 2D 平均分 | 3D 平均分 | 2D 碰柱數 | 3D 碰柱數 | 3D 卡住 |
|---|---|---|---|---|---|---|
| 1 | 一般 | 22.4 | 22.1 | 2.9 | 2.8 | 0 |
| 1 | 大球 | 24.4 | 23.6 | 4.7 | 3.5 | 0 |
| 2 | 一般 | 32.9 | 32.4 | 4.8 | 4.4 | 0 |
| 2 | 大球 | 35.8 | 32.7 | 7.4 | 6.8 | 0 |
| 3 | 一般 | 35.4 | 37.4 | 7 | 5.9 | 0 |
| 3 | 大球 | 42 | 38.7 | 9.7 | 7.7 | 0 |
| 4 | 一般 | 44.5 | 44.1 | 7.5 | 6.6 | 0 |
| 4 | 大球 | 47.7 | 47.5 | 10.2 | 8.4 | 0 |
| 6 | 一般 | 44 | 50.7 | 6.9 | 6.4 | 0 |
| 6 | 大球 | 51.9 | 47.8 | 10.3 | 8.7 | 0 |

平均分差在 15% 以內，480 球沒有卡住。完整數字：`qa/plinko3d-pilot-20261127/compare-2d-3d.json`。

## 已驗證（本機）

- `npm run test:plinko3d` 4／4：8 種盤面 × 5／10 區 × 大小球都落在真實的槽、每根柱子只算一次、同一球重算結果相同（重新整理可重現）、球不會離開板面、鎖定後不會換槽、結果能被遊戲規則 `SETTLE` 接受。
- 試片頁（內建瀏覽器逐格）：一般球 3.0–4.6 秒、有卡的特殊球 6.5–7.5 秒（含慢動作重播）；六張卡都能揭曉、按 OKAY、丟完，公式正確（例：Double Pegs `10 + 20 = 30`、Bonus 10 `5 + 20 + 10 = 35`、Second Chance 兩球取高分）。
- 單球物理計算約 6–14 毫秒。

## 未驗證／待決定

- 即時流暢度、大螢幕、iPad 未測。
- Phonics 接的 Plink-oh 用同一個 `PlinkOhGame.jsx`，所以也是 3D；但還沒在 Phonics 流程裡實際走過。

## 接進正式遊戲（11/27 晚上）

- `src/plinko3d/Plinko3DLane.jsx`：3D 釘板元件（延後載入；沒有 WebGL 2 或 3D 出錯時退回原本 2D 釘板）。方法：`setup`（這一回合的盤面、隊伍球、放球位置、卡片效果）、`revealCard`（翻卡＋OKAY）、`drop`（真實 3D 掉落並演出，回傳碰到的柱子與落槽）、`winner`。放球區按鈕可點、可用左右方向鍵。逐格掛鉤 `window.__plinko3dQA`。
- `PlinkOhGame.jsx`：
  - 老師在原本的卡片選單選卡後，卡片在 3D 釘板上翻出來，按 OKAY 才能放球（Second Chance 第二球不再翻卡）。
  - 按 Drop! 後由 3D 物理算出碰柱與落槽，演完才交給規則 `SETTLE`；之後的分數畫面、飛進計分板、下一隊都照原本流程。
  - 球卡住時照原規則「這球不算、重新放球」。中途重新整理回到「可以再放一次」（原本就有的規則）。
  - 原本的音樂與介面音效保留；碰柱、落槽、觀眾、卡片、播報由 3D 音效播放（2D 的落槽音效停用，避免重複）。
  - 分數在 3D 招牌上加深色底板，看得清楚；OKAY 在直式釘板上縮小放右邊，不壓到卡片。
- 播報錄音：`public/plinko3d/audio/`（10 句：Jackpot、Ball two、六張卡名、Nice drop、Winner；edge-tts 同一位播報員），`scripts/prepare-plinko3d-audio.mjs` 產生。
- `tests/plinkoh-browser.mjs`：可用 `PLINKOH_TEST_URL` 指定網址；`PLINKOH_2D=1` 會關掉 WebGL，專門測 2D 備援。

### 已驗證（本機）

- `npm test` 127／127、`test:plinkoh` 25／25、`test:plinko3d` 4／4，Bowling／Basketball／Soccer 3D 與 Bowling、Slot 測試都通過。
- 內建瀏覽器用正式遊戲完整打一場（3 隊 × 3 輪、9 球）：Big Ball、Second Chance（兩球取高分）、Double Slot、Bonus 10、Double Pegs 都翻卡、按 OKAY、落球、計分正確，每隊卡片使用次數正確，最後出現冠軍畫面與 3D 燈光煙火；中途重新整理會回到「可以再放一次」。一般球約 3–5 秒，有卡或最高分槽的特殊球約 6.5–8 秒（逐格量測）。
- 舊的 2D 瀏覽器測試（關掉 WebGL）：遊戲流程全部通過，只在最後一步停住（音效對照頁 `qa/` 不在測試用副本裡，與這次改動無關）。對 3D 版跑時，鍵盤選放球區也通過；之後的步驟是 2D 專用畫面。
- 試建置成功；3D Plink-oh 程式包 2.26 MB（壓縮後約 850 KB，含 Rapier 物理引擎），只在打開 Plink-oh 時下載。

### 未驗證

- 正式站、教室大螢幕、iPad、喇叭音量；Phonics 流程裡的 Plink-oh。
