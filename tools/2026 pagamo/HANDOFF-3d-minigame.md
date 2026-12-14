# 3D 畫面升級＋二水怪獸小遊戲｜交接（分支 feature/land-3d-minigame）

規格卡：`rdq/RDQ-spec-3d-visual-minigame-20261214.md`（confirmed，老師 12/14：小遊戲每場 ≤25 秒、魔王 ≤35 秒）。
這份交接只寫這條開發線；主線的進度看 `HANDOFF.md`。合併時這個檔不會和主線的 HANDOFF 撞在一起。

## 開發線在哪裡
- 分支 `feature/land-3d-minigame`，工作資料夾 `C:\Users\User\dev\land-3d`（git worktree，只取出 `tools/2026 pagamo/`）。G 槽的 main 沒有切換。
- 這個資料夾的 `app/` 已經放好 node_modules、`functions/data/questions.js`、`papers.js`、`site/public/qmedia`、`functions/.env.*`（都不入庫，從 12/13 的暫存副本複製來的；主線更新了題目要再複製一次）。
- 建立 worktree 時踩到的坑：`git sparse-checkout set` 在 Git Bash 裡要寫 `"tools/2026 pagamo/"` 不要用 `/` 開頭（會被換成 `C:/Program Files/Git/...`）；也不要讓它把 `core.sparseCheckout` 寫進共用設定（已清掉，只留在 worktree 自己的 config.worktree）。

## 第 1 段做了什麼（2026-12-14，本機完成，**還沒部署、還沒上預覽網址**）
1. **佔領／攻擊瞬間兩種版本**（`site/src/map/moment.js`）
   - a 升旗版：格子彈起來 → 原本的旗子、彩紙、煙火；攻擊是水球從自己的地飛過去。
   - b 光波版：格子彈起來＋六根光柱＋往外擴的光波；攻擊是天上打下來的光束。
   - 兩版都有：鏡頭推近再回原位（學生自己動了鏡頭就不拉回）、攻擊打到才震動扣血、格子出現裂痕。每段 ≤1.5 秒；按下一步會直接收掉。
   - 低畫質（low／lowest）和「減少動態」不播加強效果，只有舊的效果。
   - 換版本：網址加 `?fx=a`、`?fx=b`、`?fx=off`（這個分頁會記住；預設 a）。
2. **二水怪獸小遊戲**（3D：`site/src/map/mini.js`；畫面：`site/src/student/mini.js`、`mini.css`）
   - 時機：答對「這題就佔領／升級」的那一題 → 題目面板先收起來 → 怪獸從那一格冒出來 → 玩完（贏、輸、略過）→ 接著播「佔領成功」。
   - 不答題。墨水史萊姆＝一直點牠把牠點小（14 下，不點會慢慢長回來）；齒輪小妖＝地上的光球轉到黃色區時按空白鍵或點一下（3 次，沒對準倒退 1 次）；稻田蛙＝牠跳到哪一格就點牠（5 次）。
   - 魔王（蒸汽鐵龍、水圳龍王）：三種玩法各玩一小段（9 下、2 次、3 次），35 秒。只在升到 5 級、或搶回自己被搶走的地（出生區，或以前佔領過的地）時出現。
   - 攻擊只有泡泡、光束、水柱、星星（POP!／Zap!／Splash!／Twinkle!），沒有武器；打倒化成星光。
   - 怪獸模型 8 隻都壓好放在 `site/public/models/mon_*.glb`（各約 60–115 KB，來源 `2026 3D games/godot-ershui-quest/assets/models`，用 `app/tools/pack-monsters.mjs` 壓），小遊戲開始才下載。珍奶怪、鉛筆小鬼、粉筆幽靈還沒有玩法。
