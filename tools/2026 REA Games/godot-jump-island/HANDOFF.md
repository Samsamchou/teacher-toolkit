# Ken's Jump Island — 交接（2026-10-23 正式版候選：13 關＋美術＋學號登入）

需求：`../rdq/RDQ-spec-ken-jump-island-20261023.md`（confirmed，修訂 1：13 關＋魔王關、51 題全分配）。
灰盒版（第 1、12 關）老師 10/23 iPad 試過手感可以，之後做完全部 13 關、美術與學號登入。

## 玩法
- 3D 平台遊戲，Mario 64 式手感，造型全原創（主角 Ken、果凍史萊姆、魔王泡泡國王／雷雲大王）；**不使用任天堂任何素材、名稱或程式碼**。
- 一顆星星＝一題。碰星星 → 出這關下一題（沿用二水 3D 闖關 `quiz.gd`，答錯有提示、同一題重答）→ 答對收星，集滿過關。中途按「離開」星星會留著。
- 依序解鎖：過了前一關才開下一關（`game.gd` 的 `PREVIEW = false`；電腦測試加 `-- --unlock` 全開）。
- 魔王關：魔王血量＝題數；答對 → 魔王暈 5 秒 → 踩頭扣 1 血；沒踩到會放金色暈眩星（不用答題）。第 12 關泡泡國王；第 13 關雷雲大王走得快、壓地連放兩圈衝擊波。
- 掉落回最近的旗子；沒有生命數、Game Over、計時。13 關都過 → 外框顯示成績頁。
- 操作：iPad 左半邊浮動搖桿（推一半就全速）、右下 JUMP／LONG；電腦 WASD／方向鍵、Space 跳、Shift 跳遠。

## 13 關（`scripts/levels.gd`；第 2–11 關用 `scripts/level_builder.gd` 的模組組成）
| 關 | 題數 | 主題 | 重點 |
|---|---|---|---|
| 1 火車站島 | 4 | 草地 | 教學：單跳、二段跳、跳遠、三段跳（手工設計，灰盒驗收過） |
| 2 驛站島 | 4 | 秋天 | 踩石頭、二段跳高台、第一次移動平台、三段跳高柱 |
| 3 便利商店島 | 4 | 薄荷 | 方塊塔、長平台三段跳、跳遠、高台 |
| 4 國小島 | 3 | 草地 | 往上的台階石、史萊姆操場、高柱＋高台 |
| 5 飲料店島 | 3 | 粉紅 | 兩段移動平台、石頭、高台＋小塔 |
| 6 超市島 | 3 | 沙漠 | 連續三次跳遠 |
| 7 郵局島 | 3 | 黃昏 | 三段移動平台、轉彎 |
| 8 書局島 | 3 | 紫色 | 越疊越高的石頭、高柱＋小塔 |
| 9 大賣場島 | 3 | 藍綠 | 很多史萊姆、跳遠 |
| 10 圖書館島 | 3 | 雪地 | 高塔、移動平台、高台、石頭 |
| 11 農情館島 | 3 | 農場 | 總複習 |
| 12 水公園魔王島 | 7 | 夕陽 | 泡泡國王 |
| 13 大草原魔王島 | 8 | 暴風 | 雷雲大王（最後一關） |

題目分配沿用二水 3D 闖關 13 地點（共 51 題，每題一次）。關卡代號＝題庫 `bank.json` 的 `locations`。

## 美術與聲音
- 方塊：`assets/terrain.gdshader`（仿 Kenney 草皮＋泥土，純顏色、不用貼圖），每關配色在 `levels.gd` 的 `THEMES`。
- 裝飾：Kenney Platformer Kit 4.1（CC0，`assets/kenney/`，25 個模型＋colormap，462 KB），只放在大平台角落、避開路線，沒有碰撞。
- 音效：Kenney（CC0）；背景音樂：沿用 `quest3d/music/` 的 Suno 曲（一般關 street、魔王 boss），網頁版進關卡後才下載，答題時降音量。
- 中文字型子集：`python -I -X utf8 tools/build_font.py C:/Windows/Fonts/NotoSansTC-VF.ttf <bank.json>`（改了介面文字要重做，否則 iPad 會出現方框字）。

