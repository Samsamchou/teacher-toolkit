# 2026 Christmas｜方塊體素聖誕繪本 HANDOFF

## 規格
- RDQ 規格卡（confirmed 2026-11-27）：`rdq/RDQ-spec-christmas-voxel-storybook-20261127.md`
- 3D 版：新畫風 K 方塊體素繪本（畫風 E Three.js 引擎＋程式方塊拼人物場景，不用 Tripo），英文配音 0.8 倍＋卡拉 OK＋單字大圖卡，字幕版＋聽力版。
- 2D 版：同模型做平面畫面，只卡拉 OK、無配音；網頁播放器（空白鍵換句）＋MP4。全校朗讀 12/19–12/25，12/18 前交件。
- 禁用：Steve、Alex、苦力怕、地獄門、Minecraft 名稱／材質。

## 來源
- 網站 https://kingwolfe01-hub.github.io/hess_Christmas_code/ 的 `js/story.js`（8 幕對白）。
- 錄影 `參考/麥塊繪本.mp4`（2:28）；截圖總表 `research/recording-contact-sheet.jpg`。

## 進度
- 2026-11-27 故事稿 v1：`script/story_v1.json`（正本）＋`script/story_v1.html`；
  Google 文件「聖誕方塊繪本｜Ken and Shuiling Save Christmas 故事稿 v1」
  https://docs.google.com/document/d/1NSR0G87ZmSr0IwAkIv1iITTgYYUYmf-ZPTELcCiKIvY/edit
  24 句、219 字；單字檢查通過（每字只在一句：2 Santa、5 candy cane、8 star、12 snowman、15 gift、16 reindeer、21 stocking、24 Christmas tree）。
- 2026-11-27 老師核准故事稿 v1。
- 2026-11-27 參考研究：`research/方塊風3D動畫參考分析.md`（20 個參考；冷藍戶外／暖橘室內、只讓發光物泛光、冰門不可像地獄門）。
- 2026-11-27 畫風 K 引擎 `engine/`：`voxel.js`（像素貼圖、方塊零件、InstancedMesh）、`chars.js`（Ken、水鈴、Santa、馴鹿、雪人，12 px 大頭 Q 版、臉部表情貼圖）、`props.js`（雪地、松樹、月亮、燈籠、木屋、壁爐火、聖誕襪、禮物、聖誕樹彩燈）、`kit.js`（GTAO＋Bloom＋暗角＋SMAA、夜空、極光、可重現下雪、卡拉 OK 字幕、單字卡、iconOf 模型圖示）、`render.py`（Playwright 逐格；4 秒 96 格約 38 秒）。
  樣張 `engine/sample.html?shot=lineup|forest|cabin` → `renders/sample-shot*-still-1.00.png`、動態測試 `renders/sample-shotforest.mp4`。
  踩坑：雪地太亮會讓 Bloom 把下半身洗白 → threshold 1.6、雪頂色 #e4ebf6，發光物件 emissive 要 ≥2；單字卡長字要自動縮字。
- 2026-11-27 老師核准畫風 K 樣張。
- 2026-11-27 配音：`engine/make_voices.py` → `audio/lines/L01–L24.wav`＋`manifest.json`（edge-tts −20%、WordBoundary 逐字時間；旁白 Jenny、Ken Guy +18Hz、水鈴 Ana、Santa／信 Christopher −12Hz；24 句共 115.9 秒）。
- 2026-11-27 第 1 幕試片 v1：`renders/s01-pilot-v1.mp4`（21.6 秒 1080p）＋`-720p.mp4`。
  架構：`timeline/sXX.json`（句子起點、配樂、音效）→ `scenes/sXX.js`（setup 回傳 frame／cards／title）→ `engine/film.html?scene=sXX[&nosub=1]`（卡拉 OK 依逐字時間、單字卡唸到該字才跳出）→ `engine/mix.py sXX`（公版 Jingle Bells 音樂盒程式合成、配樂 −18 dB、音效程式合成、ffmpeg ebur128 量測＋alimiter 到 −16 LUFS）→ `engine/render.py film.html --query scene=sXX --audio ../audio/mix/sXX.wav`（518 格約 4 分鐘）。
  踩坑：過肩鏡頭會穿進頭裡 → 讀信改第一人稱（該鏡頭藏 Ken 的 neck）；信紙背面要另做一片（DoubleSide 會鏡像）；兩人沿同一條線走會互相擋 → 並肩朝鏡頭走；校名牌被屋簷擋、字要自動縮。