3. **後端只新增兩個函式**（`functions/lib/miniApi.js`、`lib/mini.js`、`shared/mini.js`）：`miniStart`、`miniEnd`。舊函式沒有改。
   - 一場綁在「剛剛佔領或升級成功的那次作答」上（3 分鐘內、同一次只能玩一場）。怪獸由後端隨機決定。
   - 每人每天前 3 場有獎勵（輸、贏都算一場；略過、太晚回報不算）。贏了才有獎：一般怪獸一半機率紅包、一半機率道具；魔王一定是少見以上的道具。
   - 老師把道具關掉時，小遊戲也不出現。新資料放 `minis/{uid}`，規則本來就全擋，不用改 Firestore 規則。
   - 後端等超過 2.5 秒沒回應，學生端就不等了，直接慶祝（避免剛睡醒的函式讓畫面卡住）。

## 測試（2026-12-14 都跑過）
- `node tests/backend/run.mjs`：整套 77 項通過（原 72＋小遊戲 5）。
- `python tests/e2e/mini.py <資料夾> [--size 1366x768] [--fx a|b] [--nostack] [--sid 50122] [--video 資料夾]`：整個流程（登入→佔領→小遊戲贏／略過／放著不玩／再贏），1366x768 和 1920x1080 各 13 項通過、主控台沒有錯誤、60 fps。
- `python tests/e2e/bank.py --size 1366x768`：全部通過（6 種題型，小遊戲用 `?mini=off` 的開關關掉）。
- `python tests/e2e/run.py`：**沒通過，但不是這條開發線造成的**——`KeyError 'hwg5u4a_L1_3'`，12/13 起地圖會抽到小考題，run.py 的答案表只有內建選擇題。主線也一樣，要另外修。
- 寫測試時踩到的坑：小遊戲一出現題目面板就收起來（看不見），所以等 `.question.done` 要用 `state="attached"`，判斷有沒有佔領要看資料庫，不要讀面板上的字。
- 地圖試驗頁（不用後端）：`site` 裡 `node node_modules/vite/bin/vite.js --port 5189`，開 `http://localhost:5189/map-dev.html`，左上角有「史萊姆／齒輪小妖／稻田蛙／魔王」和版本選單。
- 連接埠 9199、8180、5101、5179 和主線共用：兩邊不能同時開本機環境，`run.mjs` 會排隊等，`stack.mjs` 被占用時直接停。

## 開關和命名
- `?mini=off`：這個分頁不出現小遊戲（`sessionStorage land-mini`）；`?fx=a|b|off`：佔領瞬間的版本（`land-fx`）。
- 小遊戲畫面的根樣式是 `.mgame`。**不要用 `.mini`**：那是「短文縮小」和「小獎品卡」原本的樣式，撞名會弄壞版面（12/14 踩過）；`.over`、`.won`、`.lost` 也已經有人用。
- 給老師看的截圖和錄影：G 槽 `截圖/3D升級-第1段-20261214/`（不入庫）。

## 還沒做／沒驗證
- 預覽網址：老師看過本機截圖、同意後才 `firebase hosting:channel:deploy`；**後端的兩個新函式要另外問老師才能部署**（預覽網址和正式站共用後端；沒部署前，預覽網址上小遊戲不會出現，只看得到佔領瞬間）。
- 電腦教室實機（最舊的電腦）沒測；被搶的同學那一邊的畫面（地閃紅光）沒做。
- 第 2 段（角色對決、答題卡從 3D 場景出來）、第 3 段（地圖生命感）還沒開始。
- 說明頁（怎麼玩）還沒加小遊戲的說明。

