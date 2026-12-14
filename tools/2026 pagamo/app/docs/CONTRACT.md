# 二水英語領地爭奪戰｜階段 0 共用契約（所有模組都要遵守）

Working root (call it ROOT): the folder that contains this docs/ folder. ES modules everywhere, Node 22+, Three.js 0.187, Firebase JS 13, Vite 8. No TypeScript, no UI framework. Comments short, Traditional Chinese.
Emulator project id is ALWAYS `demo-ershui-land`. NEVER run `firebase deploy`, never touch the real project `hwg6u02ouch`, never enable APIs, never spend money. Never run local Blender. Do not write secrets or any e-mail address into files that go to Git (the GitHub repo is public).

## Product
Primary-school (grades 3–6, Taiwan) English quiz land-grab game, played in a COMPUTER ROOM: mouse + keyboard, Chrome, possibly old PCs with integrated graphics, 1366×768 and 1920×1080. One class (up to 30 seats) shares one map and may take each other's land. Everything visual and every name is original with an Ershui (彰化二水) theme. Do NOT mention PaGamO or copy its look anywhere in UI/code.
UI language: Traditional Chinese first, short English where helpful; English text uses font "Comic Relief" (site/public/fonts/comic-relief-latin-{400,700}-normal.woff2), Chinese falls back to "Microsoft JhengHei", sans-serif. Text big enough for children (body ≥18px, questions ≥24px). No student names anywhere, only seat number like「2號」.
Name: 二水英語領地爭奪戰 / Ershui English Land Battle.