- 2026-11-27 老師要求每句都有動作／插圖 → RDQ `rdq/RDQ-spec-christmas-shot-routing-20261127.md`（confirmed）：每句 2 鏡、說話句 6／11／23 用 Colab H3（先試 23，上限 10 單位）、每 2 幕交逐句抽格表。分類表 `script/逐句分鏡分類_v1.md`；姿勢查證 `research/動作姿勢查證_s01-s03.md`（第 8 句改成踩冰方塊、不踩肩膀）。
- 2026-11-27 第 1 幕 v2（每句 2 鏡）`renders/s01-v2.mp4`、第 2 幕 v1 `renders/s02-v1.mp4`；預覽 `renders/preview-s01-s02-720p.mp4`（39 秒）；逐句抽格表 `renders/review-s01-s02.jpg`（`engine/line_sheet.py`）。嘴型 3 段＝`engine/voice_env.py` 音量曲線＋`kit.js mouthAt()`。
  踩坑：背包太大會擋住手的動作 → 縮 0.7 放桌邊；道具靜止位置＝接觸那一刻的手（在 setup 先算該時間的姿勢再取手的位置）；舉手要舉靠鏡頭那一側，不然被頭擋住。
- 2026-11-27 H3 第 23 句試鏡素材：`h3/L23/first.png`、`last.png`（1536×864，`scenes/h3l23.js`）、`L23_guide.wav`（8 秒、話 0.5–7.1 秒）、`spec.json`（方塊造型鎖）。Colab 餘額 94.14 單位，尚未開機。
- 2026-11-27 老師回饋：單字卡擋臉；第 3 句只有配音聽不懂；map、candy cane 要慢動作特寫；其他句比照 → RDQ `rdq/RDQ-spec-christmas-phrase-visuals-20261127.md`（confirmed）：句子間留 2–3 秒慢動作（全片約 5 分鐘）、23 個關鍵字特寫、抽象片語 3D 動作＋2D 箭頭、H3 改為第 3、6、11、23 句（上限 10 單位）。片語表 `script/逐句片語畫面_v2.md`。
- 引擎新功能：timeline `beats`（慢動作）＋`spotlightFX`（壓暗、金框、標籤）＋`ding` 音效；單字卡在 film.html 先試算整段時間窗、挑不擋臉／不擋重點物件的角落（scene 提供 faces()、avoidObjs()、beatObj()）；同字卡片合併；`arrow2d`、`windLines`。第 1 幕加北極院子（NX=200）暴風雪漩渦、聖誕物品被吹走、小 Santa 從蠟封冒出；第 2 幕慢動作展示物件放在鏡頭前、依大小算距離、depthTest 關閉永遠在最上層。時間對應用 TA(t)（慢動作時演出定住）。
- 2026-11-27 Colab G4 開機兩次都 503 Service Unavailable（不扣單位，餘額 94.14），17:40 左右再試一次。
- 踩坑：Bash heredoc 寫含引號的 Python 會 EOF 失敗 → 改寫成 scratchpad 檔再執行；看門狗要等開機完成再開（先開會立刻回報機器不在）。
- 2026-11-27 老師核准第 1–2 幕新版（s01-v3、s02-v2）。
- 2026-11-27 第 3 幕 `scenes/s03.js`（冰門 DZ=-32，在校舍後 18 格；樓梯＝前一階＋門前兩格高柱；星星凹槽在門正面 DZ+1；紫光用 shader 金白中心＋紫色光束，不做旋渦）、第 4 幕 `scenes/s04.js`（隧道 70 圈方塊、instanceColor 換色、慢動作時速度 0.4；降落森林在 x=300、雪人轉身）。
  踩坑：冰門離校舍太近，鏡頭往後拉會跑進建築物裡（整片灰）；門內光太強會整片白、看不出紫色 → 光照 7、光束不透明度 0.05、顏色偏紫；隧道方塊 HDR 倍率太高會洗白；說話與手部近景的鏡頭要跟著頭／手的世界座標算。