## 手感數值（`scripts/player.gd` 開頭常數）
參考公開文件的 SM64 參數換算（1 單位 ≈ 0.0137 m，Ken 2.2 m）。10/23 老師要求放寬：搖桿推一半就全速（`touch_pad.gd` 的 `FULL_AT`）、三段跳門檻 20→12（約 4.9 m/s）、連跳時間 0.35 秒。
實測：單跳 2.9 m、點一下 1.6 m、原地二段跳 4.5 m、三段跳 7.9 m、跑速 13.2 m/s、跑步單跳 11 m 遠、跳遠 19.9 m 遠。

## 網站（hwg5-clock-tower：`tools/escape room HWG5-U01-U02/site/public/`）
- 遊戲：`jump3d/`（Godot 匯出，不入 git）。
- 任務：`ershui-3d-quest-jump/`（`index.html`、`data.js`＝build_mission.py 產生、`cover.webp`）。**題庫共用** `../ershui-3d-quest/bank/`（玩過二水闖關的學生不必重新下載）。
- 共用外框 `shared/quest3d-app.mjs`：`start(BANK, { game, bankBase, intro, meta, clearedLabel, credits })`；不帶參數時和原本一樣（舊任務不受影響）。
- `shared/missions.mjs` 加一行（教師後台）；首頁 `index.html` 加卡片；`firebase.json` 快取規則加 `jump3d`。
- Firestore 規則不用改（`ershui-3d-quest-jump` 符合 `ershui-3d-quest(-代號)`）。本機測試網址加 `?cloud=off` 不會寫進正式資料庫。

## 指令（Godot：`C:\Users\User\Godot\Godot_v4.7.2-stable_win64_console.exe`）
```
godot --headless --path . --import
godot --headless --fixed-fps 60 --path . -- --test "--bank=G:/我的雲端硬碟/teacher-toolkit/tools/escape room HWG5-U01-U02/site/public/ershui-3d-quest/bank"
#   只跑一段：加 --only=host / --only=bosses / --only=boss13
godot --path . -- --bank=<同上> --level=3 --capture=<png> --shot=3 [--overview]   # 截圖（--overview 從上方看整關）
godot --headless --path . --export-release "Web" "../../escape room HWG5-U01-U02/site/public/jump3d/index.html"
```
`--fixed-fps 60` 讓測試比真實時間快跑（全部約 8–10 分鐘）。

## 已驗證（2026-10-23）
- 自動測試 167 項全過（含 10/23 下午修正後重跑）：51 題分配；跳躍高度／距離；觸控搖桿；第 1 關每個障礙「該用的跳法過得去、簡單跳法過不去」；**第 1–11 關共 81 段路線全部用真物理由機器人跑過**；每關幾何（星星在平台上、方塊不重疊、每顆星都在路線上）；每關答完題過關；兩個魔王戰全程；外框進度（還原、依序解鎖、作答回報、cleared、13 關後 complete）。
- 測試踩到的坑：魔王戰測試偶爾失敗是因為 Ken 被放到星星上打開題目 → 遊戲暫停；已改測試（不是遊戲問題）。
- 網站原有 27 項測試（`npm test`）全過。
- 瀏覽器：灰盒版曾實走（碰星→答題→收星）；這次因為視窗縮小、瀏覽器停止畫面更新，外框＋iframe 實走沒做成，用 Godot 內的假外框測試代替。