## 2026-12-14 下午：老師選 b、同意部署
- 老師選 **b 光波版**（預設已改成 b，commit 6b082d2）。
- 已部署：只建立 `miniStart`、`miniEnd` 兩個新函式（`--only functions:land:miniStart,functions:land:miniEnd`，其他 40 個函式沒有重新部署）。讀回：未登入呼叫回 `not-signed-in`。
- 預覽網址（只換網頁，2026-12-28 到期）：https://ershuienglishland--land-3d-2k78tp9c.web.app ，頻道名 `land-3d`。正式站沒動（仍是 index-sSeZAAUy.js）。
- 注意：預覽和正式站共用資料庫，在預覽網址佔的地、拿的獎都是真的。
- 老師回饋（待做，RDQ 第二輪進行中）：看影片分不出三種玩法；遊戲畫面要放大、說明文字範圍縮小；玩法想改成發射光束、泡泡等（參考二水 3D 闖關的 8 種攻擊、Critical 會心一擊、魔王最後一擊慢動作＋煙火）。

## 2026-12-14 下午：小遊戲 v2（發射攻擊）
- 規格卡 `rdq/RDQ-spec-minigame-v2-shooting-20261214.md`（confirmed）。第 1 段的「點怪獸」玩法整個換掉。
- `map/mini.js` 重寫：愛心（一般 6、魔王 10）、8 種攻擊輪流、三種操作（button／charge／aim，魔王依血量換）、會心一擊扣 2、時間到自動打完（一定成功）、最後一擊慢動作＋煙火；鏡頭由小遊戲接手拉近（a 貼近、b 第一人稱，`?mv=a|b`）；附近的樹暫時收起（`props.clear`）、座號牌收起。
- `student/mini.js`、`mini.css` 重寫：一行說明、怪獸頭上的愛心和倒數、Attack! 按鈕（光圈／蓄力條）。`sound.js` 加 8 個攻擊音和 crit。
- `tests/e2e/mini.py` 改成 v2 的機器人：`--mv a` 和 `--mv b` 各 13 項通過（12/14）。後端沒改（獎勵分級還沒做，要改 miniEnd，部署前先問老師）。
- 還沒做：後端整套和 bank.py 在 v2 之後還沒重跑；預覽網址還是 v1；魔王只在試驗頁用機器人玩過；1920 還沒跑。
- 等老師選鏡頭 A 或 B：`截圖/3D升級-小遊戲v2-20261214/`。

## 2026-12-14 傍晚：鏡頭 B、取消蓄力、第三種玩法「擋回去」
- 老師選鏡頭 **B 第一人稱近景**（預設已改，`?mv=a` 還能看 A）；取消蓄力玩法（程式和樣式已移除）。
- 第三種玩法 block（規格 `rdq/RDQ-spec-minigame-block-mode-20261214.md`，confirmed）：齒輪小妖丟齒輪，飛進角色身前的光圈時按 Attack!／空白鍵／點畫面打回去；正中間＝會心一擊；太早按揮空 0.4 秒；沒擋到只有角色晃一下。魔王三段：按鈕 → 擋回去 → 瞄準。
- 開場示範（Ready 的 1.6 秒內）：按鈕自己按兩下、示範齒輪飛一次、瞄準玩法在怪獸身上出現「點牠！」的圈。
- 測試（12/14）：`tests/e2e/mini.py` 1366 和 1920 都通過、後端整套 77 項、bank.py 通過。後端沒有改。
- 預覽頻道 land-3d 已更新到這一版。還沒做：獎勵分級（要改 miniEnd）、低畫質模式實測、魔王在完整流程裡的測試、電腦教室實機。