- 2026-11-27 Colab G4 第 4 次也 503（17:45），餘額 94.14，未花費。
- 2026-11-27 第 3 幕 v2：behind the school 改右上角俯視小地圖；purple light 只框門內上半部光（lightMark）。預覽 `renders/preview-s03-s04-v2-720p.mp4`。
- 2026-11-27 KIE 只有 H3 圖片、沒有 H3 影片 → 老師同意說話鏡改 KIE Seedance 2.0 Mini 參考模式、上限 450 點。`engine/seedance_talk.py`（參考圖＝本機首幀＋角色一覽 sample-shotlineup；參考音＝配音前加 0.3 秒；generate_audio 開、成片換回原配音；帳本 `h3/kie_ledger.json`）。第 23 句 480p 試鏡 30.4 點（`h3/L23/seedance_480p_1.mp4`、換回原配音 `L23_seedance_480p_1_review.mp4`）：方塊造型、像素臉保住，Santa 鬍子裡的嘴有開合；畫面比首幀稍微拉近、兩邊小孩被切一點，小孩偶爾也張嘴。
- 2026-11-27 老師核准第 3、6、11、23 句 Seedance；RDQ `rdq/RDQ-spec-christmas-seedance-more-20261127.md`（confirmed）：再加 10 句動作鏡（12、13、15、17、18、19、20、21、22、24）當第 3 鏡、總上限 1400 點。候選表 `script/Seedance候選_v1.md`。
- 2026-11-27 說話 4 句 720p 完成（`h3/L03|L06|L11|L23/seedance_720p_1.mp4`），KIE 累計 336.0 點。已接進 timeline `clips`（s01 19.3、s02 20.1、s04 7.5；from＝鏡頭起點−句子起點＋0.3）。film.html 支援 `clips`（async renderFrame，video seek 後畫進 overlay；檔案不存在就用 3D 佔位）、`&clean=1`（首幀用，不畫疊字）、`&cam=x,y,z,lx,ly,lz`。
- 2026-11-27 第 5 幕 `scenes/s05.js`（深雪層 0.45、loud 聲波、deep 雙箭頭、everywhere 光圈、挖雪方塊、紅緞帶禮物）、第 6 幕 `scenes/s06.js`（主角松樹、馴鹿發抖記號、側面餵糖、馴鹿 deerWalk 帶路、cabinExterior）；共用 `engine/forest.js`。卡拉 OK 太長自動分兩行。
  踩坑：part() 的貼圖繪圖函式要用傳進來的 W、H 畫滿（只畫 16×16 其他是黑的）；大方塊雪層關陰影；餵食鏡頭要從兩人連線的側面拍。
- 動作鏡 480p（13、15、17、18）`engine/seedance_talk.py 480p act …`（首幀模式、不送聲音、鏡頭鎖定；首幀 `h3/<id>/act_first.png` 用 clean＋cam 截）。
- 2026-11-27 老師退件 3 處（第 13 句腳不見、走去木屋穿過樹、餵食看不懂）→ 規格卡 `rdq/RDQ-spec-christmas-s05s06-fixes-20261127.md`（confirmed，1C 2A 3C＋建議 1234）：
  - s05：deep 箭頭與 deep snow 慢動作時雪地剖面（`cutaway()`，雪層切成 4 塊＋雪層貼圖切面＋雪面虛線）；第 13 句 Seedance take 3 提示詞改「每一步整隻腳拔出雪面」。
  - s06 v3（舊版 `scenes/s06_v2_backup.js`）：水鈴轉身、背包甩到胸前拿糖（第 5 句放進她的背包）；餵食接觸點用二分搜尋算（馴鹿脖子角度＋水鈴站位，糖尾端剛好在嘴上，一格一格吃掉）；
    「a sweet treat」慢動作重播（TA() 在 28.9–31.5 演 23.8–24.84 的 0.4 倍）；小路 CatmullRom 繞開樹、腳印、兩人並排；走路先後面跟拍再側拍；L18 句子起點 22.8、整幕 39.0 秒。
    第 18 句 Seedance 改成餵食特寫（首幀 23.4 秒 clean，舊首幀在 `h3/L18/old/`），clip 23.4–25.6。
  - 新工具：`engine/check.py`（穿模／鏡頭在物件裡／臉被擋／contacts 間隙）、`engine/stills.py`（一次抽多張總表）。報告 `renders/check-report-v1.md`（第 1–6 幕）、`renders/check-report-s05s06-v2.md`。
  - 踩坑寫進 `tools/動畫共用踩坑規則.md` 第 20 類，11 份影片 skill 已同步短版。
  - KIE 累計 533.6 點（上限 1400）。
- 2026-11-27 晚：老師核准 720p → `h3/<id>/act_720p.mp4`（L13、L15、L17、L18；L15 只用前 5.4 秒，後面跳鏡）；第 18 句餵食提前 0.4 秒（OFFER 22.6），Seedance 23.0–26.0，走路配「and he takes them」。KIE 累計 746.8 點。
  第 2 幕跑出教室改成先往後退、走桌子旁走道、門洞正中一前一後；第 3 幕起點移出校舍、先排到台階前再直走、水鈴扶台階站位外移、跳下弧線加高、門開時冰台階沉進地面。檢查報告 `renders/check-report-s02s03-v2.md`。
  渲染：s01-v4、s02-v3、s03-v3、s04-v2、s05-v5、s06-v4；預覽 `renders/preview-s01-s06-v1-720p.mp4`（180 秒，−16.3 LUFS）；抽格表 review-s01-s02-v3、review-s03-s04-v2、review-s05-s06-v3。