## 網頁實走驗證（2026-10-23 下午，老師要求「自己在瀏覽器走完 13 關」）
- 新增 `scripts/autoplay.gd`（自動闖關）：從選關畫面依序玩 13 關，**不瞬間移動**，用真物理沿路線跑跳（含等移動平台、跳遠、三段跳、踩魔王），碰星星後在題目畫面填答、按「檢查答案」「聽 Tick 說」「Go! 繼續」，每關第一題故意先答錯一次。
- 只在本機與 Firebase 預覽頻道（網址含 `--`）可用：外框網址加 `?autoplay=1`（可加 `&autoplay-level=N` 只玩一關）；**正式站 hwg5-clock-tower.web.app 一律關閉**，學生不能用來自動答題。電腦版 `-- --autoplay [--autoplay-level=N --unlock]`。
- 結果：預覽網址用測試學號 **99901** 從登入頁開始，13 關全部過關（22.9 分鐘），成績頁 94/100、51/51 題、第一次就答對 38/51、通關 13/13（13 題故意先答錯，分數正確）。清掉本機存檔、同學號重新登入 → 從雲端還原出同樣的成績頁（跨裝置續玩 OK）。
- 過程中找到並修正一個**遊戲本身的問題**：Ken 斜斜頂著牆（高柱）時會整個卡住不動（撞牆限速太嚴）。`player.gd` 改成只在真的撞牆時限速、留 3 m/s 餘裕可沿牆滑開。修正後自動測試 167 項仍全過。
- 自動闖關本身調整過的地方（不是遊戲問題）：落地後放開搖桿、依距離決定助跑速度、空中對準平台中心、二段跳先原地跳、卡住往旁邊繞、用遊戲時間計時。
- **教師後台會有一筆測試學號 99901 的紀錄**（Ken's Jump Island），可以刪掉或留著當範例。

## 部署
- 預覽頻道 `jump-graybox`（10/23 11:51 部署，到期 10/30 11:51）：首頁 https://hwg5-clock-tower--jump-graybox-7bw0qxd4.web.app/ → 「Ken's Jump Island」卡片；任務頁 `/ershui-3d-quest-jump/`。
  預覽頻道用的是**正式 Firestore**：在預覽登入的學號會寫進教師後台（測試請用 99901 這類測試學號）。
- 正式站 live 沒動（最後發布 10/22 22:57）；要老師在預覽確認後才上。
- 遊戲檔 index.pck 3.98 MB（Ken 模型＋貼圖約 3.0 MB；Kenney 25 個模型合計 < 0.3 MB）。REA 6.7.0 打不開 Godot 4.7 的 PCK v4，改用 Python 讀 PCK 目錄列出大檔。

## 待辦
1. 老師在預覽網址用學號試：登入 → 第 1 關 → 換一台 iPad 用同學號 → 進度還在；教師後台看得到「Ken's Jump Island」。
2. 確認後部署正式站（`firebase deploy --only hosting --project g6-english-online-learning --account u9431818@gmail.com`）。
3. 可選：jump3d 直接讀 `../quest3d/index.wasm`（同一顆引擎），省 7 MB 下載。

## 2026-11-11 iPad 自動跑版（第 1 關已由老師確認）
- 規格卡：`../rdq/RDQ-spec-jump-island-run-ipad-20261109.md`、`-moves-landmarks-20261110.md`、`-level1-feedback-20261111.md`。
- 自動跑關卡在 `scripts/run_levels.gd`（目前只有 station）；`game.gd` 的 `_run_intro`（載入畫面＋3-2-1-GO）、`_run_stomp`（1.5 秒內連踩）、`_pop_text`（畫面上方大字）、`_load_landmark`。
- 題庫：`tools/make_sf3_listen_audio.py`（TTS＋慢速檔）→ `tools/build_sf3_bank.py` → 網站 `ershui-3d-quest-jump/bank/`。地標：`tools/make_landmarks.py`。匯出後一定跑 `tools/patch_jump_shell.py`。
- 測試：`--runbot --level=1 --bank=<bank 資料夾> --landmarks=<landmarks 資料夾> --nolimit`，印出 load_ms、stomps、first4s_max_frame_ms。
- 勿在網頁版執行中新增音效匯流排（全部聲音會消失）。`data/` 有 `.gdignore`，素材不進 pck。
- 下一步：第 2–13 關改自動跑（建築、招牌、終點門；第 4 關起踢牆跳；12、13 關側面魔王；農情館無模型）。正式站尚未上。

