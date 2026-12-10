---
rdq_version: 1
edition: claude-code
task: HWG7 Review 2 Daily talk（3D 建模＋Flow 動作短片）
domain: video
date: 2026-12-10
status: confirmed
telemetry:
  mode: full
  rounds: 2
  questions: 8
  q4_adopted: 6
  revisions: 1
downstream: self（flow-video＋Tripo／Blender 畫風 H）
---

# RDQ 需求規格：HWG7 Review 2 Daily talk

## 一句話任務
用真 3D 建模的六年級新角色＋外星新朋友，在二水演一段「外星新朋友來二水」的動作短片，帶出 Review 2 的 11 句；下一部是 HWG5 Review 2 Daily talk（共用角色與場景）。

## 已確認
- 參考：翰林 HWG7 Review 2（Little Witch 遇 Milo：What time do you get up?／free time）、HWG5 Review 2（Excuse me.／Calm down.／Say cheese.）。課本角色不重畫。
- 必含 11 句：Excuse me.／Calm down.／Say cheese.／What do you do in your free time?／I surf the Internet in my free time.／What does she do in her free time?／She studies English in her free time.／What time do you ___?／I ___ at ___.／What time does he ___?／He ___ at ___.
- 1C 真 3D 建模（Tripo 建模＋Blender，畫風 H）＋ 3A 動作全部用 Flow：Blender 渲出各鏡開始幀／結束幀，Flow 影格模式夾住拍動作、素材模式拍對白（Flow 原生聲音）。不用 Colab H3／VoxCPM2／Music 3。
- 1B 新角色：4A 六年級男生 1、女生 1＋外星新朋友 1（共 3 人，Flow 一鏡最多 3 個角色素材）。she＝女生、he＝男生。
- 2C What time 句做兩組（不同動詞）。
- 2A 對話鏡也帶動作（邊走邊說、轉身、手勢＋推近／環繞運鏡）＋4–6 個大動作鏡（太空船降落、追跑、擠著拍照）。
- 3A 故事：外星新朋友來二水，問大家幾點做什麼、空閒做什麼，最後大家擠著拍照（Excuse me.／Calm down.／Say cheese.）。
- 4C HWG5 那部是否重複 Excuse me／Calm down／Say cheese，做 HWG5 時再定。

## 已採納建議
- ① 時間句程式疊時鐘（R2 S02 同款），時間一定準。
- ② 片尾「Review 快播」：11 句各一張畫面不停頓再播一次（約 +30 秒）。
- ③ HWG5 那部共用這次的角色模型與場景。
- ⑤ 正式開拍前先試 2 鏡（對話動作鏡＋大動作鏡，約 30–40 點）。
- ⑥ Flow 點數上限 450 點（12/22 前與 HWG5 共用剩餘點數）。
- ④ 每批送 Flow 前先報點數等老師同意。

## 本次不納入
- 課本角色（Iron Boy、Little Witch、Milo、Spider Cat）重畫或仿作。
- Colab 生成影片／配音／配樂。

## 待確認假設
- What time 兩組（我先擬）：① What time do you get up? — I get up at 6:30.／What time does he go to school? — He goes to school at 7:30. ② What time do you do your homework? — I do my homework at 7:00.／What time does he take a shower? — He takes a shower at 8:30.（老師 12/10 指定 do my homework／take a shower；時間我先擬）
- free time：外星朋友問男生 → I surf the Internet…；再問 What does she do… → She studies English…（女生在旁邊讀英文）。
- 角色名字、外觀、個性：劇本階段提 2–3 案給老師選；外星朋友原創（不像 Milo）。
- 場景：沿用二水小行星／二水問路既有 Tripo 建築與小鎮（town.py）再加太空船；Blender 只在 Colab G4 跑「靜幀」，每批先報 Colab 單位。
- Tripo：3 個角色建模＋綁骨，先報 Tripo 點數；人物先查雙手張開、T-pose、手指自然（3D 人物檢查清單）。
- 配樂沿用 R1／R2 主題曲；Comic Relief 卡拉 OK 字幕、往上 56 px、−18 dB／−16 LUFS；交 1080p＋720p、字幕版＋無字幕版。
- 片長約 1:45–2:15（含 Review 快播）。
- 影片定案後是否照教材規則 v2 做配套（句子卡等），定案時再問。

## 一段式需求規格
在 **G:\我的雲端硬碟\teacher-toolkit\tools\2026 AI VIDEOS SENSE BAR\HWG7 Review 2 Daily talk\** 製作 **HWG7 Review 2 Daily talk**：原創六年級男生、女生與外星新朋友 3 個角色用 **Tripo 建模＋綁骨**，在 **二水 Blender 場景**（沿用既有建築資產）渲出各鏡開始／結束幀（Colab G4，只渲靜幀），再用 **Google Flow** 影格模式拍動作、素材模式拍對白與原生聲音，演「外星新朋友來二水」並帶出 11 句（What time 兩組）；對話鏡也有動作與運鏡，另 4–6 個大動作鏡。先試 2 鏡給老師看，通過才拍全片，**Flow 上限 450 點**、每批送前報點數。組裝沿用 SF3 R2 程式：時間句程式疊時鐘、Comic Relief 卡拉 OK 字幕、R1／R2 主題曲、片尾 Review 快播、1080p＋720p 字幕版／無字幕版。角色與場景留給下一部 HWG5 Review 2 Daily talk 共用。

## 驗收條件
- [ ] 劇本含 11 句且每句有畫面與動作，老師確認。
- [ ] 3 個角色模型通過檢查（雙手張開、無穿模、表情可用），老師確認定妝。
- [ ] 試 2 鏡老師認可「有 3D 感、動作夠」才開拍全片。
- [ ] 全片 Flow ≤450 點；時間句時鐘時間正確；字幕對時、−16 LUFS。
- [ ] 交 1080p＋720p、字幕版＋無字幕版，片尾 Review 快播 11 句齊全。
