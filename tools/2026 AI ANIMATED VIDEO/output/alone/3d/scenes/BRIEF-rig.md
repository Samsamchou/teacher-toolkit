# 〈Alone〉骨架版：把一段場景的人物換成會動的骨架角色（給改 sNNr.js 的人）

老師看過全片 v1 退件：**人物只是擺一個姿勢、表情不自然、動作僵硬**。現在 11 套角色都有骨架（會做動作）＋表情貼片（會眨眼、換表情、對嘴）。
0:46–1:08 的骨架版 `3d/scenes/s03r.js` 老師已通過，**它就是範本**。你的工作：把指定的 `sNN.js` 複製成 `sNNr.js`，人物全部換成骨架角色，讓每個人在鏡頭裡都有自然的連續動作和表情，佈景、鏡頭、字幕、圖卡、光點盡量沿用。

## 先讀（照順序）
1. `output/alone/HANDOFF.md` 最後兩段（11/28 晚、11/29）。
2. `3d/scenes/BRIEF-fullfilm.md`：場景模組規格、一定要守的規則（仍然有效）。
3. `3d/scenes/s03r.js`（範本）和 `src/mk_s03r.py`（從 s03 改成 s03r 改了哪些地方）。
4. `3d/engine/rig.js`：全部工具都在這裡。
5. `planning/01-逐句分析表.md`：你那幾句的「改編畫面」——v1 因為沒有姿勢而簡化掉的劇情（擁抱、摸頭、追車、一起比 YA…），現在要盡量補回來。

## rig.js 工具
```js
import { loadCast, playSad, posedProxy, skinnedWorld, armIK, orientHand, palmPos, mouthAt, aim } from '../engine/rig.js';
const kai = await loadCast(scene, 'KT', ['idle', 'wave', 'walk']);   // 只 bake 用得到的動作（每個約 1 秒）
kai.obj.position.set(x, 0, z); kai.obj.rotation.set(0, ry, 0);      // 腳底在 y=0，面向 +z
kai.play('walk', t);                                                 // 取第 t 秒（循環）；{ loop:false } 不循環
kai.play('idle', t, { mix: { name: 'wave', t: t2, w: .6 } });        // 兩個動作混合／淡接（w 0→1 用 ease 過 0.3 秒）
playSad(kai, t);                                                     // 難過站姿（sad 和 idle 各半，臉才看得到）
kai.face.set(眼, 嘴);  // 眼：'base'|'blink'|'happy'|'sad'；嘴：'base'|'happy'|'sad'|'singA'|'singO'
kai.blinkAt(st, seed) // 這一格要不要眨眼（每 3–5 秒一次），seed 每個人不同
mouthAt(SONG.cues, st, [這段要對嘴的句子開始秒數...])   // 唱歌嘴型（SONG 是 player.html 給的全域變數）
armIK(ch, 'Right', 目標世界座標, 手肘朝向);  orientHand(ch, 'Right', 手指方向, 掌心方向);  palmPos(ch, 'Right')
aim(骨頭, 子骨頭, 世界方向, k)   // 單一骨頭轉向（低頭、轉頭、手臂抬起）；骨頭 ch.bones.Head / Neck / Spine2 / LeftArm…
```
- 每格順序：`play()` → （需要的話）`armIK`／`aim` 疊上去 → `face.set()`。`play()` 會把骨頭重設成動作的姿勢，所以疊加一定在 play 之後。
- 代號（`CAST_H` 有身高）：KT Kai 上學服｜KPT Kai 睡衣（額頭退熱貼）｜AT Angela｜MT Mandy 黃外套｜MPT Mandy 睡衣｜LT Luke｜C1T 紫衣女同學｜C2T 紅衣男同學｜TT 老師｜MOT 媽媽｜GT 外婆。
- 動作（`models/anim/`）：idle 站著呼吸｜wave 揮手（右手）｜walk 走路（原地）｜jump 開心跳｜sit 坐椅子｜lie 仰躺｜run 跑（原地）｜sad 難過｜cheer 歡呼（雙手舉高）。**沒有**擁抱、摸頭、拿東西、打電話 → 用 `armIK`＋`aim` 疊在 idle／sit 上做。
- 走路、跑：原地動作，前進速度要照步幅量（s03r 的 `walkSpeed()`），腳才不滑。
- 坐：sit 的屁股高度要對到椅面／床面（先抽格量 `ch.bones.Hips` 和腳底，調 `obj.position.y`），腳要踩地或垂下，不浮不陷。**Angela（AT）、紫衣女同學（C1T）的裙子坐下會被腿撐開變形**：坐的鏡頭用中景以上、桌子擋住下半身，或改站。
- 躺床：用 lie；要蓋被子就 `room.drape('KPT-lie', posedProxy(kai), z0)`（key 依姿勢不同而不同；會動的話 key 帶時間、每 0.25 秒換一次）。**範例 `3d/scenes/_rigcheck.js`**（怎麼量 lie 的朝向、讓背貼床面、蓋被）；它的頭還沒放到枕頭上（z 要再往床頭移，讓 `bones.Head` 落在枕頭上方），你要自己調。
- 量骨架角色的頂點（最低點、碰撞）一律用 `skinnedWorld(mesh, i, v)`，**不要**自己 `getVertexPosition` 再乘 `matrixWorld`（會多算一次縮放位移，11/29 踩過）。
- 表情：開心的鏡頭用 happy、難過的用 sad，**同一鏡頭裡表情可以變**（例如收到訊息從 sad 變 happy，切換時剛好眨一下眼最自然）。每個人都要眨眼。
- 對嘴：只有「主角唱歌詞」的鏡頭對嘴（看分析表誰是那句的主角；副歌主句在場的主角一起唱）。遠景、背對鏡頭、睡覺的人不對嘴。
- 臉貼片只在正面到側面約 40 度內好看，**不要拍純側臉的特寫**。