## 2026-11-07 第 2–13 關自動跑版完成，已上正式站
- 規格卡：`../rdq/RDQ-spec-jump-island-levels-2-13-20261107.md`（分三批、側面魔王、慢慢變難）、`-score-items-hazards-20261107.md`（分數只顯示不送後台、水果＋寶箱、刺殼蝸牛 −50）、`-clear-screen-more-items-20261107.md`（華麗過關、蝸牛／寶箱逐關增加）。
- `run_levels.gd`：路線積木 `c_flat/c_gap/c_up/c_down/c_stones/c_slimes/c_star/c_hop/c_sign/c_wall/c_movers/c_goal/c_fruit/c_qbox/c_snail`；`_level(theme,time,place,gate,lm_h)`、`_finish` → `_fill_items`（SNAILS／QBOXES 表，第 7 關起紅殼快蝸牛，離史萊姆組 12 m）；魔王場 `_arena`（左右高牆、goal=1e9）。
- `game.gd`：`_apply_time`（7 種天色）、`_gate_custom`（終點門轉 90 度）、`_wall_help`、分數 `_gain/_hurt`＋本機最高分 `user://jump_best.json`、`_celebrate` → `_results_screen`（1–3 星 60/75/90%、NEW RECORD!）、側面魔王 `_sb_*`（泡泡國王／雷雲大王，踩頭掉星、3 題倒下 → 彩虹門）。
- 答完最後一題**不會**立刻過關，要跑到終點門（runbot 一定加 `--fresh` 才測得到）。
- runbot 參數：`--fresh --botlog --hitsnails --atx=X --goalview=N --capture=PNG --shot=s --clearshot=PATH --bossdown`。截圖總表在 `screenshots/`（jpg 不入庫，資料夾有 .gdignore）。
- 結果（--fresh）：13 關全過、0 掉落；1–11 關 46–63 秒；魔王 56／68 秒。
- **正式站 2026-11-07 已上**：用 staging `C:/Users/User/AppData/Local/Temp/ershui-4sets-stage`（加 jump3d/、ershui-3d-quest-jump/，換 index.html＋shared/missions.mjs）部署 hosting；部署前先 `hosting:channel:list` 確認 live 時間＝staging 時間。
- 待辦：老師 iPad 課堂實測（魔王難度、衝擊波、踩頭手感）。

## 2026-12-09 v2 升級：第 1 關試玩版（只在預覽頻道）
- 規格卡：`../rdq/RDQ-spec-jump-island-upgrade-ken-props-answer-play-20261209.md`（confirmed：1B Ken 用 Tripo 重做、2C 三種玩法、3A 題庫不變、先做第 1 關、建議①–⑤全採納）。
- 開關：版面有 `"v2": true` 的關卡才生效（目前只有 `run_levels.gd` 的 `_station()`）；其他 12 關玩法不變（只有史萊姆、金幣、寶箱外觀跟著變）。
- **邊跑邊答**（`game.gd` 最後的 v2 區塊：`_lane_build/_lane_listen/_lane_tick/_lane_choose`）：版面 `d["lanes"] = [星星編號]`；那顆星星的題目是 3 個文字選項的聽力題時，星星後面 29 m 蓋三層答案台階（每層高 1.5 m，點一下跳得上去）。Ken 到星星先停下來聽題目（鏡頭拉遠看三個門）→ GO → 撞到地面門／第二層門、或跑到第三層終點＝選那個答案。答對：前面台階沉下去繼續跑；答錯：那個門變灰、泡泡帶回星星前、改播慢速音檔再選（不扣分）。選項位置每次進關隨機。成績用 `quiz.record_external()`，格式和面板作答相同（教師後台不用改）。
- **答對給能力**（`_grant_power`）：`d["powers"]` 輪流給 magnet（吸金幣水果）／giant（變大、不怕撞、蝸牛彈飛 +100）／shield（擋一次）；第一次就答對時間加長＋100 分。第 1 關是 magnet、giant、magnet（第 1 關沒有蝸牛，護盾在後面的關卡才看得到）。
- **關尾複習**：第一次沒答對的題目，終點前 16 m 出現粉紅色 Review 星，用面板再練一次（`quiz.start_review`，不改成績、不回報，每題 +50 分）。
- **星等**（`_v2_stars`）：全部第一次答對 3 顆、三分之二以上 2 顆、其他 1 顆；遊戲分數不到六成少一顆（最少 1 顆）。成績畫面多一行「一次就答對 First try n / n」。教師後台本來就有「第一次就答對」欄位，沒有改後台與 Firestore 規則。
- **場景與道具**（`_v2_decor`，全部程式做、0 下載）：後方草地、兩層遠山、飄動的雲、前景小草、淡霧、鐵道＋三節小火車（`d["railway"]`）；金幣加亮面、寶箱加邊框鉚釘、史萊姆加亮點／腮紅／嘴巴／葉子（`slime.gd`）。
- **順暢模式**（`_quality_*`）：平板前 6 秒平均不到每秒 22 張 → 關陰影、霧、雲、前景草，粒子減半，記在 `user://jump_quality.json`；測試參數 `--lowq`。
- 測試參數：`--lanewrong=N`（機器人每題先選錯 N 次）、`--lanesound`（機器人模式也播題目音檔）。截圖在 `screenshots/v2-20261209/`。
- 驗證（電腦，Godot 4.7.2）：第 1 關 runbot `--fresh` 全對 46.7 秒、`--lanewrong=1`、`--lanewrong=2`（含關尾複習）、`--lowq` 都過關、0 掉落；第 2、7、12 關回歸過關。**沒有在瀏覽器與 iPad 實走**。
- 下載量：`index.pck` 4,433,276 → 4,529,692（+96 KB；壓縮傳輸 +83 KB），其中中文字型子集重做（972 字）佔約 90 KB；題庫包與引擎沒變。
- 預覽：頻道 `jump-v2`，https://hwg5-clock-tower--jump-v2-way96t4a.web.app/ershui-3d-quest-jump/（2026-12-16 到期；用正式 Firestore，測試請用學號 99901）。正式站 pck 仍是 4,433,276。
- **還沒做**：① Ken 用 Tripo 重做（表情、動作、服裝配件）——要先報價等老師同意；② 魔王戰「答對才打得到」（第 12、13 關，推到 13 關時做）；③ 第 2–13 關套用 v2；④ 改了介面中文字要重跑 `tools/build_font.py`。
- 匯出流程不變：`--import` → `--export-release "Web"` → `python -I -X utf8 tools/patch_jump_shell.py`。