- **下一步**：老師看第 1–6 幕預覽 → 第 7–8 幕（第 19–24 句）。
  L17 首幀已用新站位重截（14.6 秒，餵食同一側鏡頭；舊的在 `h3/L17/old/`），720p 會用新首幀重新生成。
- 影音不入庫。
- **2026-12-01 查出的錯（11/27 交件說「Seedance 已放入」不對）**：全部渲染檔裡 7 段 Seedance 都停在第 1 格（freezedetect：s01 19.3、s02 20.1、s04 7.5、s05 5.0／22.8、s06 14.6／23.0，共約 27 秒）。原因：render.py／film.html 用的 http.server 不支援 Range，`video.seekable` 是 0、跳時間無效；改成 fetch → blob URL 後可正常跳（已測）。尚未改。
  另外：s06 31.45 秒馴鹿消失（糖吃完時 `Math.max()` 空陣列）；s05 18.3 秒兩句字幕重疊；s02 23.4–24.0、s03 25.1 仍有 0.1–0.2 格穿模；月亮被拉長。
- 2026-12-01 規格卡 `rdq/RDQ-spec-christmas-refine-s01s06-20261201.md`（confirmed：1C 重新分鏡、2D Tripo 道具＋場景＋馴鹿＋三位人物、3C KIE 上限 2,200；不設時程、越快越好；KIE 已儲值，餘額 10,915.5）。
  已修：film.html 影片改 blob 載入＋跳格驗證（停格）、s06 糖吃完馴鹿消失、前後句字幕重疊。新增 `engine/freeze.py`（每段 Seedance 要在動，出片前必跑）。
  重渲 s01-v5、s02-v4、s03-v4、s04-v3、s05-v6、s06-v5；7 段全部在動；預覽 `renders/preview-s01-s06-v2-720p.mp4`。
  Tripo 試樣：信 9b1e2d68…、冰門 fb81beb8…（各 60 點，餘額 15,755 → 15,635，帳本 `tripo/tripo-ledger.json`），方塊風有保住，還沒匯出 GLB；Ken T-pose 定裝圖 `tripo/ref/ken_tpose.png` 等老師核准；對照圖 `tripo/tripo-trial-compare-1201.jpg`。
- **下一步**：老師看預覽、選試樣、核准 Ken 定裝圖 → Ken 模型＋骨架（80 點）→ 18 句新分鏡表 → 其餘模型。

## 12/01 下午：Ken 骨架模型、信封與冰門進場景、18 句新分鏡表
- 老師 12/01 核准 Ken 定裝圖和兩個試樣（「可以，繼續做」）。
- **Tripo**：Ken 模型 60＋Auto Rig（Humanoid＋Mixamo）20，餘額 15,635 → 15,555；今天累計 200 點。帳本 `tripo/tripo-ledger.json`。
  GLB 在 `tripo/glb/`（不入庫）：`ken_rig.glb`（26,892 面、有骨架）、`letter.glb`（29,132 面）、`icedoor.glb`（28,418 面）；`python -I engine/check_glb.py` 對面數。
  下載：Export → Export 後 Chrome 把檔案存成 Downloads 裡的 `*.tmp`（檔頭 glTF），一次抓一個再匯出下一個。
- **引擎新增**：
  - `engine/rig.js`（取自 alone，世界空間旋轉差轉套 Mixamo 動作）；動作檔 `tripo/anim/*.fbx`（idle／walk／run／wave／jump／cheer／sit／sad／lie，不入庫）。
  - `engine/models.js`：`loadProp(url, 高度)`、`matte()`（Tripo 材質金屬度 1，場景沒有環境貼圖會變暗 → 一律改 0）、`splitByCentroid()`（把一整塊模型的門板拆出來）。
  - `engine/rigtest.html`＋`engine/rigsheet.py`：骨架人物檢查圖（`renders/rig-ken-check-2.jpg`）。vendor 補了 GLTFLoader／FBXLoader／fflate／NURBS（從 how-do-you-go 的 three 0.180 複製）。
  - `engine/cast.js`：`loadActor(名字, glb, 高度, 動作)` → `root`（有 `userData.actor`）、`play(動作, 秒)`、`facePoint()`、`palm('Left'|'Right')`；每段肢體掛一個隱形方塊給 `check.py` 用（蒙皮網格標 `noCheck`），`rigsheet.py --proxy` 可以把方塊畫出來看（`renders/rig-ken-proxy.jpg`）。