## Files and owners (edit ONLY your own files; need a change elsewhere → report it)
- functions/shared/hex.js, rules.js, package.json, vite.config.js, firebase.json — fixed, read-only.
- WORLD+MAP owner: functions/shared/world.js, functions/test/world.test.js, site/src/map/**, site/map-dev.html (dev harness)
- BACKEND owner: functions/index.js, functions/lib/**, functions/test/** (except world.test.js, questions.test.js), firestore.rules, tests/backend/**
- CONTENT owner: functions/data/questions.js, functions/test/questions.test.js, docs/題目審查表.md
- STUDENT UI owner: site/index.html, site/src/main.js, site/src/student/**, site/src/common/** (api.js, base.css shared by others)
- TEACHER+CHECK owner: site/teacher.html, site/src/teacher/**, site/check.html, site/src/check/**
- site/public/models/*.glb (done, meshopt + webp): bld_school bld_school_gate bld_school_gym bld_station bld_waterpark bld_lintemple bld_baobao bld_yuanquan bld_library bld_post bld_market bld_fengbo steam_locomotive tree ken_rigged(walk,idle) zunbo_rigged(walk) shuiling_rigged(walk). Units/orientation are NOT normalised: measure bbox, scale to target, put base on ground.

## functions/shared/world.js (pure data+functions, no browser/Node API, deterministic)
export TILES: Map key→{q,r,type}; type ∈ grass|farm|forest|hill|sakura|bike|canal|river|rail|landmark|bridge
export ownable(q,r): boolean (canal, river, rail, landmark = false; others true; off-map false)
export SPAWNS: array index 1..30 → {q,r}; each spawn and its 6 neighbours are ownable, all 30 seven-tile clusters are disjoint, with at least one free ownable tile adjacent to every cluster
export LANDMARKS: [{id,zh,en,model,q,r,size,rotY,factZh,factEn}] footprint = centre + 6 neighbours (type landmark)
All ownable tiles form ONE connected component (bridges/crossings over canal and rail). World-map layout is simplified but follows real directions (north = −z, east = +x).

## Firestore (asia-east1), all writes by functions only
- config/app {year:115}
- classes/{115_501} {cls:"501", firstLoginUntil:ms|0, createdAt}
- accounts/{115_50102} {sid, classDoc, hash, salt, mustChange, locks:{[sourceKey]:{n,until,at}}, ticketHash, ticketUntil, lastLoginAt, prevLoginAt, conflictAt, changedAt, sv} — NEVER client-readable
- classes/{c}/players/{uid} {sid, seat, avatar|null, energy, energyAt, tiles, correct, answered, joinedAt, home:{q,r}, sv}
- classes/{c}/tiles/{q_r} {q,r,owner:uid|null, seat, level, hits:{[attackerUid]:damageSoFar}, updatedAt} — doc exists only when touched
- pending/{uid} {attemptId,q,r,mode,questionId,order,startedAt,expiresAt}; attempts/{attemptId} {uid,sid,classDoc,questionId,q,r,mode,answer,correct,at,result}
Rules: a student token (claims role:"student", cls:"115_501", sid, seat, sv) may READ only classes/{own cls}, its players and tiles. Teacher claims do not exist: teacher = Google sign-in and is verified in functions only. Everything else denied. All client writes denied.

## Callable functions (region asia-east1, onCall v2, maxInstances small). Errors: HttpsError with details.code (below) and Chinese message.
Student:
- studentLogin({sid,password}) → {mustChange:true,ticket} OR {token,lastLoginAt(previous login ms|null),sid,seat,cls}
  codes: bad-format, no-account, wrong-password(+left), locked(+until), first-login-closed, in-progress(+until)
  default password only works while mustChange && class.firstLoginUntil>now. While first login is closed, typing the default password always answers first-login-closed (changed or not), so it does not reveal who still uses it. Wrong attempts count atomically PER (account, client IP) — lib/locks.js; the IP is the last X-Forwarded-For entry; only a hash is stored; at most 12 sources per account. 5 wrong from one source → that source is locked 5 min (outsiders cannot lock a classroom out). While locked even the right password is refused.
  While an unexpired ticket exists, a second default-password login gets in-progress (no second ticket) and sets conflictAt for the teacher.
- cancelTicket({sid,ticket}) → {ok} voids the student's own unused ticket (「這不是我的學號」).
- changePassword({sid,ticket,newPassword}) → same success shape as login. codes: bad-ticket, weak-password. newPassword must match NEW_PASSWORD (any 4 digits except 0000). ticket is one-time, 10 min, stored hashed. There is no way into the game without changing it.
- enterGame() → {player, pending:{q,r,expiresAt}|null} (pending = unanswered question location, no question content) creates player + 7 start tiles at SPAWNS[seat] on first entry (if some start tiles are already taken by somebody, they are only unowned ones that are granted; home moves to nearest free cluster if the centre is taken). Idempotent.
- setAvatar({avatar})
- startQuestion({q,r}) → {attemptId,mode:"claim"|"attack"|"train",energy,question:{id,type:"choice",prompt,passage?,options:[string]},hp,maxHp,expiresAt}
  claim = unowned ownable tile adjacent to own tile; attack = classmate's tile adjacent to own tile; train = own tile with level<5. codes: not-adjacent, not-ownable, protected, low-energy, max-level. Costs 15 energy. Options are shuffled by server. The answer is never sent before submit. An unexpired pending question for the SAME tile is returned again without new cost (page reload); for another tile it is abandoned.
- submitAnswer({attemptId,choice:index}) → {correct,answerIndex,explainZh,explainEn,tile:{q,r,owner,seat,level,hp,maxHp},captured:boolean,leveled:boolean,player:{energy,energyAt,tiles,correct,answered}} Idempotent per attemptId: a repeated submit returns the stored result. Correct: +9 energy, damage 25 (claim/attack: if no tile next to the target is still mine → note:"not-adjacent", no damage); own accumulated damage ≥ maxHp → capture (owner changes, level 1, hits cleared, both players' tiles counters updated, re-check protection and current owner inside the transaction). Train: 3 correct hits → level+1.
  Wrong: no damage.
- protection (victim): joined < 3 days ago OR tiles ≤ 7 → cannot be attacked.
Every student callable verifies claim sv === account.sv (session ends after reset) and uses Firestore transactions.
Teacher (Google account e-mail, verified, in param TEACHER_EMAILS comma list, from functions/.env — the file is gitignored; tests use teacher@example.com in functions/.env.demo-ershui-land):
- teacherHome() → {year,classes:[{cls,firstLoginUntil,count}]}
- teacherClass({cls}) → {cls,firstLoginUntil,students:[{sid,seat,mustChange,lockedUntil,lastLoginAt,tiles,answered,correct,energy}]}
- teacherCreateAccounts({cls,seats:[int]}) → {created,existing} (new = default password, mustChange)
- teacherFirstLogin({cls,minutes}) minutes 0 = close, max 120 → {firstLoginUntil}
- teacherResetPassword({sid}) → default + mustChange, unlock, sv+1, revoke tokens, progress kept
- teacherUnlock({sid}) clears every source's lock; also voids an unfinished first-login ticket
- teacherUnlockClass({cls}) → {unlocked} clears locks of the whole class (does NOT touch tickets)
- teacherClass students also carry changing, conflictAt, changedAt; class carries locksLastHour
- teacherResetMap({cls}) → clears tiles/players/pending of that class (accounts stay). Must require {confirm:cls}.
Passwords: node:crypto scrypt + per-account random salt, timingSafeEqual; never logged, never returned.

## Question record (functions/data/questions.js, export QUESTIONS array) — compatible with English Lesson Hub "choice"
{id:"c001",type:"choice",modelVersion:3,prompt,passage?,options:[4 strings],answer:[index],points:1,grade:3|4|5|6,explainZh,explainEn}

## Map engine API (site/src/map/index.js)
createMap(canvas, {quality:"auto"|"high"|"low", onReady, onProgress(0..1)}) → {
 setMe(uid), setTiles(Map key→tile doc), setPlayers(Map uid→player doc), setSelected(q,r|null), setAvatar(id), moveAvatarTo(q,r) (walk animation),
 focus(q,r,{instant}), onTileClick(cb(q,r,info)), onTileHover(cb), playCapture(q,r), playHit(q,r,ratio), getStats()→{fps,avgMs,drawCalls,triangles,quality,renderer}, setQuality(q), resize(), dispose() }
Player colour: seatColor(seat) exported from site/src/map/colors.js (30 distinguishable colours; used by HUD/ranking too).

## site/src/common/api.js (STUDENT UI owner writes it FIRST, within the first minutes)
exports: call(name,data) (throws Error with .code and .details), signInStudent(token), signInTeacherGoogle(), signOutAll(), onUser(cb), watchClass(classDoc,{players(cb Map),tiles(cb Map),error(cb)}) → unsubscribe, isEmulator. On localhost with no `?prod` uses emulators (auth 9199, firestore 8180, functions 5101) with project demo-ershui-land; otherwise config from site/src/common/firebase-config.js (placeholder now; filled at deploy).
Student auth persistence = browser SESSION (shared computers in the computer room): closing the tab signs out. A visible 登出 button.
App Check: client initialises reCAPTCHA Enterprise only when firebase-config.js has appCheckSiteKey; functions enforce it only when functions/.env has ENFORCE_APP_CHECK=true. Off in the emulator.

## 2026-12-12 追加：詳細解答、音效、錯題本（RDQ-spec-sound-feedback-explain-20261212）
Question record gains (all required, for all 60): `fullEn` (the complete correct English sentence or the correct answer in context; for reading questions the answer as a full sentence), `fullZh` (its natural Traditional Chinese translation, Taiwan usage), `whyWrong` (array of 4, same order as `options`; `null` at the correct index; each other entry one short child-readable Traditional Chinese sentence saying why THAT option is wrong, ≤40 chars), `tipZh` (one short key word / sentence-pattern tip, e.g. 「There is ＋ 一個東西；There are ＋ 很多東西」, ≤45 chars).
submitAnswer additionally returns `fullEn, fullZh, tipZh, options:[{text, why|null}]` in the order the student saw (server maps the shuffle), still nothing before submit.
New callable `myMistakes()` → `{items:[{questionId, prompt, passage?, fullEn, fullZh, tipZh, explainZh, explainEn, answerText, options:[{text,why|null}], wrongCount, lastWrongAt, learned:boolean}]}`: questions this student has answered wrong (from attempts), `learned` = answered correctly after the last wrong; max 60, newest first. Read-only, costs no energy.
Implementation notes (2026-12-12, beyond the lines above):
- attempts/{attemptId} also stores `order` (the shuffled option order) and `choice`; the stored `result` already contains fullEn/fullZh/tipZh/options. A repeated submit of an attempt saved before this change is completed from the bank (`withExplain`): with `order` → all fields, without → fullEn/fullZh/tipZh only (no `options`; the client then falls back to the options it showed). Questions without the new fields: fullEn = the blank filled with the right option (or the right option), fullZh/tipZh = "", why = "" for wrong options.
- myMistakes reads `attempts where uid == caller` (single-field index only, no composite index), fields questionId/correct/at, limit 2000, and aggregates in memory; `options` are in bank order. The student page calls it once after entering and then keeps the list up to date locally from submitAnswer results.
- Map engine additions: `playCapture(q,r,{big,color})` (big = flag + fireworks, about 3 s), `playCheer({big})`, `playShake()`, `stopEffects()`; `debug.fx`, `debug.avatar.acting` for tests. prefers-reduced-motion: no shake, no fireworks, one small hop.
- Sound (site/src/student/sound.js): everything synthesised with Web Audio, no audio files. localStorage `land-sound` = all|sfx|mute. Test hooks: `window.__sfxLog` (names of effects played) and `window.__sound()`.

## 2026-12-12 追加：HWG 單元（RDQ-spec-questions-hwg5-hwg7-20261212）
grade 5/6 records also carry `unit` ("HWG5 U01"…"HWG7 U04", 5 questions each); grades 3/4 have none. `unit` stays on the server (publicQuestion does not send it). Retired ids c031, c033, c035–c060 must never be reused: old attempts point at them and the mistakes book skips ids that are no longer in the bank.

## 2026-12-12 追加：道具、抽獎、紅包、圖鑑（RDQ-spec-items-20261212；catalogue and numbers: functions/shared/items.js, shared by both sides — do not duplicate numbers)
### Storage
- `bags/{uid}` (server only, clients never read it): {uid, classDoc, stars, coins, chests, items:{id:n}, seen:{id:firstAtMs}, pity, drawDay:"YYYY-MM-DD" in Asia/Taipei, draws, armed:id|null, extraChest, openGate, starBoost:0..3, pass:{q,r,until}|null, hat, last:{opId,name,result}}. Created lazily; missing = all zero.
- players/{uid} gains `hat` (id|null) and `blessUntil` (ms); tiles gain `shieldUntil` (ms); classes/{c} gains `itemsOff` (boolean, default false). These are readable by classmates.
- pending/{uid} gains `aid` (item id|null), `removed` (array of displayed choice indexes), `paid` (energy actually paid), `retryChoice`.
### BagView (what callables return)
{stars,coins,chests,items,seen,drawsLeft,pityLeft,armed,extraChest,openGate,starBoost,pass,hat,hats:[unlocked hat ids],off}
### New callables (students; same session checks and transactions as the others). Every changing call takes `opId` (client random, 16–40 of [A-Za-z0-9_-]); repeating the last opId returns the stored result without doing it again.
- myBag() → {bag}
- drawPrize({source:"star"|"chest",opId}) → {prize,bag}. star: costs 5 stars, max 10 per Taipei day; chest: costs 1 chest, no daily limit. prize = {kind:"item",id,rarity,overflow:boolean} | {kind:"envelope",coins}. 25% envelope, else item 70/25/5. Pity: after 10 prizes in a row without a rare, the next is a rare item (counts chest + star; envelopes count as "no rare"; packs neither read nor change pity). December (Taipei): pomelo weight 3. overflow: already 9 → +10 coins instead.
- buyPack({pack,opId}) → {prizes:[3 items],bag}
- useItem({item,opId,q?,r?,attemptId?}) → {item,bag,...effect}
  - guava/pomelo → {player:{energy,energyAt}}; refused when energy is already 300.
  - AIDS (rice,bittermelon,inkstone,honey,eggplant,monkeycard): at most ONE per question. With `attemptId` of the live question → attached to it (refused if the question already has an aid; rice is never allowed here). Without → `armed` (refused if something is armed, if a live question exists, or if `when` is "during"); the next startQuestion consumes it into pending.aid.
  - rice: that question costs 0. bittermelon: wrong answer → everything paid is given back. eggplant → {removed:[displayedIndex]} one wrong option; submitting it is refused. monkeycard → a fresh startQuestion-shaped reply with a new attemptId, same tile, no energy. inkstone: first wrong submit → {retry:true,removed:[choice],now} with NO answer/explanation, nothing counted, the attempt stays open; the second submit is final; re-sending the same first wrong choice returns the same retry reply. honey: next correct hit does HIT×2 (claim, attack and train); if the answer is wrong or the hit does not happen (note), honey goes back to `armed`.
  - bucket(q,r own tile): clears other students' hits, keeps my training progress; refused if nothing to repair. shield(q,r own tile): shieldUntil = now+24h; refused if already shielded. Both → {tile}.
  - ticket(q,r): tile not mine, not adjacent, not protected/shielded → bag.pass for 24 h, only one at a time; with a valid pass the tile counts as adjacent in startQuestion and submitAnswer; capturing it clears the pass. No energy is taken by the ticket itself.
  - petals → extraChest; sluice → openGate; scarf → starBoost 3; blessing → player.blessUntil = now+2h. Refused when already active.
- setHat({hat:id|null}) → {hat}; needs the whole set in `seen`.
- teacherItems({cls,off}) (teacher) → {itemsOff}; teacherClass also returns itemsOff.
### Changes to existing callables
- startQuestion: reply gains `aid`, `removed`; attack on a shielded tile → error `shielded`; on a blessed owner → `protected`.
- submitAnswer: result gains `loot:{stars,chests,starsTotal,chestsTotal,bonusTile:{q,r}|null}` and `aid`. Correct → +1 star (+2 while starBoost>0; starBoost drops by 1 per finished question). Capture → +1 chest (+2 with extraChest, then cleared). openGate: on capture one random unowned ownable neighbour of the captured tile also becomes mine (tiles +1, no chest); no free neighbour → openGate is kept. Captured tile loses shieldUntil. `note` may also be "shielded".
- itemsOff: no stars/chests are earned; draw/use/buy are refused with `items-off`; armed effects, boosts and passes are paused (not consumed, not applied); existing shields/blessings/hats stay until they expire; myBag and setHat still work.
- enterGame copies bag.hat to the new player doc. teacherResetMap keeps bags but clears armed, pass, extraChest, openGate, starBoost.
### Pictures
site/public/items/{itemId|envelope|coin|pack-small|pack-medium|pack-large|chest-closed|chest-open}.webp, 320×320, transparent.
### Implementation notes (backend, 2026-12-12)
Files: functions/lib/items.js (pure rules), itemApi.js (callables), board.js (shared refs/tileView/question helpers), game.js.
- Error codes (Chinese text in functions/lib/errors.js, show `message` as is): `items-off`, `bad-item` (unknown item/pack/hat), `no-item`, `no-stars`, `no-chest`, `no-coins`, `daily-limit` (star draws), `op-used` (opId already used for something else or for an older action: call myBag), `aid-used`, `need-question` (eggplant/monkeycard without attemptId), `before-only` (rice with attemptId), `question-open` (arming while a live question exists), `cant-help` (nothing safe to remove / no other question), `removed-choice` (submitting a removed option), `effect-active` (something armed / boost, shield or blessing already active), `energy-full`, `shielded`, `protected`, `tile-full` (bucket), `not-yours` (bucket/shield), `not-far` (ticket on own or adjacent tile), `pass-active`, `hat-locked`; plus the old `bad-format`, `not-ownable`, `no-attempt`, `expired`, `not-entered`, `session-ended`, `busy`. A refusal never consumes the item.
- A resend with the last opId returns the same prize/effect, but `bag` is always rebuilt from the current state (never an old balance). Same opId with other arguments, or one of the 20 latest older opIds → `op-used`; nothing is done again. `attemptId:null` means "not given".
- useItem effects: guava/pomelo `{player:{energy,energyAt}}`; bucket/shield `{tile:{…tileView,shieldUntil}}`; blessing `{blessUntil}`; eggplant `{removed}`; monkeycard: the startQuestion reply fields next to `item` and `bag`; the others only `{item,bag}`. startQuestion's reply also has `aid:"monkeycard"` after a swap.
- pityLeft = prizes without a rare still needed before the guarantee; 0 = the next prize is certainly rare. December pomelo weight also applies inside packs. The guaranteed item of medium/large packs is the last of the 3. Pack overflow also pays 10 coins.
- Energy: a correct answer gives back min(9, paid): a free (rice) question gives 0. Wrong with bittermelon gives back `paid`. Pending documents without `paid` count as paid 15. monkeycard keeps the `paid` of the question it replaces.
- inkstone: the retry reply is only `{retry:true,removed:[choice],now}`; after a reload startQuestion on the same tile returns `removed:[choice]`.
- honey that did not hit comes back: result has `aidBack:true` (extra field) and it is in `armed` again (in `items` if something else is armed). Also when the question is left/expired: it comes back at the next startQuestion (and is used there). Other aids are gone with an abandoned question.
- itemsOff in the middle of a question: an aid already attached to that question still works; passes are ignored (an attack by ticket then ends with note "not-adjacent"); the 24 h of a ticket keeps running. A resend of an action done before the switch still returns its result.
- scarf counts finished questions, right or wrong. openGate also clears old damage on the bonus tile; a pass for a tile that became mine is cleared.
- attempts also store `aid` and `firstChoice`. A resend of an attempt saved before this change has no `loot`/`aid`. New player docs have `hat` and `blessUntil:0`; old ones lack both.
- draw/buy/myBag/setHat do not need a player doc; useItem does (`not-entered`).
- Energy fruit limit (added 2026-12-12 after the balance simulation): guava + pomelo together at most `FRUIT_PER_DAY` (shared/items.js, 5; **0 = no limit**) per Taipei day. Over the limit → `fruit-limit` (details.limit), the fruit stays in the bag; checked before `energy-full`. Refusals and resends do not count. BagView gains `fruitLeft` (uses left today; `null` = no limit). Stored as bags.fruits + bags.fruitDay; missing = 0. teacherResetMap does not reset it.

## 2026-12-14 追加：3D 佔領／攻擊瞬間＋二水怪獸小遊戲（RDQ-spec-3d-visual-minigame-20261214；numbers: functions/shared/mini.js, shared by both sides）
Branch `feature/land-3d-minigame`. Nothing here changes an existing callable or stored field.
### Storage
- `minis/{uid}` (functions only; rules deny clients): `{uid, classDoc, day:"YYYY-MM-DD" (Taipei), played:int (games counted today), game:{attemptId,monster,boss,q,r,startedAt,limitMs}|null, done:[attemptId…] (last 20), last:{attemptId,result}|null}`.
### New callables (students)
- teacherMini({cls,off}) (teacher) → {miniOff}; teacherClass also returns miniOff. classes/{c} gains `miniOff` (boolean, default false): miniStart then answers `{mini:null, why:"off"}`; answering, capturing and items are unchanged.
- miniStart({attemptId}) → `{mini:{attemptId,monster,boss,q,r,limitMs,rewardLeft}}` or `{mini:null, why:"off"|"no-capture"|"used"}`. Only for the caller's own attempt whose result is correct, without note, and captured or leveled, within 3 minutes, once per attempt (repeat call for the running game returns the same game). `off` = class has itemsOff. boss = leveled to MAX_LEVEL, or captured in attack mode a tile inside the caller's home cluster or one the caller captured before; boss limit 35 s, others 25 s. monster is chosen by the server.
- miniEnd({attemptId, outcome:"won"|"lost"|"skip"}) → `{outcome, counted, prize, rewardLeft, bag}`. outcome may come back `"late"` (reported after limitMs + 30 s: not counted, no prize). won/lost count toward the 3 rewarded games per Taipei day; skip does not. prize only when won and counted: normal = 50% `{kind:"envelope",coins}` / 50% item by RARITY weights; boss = item, 30% rare else uncommon. "won" sooner than 2.5 s after start → bad-format. Repeating the call returns the first result (no second prize). Errors: bad-format, no-mini (no running game with that attemptId).
- The game itself runs in the browser; the server cannot verify the outcome, so the daily cap bounds the loss. Winning or losing never changes tiles.
### Map engine additions
- `playCapture(q,r,{big,color,style})`, `playHit(q,r,ratio,{style})`: style `"a"` (slab pop + water ball) | `"b"` (slab pop + pillars + wave + sky beam) adds the 3D moment (map/moment.js) and a camera push; skipped when quality is low or prefers-reduced-motion. Other values = old effect only.
- `startMini({monster,boss,q,r,limitMs,onState,onHit,onEnd})` → Promise<boolean> (false = model failed to load); `skipMini()`, `pressMini()`, `miniActive`; `debug.mini` (`state`, `where()`, `inZone`, `up` for tests), `debug.moment`. Monster models `public/models/mon_<id>.glb` (built by `tools/pack-monsters.mjs`) load on first use.
- Student UI: `student/mini.js` (HUD root `.mgame` — never a bare `.mini`, that class already means "small" for passages and prize cards; body class `mini-on`), `?fx=a|b|off` picks the moment style for this tab (sessionStorage `land-fx`, default a), `?mini=off` turns the minigame off for this tab (`land-mini`; tests/e2e/run.py and bank.py use it).

## 截止時間（2026-12-14）

- 共用：`functions/shared/until.js`（`isOver`、`cleanUntil`、`untilText`）。時間是毫秒；`null`＝沒有最後期限。新的截止時間要在 10 分鐘後到 60 天內，否則 `bad-until`；送回和原本一樣的值（就算已過期）可以存。
- 線上小考：`classes/{班}/tests/{考卷}.until`。`teacherTestAssign({ …, until })` 存；`teacherPapers` 的 `classes[].until`、`myTests` 的 `tests[].until`／`over` 讀。過期後 `testStart` 回 `test-over`，但進行中的那一份可以接著寫、交卷，成績和獎勵照算。開關 `on` 的意思不變。
- 指派任務：`classes/{班}.unitsUntil`。`teacherAssign({ …, until })` 存（沒有單元時一律 `null`）；`teacherClass` 回 `unitsUntil`。過期後出題（`startQuestion`、道具換題、口說換題）當作沒有指派單元＝這個年級的全部題目；`typesOff` 不受影響。
- 學生端直接讀班級文件的 `units`、`unitsUntil` 顯示「指派題目到…」。