## 2026-12-09 下午：新 Ken（v2 造型）接動作、放進遊戲（未部署、未 commit）

- 模型：`assets/models/ken_v2.glb`（Tripo H3.1 重做，T-pose、雙手張開、19,801 面、65 根 Mixamo 骨頭、無動畫；原檔與定裝圖在 `tools/ken_v2_ref/`）。
- 動作：`scripts/ken_v2_bake.gd` 用 `scripts/retarget.gd`（從 Free Time 小行星複製）把舊 Ken 的 walk／jump／idle 轉到新骨架，存 `assets/models/ken_v2_anims.res`（壓縮後 379 KB，0 點數）。
  - 新 Ken 專用修正：手指不用舊軌（會變爪子），固定「往掌心自然微彎」；上臂往外張 12°（新 Ken 身體寬、手臂短，不張會壓進身體）。
  - 重烤：`Godot --path . --resolution 1100x800 -s scripts/ken_v2_bake.gd`；檢查圖：`-s scripts/ken_v2_anim_check.gd` → `tools/ken_v2_ref/anim_check/`。
- 遊戲：`game.gd _spawn_player()` 預設載新 Ken＋動作庫；`--oldken` 用舊 Ken（只在編輯器有效，匯出已排除 `assets/models/ken_rigged*`）。
- 大小：新 Ken 貼圖 import 設 `size_limit` 768（顏色）／512（法線、粗糙度）。`--export-pack` 測試 4,423,268 bytes，比正式站現行 pck 4,529,692 小約 106 KB。
- 驗證（電腦）：第 1 關 runbot `--fresh` 過關 46.7 秒、0 受傷；截圖 `screenshots/v2-20261210/`。**沒有匯出網頁版、沒有在瀏覽器與 iPad 實走**；描邊未檢查。
- 還沒做：表情貼圖（Codex 生臉部貼圖，不用程式畫）、2 套可解鎖服裝（每套 Tripo 約 115 點，先定裝圖、先報價）。

## 2026-12-09 傍晚：表情貼圖試作＋2 套服裝定裝圖（等老師看，未接進遊戲、未花 Tripo）