- **進場景**：`scenes/s01.js` 的信封換成 Tripo 信；`scenes/s03.js` 的冰門換成 Tripo 冰門（高度＝SLOT_Y／0.865，門板範圍 x −0.232～0.22、y 0.08～0.665，兩片可開），抽格 `renders/chk-s03-tripo.jpg`、`chk-s01-tripo.jpg`。第 1、3 幕**還沒重新渲染**。
- **已知問題**：`check.py` 已改成細緻模型（頂點 >3000）用模型自己的頂點判斷，不再把門洞當實心。改完後第 3 幕仍有真的穿過：8.75–13.25 秒 Ken 0.25 格、水鈴 0.34 格（站在門邊，新門框比舊的厚約 0.35 格），24.75 秒起兩人走進門洞時擦到 0.2–0.3 格（門洞寬 1.8 格，舊的 2 格）。照新分鏡重做第 3 幕時把站位往外移、走門洞正中間。報告 `renders/check-report-tripo-1201.md`。
- **新分鏡表**：`storyboard/分鏡表-L01-L18-v2-20261201.md`（每句建立→動作→結果三拍、模型清單、要先查姿勢的鏡頭）。
- **定裝圖**（Codex）：12 張都在 `tripo/ref/`，總表 `tripo/ref-sheet-1201.jpg`。水鈴第一張閉著眼睛，重生成睜眼版（表情貼片要用睜眼當底）。
- **道具模型 10 個已生成並下載**（各 60 點，共 600；餘額 15,555 → 14,955；今天累計 800 點）：馴鹿、雪人、背包、拐杖糖、禮物、星星、松樹、小木屋、地圖、外套，面數都和 Tripo 頁面核對過。總覽 `renders/tripo-props-lineup-1201.jpg`（`engine/proplineup.html`）。
  Tripo 連續排隊：上傳 → Generate → 按圖右上垃圾桶 → `find` 新的 file input → 再上傳；匯出時在右側資產清單點縮圖（不用重新載入頁面）→ Export → 對話框 Export → `python -I engine/grab_glb.py <名稱>`（先 `--mark`）。頁面偶爾會短暫顯示未登入，重新載入就好，不要去按 Sign in。
- **第 1 幕冬天版**：`buildCampus(scene, { winter })` 預設積雪（草地、遠山、屋頂、樹頂、花圃），抽格 `renders/chk-s01-winter-big.jpg`。第 3 幕共用同一個校園，也會變成雪地。
- **還沒做**：水鈴、Santa 的模型和骨架（定裝圖等老師看，160 點）；馴鹿是一整塊，要用 `splitByCentroid` 拆頭頸和四條腿才能動；表情貼片；第 1–6 幕都還沒照新分鏡重做、也沒重新渲染；Seedance 還沒重拍。
- **下一步**：老師核准水鈴、Santa 定裝圖 → 兩個角色模型＋骨架 → 表情貼片 → 照新分鏡重做第 1–2 幕（出無字幕猜句子檢查圖）→ 交第 1–2 幕。

## 12/01 傍晚：水鈴骨架、表情貼片、馴鹿拆件、第 1 幕新版試片（第 1–2 句）
- 老師 12/01 核准水鈴、Santa 定裝圖。**Tripo**：水鈴模型 60＋骨架 20（`tripo/glb/shuiling_rig.glb`，27,196 面）、Santa 模型 60（task `214b1141-e85f-476c-80f7-9d633783e02f`）。
  Tripo 網頁中途有約 20 分鐘顯示未登入（View Plans／Sign in，重新載入也一樣），沒有去按 Sign in；之後自己恢復。恢復後 Santa Auto Rig 20 點＋匯出完成：`tripo/glb/santa_rig.glb`（26,070 面、有骨架），檢查圖 `renders/rig-santa-check-1.jpg`。**Tripo 餘額 14,795，今天累計 960 點。**