## 2026-12-15：斜角構圖（主角左下、怪獸右上）
- 規格 `rdq/RDQ-spec-minigame-diagonal-view-20261215.md`（confirmed）。老師回饋：第一人稱時主角背影壓在怪獸上、光圈和紙花蓋住怪獸、盾牌圖示疊在怪獸頭上。
- `map/mini.js` 的 B 鏡頭改掉：主角 `[x-0.85, z+1.05]`、怪獸 `[x+0.75, z-0.4]`、鏡頭 `[x-0.4, y+1.55, z+2.95]`；一般怪獸 1.15 倍。光圈在主角前方 0.62、縮成 0.72 倍；齒輪從怪獸靠主角那一側的手邊丟出。
- 紙花：`fx.pop` 多了 `size`、`amt`；打中的紙花縮小，最後一擊的煙火放在怪獸頭頂上方的天空。
- 小遊戲期間收起：道具圖示（`itemFx.setHidden`）、座號旗和選取框（`overlay.hideFlags`）、座號牌。
- Attack! 按鈕移到 `left: 40%`（主角右邊的空地）。
- 測試（12/15）：`tests/e2e/mini.py` 1366 和 1920 各 13 項通過、主控台沒有錯誤、60 fps。後端沒改、沒重跑；bank.py 沒重跑。
- 已知：平交道號誌（X 形桿子）是合併在地形裡的，收不起來，在鐵路旁的格子會出現在畫面中間。
- 踩坑：在一行很長的程式中間插 `//` 註解，會把後面同一行的程式全部蓋掉（光圈因此跑到原點）；行中間一律用 `/* */`。
- 截圖和錄影：G 槽 `截圖/3D升級-斜角構圖-20261215/`。預覽頻道 land-3d 已更新到這一版（12/14 下午，index-BZxId8_v.js）。

- 2026-12-14 預覽實玩：三種玩法都玩過。小遊戲函式冷啟動約 2.7 秒，原本網頁只等 2.5 秒會直接略過小遊戲 → `site/src/student/mini.js` 的 `WAIT_MS` 改 6000；預覽 `index-CPFIK0gT.js`。main 全量部署 functions 會刪掉 miniStart／miniEnd（當天已只補部署這兩支）。

## 2026-12-14 晚：上正式站（規格卡 `rdq/RDQ-spec-land-3d-release-ipad-20261214.md` 第一段）

- 老師「好，部署正式站」→ 併入 main 的 39f66aa（無衝突）後，從這個工作樹部署：
  - 函式只部署 4 支（`--only`，沒有 `--force`）：`teacherMini`（新）、`teacherClass`、`miniStart`、`miniEnd`；正式專案現在 43 支。
  - 網站 260 檔，讀回 SHA-256 260／260 相符；正式站 `index-BfPxRxVn.js`。首頁、老師頁主控台沒有錯誤。
- 新功能：老師後台班級頁「二水怪獸小遊戲」開關（班級欄位 `miniOff`，預設開）。
- 部署前一定要先從 G 槽複製不入庫的 `functions/data/papers.js` 和 `site/public/qmedia/`，否則小考會掉考卷和圖音檔。
- 測試（合併後）：後端 78、mini.py 13、quiz.py 通過；bank.py 第一次 1 項沒過、原樣重跑全過（沒抓到是哪一項）。1920 沒重跑。
- 沒做：沒有登入正式站實際玩（等老師用假帳號驗收小遊戲和領獎）；教室電腦、低畫質沒測。
- main 還沒快轉到這個分支（請主線 `git merge --ff-only feature/land-3d-minigame`）；分支還沒推。
- 下一步：第二段 iPad 支援（雙指縮放、觸控提示文字、橫放排版、螢幕鍵盤不遮題目、舊 iPad 效能）→ 模擬測 → 預覽 → 老師實機。

## 2026-12-14 晚：iPad 支援（規格卡第二段，只在預覽，還沒上正式站）

