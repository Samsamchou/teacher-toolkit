# RDQ 需求規格卡：World Pup Soccer 與 Plink-oh! 3D 升級

- 日期：2026-11-27　模式：Full　狀態：`confirmed`（教師 2026-11-27 回覆「照這份開始」；1A、2C、3A、4A，建議①②③④⑤全採納）
- 專案：`G:\我的雲端硬碟\teacher-toolkit\tools\GPT Sites games`（正式站 gamesinclass-5d9d1）
- 順序：教師指示**先修 Bowling／Basketball 功能卡牌**（另一份規格 `RDQ-spec-power-card-art-20261127.md`），再做本規格。

## 已確認

- **比照 Bowling／Basketball**（沿用 `RDQ-spec-basketball-bowling-spectacle-20261126.md`）：3D＋物理；一般球 3–4 秒、特殊球 6–8 秒含慢動作重播；免費授權真實錄音（下載前列清單問教師）；重播、鏡頭、粒子、連續升級、觀眾播報、角色特寫；先試片、再接進正式遊戲；部署另外確認。
- **1A 順序**：先做 Soccer，再做 Plink-oh。
- **2C 狗狗球員**：先用平面立牌（現有狗狗圖輸出成圖片，Codex 補畫踢球／慶祝等姿勢，不另收費）上線；之後再評估 Tripo 真 3D 模型（屆時先報價）。
- **3A 功能卡**：兩款都保留現有卡片與規則，只加 3D 翻卡、效果動畫與 OKAY（套用本日修好的卡牌插圖與小 OKAY 按鈕）。
  - Soccer：Win 10、Win 5、Miss Shot、Lose 5、Lose 10；「最後一球才分勝負」規則不變。
  - Plink-oh：Double Pegs、Double Slot、Bonus 10、Second Chance、Big Ball、Safe Landing；每組最多 3 次不變。
- **4A Plink-oh 計分**：由 3D 釘板的真實彈跳決定（碰柱分＋落槽分，每球結果不同），取代現在的 2D 物理。
- **建議全採納**：
  - ① Soccer 守門員真的撲球、球網被打到變形、進球慢動作重播、Win 10 金球火焰尾巴。
  - ② 最後一球決勝：倒數鼓聲、燈光暗下聚光燈、播報「Final shot!」。
  - ③ Plink-oh 鏡頭追球、碰到的柱子發光、每碰一根音高升一階、高分槽煙火。
  - ④ Soccer 看台換成各參賽國國旗與狗狗觀眾，進球揮旗。
  - ⑤ 兩款接上 `src/game3d/` 共用模組；改共用模組時四款都要重測。

## 待確認假設

- Soccer 的 3D 只照規則決定的結果演出（和 Bowling 一樣：分數、骰子、進或不進由 `worldpup-model.mjs` 決定，3D 照演），確保「最後一球決勝」不被物理打亂。
- Plink-oh 改成 3D 物理後，盤面比例、柱子數、槽分維持現有設定；試片時比較新舊分數分布，若差太多會回報再調。
- Unscramble 的 Soccer 獎勵、Phonics 接的 Plink-oh 都一起換成 3D；沒有 WebGL 2 時退回現有 2D。
- 國旗用 51 國現有資料重畫（不使用官方商標或球隊徽章）。

## 本次不納入

- Tripo 真 3D 狗狗模型（之後評估）。
- 規則、卡片內容、組數與回合數設定的變更。

## 驗收條件

- [ ] Soccer：一般射門 3–4 秒、加分球與最後一球 6–8 秒含重播；五張卡都有 3D 演出；最後一球決勝規則的既有測試全部通過。
- [ ] Plink-oh：3D 真實彈跳計分、碰柱與落槽分正確只算一次；六張卡（含 Second Chance 兩球、Big Ball）可玩；中途重新整理可恢復。
- [ ] 兩款各自試片給教師看過，再接進正式遊戲；四款 3D 遊戲回歸測試通過。
- [ ] 部署前經教師確認；部署後正式站讀回。

## 一段式需求規格

先修 Bowling／Basketball 功能卡牌（插圖＋小 OKAY），再把 World Pup Soccer 升級為 3D：狗狗平面立牌（Codex 補畫姿勢）、守門員撲救、球網變形、進球慢動作重播、國旗看台、最後一球特別演出，五張卡保留規則加 3D 演出，結果仍由現有規則決定。接著把 Plink-oh! 升級為 3D 真實彈跳計分的釘板：鏡頭追球、柱子發光、音階、高分槽煙火，六張卡保留規則加 3D 演出。都比照 Bowling／Basketball 的秒數、錄音、加值與「試片 → 接進正式 → 確認部署」流程。
