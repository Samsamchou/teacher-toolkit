---
rdq_version: 1
edition: chatgpt-app
task: 聖誕闖關單改版（線稿＋1/5–2/5–2/5 版面）
domain: lesson
date: 2026-12-02
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 4
  revisions: 0
downstream: self
---

# RDQ 需求規格：2026 聖誕闖關單（Christmas Challenges）

## 一句話任務
把〈115聖誕賓果〉改成「上 3 關＋中 5 個單字線稿＋下 2 關畫圖」的 A4 Word 闖關單，另附 PDF。

## 已確認
- 來源：`參考/115聖誕賓果.docx`（A4 直式，邊界 1.27 cm）。
- 存放位置：`2026 Challenges\`。
- 表格區分三列，高度 **1/5、2/5、2/5**。
- 上列 3 關（1A），每關配一張黑白精緻線稿：
  - ① 向老師用英文祝福 **Merry Christmas!**
  - ② 向校長或主任用英文祝福 **Merry Christmas and Happy New Year!**
  - ③ **賴和紀念館在哪裡?**（請到教務處門口海報中找答案），答：（＿＿＿＿）
- 中列 5 張單字線稿，下面寫單字：**a star / a stocking / a reindeer / a bell / a snowman**。
- 線稿風格（2A）：乾淨粗輪廓，加少量裝飾細節，學生 3–5 分鐘畫得出來。
- 下列 2 關都是 **Find, draw, and write**（尋找聖誕單字，接著畫出和寫出找到的單字），中間有畫圖框。
- 畫圖框下面是英文四線格（3A）。
- 每一關都保留「完成簽章:」。

## 已採納建議
- ① 賴和紀念館先上網找真實外觀照片當參考，再畫成線稿。
- ② 中間 5 張圖各加「3 步驟畫法」小圖。
- ③ 標題改成 **Christmas Challenges**。
- ④ 同時輸出 PDF。

## 待確認假設
- 沿用原檔最上方：Class（班級）／Number（座號）／Name（姓名），以及「請於**12月　日**中午前投至教務處前的抽獎箱唷^^」（日期留空）。
- 只有一頁 A4。三列比例算的是表格區，不含頁首的姓名列和標題。
- 圖由 Codex CLI 生成，再轉成純黑白線稿。圖上不放字，英文字由 Word 排版。
- 英文字型用 Comic Relief，中文用微軟正黑體，Word 內嵌字型。
- 檔名：`2026 Christmas Challenges.docx`、`2026 Christmas Challenges.pdf`。

## 本次不納入
- 彩色版、答案卷、其他單字。

## 一段式需求規格
依 **參考/115聖誕賓果.docx** 製作一頁 A4 直式 Word 闖關單 **Christmas Challenges**，存到 **G:\我的雲端硬碟\teacher-toolkit\tools\2026 Christmas\2026 Challenges\**，並輸出同名 PDF。
- **頁首：** 保留班級、座號、姓名列，以及抽獎箱截止句（12月　日留空）。
- **表格上列（1/5 高）：** 3 關，各配一張黑白線稿。
  - 向老師說 **Merry Christmas!**
  - 向校長或主任說 **Merry Christmas and Happy New Year!**
  - **賴和紀念館在哪裡?**：依網路查到的真實外觀畫，附答案括號。
- **中列（2/5 高）：** **a star、a stocking、a reindeer、a bell、a snowman** 五張黑白線稿。風格是粗輪廓加少量裝飾，學生 3–5 分鐘能照著畫。每張旁附 3 步驟畫法小圖，下面寫單字。
- **下列（2/5 高）：** 兩關 **Find, draw, and write**，各有畫圖框，框下有英文四線格。
- 每關保留「完成簽章:」。
- 生圖用 Codex CLI，英文用 Comic Relief 字型。

## 驗收條件
- [ ] 只有 1 頁 A4。表格三列高度約為 1/5、2/5、2/5（以 PDF 量測）。
- [ ] 上列 3 張、中列 5 張加 15 張步驟圖都是黑白線稿，沒有灰階大色塊，也沒有亂碼字。
- [ ] 5 個單字拼寫正確，兩個畫圖框都有四線格，每關都有「完成簽章:」。
- [ ] Word 和 PDF 都在 2026 Challenges，打開不跑版。