## 要守的規則（老師退過件的，加上這次的）
- **每個在鏡頭裡的人都要有連續動作**（至少呼吸 idle），不能有人僵著不動；整尊平移只能配 walk／run。
- **同一個鏡頭裡不要混用舊的固定姿勢模型和骨架角色**（會動的旁邊站雕像很明顯）。舊模型（makeChar、K1…T1）全部換掉；真的沒辦法的（例如外婆端杯子的杯子）用程式畫道具＋IK 握住。
- 手、道具不擋臉；手和道具接觸要真的碰到（放大檢查，差距 ≤2 公分）；兩人接觸（擁抱、摸頭、擊掌）先算接觸點再反推站位。
- 腳不浮不陷不穿模；坐姿屁股在座面上。
- 背景不要有搶眼亮塊；畫面字一律 Comic Relief；不要品牌標誌。
- 不用 `Math.random()`、`Date`、累加狀態；每格只由時間決定。

## 不可以動的檔案
`3d/engine/*`（包括 rig.js——需要新工具就寫在自己的場景檔裡）、`sets.js`、原本的 `s01.js`…`s08.js`、`s03r.js`、`_rigcheck.js`、別人的 `sNNr.js`、`models/`、`characters/`。
不 commit、不花錢（不開 Tripo／KIE／Colab／生圖）、不下載、不刪檔。

## 自己檢查（一定要做）
```
cd 3d/engine
python -I render.py player.html --query scene=sNNr --stills 0.5,2,3.5,...    # 本地秒；圖在 3d/renders/qa/player-scenesNNr-*.png
```
- 每 1.5 秒左右一格、每個鏡頭至少一格、換鏡頭前後各一格；用 PIL 拼總表存 `3d/renders/qa/sNNr-check-*.jpg`，用 Read 看。
- 人物的臉、手、腳要裁大看：浮空、穿模、手擋臉、坐姿不對、表情不對、嘴型、有沒有人僵著、黑色方塊、頁面報錯。看到就改再抽。
- **不要跑整段正式渲染**；抽格一次 ≤20 格；同時只開一個 render.py（別的子代理也在跑，載入骨架角色每個約 2–4 秒，慢是正常的）。
- 用 `node --check` 檢查語法（場景檔複製成 .mjs 到 C:/tmp 再檢查）。

## 回報（簡短，繁體中文）
1. 寫了哪些檔。
2. 逐鏡頭：誰、做什麼動作、什麼表情、有沒有對嘴。
3. 和分析表不同、或比 v1 更接近分析表的地方。
4. 你覺得還弱、沒驗證的地方（老實寫）。
5. 總表圖路徑。
