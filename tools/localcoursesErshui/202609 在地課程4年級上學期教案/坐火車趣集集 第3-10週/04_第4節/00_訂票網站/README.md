# 第 4 節必用教材｜集集線模擬訂票網站（2026-12-13 整理）

| 用途 | 網址 |
|---|---|
| 學生訂票練習（坐火車趣集集） | https://hwg8-u01-listen-and-speak.web.app/units/train-tickets |
| 教師後台（看學生紀錄） | https://hwg8-u01-listen-and-speak.web.app/teacher |
| 網站首頁 | https://hwg8-u01-listen-and-speak.web.app/ |

- 原始碼資料夾：`tools/localcoursesErshui/sites/grade4-local-curriculum/`（本資料夾的「網站原始碼資料夾」捷徑）。
  原始碼**不複製**到這裡，避免兩份程式各改各的；要修改網站一律在原資料夾改，部署說明見該資料夾 `FIREBASE_DEPLOYMENT.md`。
- Firebase 專案 `hwg8-u01-listen-and-speak`；學生紀錄存 Firestore `tickets-v2`、Storage `tickets-v2/`（保存一年）。
- 學生流程 7 步：①輸入學號 ②選日期與搭車時段 ③選起訖站（從二水出發）④選正式車次 ⑤核對行程摘要 ⑥確認練習車票 ⑦完成任務。
- 時刻：2707、2711、2713、2715（`firebase-app/src/schedule.ts`），與第 3 節紙本相同；網站預設時段 09:00–14:00（11/28 已部署）。
- 注意：日期選項是「最近的週末」，會隨上課當天變動，不是第 3 節紙本的 12/12。