- 表情做法（正面投影法，`tools/ken_v2_ref/face_proj.py`）：臉在貼圖圖集上被切成很多小塊，不能直接改圖集。
  `render` 把頭部正面畫成 `face/front.png` → Codex 在這張圖上只改表情（提示詞 `face/prompt_<名稱>.txt`）→ `bake` 投影回圖集，
  產出 `face/overlay_<名稱>.png`（透明疊圖，約 125 KB）與 `face/base_<名稱>.png`（合成後整張貼圖）。
  踩坑：眼皮摺痕正面看不到要用鄰近顏色補洞；圖集小塊邊緣要外擴 4 texel；瀏海邊緣的皮膚不投影；側面只有眼睛一帶放寬。
  已知限制：閉眼表情仍看得到眼球的立體輪廓（幾何＋法線貼圖），遊戲裡角色很小看不出來。
- 檢查：`Godot --path . --resolution 1100x800 -s scripts/ken_v2_face_check.gd` → `face/chk_*.png`；交給老師的是 `ken_v2_expressions_check_v1.png`。
- 服裝定裝圖（只有正面）：`ken_v2_outfit_conductor_front.png`（小小列車長）、`ken_v2_outfit_space_front.png`（太空探險裝），合併圖 `ken_v2_outfits_v1.png`。
  老師同意後才畫背面、送 Tripo（每套 115 點：H3.1 55＋重拓撲 40＋骨架 20）。

## 2026-12-09 晚：2 套服裝送 Tripo 完成（老師同意 230 點；GLB 還沒下載）

- 定裝圖前後：`tools/ken_v2_ref/ken_v2_outfit_{conductor,space}_{front,back}.png`（提示詞 `prompt_outfit_*.txt`）。
- Tripo（H3.1 多視角 前＋後 55 → Smart Mesh Quad 10000 40 → Auto Rig Humanoid／Mixamo 20），兩套都一次成功，沒重做：
  - 列車長：`https://studio.tripo3d.ai/workspace/rigging/70d2dd3c-28aa-4840-931b-2a626b15a09a`（10,089 面）
  - 太空裝：`https://studio.tripo3d.ai/workspace/rigging/07691532-148b-46e2-a161-0195d3d587e1`（10,594 面）
- 點數：10,120 → 9,890（花 230）。
- 下一步：老師同意後 Export GLB（1k 貼圖、含骨架）→ 存 `tools/ken_v2_ref/` → Godot 特寫檢查（T-pose、雙手、手指往掌心彎）→
  `ken_v2_bake.gd` 改成可指定模型，各烤一份動作 → 做成解鎖後才下載（不進首包 pck）。

## 2026-12-09 晚：2 套服裝 GLB 下載＋檢查＋接動作（未接進遊戲、未部署）

- 原檔：`tools/ken_v2_ref/ken_v2_conductor_rigged.glb`（2,859,592 bytes，18,808 面）、`ken_v2_space_rigged.glb`（3,062,212 bytes，19,524 面）；都 65 根 Mixamo 骨頭、T-pose、無動畫、1k 貼圖。
- 遊戲用：`assets/outfits/ken_conductor.glb`、`ken_space.glb`＋`ken_<名稱>_anims.res`（各約 377 KB）。**整個 `assets/outfits/` 目前排除在匯出之外**（export_presets exclude），還沒決定怎麼送到學生裝置。
- 工具都可指定模型：
  - 特寫檢查：`MODEL=res://assets/outfits/ken_space.glb PREFIX=space Godot --path . --resolution 1100x800 -s scripts/ken_v2_hand_check.gd`
  - 烤動作：`MODEL=... OUT=res://assets/outfits/ken_space_anims.res ... -s scripts/ken_v2_bake.gd`
  - 動作檢查：`MODEL=... ANIMS=... PREFIX=space ... -s scripts/ken_v2_anim_check.gd`
- 檢查結果（我自己看過）：兩套 T-pose、雙手張開、手指往掌心彎成拳頭都正常；走、跳、待機沒有手壓進身體。交給老師的圖：`ken_v2_outfits_closeup_check_v1.png`、`ken_v2_outfits_anim_check_v1.png`。
- 還沒做：服裝貼圖 size_limit 縮小、解鎖規則與選服裝畫面、解鎖後才下載的機制（另一個 pck 或執行時載入）、表情疊圖接進遊戲（服裝版的臉要各自再投影一次）。

## 2026-12-09 晚：用星星換服裝（老師決定）做進遊戲（電腦測過；未匯出網頁版、未部署、未 commit）

