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

## 12/02：第 5–6 幕新版完成（第 13–18 句），等老師看
- 第 5 幕 `s05n` 已渲染（`renders/s05n-v1*.mp4`）。
- **第 6 幕** `scenes/s06n.js`＋`timeline/s06n.json`（18.4 秒）：很高的松樹往下搖、兩人走過來 → 側面排開，箭頭 under，馴鹿抬頭 → 馴鹿特寫：背上積雪、呼白煙、發抖（cold／shaking）→ 水鈴拿出拐杖糖（單手握桿）→ 馴鹿低頭咬彎鉤端，糖變短、冒愛心（sweet!）→ 馴鹿走在前面帶路、回頭看，遠處亮燈的小木屋（a little cabin）。
- 檢查：`renders/check-report-s05-s06.md` 兩幕 0 個問題。預覽 `renders/preview-s05-s06-v1-720p.mp4`；特寫 `chk-s05s06-hands.jpg`；猜句子圖 `guess-L13-L15.jpg`、`guess-L16-L18.jpg`。
- 已知限制：從背包拿糖、馴鹿轉身都用換鏡頭帶過；糖被咬的切面顏色偏淡；馴鹿沒有骨架（頭頸、四條腿各一個轉軸），沒有進身體互穿檢查，只查了和人的距離。
- 沒有花 Tripo／KIE／Colab。踩坑 §23.37–23.40。下一步：老師看第 5–6 幕 → 第 7–8 幕（壁爐、襪子、聖誕樹、木屋室內約 240 Tripo 點，先報）。

## 12/02 下午：第 7–8 幕新版完成（第 19–24 句），等老師看
- 老師核准第 5–6 幕 v1 和第 19–24 句新分鏡（`storyboard/分鏡表-L19-L24-v2-20261202.md`）。
- **Tripo**：壁爐、聖誕襪、聖誕樹各 60 點，共 180 點（分鏡表原估 240 點，小木凳／窗戶／火柴改用程式做，省 60 點）。GLB：`tripo/glb/fireplace.glb`（26,982 面）、`stocking.glb`（27,340 面）、`xmastree.glb`（27,238 面），參考圖 `tripo/ref/fireplace|stocking|xmastree.png`。帳本累計 1,140 點；帳戶餘額 10,595（〈Alone〉也用同一個帳戶）。
- **第 7 幕** `scenes/s07n.js`＋`timeline/s07n.json`（15.8 秒）：門打開只有門口一條雪光（dark）→ 搓手、呵氣、發抖、窗戶結霜、溫度計 cold → Ken 跪著用長火柴伸到木柴（火柴頭和木柴間隙 0 公分），火柴丟進火裡 → 房間由藍變橘、霜融化、兩人伸手烤火、溫度計 warm → 水鈴拿襪子給鏡頭看 → 站上小木凳把襪子掛到掛鉤上（hang）→ 襪子在火的正上方晃（above）。
- **第 8 幕** `scenes/s08n.js`＋`timeline/s08n.json`（24.8 秒）：門板震兩下（Knock!）→ 門打開，Santa 走進來，旁邊標 big! → 雙手放肚子上笑（Ho! ×3）→ 彎腰對兩人說話、張開雙手，兩人拿出找回來的禮物和星星 → Santa 用右手指向角落的聖誕樹（Look!）→ 燈由下往上亮、樹頂星星發光 → 全景 Merry Christmas!。
- 新引擎：`engine/cabinroom.js`（木屋室內、可開的門、warm 0–1 控制冷暖光）、`hold.js` 的 `rodGrip` 加 `pitch`（桿子前傾）。
- 檢查：`renders/check-report-s07-s08.md` 兩幕 0 個問題。預覽 `renders/preview-s07-s08-v1-720p.mp4`；特寫 `chk-s07s08-hands.jpg`；猜句子圖 `guess-L19-L21.jpg`、`guess-L22-L24.jpg`。
- 已知限制：Santa 嘴巴在鬍子下面，第 23 句說話靠之後的 Seedance 說話鏡頭；Santa 指東西是整隻手掌，沒有只伸食指；燈泡是程式方塊點在樹的表面；Ken 跪著點火時背包離背容許 6.5 公分。
- 踩坑 §23.41–23.46。下一步：老師看第 7–8 幕 → Seedance 重拍（第 3、6、11、13、15、17、18、23 句，480p → 老師看 → 720p，KIE 累計 746.8／2,200）→ 3D 全片（字幕版＋聽力版）→ 2D 朗讀版。

## 12/02：全校帶練版（圖字卡句子重播）
- 老師核准第 7–8 幕 v1。規格卡 `rdq/RDQ-spec-christmas-word-replay-20261202.md`（confirmed：1A 句子後緊接重播、2B 大字卡＋單字配音＋句子重播、3C 另做帶練版、5 項建議全採）。
- 圖字卡 8 張：Santa（第 2 句）、a candy cane（5）、a star（8）、a snowman（12）、a gift（15）、a reindeer（16）、a stocking（21）、Christmas tree（24）。
- 成品：`renders/practice-v1.mp4`（1080p，3 分 46 秒，−16.0 LUFS）、`practice-v1-720p.mp4`（66 MB，超過 30 MB）；8 段抽格 `renders/chk-practice-replays.jpg`。
- 每段重播：插在該句說完、圖字卡特寫結束後 → 大字卡置中停 2.2 秒（背景變暗模糊，配音唸單字，叮一聲）→ 該句重播（角落「Again! Say it together!」、字幕只把目標單字放大變色跳動）。
- 程式：`engine/practice.py`（`--plan` 只列時間、`--skip-overlays` 只重組）。底片用各幕字幕版；重播段用聽力版＋透明疊字（`film.html?ovonly=1` 的 `practice()`）；聲音剪該幕最後混音、單字從同一句配音剪。`kit.js` 的 `karaoke` 多 `emph`，`wordCard` 可以放大。
- 第 7 幕「a stocking」標籤蓋到 above 箭頭 → 箭頭移到火的左半邊，重渲 `s07n-v2*.mp4`（原字幕版、聽力版只有這裡改）。
- Seedance 換進各幕後，改 `practice.py` 的 `SCENES` 檔名再跑一次（約 10 分鐘）。踩坑 §23.47–23.49。
- 老師 12/02 核准全校帶練版 `renders/practice-v1.mp4`（「全校帶練版可以」）。接著要在結尾後加彩蛋（聖誕樹一連串鋪陳＋年輕聖誕老公公說 HO! HO! HO! Merry Christmas and Happy New Year!，之後家長會長扮聖誕老公公進場發糖果）→ 先跑 RDQ。
- 彩蛋 RDQ：老師答 1B（樹在校園）、2A（新做年輕版方塊 Santa，Tripo 約 80 點）、3B（用片中 Santa 聲音）、4A（程式編曲），建議 1–4 採納、5 改成倒數 10→1。規格卡 `rdq/RDQ-spec-christmas-easter-egg-20261202.md`（draft，等老師確認）。群育館資料：iPlay 13135（羽球、桌球館）、2018 年整建落成；照片看到綠色球場地板、木頭舞台、紅布幕、二樓走廊白欄杆；老師會補拍 4–5 張照片。
- 老師 12/02 確認彩蛋規格卡（「照這份開始」），改成年輕 Santa **短的白色鬍子**、看得到嘴巴；群育館照片和影片在 `C:\Users\User\Downloads\12 Christmas\群育館`。規格卡改 confirmed。

## 12/02 下午：彩蛋〈Santa's Surprise〉分鏡 v1＋年輕 Santa 定裝圖（等老師看）
- 老師照片／影片（`C:\Users\User\Downloads\12 Christmas\群育館`，6 張＋84 秒）只當參考、不入庫。老師要求：**群育館的打造細節全部照這些照片和影片**。
- 看照片得到的重點：外牆紫紅、屋頂邊淺藍灰帶、藍框粉紅菱形、波浪壁畫、紅磚路＋黃綠樹叢；正門 4 階石階、灰色水泥雨遮、鋁框玻璃門（左扇白色下半板）；**一進正門左手邊就是舞台**（正門在觀眾看過去的舞台左前方）；深綠球場＋紅棕外圈地板；舞台木紋前板、酒紅絨布幕＋金色流蘇、波浪垂幔；三面二樓走廊（咖啡色欄杆、米黃帶＋壁扇），後方二樓綠橘藍階梯座椅；白色方格天花板＋圓罩吊燈。校園防災地圖：體育館（群育館）在校園西側、正門朝東對著操場。
- 分鏡表 `storyboard/分鏡表-彩蛋-v1-20261202.md`（E01–E16，約 1 分 57 秒；含群育館細節對照表、真實姿勢檢查點、配樂表）。參考照片總表 `renders/egg-ref-photos.jpg`（①–⑩）、俯視配置 `renders/egg-layout-v1.png`。
- 年輕 Santa 定裝圖（Codex，參考圖＝`tripo/ref/santa_tpose.png`）：`tripo/ref/young_santa_a.png`（白頭髮、短白鬍子、膚色手）、`young_santa_b.png`（咖啡色頭髮、短白鬍子、紅手套）；對照 `renders/egg-santa-options.jpg`。提示詞在 `C:\tmp\xmas-egg\santa\young_a.txt|young_b.txt`。
- 等老師：選 A／B、確認會長從正門進場、分鏡 OK → Tripo 模型＋骨架（約 80 點）→ 群育館程式場景（先交和照片同角度的對照圖）→ 試片。
- 老師 12/02 選定裝圖 B（咖啡色頭髮、短白鬍子、紅手套）；會長從正門（舞台旁玻璃門）進場；E13 改 3×2 區（前排 1–3、後排 4–6 年級）；E16 停 30 秒以上、換另一首聖誕配樂（用〈Deck the Halls〉）。分鏡表、規格卡已改（rev 2）。
- **Tripo**：年輕 Santa（定裝圖 B）模型 60＋Auto Rig（Humanoid＋Mixamo）20＝80 點，task `cd27cc75-c9c9-434f-a701-1f8336a32270`，`tripo/glb/young_santa_rig.glb`（28,180 面、有骨架，和 Tripo 頁面核對過）。帳本累計 1,220；餘額 10,515。骨架檢查 `renders/rig-ysanta-check-1.jpg`（idle、走路、揮手、歡呼都正常；`engine/rigtest.html?who=ysanta`）。臉上的笑嘴是貼圖畫死的，說話時要照 Ken 的做法加臉部貼片。
- **群育館**：`engine/qunyu.js`（`buildQunyu(scene)` → `{ group, set({dim, door}), leaves, ext, decor }`；用公尺蓋、整組乘 `U = 1.6`；`HALL` 尺寸、`toWorld()`）。檢查場景 `scenes/egg_hall.js`＋`timeline/egg_hall.json`（每 1 秒一個和照片同角度的鏡頭）。照片對照 `renders/egg-hall-compare-v4.jpg`（左照片、右方塊版）。
  已照照片做：深綠球場（白線羽球場 3×2、黃線排球場）＋紅棕外圈、舞台前一大片紅棕；舞台木紋前板（兩端弧形）、酒紅絨布幕＋金流蘇、波浪垂幔、兩側紅布幕、白色投影幕、壓克力講台、木講桌、舞台前白櫃子和小木椅；三面二樓走廊（米黃帶＋壁扇、咖啡色細欄杆）、後方綠橘藍座椅、白圓柱；長牆深咖啡方柱、上下兩層窗＋米色窗簾、冷氣、喇叭、白鋁門＋綠色出口燈；白色方格天花板＋圓罩吊燈；正門（4 階石階、灰色雨遮＋燈管、鋁框玻璃門左扇白下半板、右扇可開、窗簾、紫灰柱）、紫紅外牆、淺藍灰屋頂帶、藍框粉紅菱形、波浪壁畫、白鐵窗、紅磚路、黃綠樹叢。國旗位置改成花圈（規格卡）。
  還沒對好的：地板沒有照片上的反光；舞台旁紅布幕在照片③比較寬；照片②左上的白色弧形天花板只做了走廊端的弧；正門外樹叢照片沒有（從影片路旁借來）。