- **表情**：`engine/face.js`（`addFace(ch, 'ken'|'shuiling', 高度)` → `set({ eyes, mouth, cold })`）。做法是在臉前面掛一片小平面（跟著頭骨），整塊畫成和模型貼圖一樣的膚色再畫像素眼睛、腮紅、嘴巴；位置用 `engine/facecap.py` 拍的正交頭部圖量（`tripo/face/*.png|json`），膚色用 `sampleAlbedo` 從模型貼圖取。檢查圖 `renders/face-ken-1.jpg`、`face-shuiling-1.jpg`。Santa 進來後要照同樣方法加一組。
- **馴鹿**：`engine/deer.js`（`loadDeer(高度)` → `pose({ neck, turn, legs, bob })`、`walk(ph)`、`muzzle`）。模型頭朝 −X；腿 y<0.245、頭頸 x<−0.03 且 y>0.5。檢查圖 `renders/deer-split-check.jpg`。切口沒有補面，低頭角度大時要從鏡頭確認看不到洞。
- **`engine/cast.js` 補了**：`strideSpeed(動作)`（走路不滑步）、`lookAt(點, k, 最大角度)`、`proxy(部位)`。
- **第 1 幕新版** `scenes/s01n.js`＋`timeline/s01n.json`（20.6 秒，第 1–2 句；舊的 `s01.js` 留著，`buildCampus` 還在那裡）：
  遠景雪地校園＋日出 → 兩人走來（Ken 搓手、牙齒打顫；水鈴在下巴下呵手）→ 校名牌 → 水鈴往天上指 → 信從右上越過頭頂、從 Ken 外側低低滑進手裡 → 拿到胸前 → 信封、蠟封特寫 → 兩人互看。
  **Q 版手臂只有約 0.5 格，舉不過頭**（頭高 1.3 格）：接東西要在胸前、掌心朝上；往上指只能指到頭旁邊，而且要往鏡頭這側指才看得到。飛來的道具不要從鏡頭和臉之間經過。
  自動檢查 0 個問題、手和信間隙 0 公分（`renders/check-report-s01n.md`）；無字幕猜句子圖 `renders/guess-s01n-L01-L02.jpg`。
- 試片 `renders/s01n-v2.mp4`（字幕版）、`s01n-v2-listen.mp4`（聽力版）、`s01n-v2-720p.mp4`；單字卡的 Santa 圖示已換成新模型。
- **還沒做**：Santa 的表情貼片；第 3 句（Santa 回憶）；第 2 幕還沒開始；`s01n` 還沒有 Seedance 鏡頭；等老師看試片。

## 12/01 晚：老師退件「手指穿過信封」→ 改成真實拿法＋穿透檢查
- 老師看 `s01n-v2` 的信封特寫：手指穿進信封，不合物理。原因有三個：① 手只是放在信旁邊，沒有照真實拿法；② `rig.js` 假設 T-pose 掌心朝下，Tripo 方塊角色不是，所以「掌心」對到手的側邊；③ `check.py` 的接觸檢查只量外框距離，手插進去也算「間隙 0、有碰到」。
- 改法（都寫進 `tools/動畫共用踩坑規則.md` §23，並同步到 11 個影片 skill 的短版）：
  - `engine/cast.js`：用骨頭量真正的掌面（`handRest.n`）、手的尺寸（`handSize`）。
  - `engine/rig.js`：`curlFingers(ch, side, [三節角度])`、`splayThumb(ch, side, 度)`。
  - `engine/check.py`：場景可提供 `noThrough(t)` → `[[名稱, 骨架角色, 道具, 容許深度]]`，用蒙皮後的頂點判斷有沒有在道具裡；報告多了「身體穿進道具／沒有穿進道具」。
  - `scenes/s01n.js`：信壓薄（原本 0.2 格厚）；兩手握左右邊緣、四指繞到正面、拇指張開留在背面；手到位後信的位置由兩手實際位置決定；換手時信往前移不往上。
  - `engine/stills.py --cam=x,y,z,lx,ly,lz`：指定鏡頭拍特寫（俯視、側面）。
- 結果：`renders/check-report-s01n.md` 0 個問題，13.00–20.62 秒「沒有穿進道具」。特寫 `renders/chk-grip-2.jpg`（正面）、`chk-grip-top.jpg`（俯視）、`chk-grip-side.jpg`（側面）。試片改版 `renders/s01n-v3.mp4`、`s01n-v3-listen.mp4`、`s01n-v3-720p.mp4`（v2 已刪）。
- 之後每個拿東西的鏡頭（第 4、5、8、15、18、21 句…）都要：查真實拿法 → `noThrough` 掛鉤 → 三張手部特寫。水鈴、Santa 的手也已經用同一套量法（`loadActor` 自動量）。

## 12/01 收工
- 已 commit＋push：引擎新檔（cast／rig／face／deer／models／freeze／check_glb／grab_glb／facecap／rigsheet／rigtest／proplineup）、`scenes/s01n.js`、`timeline/s01n.json`、分鏡表、規格卡、Tripo 帳本和臉部量測 JSON、`tools/動畫共用踩坑規則.md` §23–§24。
- 不入庫（只在 G 槽）：`tripo/glb/*.glb`、`tripo/anim/*.fbx`、`tripo/ref/*.png`（定裝圖）、`tripo/*.jpg`、`renders/`、`audio/`。`.gitignore` 原本有 `!tripo/ref/*.png`，收工時拿掉了。
- 等老師回覆：試片 `renders/s01n-v3.mp4` 的拿信方式和整體方向。

