# World Pup Soccer 3D 試片 / Soccer 3D pilot（2026-11-27）

規格：`rdq/RDQ-spec-soccer-plinkoh-3d-20261127.md`（confirmed）。本檔記錄 Soccer 3D 試片與接進正式遊戲的做法；規則檔 `worldpup-model.mjs` 沒有改。**11/27 已接進 `WorldPupSoccerGame.jsx`，12:26 部署正式站（`2026.11.27-soccer-3d.1`，見 `DEPLOYMENT-SOCCER-3D-20261127.md`）。**

## 怎麼看試片

1. 執行 `scripts/bowling3d-preview.ps1`（埠 5221，C 槽暫存副本）。
2. 打開 <http://127.0.0.1:5221/soccer3d-pilot.html>。左邊可選球衣、球門分區、射門區、骰子點數，按 KICK · GOAL／SAVED，或五張功能卡；也可以直接點球門上的分區。
3. 逐格總覽圖：`qa/soccer3d-pilot-20261127/frames.png`（`scripts/soccer3d-frames.mjs` 產生）。

## 做法

- `src/soccer3d/kicks.mjs`：規則先決定射門區、守門員方向、進或不進，這裡只算球的飛行（弧線＋側旋）。進球穿過選定分區、撞到網底落下；撲救在門線前碰到守門員（或貓）彈開，保證不會進門。
- `src/soccer3d/stage.js`：夜間球場、條紋草皮、球門與會鼓起的球網、看台觀眾（共用 `game3d/crowd.js`）、各隊球衣顏色的應援旗（國碼）、照明塔、LED 廣告板、四個分區直接畫在球門上。
- `src/soccer3d/dogs.js`：狗狗用遊戲原本的 SVG 畫成立牌，所以 51 國球衣都會正確顯示；姿勢沿用原本的 idle／kick／cheer／dive（沒有另外用 Codex 補畫，因為 Codex 無法畫出 51 套球衣）。
- `src/soccer3d/director.js`：助跑、射門、守門員撲救、門網後方鏡頭、慢動作重播、最後一球的燈光變暗＋聚光燈＋鼓聲＋「Final shot!」。
- `src/soccer3d/cards.js`：五張卡沿用規則，套用共用卡面（插圖＋卡名＋英文說明，`public/cards/soccer-*.png`，Codex 生成）。Golden／Silver Ball 讓球變金／銀色；Cheeky Cat 由貓撲走球；Yellow／Red Card 舉牌＋分數板扣分。
- `src/soccer3d/audio.js`＋`public/soccer3d/audio/`：真實錄音（11/27 教師同意清單後下載，Freesound CC0 共 12 個，原檔在 `qa/soccer3d-audio-20261127/source/`）。用 `scripts/prepare-soccer3d-audio.mjs` 剪成 8 個球場音效＋10 句 edge-tts 播報（GuyNeural，與 Bowling／Basketball 同一個聲音），共 18 個檔、518 KB；來源網址、授權、SHA-256 記在 `manifest.json`。
  - 踢球 musita182 #261267；球進網 Luisa_Sanchez #816989（較短那個，#813410 太小聲未用）；撲救 martinimeniscus #164536；門柱 Ev-Dawg #336000 疊 Anthousai #406490 的金屬餘音；哨音 SpliceSound #218318（短哨，與「兩短一長」終場哨）；進球大歡呼 itmightgetloud #829455（真實足球場，一進球就爆發）；小歡呼 D.jones #528799；觀眾「喔～」沿用 Bowling 的。
  - 未用但已下載：#555042 踢球、#813410 球網、#631849 哨音、#397434 歡呼（可替換）。

## 最後一球燈光（11/27 加強）

- 原本只把主燈調暗 72%，畫面幾乎沒變。改成：開頭一聲「斷電」音效、主燈＋補光降到 12%、黑色霧把看台吞掉、天空變暗；一道看得見的光柱（放在球員後上方，不會蓋住狗狗）＋草地亮圈照著踢球員；守門員另有一盞較弱的藍白聚光燈，而且守門員不受黑霧影響。進球後燈光約 0.7 秒內恢復。
- 「FINAL SHOT!」字卡在助跑開始時收起（director 新增 `runup` cue），才不會擋住守門員。
- 前後對照：`qa/soccer3d-pilot-20261127/final-lights-before-after.png`（改後是內建瀏覽器的 GPU 畫面）。注意：無頭瀏覽器（swiftshader）有時整張變白，改前改後都發生過，是測試環境問題；燈光要用實際 GPU 畫面判斷。