- 踩坑 §23.50–23.52（照片同角度對照圖、半球光把天花板染色、ACES 讓暗紫紅變大紅），11 個 skill 短版已同步。
- 下一步：老師看群育館對照圖 → 72 個方塊小朋友（盤腿坐，先查姿勢）、7 棵樹、年輕 Santa 臉部貼片 → 彩蛋分鏡試片。
- 老師 12/02 看群育館對照圖：「可以，繼續做」。
- **盤腿坐**（查證：屁股貼地、兩膝往外而且低、小腿在前面交叉、腳收向另一腿、手放膝蓋、背挺直）：
  - `engine/crowd.js`：程式方塊小朋友 `makeKid(seed, 大小)`（`set({ turn, clap, cheer, t, mood })`，轉頭、拍手、舉手歡呼、張嘴）；`buildCrowd(scene, { front, facing, skip })` 排 3×2 區（前排 1–3、後排 4–6 年級，每年級 3 寬 × 4 深，年級越小越小隻），回傳 `{ kids, seats }`。
  - `engine/crossleg.js`：骨架角色盤腿 `solveCross(ch)`（屁股貼地、小腿和腳不穿地，回報 `rep`）→ `crossPose(ch, G, { x, z, yaw })`；`crossReport(ch)`。Ken 量到：屁股 −0.02、小腿 +0.016、腳 −0.002、手 +0.083（單位）。
  - 水鈴的膝蓋在裙子下、幾乎貼地，手也放膝蓋上；試過把手往上放到腿上，結果浮在空中，已改回。
  - 檢查場景 `scenes/egg_sit.js`＋`timeline/egg_sit.json`；總表 `renders/egg-sit-check-v1.jpg`（Ken、水鈴坐在 5 年級那區第一排，單獨看正面／側面／背面，方塊小朋友特寫，鏡頭 A、B，俯視）。
- **7 棵主題樹** `engine/themetrees.js`：`makeThemeTree(kind, { h, n })`，底是 Tripo 雪松 `pinetree.glb`，裝飾用已買的模型做 InstancedMesh（聖誕襪、拐杖糖、小雪人、星星、小馴鹿、禮物），鈴鐺用程式方塊（金色＋紅蝴蝶結）；約 72 個、七成在對著路的那面、只放在每層樹的側面；彩燈＋樹頂星星，`set({ light, t })` 由下往上亮。禮物樹下面再堆 6 個大禮物。檢查場景 `scenes/egg_trees.js`（群育館外紅磚路、`TREE_Z` 從遠到近排到正門）；總表 `renders/egg-trees-check-v1.jpg`。
  - 踩到：沒有貼圖的材質（鈴鐺）發光時 emissive 用白色會變成白白的 → 用自己的顏色。裝飾一開始太小太少（看不出「掛滿」），改成大而多、集中在對著鏡頭那面。
- 紅磚路改成交錯排的磚＋薄雪（遠看有點花，正式鏡頭再調）。
- 這一輪沒有花 Tripo／KIE／Colab。
- 還沒做：方塊小朋友轉頭／拍手／歡呼的動作檢查；Ken、水鈴坐著時背包怎麼放（預計繼續背著，正式鏡頭要做穿透檢查）；年輕 Santa 的臉部貼片；配樂；彩蛋試片。
- 老師 12/02 看盤腿坐和 7 棵樹：「可以，繼續做」。
- **彩蛋試片 E13–E16**（`scenes/eg13.js`＋`timeline/eg13.json`，45.2 秒）：全校坐好、舞台右前方大樹（`makeThemeTree('all')`，7 種裝飾）由下往上亮 → 8.0 燈暗、雪橇鈴、全校轉頭看正門 → 9–18 秒大數字倒數 10→1（Comic Relief、一聲一鼓）→ 15.6 門外玻璃後看到 Santa → 19.0 兩扇玻璃門往內開、鼓＋鈸＋大和弦 → Santa 右手拉著袋口、袋子拖在身後地上走進來（走路動作 1.5 倍、腳不滑，27.45 秒到）→ 袋子立在右前方、鬆手、袋口打開露出 1–6 年級糖果 → 29.9「HO! HO! HO! Merry Christmas and Happy New Year!」（卡拉 OK、嘴巴會動）：HO 張開雙手、後半句揮手；全校舉手、拍手；Ken、水鈴肩膀高度揮手；33.2 起彩帶和雪花 → 37.2〈Deck the Halls〉停在畫面。Ken、水鈴走進館裡坐下那一段不在這次試片。
- 新檔：`engine/sack.js`（大紅袋＋6 小袋糖果、數字牌 Comic Relief）、`engine/eggmusic.py`（〈We Wish You a Merry Christmas〉〈Deck the Halls〉程式編曲：音樂盒、鐘琴、低音、弦樂墊、雪橇鈴、鼓、銅管和弦）、`engine/eggmix.py`（timeline 的 `egg.music`／`egg.sfx` → `audio/mix/eg13.wav`，說話時配樂低 18 dB，−16 LUFS）、`engine/make_egg_voice.py`（`audio/lines/E01.wav`＋manifest；送 TTS「Ho, ho, ho!」、顯示「HO! HO! HO!」，6.91 秒）。`face.js` 加 `ysanta`（只貼嘴巴那塊，八字鬍和下巴鬍子在前面）；`facecap.py` 加 ysanta 取樣點；`qunyu.js` 門檻和地板一樣平、`set({ doorL })` 兩扇門一起開。
- 檢查 `renders/check-report-eg13.md`：手腳穿頭／身體穿道具 0；只剩「Ken、水鈴 ← strap 深 0.16／0.13 格」：坐著不動時背帶被當成固定物件，特寫 `renders/chk-eg13-strap-back.jpg` 是背帶貼在肩上、背包底部靠地。
- 改過的坑（§23.53–23.58）：扛肩、舉雙手都會穿過 Q 版大頭 → 拖袋子、肩膀高度揮手；袋口用握桿法握上端；袋子放右前方、轉的路線往外繞、鬆手後先抬手；Santa 第一版 30.6 秒才走到（台詞已開始）→ 走路 1.5 倍、停在舞台左前方（x −5 m）、台詞延後到 29.9。
- 這一輪沒有花 Tripo／KIE／Colab。
- 試片 `renders/eg13-pilot-v1.mp4`（1080p，45.1 秒）＋`eg13-pilot-v1-720p.mp4`（10.8 MB）；抽格 `renders/chk-eg13-pilot-sheet.jpg`。freeze.py 沒有停格、整段 −16.0 LUFS。聲音我沒有實際聽過。等老師看。

## 12/02 傍晚：彩蛋全段製作中（老師要關機，先交接）
- 老師看完試片 eg13：「可以，繼續做」→ 開始做全段。
- **完成**：
  - `engine/eggwalk.js`：`makeWalker(ch, 路線點, { t0, rate, ph })` → `pose(t, { idleT, endYaw })`，照走路動作的步幅速度走、腳不滑。
  - `scenes/egA.js`＋`timeline/egA.json`（E01–E03，13.0 秒）：北極小木屋（Tripo cabin，高 9，門在 +z 面、中間偏左；不用轉）門口聖誕老公公揮手，Ken、水鈴在右前方揮手道別後走開 → 剪接到雪地冰門前（`iceDoor`，x −11）→ 門開紫光、兩人擋光 → 被吸進門 → 彩色隧道（x=500，兩人飛向鏡頭）。抽格 `renders/chk-egA-v1.jpg`、`chk-egA-v2.jpg` 看過，可以。
  - `scenes/egB.js`＋`timeline/egB.json`（E04–E12，約 56.7 秒）：冰門立在紅磚路起點（z 28.5 m）兩人飛出來落地 → 沿路走過 7 棵樹（亮的時間 LIGHT＝9.53、14.84、20.16、25.47、30.78、36.09、41.41 秒），輪流用靠樹那側的左手指、轉頭看 → 45.0 秒剪接到正門前、走到石階前。路對面加了米白色三層教學大樓（遠景）和一排松樹。
- **做到一半（下一步從這裡接）**：
  1. egB 最後一次改了「樹亮時的近景」鏡頭（改從建築那側低角度看樹、兩人在前景）和遠景松樹位置（x −34 m），**還沒抽格確認**：跑 `python -X utf8 stills.py egB 10.2 20.8 31 41.9 --out ../renders/chk-egB-v3.jpg --w 640 --cols 4`。上一版 `chk-egB-v2.jpg` 的問題：近景被下一棵樹擋住、松樹太近。
  2. egC（E13 前段，約 6 秒）：館內看正門，Ken、水鈴走進來往座位走 → 剪接到 eg13（已坐好）。還沒寫。
  3. eg13 的 E16 停在畫面要延長到 30 秒以上（現在 37.2–45.2 只有 8 秒；改 `T.end`、`timeline/eg13.json` 的 dur 和 deck 段）。
  4. 配樂：整段彩蛋一條連續配樂（egA＋egB 用〈Jingle Bells〉，每棵樹亮時加一種樂器＋叮一聲；冰門 whoosh、隧道 sparkle），在 `engine/eggmusic.py` 加 JINGLE 旋律（G 大調副歌 16 小節、120 BPM）和分層；做一個整段的混音（egA＋egB＋egC＋eg13 接起來的時間軸）。
  5. 每段跑 `check.py`、`freeze.py`，渲染 egA、egB、egC、eg13，接起來 → 獨立彩蛋影片＋接在全校帶練版後面（practice-v2），1080p＋720p。
- 這一輪沒有花 Tripo／KIE／Colab。全部還沒 commit（從 6176b8b 之後都沒 commit）。

## 12/03：彩蛋全段（開工後）
- 校園段近景改從建築那側低角度看樹（`chk-egB-v4.jpg`），路對面加米白三層教學大樓＋松樹。
- 新場景 `scenes/egC.js`＋`timeline/egC.json`（6.5 秒）：從全校後方看正門，兩人從門口走進來沿舞台前面走（`chk-egC-v2.jpg`）。
- eg13 停在畫面延長到 32 秒（`T.end` 69.2）：三個鏡頭（全校後面推近 → 舞台左前方看 Santa、袋子、全校、大樹 → 後方看台全景推近）；Santa 左右手每 8 秒輪流揮（不揮的右手垂在身旁、不碰袋子）；Ken、水鈴每 10 秒揮一次；彩帶只在舞台前落、一半落地一半每 11 秒再落（`chk-eg13-hold2.jpg`）。
- 配樂（`engine/eggmusic.py`）：加〈Jingle Bells〉副歌、`layered()` 一層一層加；旋律和和弦先用工作流程請兩個代理人對公版樂譜核對：Jingle Bells 全對；We Wish You 最後一小節改 2 拍、和弦 B7｜Em｜C→D7；Deck the Halls 和弦 D7→G、G→A7、C→G 在小節中間換。
- `engine/eggwalk.js` 加 `armsOut`（背背包走路上臂外張，修好前臂打到背包）；北極段舊聖誕老公公改 IK 揮手（wave 動作會碰到頭）、擋光手離臉遠一點、隧道頭不要抬太高。
- 整段混音 `engine/eggfull.py`（一條 Jingle Bells：樹 1–7 依序加鐘琴、低音、雪橇鈴、弦樂墊、鼓、銅管、高音鐘琴＋叮；冰門 whoosh、隧道 sparkle；eg13 照它自己的 egg.music/sfx；接四段無聲影片）；交件 `engine/eggpack.py`（帶練版 v1＋彩蛋＝practice-v2，各出 720p）。
- 檢查：四段手腳穿頭、身體穿道具都是 0；剩「臉被擋住」短暫前後遮擋（走路經過、門框）和 eg13 坐著時背帶（已知）。
- 進行中：背景渲染 eg13 → egA → egC → egB 無聲影片（`renders/<段>-silent.mp4`），完成後跑 `python -X utf8 eggfull.py` → `eggpack.py`。