## 12/01 晚（收工後再開工）：老師退件「水鈴的左手穿過頭」→ 身體互穿檢查
- 老師看 `s01n-v3` 第 2 句開頭（約 10–12 秒）：水鈴指天空的左手臂整條穿過自己的頭。上一版交件時我自己寫了「身體互相重疊只用眼睛看過」，沒有補檢查就交了。
- 新增 `engine/solid.js`：每個骨架角色的頭、胸、腰、臀做成實心格點，每格畫面檢查所有角色的手、前臂、上臂、腿有沒有在裡面（自己對自己、角色對角色）。場景回傳 `rigged: () => [ken, sl]`，`check.py` 報告多一段「手腳穿進頭或身體」（4 個頂點以上才算，剛好貼著不算）。
- 第一次跑抓到：水鈴左上臂／前臂／手 10.1–12.5 秒（最多 248 個頂點）、Ken 搓手時右前臂擦到下巴 4 處、Ken 換手時右上臂 1 處。
- 改法：水鈴改成往外、往前、稍微往上指（靠抬頭表示在上面）；Ken 搓手位置降低 0.14 格、往前一點；所有手臂 IK 的手肘改朝下。
- 結果：`renders/check-report-s01n.md` 0 個問題；抽格 `renders/chk-body-1.jpg`；試片 `renders/s01n-v4.mp4`、`s01n-v4-listen.mp4`、`s01n-v4-720p.mp4`（v3 已刪）。踩坑規則 §23.9–23.11，11 個影片 skill 已同步。
- **之後每一幕**：場景一定要回傳 `rigged()`、每個拿東西的鏡頭要有 `noThrough()`；Mixamo 的揮手、歡呼等動作先跑檢查再用。12/01 的修改未 commit。

## 12/01：第 1–2 幕新版完成（第 1–6 句）
- 老師核准 `s01n-v4`（「可以，繼續做」）。新增 Santa 眼睛表情（`face.js` 的 `santa`，嘴在鬍子下，只動眼睛）。
- **第 1 幕第 3 句**（`scenes/s01n.js`，全幕 29.4 秒）：鏡頭推進信裡 → 信紙邊框＝信裡的事 → Santa 喊救命 → 風雪從左邊來 → 禮物、襪子、拐杖糖、星星一個一個飛過鏡頭 → 空雪橇 → 回到兩人擔心。
- **第 2 幕** `scenes/s02n.js`＋`timeline/s02n.json`（20.4 秒）：背包放低在兩人中間；地圖（兩手握邊緣）、外套（兩掌夾住、抱一下）、拐杖糖（單手握桿）各演「給鏡頭看 → 跨一步轉身 → 放進去 → 近看包裡」；背上背包 → 握拳、指門 → 一起跑出門。
- **老師中途退件**：背包沒有背在背上 → `engine/wear.js`（`closedBag`、`wearBag`，每格貼皮膚）。順便修：水鈴後腦勺的第二張臉、飛走的東西互相穿過、字卡跨鏡頭（`timeline.cardEnd`）。
- 新引擎檔：`hold.js`（sideGrip／rodGrip）、`wear.js`、`solid.js`（身體互穿＋道具實心格點）；`check.py` 多 `rigged()`、`noThrough()`（改實心格點）、`gaps()`。
- 檢查：`renders/check-report-s01n.md`、`check-report-s02n.md` 都 0 個問題。渲染：`renders/s01n-v5*.mp4`、`s02n-v5*.mp4`，合併預覽 `renders/preview-s01-s02-v5-720p.mp4`。
- 踩坑 §23.12–23.17，11 個影片 skill 已同步。12/01 未 commit。下一步：老師看第 1–2 幕 → 第 3–4 幕（冰門、隧道；所有角色背著背包）。
- 12/01 再改：自己看俯視特寫發現「沒穿過，但也沒碰到」→ `hold.js` 重寫成頂點接觸解（`solveSideGrip`／`sideGrip`、`solveRodGrip`／`rodGrip`），信、地圖、外套、拐杖糖都改用；`check.py` 多 `touch()`（手到道具頂點距離 ≤2 公分）、`propPairs()`（道具互穿）；背包改成開口的（`models.js` 的 `openBag`）。兩幕 0 個問題，手到道具 0–2 公分。特寫 `renders/chk-s02n-hands.jpg`、`chk-letter-a.jpg`、`chk-letter-b.jpg`、`chk-wear-4views.jpg`。踩坑 §23.18–23.20。
- 已知限制：裝進包裡的外套會縮到 0.7 倍、背上的背包比地上的小（頭太大，背上塞不下地上那個尺寸）；把背包背上去的過程用換鏡頭帶過。

