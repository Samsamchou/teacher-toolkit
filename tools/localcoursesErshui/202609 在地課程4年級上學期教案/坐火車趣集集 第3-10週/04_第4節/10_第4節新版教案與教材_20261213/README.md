# 坐火車趣集集 第 4 節｜網站訂票任務（新版教材，2026-12-13）

依 `localcoursesErshui/rdq/RDQ-spec-jiji-l4-online-booking-20261213.md`（confirmed）與 `第②關_教案與教材清單.md`（教師 2026-12-13「照這份做」）。

## 成品

| 教材 | 檔案 | 狀態 |
|---|---|---|
| 教案 | `00_坐火車趣集集_第4節教案_網站訂票任務_20261213.docx`／`.pdf` | ✅ 12/13 定案 |
| 簡報 14 頁 | `01_簡報/坐火車趣集集_第4節_教學簡報.pptx`／`.pdf`（第 14 頁教師頁） | ✅ 12/13 定案 |
| 教學影片 | `02_影片/` 完整版 3:04＋分段 1（0:47）、2（1:38）、3（0:39），各 1080p＋720p | ✅ 12/13 全片 v1 定為正式版（驗收紀錄 `_work/video/qa/teacher-acceptance-20261213.json`，含 SHA-256）（42/42 句意都有畫面，抽格總表 `_work/video/qa/units-contact-*.jpg`） |
| 任務卡 A／B／C | `05_任務卡/任務卡ABC_學生版／教師答案版`（A4 橫式，奇數頁正面、偶數頁背面核對清單；雙面列印短邊翻頁） | ✅ 12/13 定案 |
| 暖身情境卡 6 張 | `05_任務卡/暖身情境卡6張_學生版／教師答案版`（也在簡報 p.3–5） | ✅ 12/13 定案 |
| 學習單（第 3、4 節合用） | `06_學習單/網路訂票學習單_學生版／教師答案版`（A4 正反；正面課堂、背面回家） | ✅ 12/13 定案 |
| 圖字卡 | 沿用第 3 節 `03_圖字卡/` | — |
| 斷網備援 | 沿用第 3 節 `05_紙本任務包/`（M1 時刻表＋M3 訂票單） | — |

任務答案：A 媽媽 2713（11:57→集集 12:30）；B 男孩 2715（12:30–13:00 沒有車 → 13:00–14:00；13:20→車埕 14:09）；C 小晨 2707（09:15→水里 10:02）。影片示範沿用第 3 節例題（車埕 10:15 以前 → 2707）。

學習單大題編號：依頁面順序改成正面一、二、三（排一排、圈一圈、寫一寫），背面四、五、六（找一找、連一連、想一想）；題目與答案和第②關相同。

紙本與簡報驗收紀錄：`_work/qa/teacher-acceptance-materials-20261213.json`（含 SHA-256）。之後要改請另存新版，定案檔不覆蓋。

## 重做方法（`_work/`）

```
python -I l4data.py               # 檢查任務卡答案唯一、不和第 3 節重複
python -I make_assets_l4.py       # 插圖（程式繪製＋已核准圖／網站截圖裁切，不新生 AI 圖；來源與 SHA 在 assets.json）
python -I build_paper_l4.py       # 任務卡、情境卡、學習單（學生版＋答案版 pptx）
python -I build_slides_l4.py      # 簡報
python -I build_lesson_plan_l4.py # 教案 docx
powershell -File export.ps1 -Pptx <pptx> -PngDir qa/<名稱>   # PowerPoint 轉 PDF＋逐頁 PNG
powershell -File docx2pdf.ps1 -Docx <docx> -Pdf <pdf>
```

影片：`_work/video/`
- `site/record_site.py`：用本機網站原始碼的 QA 模式（`?qa=1`，不寫入 Firebase、不留紀錄）拍 15 張網站畫面與按鈕位置（shots.json）。錄前已比對本機＝正式站。
- `narration/build_narration.py`：edge-tts（小晨 HsiaoChen、小哲 YunJhe、英文 Ana／Andrew −15%）→ timeline。
- `engine/film.js`：Canvas 動畫（第 3 節共用工具＋iPad 外框放大網站畫面、黃框、手指點按）；`check_boxes.py` 檢查每個黃框都在 iPad 螢幕內；`render.py`、`stills.py`、`qa_units.py`。

上課前一週請重查臺鐵班次；有變動時改 `l4data.py` 重出紙本，並同步網站 `schedule.ts`。