## 12/03 晚：審片後全部修正、重新出片（等老師看）
- 第一版出片後請審片工作流（兩個代理人各看總表、都同意才算）挑出 10 個問題，加上探針、穿透檢查又抓到 3 個，全部修完：
  - **袋子浮空（第一版就有）**：放手後袋子位置還跟著手算，離地 35 公分 → `eg13.js` 用 `SACK0` 存放手那一格的袋子和袋口，之後固定；拖地時修 4 次讓袋角不陷地。
  - 放手 → 手指張開、手往上往身體收 → 0.45 秒後（`OPEN2`）袋口才打開、糖果袋出現，接 HO HO HO；HO 每一聲上身後仰、手抖（`laugh`），鏡頭 29.6–37.2 慢慢推近。
  - Santa 右手：握點 `hold 0.13`；垂手放大腿前面、手肘往後（pole 隨 `lw` 變）、揮手和垂手之間往前繞；袋子立在右後方 `D(-0.95,0,-0.3)`。
  - `noThrough` 把袋子拆成袋身／收口／糖果袋三塊（檢查程式的實心格點會把隱藏的部分也算進去 → 假警報）。
  - 北極：冰門光柱關掉（`icedoor.js` 回傳 `beams`）；道別改從 Santa 身邊拍兩個小朋友的臉，揮手張開手（`restLocal`）。
  - 校園：紅磚地外再鋪 320×400 公尺（遠景不浮空）；兩人間隔 1.8 公尺、只有水鈴指樹、仰角近景頭最多抬 10 度；近景鏡頭往前移（不互擋）；最後走向石階水鈴落後 1.8 公尺、鏡頭慢慢推近；水鈴晚 0.25 秒從門後出來、穿門時手收著。
  - 群育館：大樹亮起切近景（3.0–6.8 秒）；壓克力講台移到 x −1.4（不在 Santa 頭後面）；中景鏡頭抬高。