## 12/01 晚：第 3–4 幕新版（第 7–12 句）
- 老師核准第 1–2 幕 v5（「可以，繼續做」）。
- **第 3 幕** `scenes/s03n.js`＋`timeline/s03n.json`（22.8 秒）：高空鏡頭從校舍正面跟到背面（雪地腳印、behind the school）→ 冰門是人的兩倍高（big!）→ 側身用指尖碰冰門、冷得縮手 → 站在有輪子的木階梯上給鏡頭看星星 → 往前按進門頂的星形洞（top）→ 星星亮 → Whoosh! → 門往外開、紫光照在兩人臉上和雪地 → 一前一後被吸進門。新檔 `engine/icedoor.js`、`stairs.js`、`fly.js`。
- **第 4 幕** `scenes/s04n.js`＋`timeline/s04n.json`（18.4 秒）：3/4 側面飛 → 背後看很長的隧道（long）→ 正面 colorful tunnel → 伸手牽住、特寫 tight! → 隧道變冷色、迎面雪花、頭髮結霜、溫度計下降 → 從天上的洞掉下來、屁股著地、雪塊四濺、雪人帽子被震歪 → 轉頭看到旁邊的雪人（next to）。新檔 `engine/clasp.js`（牽手）、`sit.js`（坐地）、`snowland.js`（第 4–6 幕共用雪地森林）。
- **抓到大錯**：`cast.js` 的 `lookAt` 從來沒有作用（四元數自己蓋自己），第 1–2 幕的頭都沒有轉。已改寫（左右角、上下角分開、限制低頭），四幕重跑檢查，第 1–2 幕重新渲染成 v6。
- 檢查：四幕 0 個問題（`renders/check-report-s01-s04.md`）。Ken 坐著時背包離背約 5 公分（容許值放到 5.8 公分，其餘 5 公分）。
- 沒有花 Tripo／KIE／Colab。踩坑 §23.21–23.31。12/01 未 commit。下一步：老師看第 3–4 幕 → 第 5–6 幕。

## 12/01 收工（第二次）：第 5 幕新版做好未渲染，第 6 幕未開始
- 老師核准第 3–4 幕 v1 和第 1–2 幕 v6（「可以，繼續做」）。成片：`renders/s01n-v6*.mp4`、`s02n-v6*.mp4`、`s03n-v1*.mp4`、`s04n-v1*.mp4`；預覽 `preview-s01-s02-v6-720p.mp4`、`preview-s03-s04-v1-720p.mp4`。
- **第 5 幕** `scenes/s05n.js`＋`timeline/s05n.json`（18.6 秒，第 13–15 句）：逆風在深雪裡走、摀耳朵（loud!）→ 雪地剖面、雪到膝蓋（deep）→ 高處橫移＋俯視，聖誕物品半埋在雪裡（everywhere!）→ 兩手一攤找不到 → 雪堆上閃一下 → Ken 跪著把雪往兩邊撥 5 下、雪塊堆在兩旁 → 禮物露出來 → 抱到胸前 → a gift／a red ribbon 特寫。新檔 `engine/kneel.js`（跪、深雪走路、摀耳朵）、`deepsnow.js`（可切開的深雪層）、`probe.py`（在場景頁跑量測／搜尋腳本）。
- 第 5 幕 `check.py` 0 個問題（Ken 跪著時背包離背容許 6.5 公分）；配音已混好（`audio/mix/s05n.wav`，−15.7 LUFS）。**還沒渲染、還沒給老師看。**
- **第 6 幕還沒寫**。已想好的做法：馴鹿用 `engine/deer.js`；鏡頭 A 遠景高松樹＋樹下的馴鹿，兩人從左走進來 → B 側面排開、箭頭 under → C 馴鹿特寫發抖 → D 水鈴拿出拐杖糖（單手握桿，`rodGrip`）→ E 馴鹿低頭咬彎鉤端，糖用裁切平面變短，嘴的位置每格用二分法解脖子角度 → F 馴鹿走在前面帶路、遠處亮燈的小木屋（Tripo `cabin.glb`）。從背包拿糖用換鏡頭帶過。
- 下次開工：① 渲染第 5 幕（`render.py film.html --query scene=s05n …`，字幕版＋聽力版）② 寫 `scenes/s06n.js` ③ 四個檢查＋特寫圖＋猜句子圖 ④ 合併預覽給老師。之後第 7–8 幕（要再花約 240 Tripo 點，先報）、Seedance 重拍、全片、2D 朗讀版。
- 這次沒有花 Tripo／KIE／Colab。踩坑 §23.32–23.36。

