# 社會課語音繪本（臺灣與世界）交接

正式網站：https://samsamchou.github.io/teacher-toolkit/tools/2026%20social%20studies/storybook/

規格卡：`rdq/RDQ-spec-social-storybooks-20261218.md`（confirmed）｜查證表：`查證表.md`

## 兩本書
- `friends`〈臺灣的世界交友大冒險〉14 頁＋封面＋複習＋思考題
- `bike`〈臺灣腳踏車的世界大冒險〉20 頁＋封面＋複習＋思考題

## 檔案
- `scripts/stories.py`：唯一原稿（台詞、說話者、念法、關鍵字、圖上標籤、生圖畫面）。改完跑它重寫 `book.json`（念法沒變會保留配音時間軸）。
- `scripts/gen_images.py friends p08 bike all`：Codex CLI 生圖（模型 gpt-6.1-sol；config 預設 gpt-6.3-astra ChatGPT 帳號不能用），參考 `art/chars_v1.png`，原圖存 `art/png/`，網站用 WebP。
- `scripts/build_audio.py friends bike [--only=p04] [--force]`：edge-tts，旁白 HsiaoChen、小宇 YunJhe +40Hz、隊長 YunJhe −6Hz。YunJhe 常隨機 NoAudioReceived，腳本會重試 30 次。
- `storybook/`：網站本體（index.html 書櫃、reader.html?book=bike#3 直接開第 3 頁）。本機預覽：`.claude/launch.json` 的 social-storybook（127.0.0.1:4180）。
- `samples/`：給老師看的樣張、樣音。

## 進度
- 12/18：查證完、切頁完、定裝照、2 頁樣圖（friends p08、bike p03）、部分樣音、閱讀器完成 → 等老師看樣張。
- 12/18 老師通過樣張 → 36 張圖＋全部配音完成（交友 2:46、腳踏車 3:11）。逐張檢查後重畫 bike p05（海關改美國人員）、p13、p14（隊長不能進 VIP 俱樂部＝臺灣還不是 CPTPP 會員）。
- 本機檢查：76 個圖／音檔都讀得到、字幕時間軸齊全、自動播放一路翻到複習頁、iPad 橫直版面正常。總覽圖在 `samples/全書總覽_*.jpg`。
- ✅ 12/18 老師同意 → commit 6291cf8 已 push，GitHub Pages 上線並讀回 84 檔相符（book.json 只差換行字元）。
  正式網址：https://samsamchou.github.io/teacher-toolkit/tools/2026%20social%20studies/storybook/
- 下一步：學校 iPad 實測（播音、翻頁、自動播放）；老師若要改某頁 → 改 `scripts/stories.py` → 重生該頁圖／音 → push。

## 踩坑
- 改 CSS／JS 要把 `?v=` 版本號加一，不然瀏覽器吃舊檔。
- AI 圖價格牌太小時，標籤用 `"bg": 1` 貼紙樣式。