- `check.py` 新增 `--t0 --t1`（只查一段時間）。四段檢查：穿透 0；剩坐著背帶（已知）、玻璃門擋臉（已知）、冰門出來前後遮擋 0.5 秒（自然先後出門）。停格：0。
- 只重畫改到的時間再接回：eg13 29.0–37.2（第 696–892 格）、egB 45.04–53.5（第 1081–1283 格），接縫比對差異 < 1.5/255。
- 成品：`renders/egg-full-v1.mp4`（142.21 秒、−15.8 LUFS、258 MB）＋`-720p`（73.2 MB）；`renders/practice-v2.mp4`（368.33 秒、414.8 MB）＋`-720p`（143.9 MB）。都超過 30 MB → 桌面版看。審片總表 `C:\tmp\xmas-egg\review2\`。
- 踩坑規則 §23.64–23.72 已寫進總規則和 11 份影片 skill 短版。
- 下一步：老師看彩蛋和帶練版 v2 → 之後 Seedance 重拍（第 3、6、11、13、15、17、18、23 句；KIE 746.8/2,200）→ 全片 → 2D 朗讀版。程式未 commit（上次 6176b8b）。


## 12/03 上午：交片前最後一輪（用量到上限，做到一半）
- 已完成：四段重畫＋合併打包（egg-full-v1 142.21 秒 −15.8 LUFS；practice-v2 368.33 秒；各 1080p＋720p）；停格 0。北極段松樹移開（`egA.js` pines 四棵改位置），egA 已重畫、檢查 0。
- 獨立審片（10 個代理人，結果 `C:\tmp\xmas-egg\fix4\review3.json`、裁切 `C:\tmp\xmas-egg\review3\crops\`）確認的問題：走路／待機手指握拳（Ken、水鈴，北極、校園、群育館走進來）；水鈴走向群育館時腳離地（59–64.5 秒）；遠處冰門疊在水鈴頭旁（校園低角度鏡頭）；遠景地面波紋；Santa 嘴巴像貼片（嘴角黑色楔形）；字幕蓋到 Santa 靴子。
- 做到一半：`engine/eggwalk.js` 新增 `openHands()`（走路、待機時手指回到張開的靜止手形），egA 待機也加了；北極抽格確認手已張開。**egB、egC 還沒抽格確認、四段都還沒重跑 check.py 和重畫**（打開手指後要查手有沒有插進大腿／裙子）。
- （12/03 中午接續）全部修完：
  - 手：`eggwalk.js openHands()`，egA 待機也呼叫；egB、egC 抽格確認手張開。
  - 浮空：量到腳底離地 0±1 公分（C:/tmp/xmas-egg/fix4/feet.js），是陰影 bias 太大、腳下的地是亮的 → 新檔 `engine/campusfix.js`：`contactShadow`（bias −0.00008、normalBias 0.02）、`footShadows`（每隻腳下柔和接地陰影）、`farTiles`（鋪很多次的貼圖縮小用 mipmap＋各向異性，遠處不再波紋）；egB、egC 都套用。
  - 冰門：egB 兩人出來後（walk0＋0.6～1.8 秒）魔法門縮小消失，低角度鏡頭不再疊在水鈴頭旁。
  - Santa 嘴巴：`face.js` ysanta 貼片 rect 加寬成 [846, 826, 1110, 934]，3/4 側臉的黑色楔形不見；右嘴角仍有一條很淡的線（小，未處理）。
  - 檢查：egA 0；egB 只剩飛出冰門 0.25–0.75 秒水鈴被 Ken 擋（已知）；egC 只剩走進門 0.25 秒門框擋臉（已知）。四段重畫，接著 eggfull → eggpack。
  - 踩坑規則 §23.90–23.93 已寫進總規則和 11 份影片 skill。
- 踩坑規則 §23.88–23.89 已寫進總規則與 11 份影片 skill。沒有花 Tripo／KIE／Colab。全部未 commit（上次 6176b8b）。
- 12/03 13:37 出片完成（等老師看）：`renders/egg-full-v1.mp4`（142.21 秒、−15.8 LUFS、213.4 MiB）＋`-720p`（60.8 MiB）；`renders/practice-v2.mp4`（368.33 秒、369.3 MiB）＋`-720p`（131.4 MiB）；停格 0；抽格總表 `renders/chk-egg-full-v1-final-sheet.jpg`、逐段抽格 `C:\tmp\xmas-egg\review4\`；檢查報告 `renders/check-report-eg*.md`。沒有花 Tripo／KIE／Colab。未 commit。
- ✅ 12/03 老師：彩蛋（egg-full-v1）和全校帶練版 v2（practice-v2）定案。下一步：2D 版（規格見最上面「規格」與 RDQ 11/27；開工前再確認細節）。

## 12/03 下午：2D 朗讀版 RDQ（等老師確認）
- 老師選 1C（扁平上色＋描邊繪本風、每句一頁＋小動作）、2B（24 句＋8 單字重播，不接彩蛋）、3C（手動／自動可切＋← 上一句），四項建議全收（字幕 88 px 分色、單一離線 HTML、每句前 0.5 秒說話者頭像、速度 1.2／1.5／2）。
- 規格卡 `rdq/RDQ-spec-christmas-2d-reading-20261203.md`（status: draft），已貼給老師，等「照這份開始」。畫法假設：同一組方塊模型改扁平色＋黑描邊（不用 AI 生圖），先交第 1、6 句 2 頁樣張；備案 Codex 重畫。
- 老師 12/03 先關機半小時，回來後從「等確認規格卡」接續；還沒開始做，沒有背景工作在跑。

- 12/03 傍晚：2D 版第 2 輪（KIE）1B 11 句（3、6、9、10、12、13、17、20、22、23、24）、2D 上限 1,500、3A、4A＋建議全收；第 3 輪（老師要有配音版＋沒有配音版、畫面一樣）1A 慢速配音共用時間軸、2B 第 6、11、23 句貼模型畫的張嘴版、3B 兩個 HTML＋建議全收；拿掉時程。
  規格卡改 3 版（3 角度檢查＋反向核對 29 條成立已併入：速度以 1.5＝標準、嘴巴貼片不用 KIE 對嘴、KIE 裡不拿東西、手不過肩、慢速配音另存 audio/lines-slow/、停格與響度驗收），等老師確認；還沒開始做，沒花點數。
- 12/03 晚：老師推翻「有配音版＋沒有配音版」兩版做法 → 只做一版：同一句播兩次，第一次有旁白或說話聲音，第二次是給學生帶念的卡拉 OK 字幕。規格卡第 3 版作廢，重新訪談中（KIE 1B／1,500／3A／4A、畫風 1C、播放器 3C 等前兩輪答案沿用）。
- 12/03 晚：第 4 輪 1C（兩次都有卡拉 OK）、2A（第一次用 3D 版現有配音 audio/lines/）、3B（第二次同動作原速重播後停最後一格）、4A（不做單字重播）＋建議全收（Your turn 0.8 秒、手動空白鍵分兩段、第二次目標單字放大、全體學生圖示）。新規格卡 `rdq/RDQ-spec-christmas-2d-readtwice-20261203.md`（draft，約 5:50，KIE 預估約 800／1,500），等老師確認；還沒開始做，沒花點數。
- ✅ 12/03 晚老師確認 readtwice 規格卡（confirmed）→ 開始關卡 1：第 1、11 句「播兩次」樣張＋Shuiling 張嘴貼片。

## 12/03 晚：2D 朗讀版關卡 1（第 1、11 句「播兩次」樣張）
- 新程式（engine/）：`flat.js`（扁平上色＋墨線＋紙紋；人物 setSoft 只描外框）、`pages2d.js`（每頁鏡頭、tMax、跟拍 track、雪／隧道光點）、`read2d.html?page=L01`（一頁：頭像 0.5 秒 → 配音＋卡拉 OK → Your turn 0.8 秒 → 無聲 1.5 倍卡拉 OK）、`read2d-ov.js`（字幕 88 px 分色、斷行、頭像、Your turn、snow2d、stream2d）、`mix2d.py`（配音、−18 dB、第二次配樂＝人聲 1/4、叮聲、−16 LUFS 自動校正）、`stills2d.py`（試鏡頭）、`subcheck2d.py`（字幕擋人檢查）、`sample2d_check.py`（總表＋停格＋響度）。`render.py` 改用 shutil.move（C:／G: 跨磁碟搬檔會失敗）。
- 老師看試鏡圖退 2 處，已修：①字幕擋住人物 → 第 1 句改跟拍、第 11 句鏡頭拉遠，兩頁整段每 0.25 秒量過人物全身在字幕框上緣之上；②臉和手的黑雜線 → 臉部貼片進描邊圖、人物只描外框。已寫進共用踩坑規則第 26 類＋11 個影片 skill。
- 嘴巴：用模型本來的像素臉嘴型（3D 版已核准、照配音音量開合），第二次播放自動閉嘴；和規格卡寫的「Codex 畫張嘴貼片」不同，交樣片時要跟老師說明，可改回 Codex 版。
- 第二次播放配樂＝人聲音量 1/4（比第一次的 −18 dB 大 6 dB）；第一次 −18.0 dB、響度 −16.1／−16.3 LUFS。
- 12/03 晚：關卡 1 樣片交老師：`renders/2d-samples/L01-readtwice-sample-v1-{1080p,720p}.mp4`（11.9 秒，−16.1 LUFS）、`L11-…`（14.4 秒，−16.3 LUFS）、總表 `readtwice-sample-v1-sheet.jpg`；停格檢查無、字幕擋人檢查通過、第 11 句嘴巴只在第一次動、空著的手都張開。等老師看：嘴巴做法（像素臉 vs Codex 貼片）、第二次配樂音量。通過後關卡 2：第 9 句 KIE 480p 試拍（約 20–25 點）。
- 12/03 晚：關卡 1 老師選 A（通過）→ 關卡 2 第 9 句 KIE 480p 試拍（參考模式：扁平首幀 h3/2d/L09/first.png＋h3/2d/cast_flat.png），程式 `engine/seedance2d.py`（同一本 h3/kie_ledger.json，kind='2d'；2D 上限 1,500、總上限 3,700）。結果 `h3/2d/L09/kie_480p_1.mp4`，花 22.8 點（2D 累計 22.8、全部 769.6）。畫風保得住，但構圖被重排：孩子變大、腳在字幕帶裡；把角色圖的石板路搬進來；3.5 秒後鏡頭在動；孩子往門走而不是退一步 → 不能用。建議改首幀模式重拍一次（約 22.8 點），等老師決定。比較圖 compare_480p_1.jpg、抽格 sheet_480p_1.jpg。踩坑 §26.5。

## 12/03 晚：字幕下移 44 px（這部影片例外）＋人物放大＋第 9 句首幀模式重拍
- 老師用 RDQ 決定（`rdq/RDQ-spec-christmas-2d-subdown-L09retake-20261203.md`，confirmed）：1B 字幕框底邊離畫面底邊 **40 px**（兩行框上緣 y 776、一行 y 886）；2A 第 9 句改首幀模式 480p；3A 每頁人物放大、第 1、11 句重渲 v2。
- ⚠️ **這部影片（2D 朗讀版）例外**：只改 `engine/read2d-ov.js` 的 `SUB.bottom = 40`；共用規則（字幕底邊至少 84 px）和其他影片都不變。關卡 6 教室投影時看字幕底邊有沒有被切到，被切到就退回 56 px。
- 重新取景：`engine/fit2d.js`（用 `probe2d.py fit2d.js Lxx "window.FIT_LIM={...}"` 跑；搜尋視角倍率、看的高度、往前推近，條件是人物外框整段在字幕上緣 10 px 以上）。新鏡頭寫在 `pages2d.js`（行尾註解留 v1 鏡頭）：
  - 第 1 句：fov 40→35.2、看的高度 +0.15 → 人物外框高 501→574 px（+15%），最低 757（字幕上緣 776）。
  - 第 11 句（一行字幕）：fov 40→35.2、看的高度 +0.35 → 537→614 px（+14%），最低 857（上緣 886）。
  - 第 9 句：鏡頭往前推近 6 m、fov 29→44.1 → 396→469 px（+18%，看得到的身高約 +12%），門和星星完整（最高點 y≈50）。3D 畫面 0.55 秒後會換成 KIE 片段，所以 `subcheck2d.py L09 --tmax 0.55`（新參數）。
- 第 9 句新首幀 `h3/2d/L09/first.png`（舊的改名 `first_v1.png`，對照 `compare_first_v1_v2.jpg`）。`seedance2d.py` 加首幀模式（`mode='first'`、`first_frame_url`、FIRST_RULES），提示詞改「腳站在原地、上半身往後仰、雙手張開在胸口高度」；舊參考模式那次留作 `L09_ref_v1`。
- 12/03 晚結果（等老師看）：
  - 第 1、11 句 v2：`renders/2d-samples/L01-readtwice-sample-v2-{1080p,720p}.mp4`（11.9 秒、−16.1 LUFS）、`L11-…-v2-…`（14.4 秒、−16.3 LUFS），停格無、`subcheck2d.py` 全 OK（L01 最低 757／776、L11 最低 857／886）；對照圖 `renders/2d-samples/compare-v1-v2.jpg`。聲音沿用 `audio/mix2d/`（時間軸沒變）。
  - 第 9 句首幀模式 480p：`h3/2d/L09/kie_480p_2.mp4`（864×496、6.04 秒），花 22.8 點 → 2D 累計 45.6／1,500、全部 792.4／3,700（KIE 餘額約 10,870）。檢查（`engine/kiecheck2d.py`，抽格 `check_feet／check_hands／check_kids_480p_2.jpg`、`sheet_480p_2.jpg`）：構圖和首幀一致（差 2–6 px）、背景 6 秒位移 0 px（鏡頭沒動）、腳全程在字幕線上方約 70 px、門和星星全程在畫面裡、沒走進門、手張開在腰到胸口（Ken 右手約 5 秒到肩高）、不碰頭。
  - 和提示詞不同的地方：約 1.3–1.9 秒兩人各退半步（提示詞寫腳不動）；門板往孩子這邊打開（3D 版的冰門本來就是往外開）。
  - 亮度：前 4 格較亮（180→171），照規格剪掉前 0.25 秒；KIE 整段比我們的扁平首幀暗約 5%（171 vs 181）→ 關卡 3 播放器：頭像那 0.5 秒改用「剪掉後 KIE 第一格」的靜止畫面，避免切換時突然變暗。
  - 老師通過後才拍 720p（約 49 點）。
- ✅ 12/03 晚老師選 A（第 9 句 480p 首幀模式通過）→ 拍 720p：`h3/2d/L09/kie_720p_1.mp4`（1280×720、6.04 秒），花 49.2 點 → 2D 累計 94.8／1,500、全部 841.6／3,700（KIE 餘額約 10,820）。
  - 檢查（`engine/kiecheck2d.py`，新程式：鏡頭位移、和首幀差、字幕線、手部／孩子放大、開頭亮度；抽格 `sheet_720p_1.jpg`、`check_720p_1_{feet,hands,kids,shuiling}.jpg`）：背景 6 秒位移 0 px；和首幀差 4–9 px（720p）；腳全程遠在字幕線上方；門和星星全程在畫面裡；這次兩人沒有退步（Ken 約 4 秒後身體轉向門、水鈴約 4.2 秒腳張開一點）；手張開在胸口到肩高、不碰頭；水鈴左手和打開的門板在畫面上重疊，但手畫在門板前面、沒有穿過去。
  - 720p 是重新生成，事件秒數和 480p 不同：門縫紫光約 2.0 秒、門全開約 3.75 秒、舉手約 4.2 秒。
  - 亮度：前 4 格較亮（180→168），剪前 0.25 秒；整段比扁平首幀暗約 8%（167 vs 181）、位置差幾 px → 播放器頭像那 0.5 秒用「剪掉後 KIE 第一格」靜止畫面，不用 3D 首幀。

## 12/03 晚：關卡 3 第 1 幕試片＋播放器雛形（不花點數）
- ✅ 老師選 A（第 9 句 720p 通過）→ 開始關卡 3。
- **做法**：畫面先渲成「沒有字的動作片段」（`read2d.html?page=Lxx&clip=1`：場景從 t0−0.5 跑到 tMax、整段慢慢推近一次；`&mute=1` 嘴不動版給角色說話頁的第二次播放），字幕、頭像、Your turn、雪由播放器用程式畫（和樣片同一份 `read2d-ov.js` 的 `drawPage`）。片頭 T01 用場景自己的鏡頭（`cam:'scene'`）；第 3 句先用靜態暫代頁（`still: 21.2`，KIE 之後再拍）。
- 新檔：
  - `engine/player2d.html`：播放器。開發用 http 開 `?act=act1`；錄 MP4 用 `?render=1`（自動模式、標準 1.5 倍、逐格把片段跳到該格再畫進畫布）。手動模式空白鍵兩段（第一次播完停在 Your turn 出現前 → 空白鍵叮一聲、Your turn、第二次 → 播完停 → 空白鍵下一句）；自動模式空白鍵暫停；← 回這一句開頭（開頭 1.2 秒內再按＝上一句）、→ 下一句；1／2／3＝第二次 ×2／×1.5／×1.2（只影響第二次）；A 手動／自動、M 音樂、F 全螢幕、H 說明。換幕（manifest 的 scene 改變）翻頁 1.5 秒（叮＋紙聲），快照連字幕一起翻。聲音用 Web Audio：配樂循環＋每頁的 kv（說話時）／ks（第二次）、整支同一個增益 G＋壓縮器當限幅。解碼錯誤會自動重新載入回原秒數（最多 3 次）。`window.STATE()` 給測試用。
  - `engine/build2d.py act1 [--mp4 --tag v1]`：片段 → VP9 WebM（crf 40，和原片幾乎看不出差別、約 3 Mbps、`-g 12`）、靜態頁 → JPEG、配音／配樂循環（音樂盒 40 秒一輪，取中間兩輪無縫循環）／叮／紙聲 → Opus；整幕照「自動、1.5 倍」排時間混音（每頁每秒 RMS 校正：說話時 −18.0 dB、第二次 1/4）→ 同一個增益＋alimiter → −16 LUFS；寫 `timeline.json`（播放器用同一組音量）；包成單一離線 HTML（`read2d-ov.js`、`pages2d.js` 包成區塊、字型和素材 base64，`file://` 直接開）。`--mp4` 從播放器逐格錄影＋同一份混音 → 1080p／720p。
  - `ACTS` 寫在 `build2d.py`（每幕的頁：title／line／end）；片段來源 `C:/tmp/xmas-2d/clips/`（`render.py read2d.html --query "page=Lxx&clip=1" --fps 24`）。
