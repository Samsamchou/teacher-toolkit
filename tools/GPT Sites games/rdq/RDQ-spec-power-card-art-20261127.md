# RDQ 需求規格卡：Bowling／Basketball 功能卡牌插圖與 OKAY 按鈕

- 日期：2026-11-27　模式：Lite　狀態：`confirmed`（教師 2026-11-27 回覆 1A、2A、3B，建議①②採納）
- 專案：`G:\我的雲端硬碟\teacher-toolkit\tools\GPT Sites games`（正式站版本 `2026.11.26-basketball-hold.1`）

## 教師回報（大螢幕試玩）

1. OKAY 按鈕的框太大，遮住卡牌上的文字。
2. 卡牌只有符號（×2、⇄、+2…）和卡名，學生看不出意思 → 文字要搭配對應的插圖，讓學生一眼看懂。

## 範圍

- 3D 翻卡的卡面：Bowling 6 張（Hit or Miss、Extra Shot、No Shot、Lose Points、Double Points、Swap Points）、Basketball 6 張（Extra Shot、Double Points、Swap Points、Slam Dunk、Steal、Hit or Miss）。
- OKAY 按鈕：兩款共用（`src/game3d/ShowOverlays.jsx`、`bowling3d.css`）。
- 規則、機率、卡片效果動畫都不改。

## 已確認（1A、2A、3B；建議①②）

- **1A 插圖**：Codex 生彩色插畫（和動物角色同畫風，不另收費）；意思相同的卡兩款共用。
- **2A 卡面文字**：卡名＋一句簡短英文說明。
- **3B OKAY**：縮成小按鈕，放在卡牌右側，不碰到卡。
- **①** 設定頁、2D 備援畫面的小卡圖也換成同一套插圖。
- **②** 先做 2 張樣張給教師看，畫風確認後再做全部。

## 驗收條件

- [x] 12 張卡面都有對應插圖，大螢幕後排看得懂。
- [ ] OKAY 按鈕縮小，不遮住卡面任何文字或插圖。
- [ ] 兩款遊戲功能卡流程照常；測試、建置通過；部署前經教師確認。