- 規則（`game.gd` 檔尾「服裝」區）：星星＝全部關卡已答對題數（`stars_total()`，SF3 R1 題庫共 37 顆）。
  `OUTFITS`：探險裝 0、小小列車長 10、太空探險裝 25（門檻是我先訂的，老師還沒確認）。預覽頻道／`--unlock` 全開。
- 選服裝畫面：選關畫面右上「服裝 Outfits」→ `show_outfits()`；縮圖 `assets/ui/outfit_<id>.png`（共約 257 KB，在主要 pck）。
  選擇存 `user://jump_outfit.json`（每台裝置各自記，沒有跟學號同步）。
- 解鎖後才下載：服裝不在主要 pck。`scripts/build_outfit_pck.gd` 把每套打成 `ken_conductor_v1.pck`（2.72 MB）、`ken_space_v1.pck`（2.91 MB）；
  遊戲從 `<遊戲網址>/outfits/<pck>` 下載到 `user://` 後 `load_resource_pack`。**部署時要把這兩個檔放到網站 `jump3d/outfits/`**（還沒放）。
  換服裝模型要改檔名版本號（_v2），不然裝置會用舊的。
- 指令：`Godot --headless --path . -s scripts/build_outfit_pck.gd -- <輸出資料夾>`；
  電腦模擬網頁版：`Godot --main-pack <匯出的 pck> -- --level=1 --unlock --outfit=space --outfits=<服裝 pck 資料夾> --bank=... --landmarks=...`。
  測試參數：`--outfit=<id>`、`--outfits=<資料夾>`、`--outfitsopen`（選單直接開服裝畫面）。
- 驗證：主要 pck 4,643,296 bytes（比正式站現行多約 114 KB）、裡面沒有服裝檔；從主要 pck＋服裝 pck 啟動，兩套都載入成功並在第 1 關跑；
  第 1 關 runbot（預設、太空裝）都過關。中文字型已重做（1011 字）。**沒測：瀏覽器實際下載、iPad、下載失敗的提示、服裝版的表情。**
- 測試小坑：`_run_stomp` 的連踩用真實時間 1.5 秒判斷，headless `--fixed-fps` 跑得比真實時間快時會連成一串（分數 2590 > max 2350），不是玩家實際會遇到的情況。

## 2026-12-09 18:12：用星星換服裝＋新 Ken 上預覽頻道 jump-v2（正式站沒動、未 commit）

- 老師確認門檻 10／25 顆星。匯出 `--export-release "Web"` → `patch_jump_shell.py` → 服裝 pck 複製到 `site/public/jump3d/outfits/` → `firebase hosting:channel:deploy jump-v2 --expires 7d`（到期 2026-12-16 18:12）。
- 讀回：預覽 `index.pck` 4,662,848、`outfits/ken_conductor_v1.pck` 2,716,324、`ken_space_v1.pck` 2,909,632；正式站 `index.pck` 仍 4,433,276、沒有 outfits/。
- 瀏覽器實走（內建瀏覽器，直接開 `jump3d/index.html?bank=../ershui-3d-quest-jump/bank/`）：選關 → 服裝 Outfits → 點太空裝 → 下載 200 → 顯示穿著中 → 第 1 關 Ken 穿太空裝在跑。只有 UID 警告（無害）。
- 沒測：iPad、從學號登入頁進去的完整流程（測試學號 99901 已是「任務完成」，再玩一次要按確認，內建瀏覽器按不了）、列車長在瀏覽器裡、下載失敗提示。
- 注意：`site/public/jump3d/` 現在是 v2 匯出檔；**正式部署前老師要先在 iPad 驗收**，否則不要從這個資料夾部署正式站。

## 2026-12-09 18:32：表情 joy／ouch 接進遊戲（三套服裝），預覽 jump-v2 已更新（正式站沒動、未 commit）

- 做法（`game.gd` 檔尾「表情」區）：臉部疊圖放在材質 detail 層（MIX、UV1），平常放 4×4 全透明圖，`face(name, secs)` 只換貼圖。
  觸發：測驗題答對／答錯（1.6 秒）、答案台階答對 joy 1.8 秒／答錯 ouch 1.4 秒、撞蝸牛 ouch 1.3 秒、過關慶祝 joy 8 秒。