- **踩坑（§26.6）**：第一次錄的試片整段停在每個片段的第一格（幾張截圖看不出來）。原因：Python 簡易伺服器不支援 Range → 影片不能跳秒數；Playwright 開 d3d11 時顯示卡解 VP9 跳秒數會解碼錯誤、整個錄影卡住。→ 播放器先把片段讀成 Blob；`render.py` 加 `--disable-accelerated-video-decode`；跳秒數 10 秒上限、出錯就丟錯誤；錄完一定逐格比對原片段。§26.7：人物放大後 Your turn 橫幅蓋到頭 → 橫幅縮 0.82 倍、往上移。兩條都同步到 11 個影片 skill。
- **結果（等老師看）**：`renders/2d/act1/`
  - 試片 `act1-pilot-v1-{1080p,720p}.mp4`（51.1 秒、1,227 格；1080p 43.3 MB 超過 30 MB 只能桌面看，720p 14.6 MB）；總表 `act1-pilot-v1-sheet.jpg`。片頭 4.9 秒 → 第 1、2、3 句各播兩次 → 翻頁 → 紙張頁「To be continued...」（試片用暫代）。
  - 播放器 `player-act1.html`（14.1 MB，雙擊用 Edge／Chrome 開）；介面截圖 `player-act1-ui.jpg`。
  - 檢查：逐格比對 59 格全部對上原片段；音軌和混音位移 0；−16.3 LUFS；三句說話時配樂 −18.0 dB、第二次 0.25 倍；互動測試（file://）開始、手動兩段、×2、←兩次、自動、暫停、音樂開關、翻頁、播完全部正常，沒有錯誤；自動模式影片和時間軸差 ≤0.03 秒。
  - 要跟老師說的：①Your turn 橫幅縮小、往上移（人物放大後會蓋到頭）；②第 3 句是靜態暫代頁（之後 KIE）；③片尾紙張頁是試片暫代；④第 2 句 Ken 把信拿到胸前的約 0.3 秒（場景 13.4–13.7 秒），兩手靠近信時看起來像握拳（3D 版 v5 老師已核准同一個動作），截圖 `act1-L02-ken-hands.jpg`；⑤之前的差異：嘴巴用模型像素臉、第二次配樂 1/4。
  - 容量：第 1 幕素材 10.4 MB；24 句全片估計單一 HTML 約 80–100 MB（關卡 5 再決定一個檔或每幕一個檔）。
- 下一步：老師看試片和播放器 → 關卡 4：其餘 KIE（第 3 句先 480p 約 23 點）。

## 12/03 晚：關卡 4 開始：第 3 句 KIE 480p（22.8 點）

- 老師通過關卡 3（試片＋播放器）→ 關卡 4。
- 第 3 句首幀＝**空雪橇**（`h3/2d/L03/first.png`，`read2d.html?page=L03&bare=1&hide=np-thing`）；被吹走的禮物、襪子、星星、拐杖糖之後由播放器用程式疊、讓它們飛走（§12.9：KIE 提示詞不寫物品名稱）。
- `read2d.html` 加 `hide=<名字正規式>`（藏起物件）、`only=<名字>&oi=<第幾個>`（只留一個物件、洋紅背景，切圖用）。
- 新檔 `engine/sprites2d.py`：把物件切成透明 PNG（`h3/2d/L03/sprites/{gift,sock,star,cane}.png`）＋`sprites.json`（1080p 位置、前後順序：星星最後面）；疊回空雪橇首幀和原畫面比：平均差 1.63、差 >40 的像素 0.61%（`sprites_check.jpg`）。邊緣有一點洋紅色的邊，接進播放器前要再收一圈。
- `engine/seedance2d.py` 加 `SHOTS['L03']`（首幀模式、6 秒）。480p 第 1 次 `h3/2d/L03/kie_480p_1.mp4`：22.8 點，2D 累計 117.6／1,500，全部 864.4／3,700。
- 檢查（`check_480p_1_sheet.jpg` 每 0.25 秒、`check_480p_1_wind.jpg` 1.5–3.25 秒放大、`check_480p_1_{hands,feet}.jpg`）：
  - 好的：鏡頭固定（樹在動、雪橇和 Santa 腳的位置不變）；雪橇全程空、不動；沒有字、沒有多的東西；0–1.6 秒胸前張開雙手揮；3.3–5.0 秒左手往雪橇伸、肩膀高度、手掌張開；5–6 秒手放下、難過看雪橇；風約 **1.75 秒**到（剪掉開頭後的時間另外算）；嘴巴閉著。
  - 不合規格：**1.75–3.1 秒（約 1.4 秒）Santa 縮著身體、兩手舉到下巴前擋風**（高過肩、擋到鬍子，方塊手看起來像握拳）。提示詞寫了「手在胸前」，模型還是做擋風動作。
  - 亮度：首幀 200.6 → 0.4 秒後穩定在約 183（暗約 9%）；合成時要剪掉前 0.4 秒（不是 0.25）並把顏色對回首幀。
- 下一步：等老師決定（A 改提示詞：風來時雙手張開放在腰的高度往兩側保持平衡，再拍一次 480p 約 23 點；B 接受，直接 720p 約 49 點、720p 會重新生成）。同時做播放器的物件飛走動畫（風到的時間 720p 拍完再量）。
- 老師選 A（改提示詞重拍 480p）。先查強風中站穩的真實姿勢（膝蓋微彎、兩腳張開、手臂往兩側伸開保持平衡），`SHOTS['L03']` 每個節拍都寫兩手位置，拿掉 hunch，寫「臉全程看得到」。
- 480p 第 2 次 `h3/2d/L03/kie_480p_2.mp4`：22.8 點，2D 累計 140.4／1,500，全部 887.2／3,700。檢查圖 `check_480p_2_{sheet,wind,handzoom,feet,hands}.jpg`：
  - 0–1.2 秒胸前張手揮；約 **1.2 秒風到**（樹頂每格變化從 1.17 秒開始）；1.5–3 秒膝蓋微彎、兩腳張開、兩手張開往兩側（腰的高度），臉看得到、瞇眼；3.2–4.75 秒左手往雪橇伸（肩膀高度、手掌張開），右手在腰邊；5 秒起兩手放下、難過看雪橇。手都沒高過肩、沒擋臉；腳都在地上、在字幕線以上；雪橇全程空、不動；鏡頭不動。
  - 小地方：兩腳從併攏跨開、最後又併回來（提示詞寫原地不動）；1.75–2.75 秒左手（畫面右邊）收在胸前，480p 看不清是不是張開；鬍子被畫成格子狀（第 1 次也一樣）；亮度和第 1 次一樣暗約 9%。
- 物件切圖改「洋紅、綠色各渲一次相減」（`read2d.html` 加 `&key=`）：疊回去平均差 0.66、差超過 40 的像素 0.01%，紫邊沒了。
- `kiecheck2d.py` 改讀 rawvideo（PNG 串流照 IEND 切格，第 2 次某格被切斷當掉）；第 1 次重跑數字一樣。
- 踩坑規則 26.8–26.10（KIE 每個節拍寫兩手位置、兩色相減切圖、PNG 串流不要照 IEND 切）＋11 個影片 skill 短版。
- 子代理（12/03 晚，不花點數）：① 第 4–24 句頁面設定＋取景＋非 KIE 頁片段＋KIE 首幀（`pages2d.js` 只新增、`renders/2d/pages-check/`）；② 9 句 KIE 提示詞草稿（`h3/2d/kie-prep/`）。另開工作階段做 3D 版 Seedance 重拍準備（`h3/reshoot3d/`）。
- 下一步：老師看第 2 次 480p → 通過就拍 720p（約 49 點）→ 量風到的時間 → 播放器物件飛走動畫＋片段合成（剪 0.4 秒、對色、輕銳化）。
- 老師通過第 2 次 480p → **720p** `h3/2d/L03/kie_720p_1.mp4`（1280×720、49.2 點；2D 累計 189.6／1,500，全部 936.4／3,700）。檢查 `check_720p_1_{sheet,handzoom,feet,hands}.jpg`：手都張開、在腰到肩膀之間，臉看得到，伸向雪橇的手張開，雪橇空、不動，鏡頭不動。
- 新檔 `engine/kieclip2d.py`（KIE 片段 → 播放器片段）：剪掉前 0.4 秒 → 每個色版 y＝a·x＋b 對回首幀（亮度 180.5 → 198.4，首幀 198.9）→ 寬對齊裁 16:9、lanczos 放大 1080p、輕銳化 → 前面補 0.5 秒停格 → `C:/tmp/xmas-2d/clips/L03.mp4`；`--wind` 量樹頂開始晃的片段秒數寫進 `h3/2d/L03/clip.json`（720p：0.833 秒）。L09 之後也用這支合成。
- 播放器 `player2d.html` 加 `#sp` 圖層與 `drawSprites()`：照片段秒數畫物件（風到後 0.15 秒開始抖、0.4 秒起第一個飛、每 0.28 秒一個，1.25 秒沿曲線飛出右上角、轉一圈、縮到 0.85）；換幕快照也畫。`build2d.py` 的 `ACTS` 第 3 句改 `clip='L03', sprites=dict(order=[gift, sock, star, cane])`，從 `sprites.json`＋`clip.json` 算時間、把透明圖放進 assets。第一版起飛太早（禮物比樹彎早 0.3 秒），改成上面的時間。
- 試片 v2：`renders/2d/act1/act1-pilot-v2-{1080p,720p}.mp4`（51.1 秒；1080p 49.9 MB 只能桌面看、720p 16.6 MB）、`act1-pilot-v2-L03-sheet.jpg`（第 3 句前 4 秒每 1/6 秒）、`player-act1.html` 15.8 MB。檢查：逐格比對 T01／L01／L02／L03 共 94 格 0 格對不上；音軌位移 0；−16.3 LUFS；三句配樂 −18.0 dB／0.25 倍。
- 子代理 ②（9 句 KIE 提示詞草稿）做完：`h3/2d/kie-prep/shots_draft.py`＋`README.md`。要老師決定的：L12、L20、L22 改「前段程式演、後段 KIE」（L22 配音 9.05 秒、走進門不合「腳不動」）；L24 首幀要空手版（3D 場景 12.5 秒起孩子拿禮物和星星，s08n 要加開關）；L17 只有馴鹿，要讓單句能換規則（`seedance2d.py` 的 run()）；估價 9 句 480p 約 171、720p 約 369 點。等子代理 ①（頁面與首幀）做完一起交老師。
- ✅ 老師通過第 1 幕試片 v2 的第 3 句（12/03 晚「A 通過」）。
- 第 9 句 720p 也用 `kieclip2d.py` 合成好（`C:/tmp/xmas-2d/clips/L09.mp4`，6.12 秒）；和首幀平均差 19.2（第 3 句 11.5），是磚牆、雪地石塊細紋多，KIE 重畫每個像素都差一點，構圖相同。
- KIE 輸出比首幀放大 ×1.02（中心不動，第 3、9 句都一樣；量法 `C:/tmp/xmas-2d/tools/zoom_fit.py`）→ `kieclip2d.py` 量縮放寫進 `clip.json` 的 `zoom`，`build2d.py` 把物件位置和大小跟著放大，播放器照 `w`、`h` 畫。重建 `player-act1.html`（試片 v2 MP4 是放大修正前錄的，差幾 px，老師已通過，沒重錄）。之後第 24 句樹上的燈也要用同一個 `zoom`。

## 12/03 收工：頁面子代理停在一半、3D 重拍 A 案 480p 已拍

