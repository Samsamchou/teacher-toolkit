# 肯亞 There is／There are 句型影片 交接

- 規格：`../rdq/RDQ-spec-kenya-there-is-are-film-20261129.md`（confirmed 11/29）。
- 文字稿：`script.json`（台詞資料）、`文字稿_v1.html`；Google 文件 https://docs.google.com/document/d/1TTgmRlM30VR5raJ1yO1R-OItGA2x4hyVPdvXrkfAPn0/edit
- 配音：`make_voice.py` → `audio/`（15 句，網站同聲音 edge-tts，`audio/lines.json` 有每句秒數；語音總長約 52 秒）。
- 角色 T-pose 參考圖：`refs/tpose_girl.png`、`tpose_boy.png`、`tpose_amani.png`（Codex，以 hwg7-u04-world-routines/tabletop/refs 的毛氈圖為參考；Amani 換成 Safari 網站的綠毛衣灰裙）、`refs/tpose_sheet.jpg`。

## 下一步
1. 老師看 T-pose 參考圖。
2. ⚠️ 11/30 更正：11/29 說「現有毛氈模型沒有骨架」是沒查就說的，錯了。讀 GLB：`hwg7-u04-world-routines/tabletop/models/` 的 traveler_girl、traveler_boy、kenya_girl_pyjamas、kenya_girl_home 都有 65 根骨頭（skins=1、無動畫）。兩位旅人可 0 點沿用；Amani 只差衣服（現有是睡衣／家居服，不是綠毛衣灰裙）。手指能不能動、手有沒有張開還沒檢查。
   ✅ 11/30 老師選「只新做 Amani」。`rig_check.py` 檢查：traveler_girl／traveler_boy 65 骨、雙手十指都有權重、手指張開，靜止姿勢手臂斜下約 60 度。
   ✅ Amani：`models/amani_school.glb`（H3.1 55＋Auto Rig 20＝75 點，15,630 → 15,555；65 骨、29,240 面、十指張開、手臂水平）。Tripo 任務 ed8df9d8-4ffc-40dc-bf42-490fd32ba807。模型不入庫。
   還沒驗證：實際轉動手臂、手指的變形，以及嘴巴貼片的位置。
   待老師：Amani 外觀定案；Shh!、Look up! 留或刪。
3. Mixamo 動作（站、指、揮手、噓）＋嘴巴貼片（〈Alone〉做法），斑馬段試片（Colab）。

## 11/30 斑馬試片 v1（等老師看）
- 成品：`out/kenya_zebra_pilot_{sub,listen}[_720].mp4`（9.1 秒，−16.1 LUFS；不入庫）。畫面：KZ1、KZ2＝`tabletop/qa/1130-092357`，KZ3＝`1130-085415`。
- Colab：67.28 → 64.76，這支試片共 2.52 單位（含三輪檢查圖、一次 1080p、兩鏡重渲）。
- 嘴形：`face_proj.py`（front → Codex 改嘴 → back 貼回貼圖；flat 抹平法線貼圖）。嘴張／微張／圓嘴／眨眼四張，`kf_zebras.py` 的 `CUE` 用 edge-tts 單字時間切換，每 2 格換一次。
- 奔跑：`tabletop/src/gallop.py`（四拍奔馳，走路動作加快仍是走）＋`gallop_preview.py` 本機預覽，不花單位。
- 合成：`compose_pilot.py <qa 資料夾>`。
- 踩坑：①根物件縮放在 `view_layer.update()` 前讀到 1.0，斑馬原地踏步 ②法線貼圖有眼睛與微笑的刻痕，眨眼、張嘴會透出來，要 `flat` ③ffmpeg 影像＋聲音同一個濾鏡圖會隨機卡死，分開跑再合 ④近距離鏡頭的補光 1.6 W 會把臉打爆 ⑤animals.report 的滑步規則假設永遠有兩隻腳著地，奔馳不適用（改看 gallop_preview 的 stride）。
- 已知小問題：KZ2 握拳時拇指翹起；KZ1 最後約 0.3 秒領頭斑馬跑到女生身後；遠景時女生嘴巴較小。
- 全片單位：依實測 1080p／64 samples 約 1 單位／9 秒，原估 3–5 單位太低，改估 8–12（跟讀段重用畫面）。


## 11/30 全片 v1（✅ 2026-11-30 老師定案；Shh!／Look up! 不加）
- 成品：`out/kenya_there_is_are_{sub,listen}[_720].mp4`，2:00.75，17 鏡、34 段；−16.1 LUFS，峰值未破音。合成：`python kenya-film/compose_film.py`（自動挑最新完整的 1920 影格）。
- 渲染：`tabletop/` 下 `python src/colab_run.py final kf_film "Z1 all" ...`；17 鏡都在 `tabletop/qa/1130-112433、115048、121835、123507、130102、132725`。
- Colab：63.21 → 57.19（正式渲染 6.0 單位，這次分到 L4）；連試片與檢查圖共約 10.1 單位。Tripo 0 點。
- 與規格不同：省略 "Shh!"／"Look up!"（老師指定句沒有）；吉普車全程停著（沒有司機模型）。
- 小問題（未改）：L2 獅子口鼻貼畫面右緣；女生鏡頭 2 會擋到一部分斑馬。
- 踩坑：① 啟動 Colab 工作的 exec 沒真的執行時，舊的 `.done`＋`out.zip` 會讓程式把上一批當成新結果下載；`colab_run.py` 已改成沒看到 STARTED 就重試，並檢查缺鏡。② 整批渲染不要 `| tail -1`，要另開監看（每批完成、停住約 10 分鐘就通知）。③ ffmpeg 把 stereo 轉 float mono 不做正規化，峰值會多 1.41 倍，量峰值用 volumedetect。
- Google 文件、`文字稿_v1.html`、`script.json` 已改成和影片一致。定案後的改動只剩老師另外要求才做。程式與文件 11/30 收工時入庫（影音、模型、嘴形、參考圖不入庫）。