- 貼圖：探險裝 `assets/models/ken_v2_face_{joy,ouch}.png`（在主要 pck）；服裝 `assets/outfits/ken_<id>_face_*.png`（在各自服裝 pck）。
  `.import` 要設 `mipmaps/generate=true`、`size_limit=768`、`detect_3d/compress_to=0`。
- 兩套服裝的表情：`face_proj.py render` → Codex 改表情（4 張，提示詞同探險裝）→ `bake`；工作檔在 `tools/ken_v2_ref/face_conductor/`、`face_space/`。
- 服裝 pck 改名 `_v2`（含表情）：conductor 2,926,060、space 3,127,544；主要 pck 4,877,676（比正式站 4,433,276 多 444 KB）。
- 檢查：`GAME=1 MODEL=… ANIMS=… FACE=… PREFIX=… Godot -s scripts/ken_v2_face_check.gd`；總表 `tools/ken_v2_ref/ken_v2_expressions_ingame_check_v1.png`。
  runbot（主要 pck＋列車長服裝 pck、`--lanewrong=1`）過關，`RUNBOT face` 記錄 joy 6 次、ouch 2 次。
- 已知瑕疵（特寫才看得到）：ouch 閉眼仍有眼球凹凸；服裝版鼻子周圍有一圈淡邊、臉頰有細接縫線。
- **瀏覽器沒驗到表情**：部署後內建瀏覽器視窗沒顯示在畫面上，網頁停在讀取題目 2%（背景分頁不跑動畫），不是確定的錯誤，但也沒有證明；只讀回檔案大小正確。
- 單獨開 `jump3d/index.html?bank=…` 時地標下載網址會算錯（`_load_landmark` 用 `location.href` 取到 query 裡的 `/`）；從任務頁進去不受影響，沒修。

## 2026-12-09 19:15：老師回報「預覽頁面無法答題」——電腦 Chrome 重現不出來（未修改任何東西）

- 用 Claude in Chrome（真的 Chrome 視窗）實走預覽 jump-v2：
  ① 直接開 `jump3d/index.html?bank=…`：進選關 → 第 1 關 → 碰星星 → 排字題點字卡、檢查答案、「答對了」、Go! 繼續，全部正常。
  ② 從學號登入頁（測試學號 99901，原本是 Mission Complete 0/37、13/13，按「再玩一次」開新一輪）：選關 → 第 1 關 → 排字題答對 → ★ 1/3、拿到磁鐵、繼續跑，正常。
- 觀察到但還沒確定是不是老師說的問題：
  - 第一次進第 1 關載入 67.7 秒（`RUNBOT load_ms=67712`），期間整頁沒回應；第二次 4.0 秒。可能是第一次編譯著色器或視窗被蓋住，沒查清楚。
  - 按「Go! 繼續」後有約 5–10 秒頁面沒回應（截圖逾時），之後恢復。
  - 學號已是「任務完成」時，登入後只看到 Mission Complete 畫面，要按「再玩一次」才進得去遊戲。
- 沒測：iPad 觸控、聽力題（答案台階）在瀏覽器裡。等老師說明是哪個畫面、哪個裝置。

## 2026-12-19 SF3 聽力音檔背景嗡聲修正（已上線）
- `data/sf3/listen_audio/` 20 題＋20 慢速共 40 支，從 `listen_audio_work` 原始錄音離線重串（0 元）；原因是 anullsrc 8-bit（11/11 老師在 iPad 聽到的「微微雜音」）。舊檔備份 `C:\Users\User\dev\backup_audio_8bit_20261219\ext\jump\`；`tools/make_sf3_listen_audio.py` 已加 s16＋bit_guard（舊版 `.bak_20261219_8bit`）。
- 線上：hwg5-clock-tower 的 `ershui-3d-quest-jump/bank/` 換成 bank-f6c76caa47a6.pak（只換 mp3）；**jump3d 遊戲本體沒動**——部署是從 C 槽暫存副本做的，jump3d 用正式站下載的版本，G 槽 Ken v2（index.pck、兩套 _v2 服裝）仍未上線。之後從 G 槽部署時鐘塔站會一併推上 Ken v2。