- **2D 頁面（子代理 ①，收工時中止，不花點數）**：`engine/pages2d.js` 新增 L04–L08、L10、L12–L24 共 19 頁（每頁上方有中文註解；T01／L01／L02／L03／L09／L11 沒動；node 載入 25 頁 OK）。
  - 完整（設定＋片段＋4×4 檢查圖）：L04、L05、L07、L15、L16、L18。片段 `C:/tmp/xmas-2d/clips/Lxx.mp4`、檢查圖 `renders/2d/pages-check/Lxx-sheet.jpg`。**檢查圖還沒逐張看**（拳頭、手穿道具、腳浮空／陷入都要查）。
  - 缺檢查圖：L08、L19（`sheet16.py` 在最後一格附近取不到畫面會報錯，先修再跑）。
  - 缺片段＋檢查圖：L14、L21 → `bash C:/tmp/xmas-2d/tools/clips.sh L14 L21`。
  - 9 個 KIE 頁（L06、L10、L12、L13、L17、L20、L22、L23、L24）設定、鏡頭、字幕檢查都好，**首幀一張都還沒出** → `bash C:/tmp/xmas-2d/tools/firsts.sh L06 L10 L12 L13 L17 L20 L22 L23 L24`，出來後用首幀重量腳到字幕的距離。
  - 取景工具在 `C:/tmp/xmas-2d/tools/`：`fitx.js`（往後拉鏡頭算錯看的點已修）、`fit-deer.js`（馴鹿頁：臉不疊樹幹、孩子在畫面外）、`fit-room.js`（木屋室內：不露布景邊）、`setcam.py`（拒改已核准頁）、`shots.py`、`clips.sh`、`firsts.sh`、`sheet16.py`；構圖試拍 `C:/tmp/xmas-2d/shots/r7/`（A–D 總覽）、`r8/E.jpg`（L22–24 室內）。
  - 子代理看到、要老師決定或之後要處理的：
    - L22–24 原鏡頭會露出地板邊、牆外雪地 → 全改室內鏡頭（fov 52–58，頂角還看得到一點牆頂夜空）。
    - L24 首幀兩人手上有禮物和星星（3D 版如此），和「KIE 裡不拿東西」衝突；L23 空手 → L24 拿著接不起來（3D 版 12.5 秒直接出現在手上）。建議 L23 禮物出現、L24 手上的東西、樹燈亮起都改程式疊（樹燈 3D 版 19.0 才亮）。
    - L17 找不到三個條件都合格的鏡頭（馴鹿整隻在字幕上、孩子在畫面外、頭角不碰樹幹）：選的鏡頭臉離樹幹 28 px、鹿角尖靠近樹幹；`subcheck2d` 只量上下會把畫面外的孩子誤判成擋到。
    - L18 開頭（場景 9.9–10.9）馴鹿臉疊在樹幹前約 38 px；這頁停在點頭（13.18），13.25 之後角色位置會跳。
    - L04 只看得到地圖（外套 4.7 秒靠換鏡頭出現，拍不到）；L06 首幀停 13.9 避開 14.0–15.9 握拳上下；L13 首幀停 0.4 避開摀耳朵；L16 Ken 大半被水鈴擋；L08 人物偏小（約 270 px）；L19 很暗、Ken 搓手要確認不像握拳。
    - 改用程式疊、不寫進 KIE 提示詞（§12.9）：L24 樹燈與手上東西、L23 東西出現、L17 抖下的雪塊、L12 落地濺雪。
- **3D 重拍 A 案 480p**（另一個工作階段「聖誕繪本 3D 版 Seedance 重拍準備」送出，老師在那裡核准）：76.0 點（L23 15.2、L03 15.2、L17 22.8、L18 22.8），帳本核對過：3D 822.8／2,200、2D 189.6／1,500、全部 1,012.4／3,700。L18 ✅、L23 大致可用（嘴比配音早閉 0.3–0.4 秒、2.5 秒後轉向鏡頭）、L03 ❌（手舉到耳朵、1.75 秒後鏡頭歪）、L17 ❌（2.2 秒形狀跳變）。第 2 版提示詞在 `h3/reshoot3d/shots_draft.py`，重拍 L03、L17 480p 38.0 點，**等老師決定**。詳見 `h3/reshoot3d/README.md`。
- **明天接續**：①問老師 3D 重拍 L03／L17（38 點）；②看 6 張頁面檢查圖、修 `sheet16.py`、補 L08／L19 檢查圖與 L14／L21 片段；③出 9 張 KIE 首幀 → 和 `h3/2d/kie-prep/` 草稿合併 → 交老師 9 句 KIE 決定清單（L22／L12／L20 拆段、L24 空手首幀＋程式疊東西、L17 換規則、第一批與費用：480p 約 171、720p 約 369 點）。
- **沒有 commit**：老師 12/03 收工說今天的檔案先不要 commit＋push；12/02–12/03 的程式全部未 commit（上次 6176b8b）。
- 注意：`h3/` 底下（含 `h3/2d/kie-prep/`、`h3/reshoot3d/` 的程式）照 `.gitignore` 不入庫，只在 GDrive；`C:/tmp/xmas-2d/` 的工具和片段也只在本機。

## 12/04：2D 朗讀版全片（程式版）——老師要 12/5 結束前完成、播放器做成一個檔

- **決定**：原本要拍 KIE 的 9 句（6、10、12、13、17、20、22、23、24）先用程式動畫（3D 場景轉扁平，0 點）；只有第 3、9 句用已合格的 KIE 720p。12/5 中午前問老師 A（全程式）／B（挑 3–4 句拍 720p，約 150–200 點）。
- **頁面修正**（`engine/pages2d.js`，每行有 12/04 註解）：
  - 新選項 `cuts: [[場景秒數, [位置, 看的點, fov] | null], …]`（`read2d.html` 的 `camAt`；切過去不推近；`window.setCuts` 給測試用）。
  - L18：正面鏡頭 → 11.15 切右後方 `[[2.5,2.1,-3.8],[-0.5,0.35,0.5],53.2]`（藏住馴鹿瞬移、看得到水鈴的臉）；大松樹 `move` 1.8 m。
  - L20：Ken 3/4 正面 `[[1.2,1.4,-3.3],[-2,0.6,-2.4],62.4]`（壁爐口被煙囪柱擋住，可接受）。
  - L23：右前方 `[[2.2,2.4,5.8],[1.1,0.6,0.45],57]`（水鈴 3/4 臉、Ken 和聖誕老人側臉；聖誕老人臉沒有嘴，閉嘴版和原版一樣，正常）；頭像另外從臉前方拍 `avatarCam: [0.34,2.45,2.23]`、`avatarSize: 1.5`。
  - L24：兩人的臉 → 18.9 切整棵樹亮燈全景 `[[-2.4,1.8,1.8],[-4.0,1.0,-2.6],56]` → 21.7 切回。
  - 之前加的：L13 `deepFull`、L16 鏡頭、L16–18 松樹 `move`、L19 `fill` 補光、說話頁 `talkTo`、9 頁 tMax 改成整句動作結尾（`C:/tmp/xmas-2d/tools/patch_codetmax.py`）。
- **第 6 句對嘴**：`scenes/s02n.js` 的 mouth06 照配音動 Ken 的嘴，只在 2D（`read2d.html` 傳 `flat: true`）；3D 版 film.html 不傳，維持固定張開（建議 ③）。
- **發光片不描邊**：`read2d.html` 載入場景後，加法混色的網格自動 `userData.noInk = true`（樹頂星星黑框）。
- **字幕檢查**：`read2d.html` 的 coverCheck 改用蒙皮頂點（每 4 個取 1、z 在 [−1,1] 外丟掉、只算畫面內的點）。取景探針 `C:/tmp/xmas-2d/tools/fitv.js`（`LIM.ts/subj/skip/side/top/fk0/fk1`）、`probe-face.js`（身體／頭朝向）、`camtry.py`。
- **片段**：24 句＋T01 全部重出到最新（`C:/tmp/xmas-2d/clips/`，閉嘴版 L06／L11／L23），檢查圖 `renders/2d/pages-check/`；`subcheck2d.py` L06、L18、L20、L23、L24 全部 OK。
- **播放器修正**（全片第一次組好後用 `C:/tmp/xmas-2d/tools/player_test_full.py` 截圖發現）：
  - 說話者頭像一直是書本圖示（build2d.py 沒放頭像）→ 新增 `engine/avatars2d.py L06 L11 L23` 從 read2d.html 頁面模式存 `C:/tmp/xmas-2d/clips/Lxx_av.png`，build2d.py 有就放進素材（`avatar`）。頁面新選項 `avatarCam`（說話的人在頁面鏡頭裡是側臉時，頭像另外從臉前方拍）。
  - 片尾三行字疊在一起（`read2d-ov.js` 的 `paperPage` 用各行字級算間距）→ 改成依各行高度往下排（行高 1.45）。
- 踩坑寫進 `tools/動畫共用踩坑規則.md` 26.11–26.15，短版同步到 11 份影片 skill。
- **全片 v1 交件（12/04 09:40，等老師看）**：`renders/2d/full/`
  - `player-full.html`（單一離線檔 103.3 MB；雙擊就能播，不用網路）、`christmas-2d-readtwice-v1-1080p.mp4`（315.1 MB）、`-720p.mp4`（108.1 MB），5:51.5。
  - 檢查：
    - 逐格比對（`C:/tmp/xmas-2d/tools/full_check.py v1`）：第 1–24 句 0 格對不上；片頭、第 3 句不一樣的地方是播放器疊的片名和飛走的物件（預期）。
    - 播放器互動測試（`player_test_full.py`）：載入 2.6 秒；空白鍵兩段、←、→、速度、自動、暫停、音樂開關都正常；L06／L11／L18／L23／L24 兩次播放片段都在動；第二次播放用閉嘴版。
    - 響度：−16.6 LUFS、true peak −1.1 dBTP。原本換幕「叮＋翻頁」到 +1.0 dBTP → `build2d.py` 改成四倍取樣再壓（limit 0.84），MP4 只換音軌、畫面沿用。
    - 總表 `renders/2d/full/check/full_sheet_v1_{a,b}.jpg`（每 4 秒一格）、頭像與片尾 `ui_grid2.jpg`。
  - 已知、要給老師決定的：L22 聖誕老人進門後，兩個孩子轉向門口，約 3/4 背對鏡頭（照 3D 版動作）；可在進門後加 `cuts` 切到門口方向拍孩子的臉（約 1 小時，含重錄 MP4）。L21 水鈴掛襪子是側臉；L20 Ken 是側臉。
- **老師 12/04 決定 A**（「A 全部用程式動畫」）：9 句不拍 2D KIE，2D KIE 停在 189.6／1,500。
- **下一步**：①老師看 v1 → 回饋（第 22 句要不要加切鏡也一起決定）；②有修改就只重出改到的頁片段 → `build2d.py full --mp4 --tag v1.1`（錄影約 26 分鐘）；③2D 完成後 3D 第 6、11、13、15 句張開手（建議 ③）；④收工 commit 程式和文件（不含影音、模型、`h3/`）。
- **3D 重拍第 2 版 480p（另一工作階段送出，老師在那裡回「送」）**：38.0 點（第 3 句 15.2、第 17 句 22.8）；帳本 3D 860.8／2,200、全部 1,050.4／3,700。第 3 句老師說「合格」（`h3/reshoot3d/L03/kie_480p_3.mp4`）；第 17 句「發抖不明顯」→ 那個工作階段試 `shiver.py`（只抖馴鹿那塊，0 點），試片給老師看後再決定要不要重拍。720p 都還沒拍。

## 12/04 下午：2D 全片 v1.1（第 22 句加切鏡）

