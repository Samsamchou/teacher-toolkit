# SF3 R2 Daily Talk 第二集〈Tea Time at Shuiling's〉交接

接續 `../SF3 R1 Daily talk/`。規格卡：`rdq/RDQ-spec-sf3r2-daily-talk-20261208.md`（confirmed）。
劇本：`劇本_v1.md`（內容是 v2：19 鏡、16 句；v1 在 `_history/`）。分鏡設定：`shots.json`。

## 路線（老師 12/08 決定）

- Codex CLI 生定妝照、場景母版、首幀：`python scripts/gen_images.py chars|masters|frames [ids] | sheet`（0 點）。
- Google Flow（skill `flow-video`，chrome-devtools MCP）拍影片＋原生配音；不用 H3／VoxCPM2／Seedance。
- 全員 3D 公仔風；全片 Flow 上限 700 點；影片定案後**只做 9 張圖句子卡**（.pptx＋.pdf）。
- 字幕 Comic Relief、往上 56 px；配樂 −18 dB／−16 LUFS；只交 1080p＋720p。

## 12/08 進度

- ✅ 定妝照（Ken、水鈴重做過）、場景母版 4 張（院子重做成紅屋頂）、首幀 S01–S19 全部定案。
- ✅ Flow 專案「SF3 R2 Tea Time at Shuiling's」：4 角色已建、已綁自訂聲音
  Ken＝Fenrir、Allen＝Puck、水鈴＝Leda、圳寶＝Laomedeia（試聽檔 `voices_try/`）。
- ✅ 試拍 S05＋S08（素材模式、Omni 1.2 Flash、720p、4 秒、x1，共 24 點）：`clips/trial_S05_S08_720p.mp4`。
  - S05 聲音、人物 OK，**背景跑成黃色木屋 → 明天重拍（12 點）**。
  - S08 全部 OK（提示詞寫明房子外觀就對了）。
- Flow 已用 24 點（上限 700）。

## 下一步

1. 重拍 S05：沿用 S08 提示詞寫法（寫明紅瓦、米色牆、綠拱門、銅燈、盆栽）。
2. 老師看過試拍後送全片：16 句對話鏡＋S01、S02、S12、S14、S18 動作鏡（影格模式），估約 280 點，每批先報點數。
3. 組裝：S01 程式疊月曆 SUNDAY＋溫度計、S02 疊 3:00 時鐘；卡拉 OK 字幕、配樂、片尾範本；字幕版＋無字幕版。
4. 定案後做 9 張圖句子卡。

## 踩坑

- 此帳號 Flow **送出不跳確認框**，按生成就扣點：送前一定先報點數、等老師說好。
- 點數：Omni 1.2 Flash 720p 每秒 3 點（4 秒＝12 點、9 秒＝27 點）。
- 素材模式**不會把首幀當起始畫面**，只當參考；背景要寫進提示詞。
- 素材選單一次只能預覽一項：角色要「點選 → 新增至提示詞」逐個加；剛上傳的圖點一下就直接加入。
- 下載時 Chrome 只留 `Downloads/*.tmp`（存檔卡住）；檔案是完整的，複製改成 .mp4 即可。
- 自訂聲音：選語音 → 填對話範例＋自訂風格 → 改聲音名稱 → 儲存新聲音（約 1–2 分鐘）→ 新增至角色。
- 影音、圖片一律不入庫（.gitignore 已排除 png／mp4／mp3）。