## 已驗證（本機瀏覽器逐格＋單元測試）

- `npm run test:soccer3d` 4／4：每種分區的瞄準點都在分區內、進球穿過門線並留在網內、撲救不會進門、從罰球點出發。
- 試片六種情境都能播完、沒有錯誤：一般進球 3.6 秒、被撲出 3.8 秒、Golden Ball 進球含重播 6.3 秒、Cheeky Cat 4.1 秒、Yellow Card 5.8 秒、最後一球含燈光與重播 7.5 秒。

## 未驗證／待決定

- 聲音：試片頁確認 18 個檔都載入、各情境都播到真實錄音（逐格紀錄：踢球→球網→哨音→Goal→歡呼；撲救→手套→喔～→What a save；卡牌→卡名播報；Yellow Card→終場哨→扣分）；音量平衡要在教室喇叭試聽。
- 應援旗是球衣配色＋國碼，不是真正的國旗；真國旗需下載 51 面公有領域旗幟圖。
- 即時流暢度、大螢幕、iPad 未測；音量平衡未在教室喇叭試聽。

## 接進正式遊戲（11/27）

- `src/soccer3d/Soccer3DLane.jsx`：3D 球場元件（延後載入，建置後 39 KB；沒有 WebGL 2 或 3D 出錯時退回原本的 2D 球場）。方法：`setup`（等待畫面）、`revealCard`（Golden／Silver Ball、Cheeky Cat 揭曉）、`penalty`（Yellow／Red Card）、`kick`（照規則已決定的結果演出）、`winner`（終場）。逐格掛鉤 `window.__soccer3dQA`。
- `WorldPupSoccerGame.jsx`：
  - 擲骰後若抽到卡，改在 3D 球場揭曉並等老師按 OKAY，再套用規則（原本的全螢幕 POWER-UP 畫面只留給 2D）。
  - 射門區直接點 3D 球門上的 1–4；最後一球（`finalKick`）自動走燈光暗下的演出。
  - 進球瞬間計分板先顯示新分數（`preview`），演完才寫入紀錄；重新整理後照原本規則接續同一球。
  - 球場環境聲沿用原本 2D 音效引擎；踢球、球網、撲救、觀眾、播報改由 3D 音效播放（2D 的同類音效停用，避免重複）。
  - Unscramble 的 Soccer 獎勵（`SoccerReward.jsx`）用同一個元件，所以自動變成 3D；3D 時結果畫面 2.2 秒後關閉（原本 5.2 秒）。
- `worldpup.css`：3D 時瞄準提示移到球門上方；修正「減少動態」開啟時 OKAY 按下會跳開、點不到的問題（遊戲的按鈕按壓位移蓋掉了 OKAY 的置中）。
- `dogs.js`：改用頁面上已有的 React 繪製狗狗（不再打包 react-dom/server），3D 程式包 226 KB → 39 KB。
- `tests/worldpup-browser.mjs`：加上按 OKAY（桌機點擊與平板觸控）、3D 射門等待時間拉長到 30 秒。
- 最後一球的「FINAL KICK!」字卡移到狗狗頭上方（`.wp-field-3d .b3-banner{top:9%}`）。

### 已驗證（本機）

- 單元測試：`npm test` 127／127；worldpup＋soccer3d＋bowling3d＋basket3d＋bowling 53／53。
- 瀏覽器整套測試 `tests/worldpup-browser.mjs`（headless Edge，對 5221 埠）：2 隊×6 輪與 8 隊×6 輪完整比賽、在擲骰／瞄準／飛行／結果各階段重新整理後接續、五張卡各走一次、離開遊戲關閉音效、1024 px 觸控、儲存失敗提示，全部通過、沒有頁面錯誤（連跑兩次；截圖在 `qa/soccer3d-game-20261127/browser/`）。
- 內建瀏覽器手動走過：Silver Ball（揭曉→OKAY→射門→+5）、Yellow Card、Cheeky Cat、最後一球與冠軍畫面、Unscramble 獎勵一球（逐格推進 3.75 秒，GOOOAL 後 2.2 秒關閉）。畫面：`qa/soccer3d-game-20261127/in-game.png`。
- 試建置（`vite build` 到暫存資料夾）成功。正式 `npm run build` 要等 release.json 更新後才會過。