- **老師看完 v1**（原話：「2 加切鏡 1 定案」）：v1 定案，只改第 22 句。
- **第 22 句**（`engine/pages2d.js` L22）：
  - 頁首維持原鏡頭；孩子轉向門口做完（場景 1.15 秒）`cuts` 切到門側鏡頭 `[[4.1, 2.9, 6.6], [1.9, 0.5, 0.3], 52]`：兩人 3/4 正面、聖誕老人整個人入鏡。
  - 難處：從門這一側拍，聖誕老人進門那一步最靠近鏡頭、腳最低；鏡頭得往下對，角落就看到屋子剖面外（左下深藍底色、右下牆外雪地）。
  - 新頁面選項 `apron: [[x0, x1, z0, z1, 抬高]]`（`engine/read2d.html`，只有 L22 用）：在屋子正面接兩片同材質地板，花紋接著原地板。
  - 量法：`subcheck2d.py` 的頂點投影會算到門外被牆擋住的身體（Santa t=2.5 判 BAD 是假的）→ 新工具 `engine/vismask.py`（有／沒有角色各渲一次相減，只量字幕框左右範圍）：Santa 看得到的最低 754、Ken 640、水鈴 660（字幕上緣 776）。`engine/camfit.py` 一次比多個切鏡鏡頭（頂點最低點＋畫面底邊視線打到哪）。
  - 片段 `C:/tmp/xmas-2d/clips/L22.mp4`（舊版留 `L22-v1.mp4`）、檢查圖 `renders/2d/pages-check/L22-sheet.jpg`。
  - 段落預覽 `renders/2d/full/preview/L22-v1.1-preview.mp4`（頁面模式含字幕、兩次播放，聲音從 v1 剪同一段）＋ `-sheet.jpg`，已傳給老師；老師回「第 22 句預覽合格」。
- 踩坑 26.16（剖面場景往下對看到場景外 → `apron`）、26.17（被擋住的身體 → 用像素量）寫進 `tools/動畫共用踩坑規則.md`，短版同步 11 份影片 skill。
- **✅ 全片 v1.1 定案（12/04 12:55 交件，老師回「定案」）**：`renders/2d/full/`
  - `player-full.html`（103.4 MB，12:05 重組，第 22 句新片段）、`christmas-2d-readtwice-v1.1-1080p.mp4`（315.4 MB）、`-720p.mp4`（108.3 MB），5:51.5（8,436 格）。v1 的兩支 MP4 留著沒刪。
  - 逐格比對（`full_check.py v1.1`）：第 1–24 句除了第 3 句（播放器疊的飛走物件，和 v1 一樣）全部對上，第 22 句 48 格 0 格對不上；片頭差異是片名（預期）。
  - 播放器互動測試（`player_test_full.py`，這次加了 L22）：沒有錯誤；L22 兩次播放片段都在動、切鏡正常（`check/ui_L22_pair.jpg`）。
  - 響度：build2d 做的 wav 是 −1.1 dBTP，壓成 AAC 192k 後升到 −0.7 → 限幅改 0.80（`build2d.py` 已改），只換音軌：**−16.7 LUFS、−1.4 dBTP**（1080p、720p 都量過）；`full.wav` 換成同一版。
  - 總表 `check/full_sheet_v1.1_{a,b}.jpg`。

## 12/04 下午：3D 影片張開手（第 4–6、9、11–13、15、18、19、21 句；0 點）

- **老師的規則**（12/04）：手不握拳、不高過肩膀、不擋臉、不穿道具也不穿身體；腳不浮空、不陷地。
- **老師 12/04 的決定**（逐張看檢查圖後選）：第 13 句「A 不摀耳朵」；第 5 句水鈴拿拐杖糖「降到肩膀以下」；第 9 句門打開「改成手在胸前張開」；其他檢查圖「可以，照這樣出片」。
- **只改 3D**：場景用 `flat` 分開（`read2d.html` 傳 `flat: true`），3D 才要的修正都寫成 `flat ? 舊值 : 新值`；`sit.js`、`kneel.js` 只加選項、預設值不變。沒動 `read2d.html`、`pages2d.js`、`read2d-ov.js`、`player2d.html`、`build2d.py`、`avatars2d.py`、`flat.js`，也沒動 `timeline/s01n、s06n、s08n.json` 和 `h3/reshoot3d/`（重拍工作階段的）。
  - 2D 沒變的驗證：`read2d.html?page=Lxx&clip=1` 抽 L04–L08、L10–L16、L18–L21 各 4 格，和 `C:/tmp/xmas-2d/clips/Lxx.mp4` 同一秒相減，人物、手、道具全部相同（平均差 0.3–0.8＝壓縮雜訊）。只有 L12、L13、L16 遠處雪階的一條墨線不同，四個時間點都一樣，是背景、不是人物；read2d.html 11:55 改過，在這三段片段渲好之後（不是我改的），定案 2D 用的是已渲好的片段，所以不影響。L09、L17 是 KIE 片段，不適用。L07 最後一格只有雪地腳印差一點（片尾找格誤差）。
- **引擎**
  - `engine/film.html`：每次 `play` 動作後把手指拉回張開（`&open=0` 關掉，對照舊版用）；依動作把兩手往外張 `ARMS_OUT`（Ken idle／run 0.36、walk 0.18；水鈴 idle 0.62、run 0.6、walk 0.48；`&armsout=0` 關掉），場景可每一格設 `角色.armsOutK`（數字或 `[右, 左]`，預設 1）。walk 這組也會加在 s06n、s07n 自己的 armsOut 上。
  - Seedance 片段疊字：timeline 的 clip 可加 `"ov": { "overlay": true, "beats": true 或 ["a little cabin"], "cam": [x,y,z,lx,ly,lz,fov?] }`（片段播放時照樣疊場景的字、聚光圈；cam＝首幀鎖定鏡頭，疊字照它投影）；預設不疊，和以前一樣。預覽用 `&clipov=overlay,beats`。
  - `engine/sit.js`：`solveSit(ch, { out, back, pole, lean })`；`engine/kneel.js`：`coverEars(ch, g, { out })`。
  - `engine/check.py --query`（例如 `--query "ears=b"`）；`engine/handsheet.py`：手部特寫 4×4 檢查圖（`--t0 --t1 --who --times --query --back --title --dist --up`；近裁切面把擋在前面的人切掉）。
- **場景**
  - `scenes/s02n.js` 第 4 句：地圖、外套放回去改走「先上 → 越過包包邊 → 直直往下」，放開時先原地張手指。第 5 句：水鈴拿拐杖糖降到肩膀以下（`CANE3D`），放下時先原地張手指 → 往後外下斜退 → 手臂離開；拿完退半步（`SBACK` 0.16）手不碰包包。第 6 句：Ken 張手拍兩下背帶、肩膀高度張掌指門、腳貼地，嘴固定張開；水鈴兩手張開放裙邊。
  - `scenes/s03n.js` 第 9 句：兩人手在胸前張開、掌心朝光（`SHIELD3D` y −0.24、z −0.38、x 0.2；手最高點比肩膀骨頭高 2.6 公分以內，原本高 6–8 公分）。
  - `scenes/s04n.js` 第 11、12 句：張手；坐著的水鈴上身後仰 0.25、手往外 0.3 往後 0.1（不插大腿）；Ken 跌倒那幾格兩手多張開（`armsOutK` 1.6）。
  - `scenes/s05n.js` 第 13 句：不摀耳朵（瞇眼＋loud! 字）；`&ears=b`（手靠近不碰）、`&ears=cover`（舊版）還可以切換看。第 15 句挖雪張手。
  - `scenes/s07n.js`：放下凳子時手指張開 0.42（2D 照舊 0.14）。
  - `scenes/s06n.js`（重拍工作階段的時間軸沒動）：用新 film.html 檢查發現第 18 句前半 9.92–10.93 秒水鈴右前臂插進右大腿，最多 26 個頂點（`&armsout=0` 也一樣，原本就有；關掉 armsout 反而有 7 個）→ 3D 拿糖起手位置 `HOLD3D` 往前、往外、高 4 公分，整幕 0 個問題（`check-s06n-full-v1.md`、`s06n-L18-v1.jpg`）；已通知重拍工作階段重出 s06n。
- **檢查**：`check.py` 整幕 0 個問題（含腿的身體互穿）：`renders/hands/check-s02n-full-v5.md`、`check-s03n-full-v2.md`、`check-s04n-full-v2.md`、`check-s05n-full-v3.md`、`check-s07n-full-v3.md`。手部特寫圖 `renders/hands/`：`s02n-L04-release-v2.jpg`、`s02n-L05-cane-v3.jpg`、`s02n-L06-v2.jpg`、`s03n-L09-v3.jpg`、`s04n-L11-v2.jpg`、`s04n-L12-v2.jpg`、`s05n-L13-A.jpg`、`s05n-L15-v2.jpg`、`s07n-L19-v3.jpg`、`s07n-L21-v3.jpg`；片段疊字 `clipov-*.jpg`。
- **成片**：`renders/` 1080p 字幕版＋聽力版：`s02n-v7`、`s03n-v2`、`s04n-v2`、`s05n-v2`、`s07n-v3`（`*.mp4`、`*-listen.mp4`；舊版留著沒刪）。聲音沿用 `audio/mix/sXX.wav`（時間軸沒改）。`freeze.py` 10 支都沒有停格。合併預覽 `renders/preview-open-hands-s02-s07-720p.mp4`（1:36、26 MB、−15.8 LUFS）。抽格總表我逐格對過老師的規則（不握拳、不過肩、不擋臉、第 13 句不摀耳朵），沒有發現問題；聲音沒有實際聽。s06n 等重拍工作階段連同 Seedance 片段一起重出。
- **看到但沒改**：s07n 第 19 句水鈴呵氣，手靠近嘴（原本就這樣，屬於動作本身）；s06n 第 18 句 10.1–10.5 秒拐杖糖彎鉤蓋到水鈴下半張臉（舊版 s06n-v1 就這樣，已提醒重拍工作階段）；s01n 聖誕老人待機時手靠近臉（被第 3 句 Seedance 片段蓋住）；s01n 第 3 句片段疊字「a big snowstorm」標籤在 22.4 秒跑到畫面左邊外（`clipov-s01n-L03.jpg`，已告訴重拍工作階段）。
- 踩坑寫進 `tools/動畫共用踩坑規則.md` 23.94–23.100、26.18，短版同步 11 份影片 skill。
- **沒有 commit、沒有 push**（照交辦）。下一步：老師看成片 → 有修改只重渲那一幕；重拍工作階段換到新 `film.html` 後，s01n、s06n、s08n 要重跑 `check.py`（`ARMS_OUT` 會動到它們的待機、走路）。

## 12/04 下午：3D 接片（第 3、17、18、23 句 Seedance 480p）＋重出 s01n、s06n、s08n＋3D 全片 v1（0 點）

