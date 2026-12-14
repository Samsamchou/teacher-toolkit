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