- `site/src/common/device.js`：`TOUCH`（hover:none＋pointer:coarse；`?touch=1` 可在電腦強制）、`initDevice()` 加 `html.touch`，螢幕鍵盤開著時加 `html.kb` 並寫 `--vvh`／`--vvt`（visualViewport）。
- `map/controls.js`：兩指捏合縮放（朝兩指中間），第二根手指放下就取消拖曳、不會誤選格子。
- 觸控版文字：作答提示、答完提示、小遊戲說明和按鈕副標、「怎麼玩」；窄畫面（≤1240 px）小遊戲說明列縮字。
- 直放：`body::after` 蓋「請把平板轉成橫的」。螢幕鍵盤：題目面板縮到鍵盤上方、圖片縮小。
- 效能：平板從中畫質開始（`createGovernor` 的 `start`），夠順才升高畫質。
- 測試：`python tests/e2e/touch.py <資料夾> [--size 1024x768]`（要先開 stack）。1024x768、1180x820 全過；電腦版 mini.py 13 項也過。
- 只是電腦模擬，沒測到的：真的 iPad Safari（螢幕鍵盤是用假高度模擬的）、舊 iPad 實際幾格、聲音、拖曳題／字母卡／配對題／口說題用手指操作、老師後台。
- 考卷題目文字「看圖，用鍵盤打出正確的單字」來自不入庫的 papers.js，沒改。
- 12/14 晚：老師實機確認 iPad 四項（捏合、提示文字、直放、螢幕鍵盤）後說「iPad 支援可以上正式站」→ 只部署網站（函式沒動），260 檔讀回相符。下一件：截止時間（`rdq/RDQ-spec-deadlines-20261214.md`，等老師確認）。

## 12/14 晚：小考與指派任務的截止時間（規格卡 `rdq/RDQ-spec-deadlines-20261214.md`，confirmed）

- 做了什麼：小考派考設定、指派任務各多一個截止時間（「沒有最後期限」開關、1 天／1 星期／2 週、自訂日期時間）；過期後小考不能再開始（進行中的可考完）、指派任務回到全年級題目；老師頁顯示「到…截止・還剩…」／「已截止」＋「延長 1 天」＋「取消指派」；學生小考清單與資料卡顯示截止時間。
- 順手修：指派頁上方小考清單讀完或存檔時整頁重畫，會清掉下方指派任務還沒儲存的勾選（`bank.py` 偶爾失敗就是這個）→ `desk.js` 的 `taskBox` 設定沒變就沿用。
- 檔案：`functions/shared/until.js`（新）、`lib/testApi.js`、`bankApi.js`、`bank.js`（`unitsNow`）、`game.js`、`itemApi.js`、`speakApi.js`、`teacher.js`、`errors.js`；`site/src/teacher/bank/until.js`（新）、`papers.js`、`assign.js`、`desk.js`、`bank.css`；`site/src/student/test/test.js`、`test.css`、`game.js`、`student.css`；`tests/backend/quiz.test.mjs`、`tests/e2e/until.py`（新）。
- 測試：後端 79／0；`until.py` 21／21；`quiz.py`、`touch.py`（1024x768）、`mini.py`、`bank.py`（連 3 次）都過。
- 還沒做：後端函式還沒部署（要老師同意）：`teacherTestAssign`、`teacherPapers`、`myTests`、`testStart`、`teacherAssign`、`teacherClass`、`startQuestion`、`useItem`、`micBroken`、`submitSpeech`。函式部署前，預覽和正式站設了截止時間也不會存（舊函式會忽略）。
- 沒測到：真的等到時間過期（測試是直接改資料庫時間）；iPad 上的日期時間選擇器；跨日光節約時區（不適用台灣）。
- 12/14 22:1x：老師說「好，更新函式」→ 只部署 10 個函式（teacherTestAssign、teacherPapers、myTests、testStart、teacherAssign、teacherClass、startQuestion、useItem、micBroken、submitSpeech），全部 Successful update。正式站網站仍是 iPad 版（index-BWgFFChU.js），截止時間的畫面只在預覽（index-8E1T5593.js）；等老師看過再部署網站。主線下次部署這幾個函式前必須先合併 079cb5c。
- 12/14 晚：老師說「好，部署正式站」→ 只部署網站（index-8E1T5593.js），260 檔讀回相符。截止時間（函式＋網站）全部上線。待辦：push 分支（079cb5c、21ba1ba 與這筆）；主線合併；老師實際派一次有截止時間的小考。