- **老師 12/04 的決定**：全部用 480p、不拍 720p（「不拍，用 480p」）；第 3 句 `L03/kie_480p_3`（「第 3 句合格」）；第 17 句 `L17/kie_480p_2_shiver`（程式只讓馴鹿發抖，「合格」）；第 18 句 `L18/kie_480p_1`；第 23 句 `L23/kie_480p_1` 只用前 2.9 秒（「OK, use it」）。片段播放時的疊字：信紙邊框保留、第 17 句冷／發抖字保留、第 18 句 a little cabin 聚光圈保留；第 3 句 a big snowstorm 聚光圈「片段時不畫」（它照 3D「風雪從左邊壓過來」的路線走，在特寫片子裡先卡在畫面左邊外、22.8 秒又滑過聖誕老人的臉）。
- **接片**：`h3/reshoot3d/splice.py --go` 剪頭、對色（每個通道 5／50／95 百分位對到首幀，片段原本暗 7–9%）→ `Lxx/final_480p.mp4`，寫進 `timeline/s01n、s06n、s08n.json` 的 `clips`（含 `ov`；只換 clips 那一段文字）。`shiver.py`＝第 17 句馴鹿發抖（本機 bria-rmbg 每格去背、只動馴鹿）。細節見 `h3/reshoot3d/README.md`〈12/04 接片〉。
- **檢查**：新 film.html 跑 `check.py s01n s06n s08n --step 0.0417`（`renders/check-report-splice-s01n-s06n-s08n.md`）：s06n 水鈴前臂插大腿由開手工作階段修好（整幕 0）；s01n 剩 7、s08n 剩 17 段都是聖誕老人手碰自己大腿（最多 63 個頂點、約 0.1 秒），舊手勢（`open=0&armsout=0`）是 23、31 段、最多 136 個頂點，原本就有、開手後變少，沒改；s01n 12.97 秒 Ken 接信拇指一格穿信（舊版是前臂）。剪接點逐格圖 `h3/reshoot3d/cutsheet.py`（每個片段進／出點前後 3 格）→ `C:/tmp/xmas-3d-splice/cuts-s01n、s06n、s08n.jpg`：第 3 句在白閃裡接進、其他是一般硬切，都對齊時間軸。`freeze.py`：L17、L23 OK；L03、L18 標「和原片差」大是因為片段上疊了信紙邊框／風線、聚光圈變暗，動量比原片大，片子確實在動（抽格看過）。
- **成片**（1080p 字幕版＋聽力版，舊版沒刪）：`renders/s01n-v7`、`s06n-v2`、`s08n-v2`（`*.mp4`、`*-listen.mp4`、`*-720p.mp4`）；聲音沿用 `audio/mix/sXX.wav`。**3D 全片 v1**：`renders/film3d-full-v1.mp4`、`film3d-full-v1-listen.mp4`（＋`-720p`），= s01n-v7＋s02n-v7＋s03n-v2＋s04n-v2＋s05n-v2＋s06n-v2＋s07n-v3＋s08n-v2 直接串接。
- **請老師看**：s06n 10.1–10.5 秒拐杖糖彎鉤蓋到水鈴下半張臉（舊版就這樣，`C:/tmp/xmas-3d-splice/s06n-cane-face.jpg`）；s06n 16.8–17.6 秒 a little cabin 標籤貼著馴鹿鹿角。
- **沒有 commit、沒有 push**。KIE 這一段沒有再花點數（3D 860.8／2,200，全部 1,050.4／3,700）。
- **全片音軌修正**（12/04 14:30，只換音軌、畫面沒重錄）：v1 原本 −15.8 LUFS、true peak +1.3 dBTP 會爆音。字幕版和聽力版混音逐樣本相同，共用一條：`aresample=192000,alimiter=limit=0.78:attack=1:release=60:level=false,aresample=48000` → AAC 192k（limit 0.80 加 +0.2 dB 會在 AAC 後到 −0.8 dBTP，不合格）→ `-map 0:v -map 1:a -c copy -t 168.555938 -movflags +faststart` 換進四支。四支量回：I −16.3 LUFS、true peak −1.7 dBTP，片長 168.556 秒、格數不變（字幕版 4036、聽力版 4033；聽力版少 3 格是開手工作階段的 s04n-v2-listen 本身少 3 格，第 8 場抽格比對兩版都同步）。
- ✅ **老師 12/04 14:3x：「全片 v1 可以定案」** → 3D 全片定案版＝`renders/film3d-full-v1.mp4`、`film3d-full-v1-listen.mp4`（＋`-720p`，音軌已修正）。沒有 commit。

## 12/04 傍晚：全校帶練版 v3＋彩蛋（換成今天定案的 3D 場景；0 點）

- **老師 12/04**：3D 全片 v1 定案後問「不是會出現在彩蛋版之中嗎？」→ 原本的 practice-v2 用的是舊場景 → 老師選「帶練版＋彩蛋 v3」。
- **怎麼做**：`engine/practice.py --out=practice-body-v3`，SCENES 換成 3D 全片 v1 用的八支（s01n-v7、s02n-v7、s03n-v2、s04n-v2、s05n-v2、s06n-v2、s07n-v3、s08n-v2），8 個重播插入點照舊（大字卡 2.2 秒＋聽力版重播＋透明疊字）；再 `engine/eggpack.py --body=practice-body-v3 --out=practice-v3` 接 `egg-full-v1`。
- **practice.py 改了**：`--out=` 參數（不再寫死檔名）；聽力版比字幕版少幾格時（s04n-v2-listen 少 3 格）定格那一格用聽力版的格數夾住；不用 `-shortest`、改 `apad`＋`-t`；720p 音軌直接複製。
- **eggpack.py 改了**：`--body=`、`--out=`、`--no-egg720`；limiter 0.80 → 0.76（0.80 經 AAC 兩次後 720p 量到 −0.5 dBTP）；720p 音軌直接複製，不再二次 AAC。
- **這次的音軌修正**：第一次打包 1080p −0.8、720p −0.5 dBTP（超過 −1）→ 從 body＋egg 原音軌重新串接、`alimiter=limit=0.76`（192 kHz）→ AAC 192k → `-c copy -t 368.5` 換進兩支（畫面沒重錄）。
- **成品**：`renders/practice-v3.mp4`（368.5 秒、8844 格、368.8 MiB）＋`practice-v3-720p.mp4`（132.1 MiB）；兩支都 −16.4 LUFS、true peak −1.8 dBTP。中間檔 `renders/practice-body-v3.mp4`（226.29 秒）。舊的 practice-v1／v2 沒刪。
- **檢查**：freezedetect（2 秒以上）0 段；8 個插入點每個抽 6 格（插入前、大字卡、重播開始／中間／結束、接回原片）＋彩蛋接縫 226.29 秒抽 6 格 → `renders/chk-practice-v3-a.jpg`、`-b.jpg`、`-seam.jpg`，沒有黑格、錯幕或字幕錯位；接縫是小木屋 Merry Christmas! 硬切到雪地彩蛋（和 v2 一樣）。聲音沒有實際聽。
- 檔案超過 30 MB → 請老師在桌面版看。
- ✅ **老師 12/04：「v3 定案」** → 全校帶練版＋彩蛋定案版＝`renders/practice-v3.mp4`（＋`-720p`）。沒有 commit。

## 12/04 晚上：學生 iPad 版網頁「Christmas story read aloud」（talktofriends 網站；0 點）

- **規格卡**：`rdq/RDQ-spec-christmas-read-aloud-web-20261204.md`（confirmed）：iPad、首頁＋festivals 兩張卡片、不錄音、五項建議全採納。
- **新檔**：`engine/player2d-web.html`（學生版播放器原稿，和老師的 player2d.html 同一套 read2d-ov.js／pages2d.js／timeline）、`engine/build_web.py`（轉素材＋產生 index.html＋複製到網站）。老師用的 `player2d.html`、`renders/2d/full/player-full.html` 沒動。
- **學生版和老師版的差別**：① 一句一句下載（開始前只載片頭；之後載當句＋後面 2 句；一次一個檔，載完重新看目前在哪一句）② 影片 720p H.264 MP4（CRF 23、關鍵格 0／0.5 秒＋每 2 秒）、聲音 AAC m4a ③ 下方按鈕列 ◀ 上一句｜↻ 再聽一次｜黃色主按鈕（暫停／換你念／下一句／從頭再看／載入中…）｜下一句 ▶，手動模式點畫面＝下一步，鍵盤快捷鍵照舊 ④ 預設手動、第二次慢 ×2、按鈕一直顯示（畫面放在上下按鈕列中間）⑤ 切到別的 App 自動暫停；`navigator.audioSession='playback'`（iPad 靜音也有聲）；下載失敗自動重試；素材網址加 `?v=`（內容雜湊）。
- **改素材後重做**：`python -X utf8 -I engine/build_web.py`（素材有更新才重轉）→ 會直接覆蓋 `monster-in-my-mind-site/public/festivals/christmas-story-read-aloud/`，再照下面部署。
- **踩坑**：① ffmpeg 9.0.1 解 `L01.ogg` 只剩 0.99 秒（舊 Ogg 截斷 bug）→ build_web.py 先用 soundfile 解碼成 wav 再轉 AAC，並逐檔核對長度 ② 換幕截圖：上一頁最後一格要用畫面上那一支（L06 有 clipMute），不然和下一頁搶同一個 video、跳秒數失敗 ③ 背景瀏覽器窗格 rAF 每秒只有 2 次 → 測試時把 requestAnimationFrame 換成 setTimeout；播放器 dt 上限改 0.25 秒（iPad 掉格時字幕仍跟得上）。
- **大小**：64 個檔案、45.4 MB；按 Start 前只下載 2.47 MB（index 78 KB、字型、T01 1.6 MB、配樂 0.68 MB、兩個音效）；整支播完約 45 MB。
- **本機測試（12/04）**：平板尺寸（1180×820、768×1024）手動模式點畫面／黃色按鈕從頭跑完 24 句到 The End，0 個錯誤；第一次播放跟 tau 對得上（L01 第二次 vt 4.40 = 預估 4.41）；上一句、再聽一次、下一句、暫停後點畫面繼續、自動模式、速度、音樂、說明、鍵盤 ← → 空白鍵、從頭再看都正常；模擬每個檔慢 2 秒：跳到沒載的句子顯示「載入中…」約 4.5 秒後接著播；模擬 L13 下載失敗一次會自動重試成功。**沒有用 iPad 實機測**（Safari 的 Blob 影片、AAC 解碼、靜音開關要老師試）。
- **網站改動**（`tools/monster-in-my-mind-site`）：`app/ClassActivities.tsx` 在第一張卡片後加 🎄 Christmas story read aloud（首頁和 festivals 都顯示）；`firebase.json` 加 `/festivals/christmas-story-read-aloud/**/*.@(mp4|m4a|png|ttf)` 快取 7 天；`public/festivals/christmas-story-read-aloud/`（index.html＋字型＋assets/）。
- **部署前比對（12/04 21:00）**：C 槽暫存 `%TEMP%\ttf-build\site`（robocopy /MIR，不含 node_modules）build 未改版本＝`index-DvfctOzt.js`、`index-k9WDKljd.css`，和線上（11/28 16:45 發布）完全相同；加上改動後 build＝`index-lD97_TGa.js`（CSS 不變）；typecheck、lint 通過，`npm test` 0 失敗；vite preview 看首頁、festivals 卡片都在、點進去能開。
- **部署指令**（在暫存區）：`firebase deploy --only hosting --project talktofriends-6b58d --account u9431818@gmail.com`。只部署 hosting，不部署 functions／rules。
- ✅ **老師 12/04「部署」→ 已上線（12/04 晚上，只部署 hosting）**：https://talktofriends-6b58d.web.app/festivals/christmas-story-read-aloud/ 。讀回：首頁和 festivals 都換成 `index-lD97_TGa.js`、兩頁都有 🎄 卡片；index.html 和本機完全相同；62 個素材逐檔 200、大小相同；mp4／m4a／png／ttf 都是 `Cache-Control: public, max-age=604800`、支援 Range；少了結尾斜線會 301 轉到有斜線的網址；Monster、Thankful Card、World Routines（I、he/she）、Safari Count 1／2、Teacher 都 200。線上用瀏覽器開：片頭 → 點畫面 → 第 1 句 → 換你念 → 第二次播放都正常，主控台沒有錯誤。
- **待辦**：老師用 iPad 實機試一次（能開始、觸控換句、聲音、第二次跟讀、靜音開關）；網站和播放器原始碼都還沒 commit（網站資料夾本來就有很多別的工作階段沒 commit 的改動，收工時只挑這次的檔案）。
