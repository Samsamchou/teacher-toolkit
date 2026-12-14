// 遊戲主畫面：地圖＋HUD＋格子說明＋出題
import { untilText } from "@shared/until.js";
import { call, watchClass } from "../common/api.js";
import { serverNow } from "../common/clock.js";
import { key } from "@shared/hex.js";
import { ENERGY_MAX, ENERGY_COST, ENERGY_REFUND, HIT, TILE_HP, HP_PER_LEVEL, MAX_LEVEL, PROTECT_DAYS, PROTECT_TILES, energyNow } from "@shared/rules.js";
import { h, toast, seatBadge, colorOf, whenText, clockText, toMs } from "./ui.js";
import { onMap, startMap, zoom, setQuality, getQuality, mapState } from "./mapctl.js";
import { describe, suggest, landmarkAt, MODE, MS_PER_ENERGY, energyWait } from "./tileinfo.js";
import { openQuestion, hpBar } from "./question.js";
import { canRecord } from "./rec.js";
import { avatarView, NAMES } from "./avatar.js";
import { PORTRAIT } from "./scene.js";
import { play, duck, music } from "./sound.js";
import { celebrate, clearCelebration } from "./celebrate.js";
import { createMiniGame } from "./mini.js";
import { createMistakes } from "./mistakes.js";
import { testView, resultView, testList } from "./test/test.js";
import { TILES, ownable } from "@shared/world.js";
import { ITEMS } from "@shared/items.js";
import { createItems } from "./items/index.js";
import { HOW } from "./items/panel.js";
import { art, hatIcon } from "./items/art.js";
import { ORDER, leftText } from "./items/rules.js";
import { TOUCH } from "../common/device.js";

const RELOGIN = new Set(["unauthenticated", "not-signed-in", "session-ended", "not-student"]);

export function startGame({ app, user, claims, lastLogin, onLogout, onExpired }) {
  const state = { uid: user.uid, seat: claims.seat, tiles: new Map(), players: new Map() };
  const mapBox = document.getElementById("map");
  const $ = {}; // HUD 元素
  let map = null, stopWatch = null, stopMap = null, card = null, question = null, starting = false, gotTiles = false, entered = false;
  let dead = false, clockTimer = 0, picking = null, pointer = null, avatarAt = null, unanswered = null, rejoin = 0;
  const listen = new AbortController();
  const me = () => state.players.get(state.uid);
  const energy = () => { const p = me(); return p ? energyNow({ energy: p.energy, energyAt: toMs(p.energyAt) }, serverNow()) : 0; };

  // 登入失效 → 回登入畫面；其他錯誤交給呼叫的人處理
  const fatal = (e) => {
    if (!RELOGIN.has(e.code)) return false;
    stop(); onExpired("這次登入已經結束了，請重新登入。（如果你沒有做什麼，可能是老師重設了密碼。）");
    return true;
  };

  /* ---------- 載入 ---------- */
  const bar = h("i", {}), pct = h("span.num", {}, "0%"), stage = h("p.stage", {}, "正在進入你的班級…");
  const errBox = h("div.load-err", { role: "alert", hidden: true });
  const loading = h("section.center-screen.loading", {}, h("div.panel.loader", {},
    h("h2", {}, "前往二水…"), h("p.muted", { lang: "en" }, "Loading the map"),
    h("div.bar", { role: "progressbar", "aria-label": "載入進度" }, bar), h("div.row.between", {}, stage, pct), errBox));
  const loadError = (text, retry) => {
    errBox.replaceChildren(h("p.note.bad", {}, text), h("div.row.mid", {}, h("button.btn.primary.big", { type: "button", onclick: () => { errBox.hidden = true; retry(); } }, "再試一次"),
      h("button.btn.big", { type: "button", onclick: logout }, "登出")));
    errBox.hidden = false;
  };
  function paintLoad(s) {
    if (dead) return;
    const p = Math.round((entered ? 10 : 0) + (gotTiles ? 10 : 0) + s.progress * 80);
    bar.style.width = `${p}%`; pct.textContent = `${p}%`;
    stage.textContent = !entered ? "正在進入你的班級…" : !s.ready ? "正在下載二水地圖…" : !gotTiles ? "正在讀取班上的領地…" : "好了！";
    if (s.error) loadError(s.error, () => startMap());
    if (s.ready && map !== s.map) attach(s.map);
    if (s.ready && gotTiles && entered && loading.isConnected) ready();
  }

  async function enter() {
    try {
      const { player, pending } = await call("enterGame");
      if (dead) return;
      entered = true;
      // 重新整理前開過的題目：保留「繼續剛才那一題」
      if (pending?.expiresAt > serverNow()) unanswered = { k: key(pending.q, pending.r), until: pending.expiresAt };
      if (!me()) state.players.set(state.uid, player);
      watch();
      if (!player.avatar) chooseAvatar(true); else paintLoad(mapState);
    } catch (e) { if (!dead && !fatal(e)) loadError(e.message, enter); }
  }
  let miniOff = false; // 老師在後台關掉這一班的小遊戲
  let taskUntil = 0; // 老師指派的單元到什麼時候（0＝沒有期限或沒有指派）
  const paintTask = () => { const el = $?.task; if (!el) return; const on = taskUntil > serverNow(); el.hidden = !on; if (on) el.textContent = `📌 指派題目到 ${untilText(taskUntil)}`; };
  let knowsClass = false; // 第一次讀到班級資料只設定開關，不跳提示
  function watch() {
    stopWatch?.();
    stopWatch = watchClass(claims.cls, {
      players: (m) => {
        if (dead) return;
        const had = state.players.has(state.uid);
        if (state.players.get(state.uid)?.avatar) lastAvatar = state.players.get(state.uid).avatar;
        state.players = m; map?.setPlayers(m); paintHud(); refreshCard(); if (picking) paintPick();
        if (had && entered && !m.has(state.uid)) reenter(); // 老師重設了地圖
      },
      cls: (d) => { if (!dead) { taskUntil = Array.isArray(d.units) && d.units.length && typeof d.unitsUntil === "number" ? d.unitsUntil : 0; paintTask(); miniOff = d.miniOff === true; items.setOff(d.itemsOff === true, !knowsClass); knowsClass = true; } },
      tiles: (m) => { if (dead) return; const old = state.tiles; state.tiles = m; map?.setTiles(m); if (gotTiles) news(old, m); gotTiles = true; paintLoad(mapState); refreshCard(); if (picking) paintPick(); },
      error: (e) => {
        if (dead) return;
        // 權限被收回時問一次後端，才知道是登入失效還是網路問題
        clearTimeout(rejoin);
        rejoin = setTimeout(() => call("enterGame").then(() => !dead && watch(), (err) => !dead && !fatal(err) && (toast("班級資料中斷了，正在重新連線…", { kind: "bad" }), watch())), 2500);
        console.warn("watch", e.code);
      },
    });
  }
  // 地圖被老師重設：重新進場（重設期間後端會回 busy，就等一下再試）
  let reentering = false, lastAvatar = null;
  async function reenter(tries = 0) {
    if (dead || (reentering && !tries)) return;
    reentering = true; unanswered = null; closeCard(); stopPick(); miniGame.stop();
    if (question) { question.close(); leaveQuestion(true); }
    try {
      const { player } = await call("enterGame");
      if (dead) return;
      reentering = false;
      // 重設地圖會清掉角色：自動換回原本選的，不用再選一次
      if (!player.avatar && lastAvatar) { player.avatar = lastAvatar; call("setAvatar", { avatar: lastAvatar }).catch(() => {}); }
      if (!me()) state.players = new Map(state.players).set(state.uid, player);
      paintHud(); items.load(); // 背包留著，但準備好的道具和火車票會清掉
      if (player.home && map) { map.focus(player.home.q, player.home.r); map.moveAvatarTo(player.home.q, player.home.r, { instant: true }); avatarAt = [player.home.q, player.home.r]; }
      toast("老師重設了地圖，大家從新的起點重新開始！", { kind: "warn", ms: 8000 });
    } catch (e) {
      if (dead || fatal(e)) return;
      if (tries < 40) setTimeout(() => reenter(tries + 1), 3000); else { reentering = false; toast(e.message, { kind: "bad" }); }
    }
  }
  // 別人佔了我的地 → 提醒
  function news(old, now) {
    const lost = [];
    for (const [k, t] of old) { const n = now.get(k); if (t.owner === state.uid && n?.owner && n.owner !== state.uid) lost.push(n); }
    if (!lost.length) return;
    const t = lost[0];
    play("lost");
    toast(lost.length > 1 ? `你有 ${lost.length} 塊地被同學佔領了！` : `${t.seat}號佔領了你的一塊地！`, { kind: "warn", ms: 8000, label: "去看看", action: () => { if (!question && !starting && !items.busy) { stopPick(); closeModal(); select(t.q, t.r, true); } } });
  }

  function attach(m) {
    map = m;
    m.setMe(state.uid); m.setTiles(state.tiles); m.setPlayers(state.players);
    m.onTileClick((q, r) => { if (!dead && !question && !starting && !items.busy && app.contains(hud)) picking ? pickAt(q, r) : select(q, r); });
    m.setPass(items.store.pass());
  }
  function ready() {
    loading.remove();
    app.replaceChildren(hud);
    const p = me(), home = p?.home;
    if (p?.avatar) map.setAvatar(p.avatar);
    if (home) { map.moveAvatarTo(home.q, home.r); avatarAt = [home.q, home.r]; map.focus(home.q, home.r, { instant: true }); }
    paintHud(); tickClock();
    if (p && !p.answered) openHelp(true);
    book.load(); items.load(); loadTests(); // 錯題本的數字、背包、老師派的小考
  }
  function chooseAvatar(first) {
    const back = () => { if (first) { app.replaceChildren(loading); paintLoad(mapState); } else app.replaceChildren(hud); };
    closeCard();
    app.replaceChildren(avatarView({ current: me()?.avatar, onError: fatal, onCancel: first ? null : back,
      onDone: (id) => { state.players.set(state.uid, { ...me(), avatar: id }); map?.setAvatar(id); paintHud(); back(); } }));
  }

  /* ---------- HUD ---------- */
  const tool = (label, fn, cls = "") => h(`button.btn.tool${cls}`, { type: "button", onclick: fn }, label);
  const hud = h("div.hud", {},
    $.card = h("section.me", { "aria-label": "我的資料" },
      h("div.me-row", {}, $.face = h("img.face", { alt: "" }),
      h("div.me-main", {},
        h("div.me-top", {}, h("span.who", {}, seatBadge(state.seat, "big"), $.hat = h("span", {})), h("span", {}, "領地 ", $.tiles = h("b.num", {}, "–"), " 塊")),
        h("div.energy", { role: "img" }, $.ebar = h("i", {}), $.enum = h("span.num", {}, "")),
        $.enext = h("p.small.num", {}, ""),
        h("p.small.num", {}, "答對 ", $.correct = h("b", {}, "0"), "／答過 ", $.answered = h("b", {}, "0"), " 題"),
        $.task = h("p.small.num.task", { hidden: true }, ""))), $.loot = h("div.loot-slot", {})),
    $.rank = h("section.rank", { "aria-label": "班上領地排行" }),
    h("p.last", {}, lastLogin ? h("span", {}, "上次登入：", h("b.num", {}, whenText(lastLogin))) : h("span", {}, h("b", {}, "這是你第一次登入")),
      h("span", {}, "如果不是你登入的，請告訴老師。")),
    h("div.zoom", {}, h("button.btn", { type: "button", "aria-label": "放大", title: "放大", onclick: () => zoom(1) }, "＋"), h("button.btn", { type: "button", "aria-label": "縮小", title: "縮小", onclick: () => zoom(-1) }, "－")),
    h("nav.tools", { "aria-label": "工具" },
      tool("幫我找一格", findOne, ".primary"), tool("回到我的家", goHome),
      $.test = h("button.btn.tool.test-btn", { type: "button", hidden: true, onclick: () => openTests() }, "小考", $.testN = h("span.badge.num", { hidden: true }, "0")),
      $.book = h("button.btn.tool.book-btn", { type: "button", onclick: openBook }, "錯題本", $.bookN = h("span.badge.num", { hidden: true }, "0")), tool("說明", () => openHelp()), $.quality = tool("", nextQuality), tool("登出", askLogout)),
    $.pop = h("div.pop", {}), $.q = h("div.q-slot", {}), $.fx = h("div.fx", { "aria-hidden": "true" }), $.mini = h("div.mini-slot", {}), $.modal = h("div.modal", { hidden: true }),
    $.pick = h("div.pickbar", { role: "status", hidden: true, "data-safe": "" }), $.prize = h("div.prize", { role: "dialog", "aria-modal": "true", hidden: true }));

  // 道具：星星、寶箱、背包、抽獎、帽子
  const live = () => !!unanswered && unanswered.until > serverNow();
  const items = createItems({ prizeRoot: $.prize, openModal: (...k) => { openModal(...k); $.modal.firstChild.classList.add("items-sheet"); }, closeModal: () => closeModal(), fatal: (e) => dead || fatal(e) || (e.code === "not-entered" && (reenter(), true)),
    me, energy, live, patchMe: (x) => patchMe(x), startPick: (id) => startPick(id), canOpen: () => !dead && !question && !starting && !picking && $.modal.hidden, changed: () => { if (dead) return; map?.setPass(items.store.pass()); refreshCard(); question?.refreshAids?.(); } });
  state.pass = () => items.store.pass(); state.freeNext = () => items.store.armed() === "rice"; $.loot.append(items.strip);

  // 佔領／攻擊瞬間的加強效果：a＝升旗版、b＝光波版、off＝舊版。網址加 ?fx=b 可以換（試玩比較用），這個分頁會記住
  const fxStyle = (() => { try { const v = new URLSearchParams(location.search).get("fx"); if (v) sessionStorage.setItem("land-fx", v); return sessionStorage.getItem("land-fx") ?? "b"; } catch { return "b"; } })();
  // 二水怪獸小遊戲：佔領或升級成功後、慶祝之前出現。玩的時候題目面板先收起來，地圖回到正中間。網址加 ?mini=off 這個分頁就不出現（自動測試、比較用）
  const miniOn = (() => { try { const v = new URLSearchParams(location.search).get("mini"); if (v) sessionStorage.setItem("land-mini", v); return sessionStorage.getItem("land-mini") !== "off"; } catch { return true; } })();
  // 小遊戲的鏡頭：a＝貼近那一格、b＝第一人稱近景。網址加 ?mv=b 可以換（老師挑選用）
  const miniView = (() => { try { const v = new URLSearchParams(location.search).get("mv"); if (v) sessionStorage.setItem("land-mv", v); return sessionStorage.getItem("land-mv") ?? "b"; } catch { return "b"; } })();
  const miniGame = createMiniGame({ root: $.mini, view: miniView, map: () => map, fatal: (e) => dead || fatal(e), setBag: (b) => items.store.patch(b),
    enter() { $.q.inert = true; mapBox.style.transform = ""; $.fx.style.right = "0"; document.documentElement.style.setProperty("--qw", "0px"); clearCelebration($.fx); map.stopEffects?.(); map.setSelected(null); },
    leave() { $.q.inert = false; if (dead) return; if (question) { shiftMap(); ($.q.querySelector(".q-foot .btn.primary:not(:disabled)") ?? $.q.querySelector(".q-foot .btn"))?.focus({ preventScroll: true }); } } });

  // 道具面板和開獎畫面蓋住地圖時，地圖先停著：動畫比較順，也不會被誤判成「電腦太慢」而降低畫質
  const cover = new MutationObserver(() => map?.setPaused?.(!dead && (!$.prize.hidden || (!$.modal.hidden && items.panelOpen()))));
  for (const el of [$.modal, $.prize]) cover.observe(el, { attributes: true, attributeFilter: ["hidden"] });

  // 錯題本：按鈕上的數字＝還沒學會的題數
  const book = createMistakes({ fatal: (e) => !dead && fatal(e), onChange: () => {
    const n = book.count(); $.bookN.textContent = n; $.bookN.hidden = !n; $.book.setAttribute("aria-label", n ? `錯題本，還有 ${n} 題要練習` : "錯題本");
  } });
  function openBook() {
    if (question || starting) return;
    openModal(...book.view(closeModal)); $.modal.firstChild.classList.add("book");
  }
  /* ---------- 線上小考：不扣能量、不佔地；試卷蓋住整個畫面 ---------- */
  let tests = [], testing = null;
  const loadTests = () => call("myTests").then((r) => { tests = r.tests; paintTests(); return true; }, (e) => { if (!dead) fatal(e); return false; });
  function paintTests() {
    const n = tests.filter((t) => t.active || !t.tries).length;
    $.test.hidden = !tests.length; $.testN.textContent = n; $.testN.hidden = !n;
    $.test.setAttribute("aria-label", n ? `小考，有 ${n} 份還沒考` : "小考");
  }
  async function openTests() {
    if (question || starting || testing) return;
    if (!(await loadTests()) || dead) return;
    openModal(...testList(tests, { onClose: closeModal, onStart: (t) => (t.active ? beginTest(t) : askTest(t)), onResult: (id) => showOld(id) }));
    $.modal.firstChild.classList.add("tests");
  }
  function askTest(t) {
    openModal(h("h2", {}, `開始「${t.title}」？`),
      h("ul.rules", {}, h("li", {}, `共 ${t.count} 題，時間 ${t.minutes} 分鐘。按「開始」以後時間就會一直算，中途離開也一樣。`), h("li", {}, "可以跳題、回頭改；每一題都會自動存檔。"),
        h("li", {}, "時間到會自動交卷。不扣能量，也不會佔地。"), t.tries > 0 && h("li", {}, "成績算你考最高的那一次。")),
      h("div.row.mid", {}, h("button.btn.big", { type: "button", onclick: () => openTests() }, "等一下再考"), h("button.btn.primary.big", { type: "button", onclick: () => beginTest(t) }, "開始")));
  }
  async function beginTest(t) {
    closeModal(); toast("正在拿試卷…", { ms: 2500 });
    let paper; try { paper = await call("testStart", { testId: t.id }, { timeout: 30000 }); } catch (e) { if (!fatal(e)) toast(e.message, { kind: "bad" }); return; }
    if (dead) return;
    closeCard(); map?.setPaused?.(true); document.body.classList.add("testing"); music(false); // 考試時整段不放配樂，聽力題才聽得清楚
    testing = testView(paper, { sound: play, onDone: showResult, onError: (e) => { if (!fatal(e)) toast(e.message, { kind: "bad" }); } });
    app.replaceChildren(testing.el);
  }
  function showResult(r) {
    testing = { stop() {} };
    const t = tests.find((x) => x.title === r.title), left = t && (t.triesLeft == null || t.triesLeft - 1 > 0);
    app.replaceChildren(resultView(r, { onBack: leaveTest, onAgain: left ? () => { leaveTest(); openTests(); } : null }).el);
    book.reload(); items.load();
  }
  async function showOld(id) {
    closeModal();
    let r; try { r = await call("testResult", { runId: id }); } catch (e) { if (!fatal(e)) toast(e.message, { kind: "bad" }); return; }
    if (dead) return;
    closeCard(); map?.setPaused?.(true); document.body.classList.add("testing"); music(false); testing = { stop() {} }; // 看舊成績也不放配樂
    app.replaceChildren(resultView(r, { onBack: leaveTest }).el);
  }
  function leaveTest() {
    testing?.stop(); testing = null; document.body.classList.remove("testing"); map?.setPaused?.(false); music(true);
    app.replaceChildren(hud); loadTests();
  }

  let rankOpen = true;
  function paintHud() {
    paintTask();
    const p = me();
    if (!p) return;
    $.face.src = PORTRAIT[p.avatar] || PORTRAIT.zunbo;
    $.card.style.setProperty("--me", colorOf(state.seat));
    $.tiles.textContent = p.tiles; $.correct.textContent = p.correct; $.answered.textContent = p.answered;
    $.quality.textContent = `畫質：${{ auto: "自動", high: "漂亮", low: "順暢" }[getQuality()]}`;
    $.hat.replaceChildren(hatIcon(p.hat) ?? "");
    paintEnergy(); paintRank();
  }
  function paintEnergy() {
    const p = me(); if (!p) return;
    const e = energy(), n = Math.floor(e / ENERGY_COST);
    $.ebar.style.width = `${(e / ENERGY_MAX) * 100}%`;
    $.enum.textContent = `能量 ${e}／${ENERGY_MAX}`;
    const next = e >= ENERGY_MAX ? "能量滿了" : `${clockText(MS_PER_ENERGY - ((serverNow() - toMs(p.energyAt)) % MS_PER_ENERGY + MS_PER_ENERGY) % MS_PER_ENERGY)} 後 +1`;
    $.enext.textContent = `可以再答 ${n} 題・${next}`;
  }
  function tickClock() { clearTimeout(clockTimer); if (dead) return; paintEnergy(); items.paintChips(); clockTimer = setTimeout(tickClock, 1000); }
  function paintRank() {
    const list = [...state.players.entries()].map(([uid, p]) => ({ uid, ...p })).sort((a, b) => b.tiles - a.tiles || b.correct - a.correct || a.seat - b.seat);
    list.forEach((p, i) => { p.no = i && list[i - 1].tiles === p.tiles ? list[i - 1].no : i + 1; });
    const mine = list.findIndex((p) => p.uid === state.uid);
    const show = list.slice(0, 5); if (mine > 4) show.push(list[mine]);
    const max = Math.max(1, list[0]?.tiles ?? 1);
    $.rank.replaceChildren(h("button.rank-h", { type: "button", "aria-expanded": String(rankOpen), onclick: () => { rankOpen = !rankOpen; paintRank(); } },
      h("b", {}, "領地排行"), h("span.num", {}, `${list.length} 人`), h("span", { "aria-hidden": "true" }, rankOpen ? "▲" : "▼")),
    rankOpen && h("ol", {}, show.map((p) => h(`li${p.uid === state.uid ? ".mine" : ""}`, {}, h("span.no.num", {}, p.no), h("span.who", {}, seatBadge(p.seat), hatIcon(p.hat)),
      h("span.track", {}, h("i", { style: { width: `${(p.tiles / max) * 100}%`, background: colorOf(p.seat) } })), h("b.num", {}, p.tiles)))));
  }
  function nextQuality() {
    const list = ["auto", "high", "low"], q = list[(list.indexOf(getQuality()) + 1) % 3];
    setQuality(q); paintHud();
    toast({ auto: "畫質：自動。電腦會自己調整。", high: "畫質：漂亮。如果變慢，請改成順暢。", low: "畫質：順暢。適合比較慢的電腦。" }[q]);
  }
  function goHome() {
    const home = me()?.home; if (!home || question) return; stopPick();
    closeCard(); map.focus(home.q, home.r); map.moveAvatarTo(home.q, home.r); avatarAt = [home.q, home.r];
  }
  function findOne() {
    if (question || starting) return; stopPick();
    const s = suggest(state, avatarAt || [0, 0], serverNow());
    if (s) select(s.q, s.r, true); else toast("現在旁邊沒有可以佔的地，可以訓練自己的地。");
  }

  /* ---------- 選一塊地（圳水桶、圳水護盾、火車票） ---------- */
  const hurt = (t) => Object.entries(t?.hits ?? {}).some(([u, n]) => u !== state.uid && n > 0); // 被同學打過
  function pickList(id) {
    const out = [], now = serverNow();
    if (ITEMS[id].target === "own") { for (const [k, t] of state.tiles) if (t.owner === state.uid && (id === "bucket" ? hurt(t) : !(t.shieldUntil > now))) out.push(k.split("_").map(Number)); return out; }
    for (const t of TILES.values()) if (ownable(t.q, t.r) && describe(state, t.q, t.r, now)?.ticketOk) out.push([t.q, t.r]);
    return out;
  }
  function startPick(id) {
    const list = pickList(id);
    if (!list.length) return toast({ bucket: "你的地體力都是滿的，現在不用補水。", shield: "你的地都已經有護盾了。" }[id] ?? "現在沒有可以用火車票的地。", { kind: "warn" });
    closeCard(); picking = { id }; document.body.classList.add("picking");
    $.pick.hidden = false; $.pick.replaceChildren(art(id), h("span", {}, h("b", {}, ITEMS[id].zh), { bucket: "選一塊受傷的地，把體力補滿", shield: "選一塊你的地，放上護盾", ticket: "選一塊遠方的地，拿到挑戰資格" }[id]), h("button.btn.small", { type: "button", onclick: () => stopPick() }, "取消（Esc）"));
    $.pick.tabIndex = -1; $.pick.focus({ preventScroll: true }); paintPick(); // 焦點不放在「取消」，免得多按一次 Enter 就取消
    if (ITEMS[id].target === "own" && !list.some(([q, r]) => { const p = map.screenOf(q, r); return p.x > 60 && p.x < innerWidth - 60 && p.y > 120 && p.y < innerHeight - 100; })) map.focus(...list[0]);
  }
  function paintPick() { const list = pickList(picking.id); map.setPick(list); picking.ok = new Set(list.map(([q, r]) => key(q, r))); if (!list.length) stopPick(); }
  function stopPick() { if (!picking) return; picking = null; document.body.classList.remove("picking"); $.pick.hidden = true; $.pick.replaceChildren(); map?.setPick(null); }
  async function pickAt(q, r) {
    const { id, ok } = picking;
    if (!ok.has(key(q, r))) { const t = state.tiles.get(key(q, r)); return toast(ITEMS[id].target === "own" ? (t?.owner !== state.uid ? "要選自己的地喔。" : id === "bucket" ? "這塊地的體力是滿的，選別塊吧。" : "這塊地已經有護盾了，選別塊吧。") : "這一格不能用火車票，選有亮光的格子。", { kind: "warn", ms: 2500 }); }
    stopPick(); await useAt(id, q, r);
  }
  async function useAt(id, q, r) {
    const res = await items.use(id, { q, r }); if (!res || dead) return;
    if (id !== "ticket") { const k = key(q, r), t = state.tiles.get(k); if (t) { state.tiles = new Map(state.tiles).set(k, { ...t, ...(id === "shield" ? { shieldUntil: res.tile.shieldUntil } : { hits: t.hits?.[state.uid] ? { [state.uid]: t.hits[state.uid] } : {} }) }); map.setTiles(state.tiles); } map.playCapture(q, r, { color: "#58c4ee" }); }
    if (!question && !starting) select(q, r);
  }

  /* ---------- 格子說明卡 ---------- */
  function closeCard() { card = null; $.pop.replaceChildren(); map?.setSelected(null); }
  function select(q, r, center) {
    if (!$.modal.hidden || items.prize.open) return;
    const d = describe(state, q, r, serverNow());
    if (!d) return closeCard();
    if (center) { map.focus(q, r); pointer = null; }
    // 卡片放在格子旁邊：用這一格在畫面上的寬度決定距離
    let at = [innerWidth / 2, innerHeight / 2], gap = innerHeight * 0.13;
    if (!center && pointer) { const a = map.screenOf(q, r), b = map.screenOf(q + 1, r); at = [a.x, a.y]; gap = Math.min(220, Math.abs(b.x - a.x) * 0.58 + 14); }
    card = { q, r, at, gap };
    map.setSelected(d.landmark ? d.landmark.q : q, d.landmark ? d.landmark.r : r);
    paintCard(d, true);
  }
  function refreshCard() { if (card && !starting) { const d = describe(state, card.q, card.r, serverNow()); if (d) paintCard(d, false); } }
  function paintCard(d, focus) {
    const x = h("button.btn.small.x", { type: "button", "aria-label": "關閉", onclick: closeCard }, "✕");
    let el;
    if (d.landmark) {
      const l = d.landmark;
      el = h("section.panel.tile-card.fact", { role: "dialog", "aria-label": l.zh }, x, h("p.kind", {}, "二水景點 ", h("span", { lang: "en" }, "Landmark")),
        h("h3", {}, l.zh), h("p.en-name", { lang: "en" }, l.en), h("p.fact-zh", {}, l.factZh), h("p.fact-en", { lang: "en" }, l.factEn),
        h("p.muted.small", {}, "景點是大家的，不能佔領，但可以佔領它旁邊的土地。"));
    } else {
      const wait = d.code === "low-energy" ? energyWait({ ...me(), energy: energy(), energyAt: serverNow() - ((serverNow() - toMs(me().energyAt)) % MS_PER_ENERGY) }, serverNow()) : 0;
      const bag = items.store.bag, own = (id) => !bag.off && bag.items[id] > 0, armed = items.store.armed(), busyItem = items.store.busy;
      const itemBtn = (id, label, off) => h("button.btn.small.use-item", { type: "button", "data-item": id, disabled: !!off || busyItem, onclick: () => useAt(id, d.q, d.r) }, art(id), h("span", {}, label));
      const tools = d.mode === "train" && (own("bucket") || own("shield")) ? h("div.tile-items", {}, own("bucket") && itemBtn("bucket", hurt(state.tiles.get(key(d.q, d.r))) ? "圳水桶：補滿體力" : "圳水桶：這裡沒受傷", !hurt(state.tiles.get(key(d.q, d.r)))), own("shield") && !d.shieldLeft && itemBtn("shield", "圳水護盾：保護 24 小時"))
        : d.ticketOk && own("ticket") && h("div.tile-items", {}, itemBtn("ticket", bag.pass?.until > serverNow() ? "已經有一張火車票在用了" : "用火車票挑戰", bag.pass?.until > serverNow()));
      const other = unanswered && unanswered.k !== key(d.q, d.r) && unanswered.until > serverNow();
      const same = unanswered && unanswered.k === key(d.q, d.r) && unanswered.until > serverNow();
      if (same && d.code === "low-energy") { d.ok = true; d.why = ""; } // 同一題不會再扣能量
      const go = d.mode && (d.ok || d.code === "low-energy") && h("button.btn.primary.big.go", { type: "button", disabled: !d.ok || starting, onclick: () => start(d) }, starting ? "出題中…" : same ? "繼續剛才那一題" : MODE[d.mode].verb);
      el = h("section.panel.tile-card", { role: "dialog", "aria-label": d.terrain[0] }, x,
        h("p.kind", {}, d.terrain[0], " ", h("span", { lang: "en" }, d.terrain[1])),
        d.mode && h("h3", {}, d.mode === "train" ? "我的領地" : d.mode === "attack" ? [seatBadge(d.seat), hatIcon(state.players.get(d.owner)?.hat), " 的領地"] : "還沒有主人"),
        d.mode && h("div.row.stat", {}, h("b", {}, `等級 ${d.level}`), d.mode === "train" && d.level >= MAX_LEVEL ? null : hpBar(d.hp, d.maxHp, d.mode)),
        d.why ? h("p.note.warn", {}, d.why, wait ? ` 再等 ${clockText(wait)} 就夠答一題。` : "")
          : h("p", {}, d.mode === "train" ? `最多再答對 ${d.left} 題升到 ${d.level + 1} 級，更難被搶走。` : `最多答對 ${d.left} 題就變成你的！`),
        d.shieldLeft > 0 && d.code !== "shielded" && h("p.shielded", {}, art("shield"), `圳水護盾保護中，還有${leftText(d.shieldLeft)}`),
        d.byPass && d.ok && h("p.shielded.pass", {}, art("ticket"), "火車票已經蓋章，可以直接挑戰！"), tools,
        armed && d.ok && !same && h("p.shielded.armed", {}, art(armed), h("span", {}, "這一題會用：", h("b", {}, ITEMS[armed].zh))),
        other && d.ok && h("p.note.warn.small", {}, "你在別格還有一題沒答，開新題會放棄它。 ", h("button.linkish", { type: "button", onclick: () => { const [q, r] = unanswered.k.split("_").map(Number); select(q, r, true); } }, "回到那一題")),
        go, d.ok && h("p.muted.small.mid", {}, same || armed === "rice" ? "這一題不扣能量" : `用 ${ENERGY_COST} 能量，答對拿回 ${ENERGY_REFUND}`));
    }
    const hadFocus = $.pop.contains(document.activeElement);
    $.pop.replaceChildren(el);
    // 放在點的位置旁邊，不蓋住那一格
    const w = el.offsetWidth, ht = el.offsetHeight, { at: [px, py], gap } = card;
    const left = px + gap + w < innerWidth - 12 ? px + gap : px - gap - w;
    let cx = Math.max(12, Math.min(left, innerWidth - w - 12)), cy = Math.max(12, Math.min(py - ht / 2, innerHeight - ht - 84));
    // 不要蓋住左上角的我的資料、右上角的排行榜：先試著往下移，放不下就往旁邊讓
    for (const box of [$.rank, $.card]) {
      const b = box.getBoundingClientRect();
      if (!b.width || cx >= b.right + 8 || cx + w <= b.left - 8 || cy >= b.bottom + 8 || cy + ht <= b.top - 8) continue;
      if (b.bottom + 8 + ht <= innerHeight - 84) cy = b.bottom + 8;
      else cx = box === $.rank ? Math.max(12, b.left - w - 8) : Math.min(innerWidth - w - 12, b.right + 8);
    }
    el.style.left = `${cx}px`;
    el.style.top = `${cy}px`;
    if (focus || hadFocus) (el.querySelector(".go:not(:disabled)") || x).focus({ preventScroll: true });
  }

  /* ---------- 出題 ---------- */
  function fail(e, back) {
    if (fatal(e)) return;
    if (e.code === "not-entered") return reenter();
    const text = { "low-energy": "能量不夠，休息一下再來。", "protected": "這位同學還在保護中，不能挑戰。", "not-adjacent": "要選「緊貼著你的領地」的格子。" }[e.code] || e.message;
    back ? back(text) : toast(text, { kind: "bad" });
  }
  async function start(d, back) {
    if (starting || dead || items.store.busy) return;
    starting = true; if (!back) refreshStarting();
    let data;
    try { data = await call("startQuestion", { q: d.q, r: d.r, mic: canRecord() }); } catch (e) { starting = false; if (!dead) { refreshCard(); fail(e, back); } return; }
    starting = false;
    if (dead) return;
    const info = describe(state, d.q, d.r, serverNow());
    unanswered = { k: key(d.q, d.r), until: data.expiresAt }; items.store.started(data);
    patchMe({ energy: data.energy, energyAt: keepFraction() });
    card = null; $.pop.replaceChildren();
    showQuestion({ ...info, ...(info.seat ? {} : { seat: d.seat }) }, data);
  }
  // 能量改變時保留「下一點還要多久」，等 Firestore 的正式資料到就會覆蓋
  const keepFraction = () => { const p = me(), now = serverNow(); return p ? now - ((now - toMs(p.energyAt)) % MS_PER_ENERGY + MS_PER_ENERGY) % MS_PER_ENERGY : now; };
  const patchMe = (x) => { const p = me(); if (p) { state.players = new Map(state.players).set(state.uid, { ...p, ...x }); paintHud(); } };
  const refreshStarting = () => { const b = $.pop.querySelector(".go"); if (b) { b.disabled = true; b.textContent = "出題中…"; } };

  function shiftMap() { // 地圖往左移，讓這一格留在面板旁邊看得見
    const w = $.q.firstElementChild?.offsetWidth;
    mapBox.style.transform = w ? `translateX(${-Math.round(w / 2)}px)` : "";
    $.fx.style.right = w ? `${w}px` : "0";
    document.documentElement.style.setProperty("--qw", `${w || 0}px`); // 聲音按鈕讓到面板左邊
  }
  function showQuestion(info, data, swapped = false) {
    const qq = data?.question ?? {}, hearing = qq.type === "listen" || qq.type === "speak" || !!qq.audio; // 要聽聲音的題目：配樂降到沒有聲音
    document.body.classList.add("asking"); duck(hearing ? "quiet" : true); clearCelebration($.fx); map.stopEffects?.(); // 按 Enter 繼續＝跳過還沒播完的慶祝
    map.setSelected(info.q, info.r); map.focus(info.q, info.r);
    map.moveAvatarTo(info.q, info.r); avatarAt = [info.q, info.r];
    const again = (back) => start(describe(state, info.q, info.r, serverNow()), back);
    const next = () => { question?.close(); leaveQuestion(true); findOne(); };
    question = openQuestion({ info, data, root: $.q, fatal, onAgain: again, onTrain: again, onNext: next, swapped,
      aids: { free: () => items.store.armed() === "rice", list: () => { const b = items.store.bag; return b.off ? [] : ORDER.filter((id) => ITEMS[id].aid && ITEMS[id].when !== "before" && b.items[id] > 0).map((id) => [id, b.items[id]]); },
        use: async (item, attemptId) => { const r = await items.store.act("useItem", { item, attemptId }); if (r) play("use"); return r; } },
      // 獼猴換題卡：同一塊地、同一個面板，直接換成新的題目
      onSwap: (r, why) => { if (dead) return; if (why) toast(why, { kind: "warn", ms: 7000 }); unanswered = { k: key(info.q, info.r), until: r.expiresAt }; showQuestion(info, r, true); },
      chest: { open: (done) => items.chest(done) },
      onResult: (res) => effects(res, data), onClose: leaveQuestion,
      onGone: (text) => { unanswered = null; leaveQuestion(true); toast(text, { kind: "warn" }); } });
    shiftMap();
  }
  function leaveQuestion(done) {
    question = null; document.body.classList.remove("asking"); duck(false); shiftMap(); map.setSelected(null);
    if (!done && unanswered) toast("這一題先幫你留著，10 分鐘內回到同一格可以繼續。", { ms: 6000 });
  }
  // 答題結果：音效＋地圖上的慶祝。不擋操作，學生可以馬上按下一步
  function effects(res, data) {
    unanswered = null; patchMe(res.player); book.note(res, data.question); items.store.answered(res);
    if (res.loot) items.fly($.q.querySelector(".gain.star") ?? $.q.querySelector(".result"), res.loot);
    const t = res.tile, low = /^low/.test(map.getStats().quality);
    if (!res.correct) { play("wrong"); map.playShake(); return celebrate($.fx, "miss", { title: "差一點！" }); }
    if (res.note) { play("correct"); map.playCheer(); return celebrate($.fx, "ok", { title: "答對了！", low }); }
    if (res.captured || res.leveled) {
      // 先玩怪獸小遊戲（有的話），玩完不管輸贏都接著慶祝。學生已經按了下一步就不再播
      const mine = question, here = () => !dead && question === mine;
      const party = () => {
        if (!here()) return;
        if (res.captured) {
          play("capture"); map.playCapture(t.q, t.r, { big: true, color: colorOf(state.seat), style: fxStyle }); map.playCheer({ big: true });
          if (res.loot?.bonusTile) map.playFlow(t, res.loot.bonusTile, colorOf(state.seat));
          celebrate($.fx, "cap", { title: "佔領成功！", sub: `你現在有 ${res.player.tiles} 塊領地`, low });
        } else {
          play("levelup"); map.playCapture(t.q, t.r, { style: fxStyle }); map.playCheer();
          celebrate($.fx, "up", { title: `升到 ${t.level} 級！`, sub: "這塊地更難被搶走了", low });
        }
      };
      if (!miniOn || miniOff) party(); else miniGame.run(data.attemptId, here).then((how) => { if (how !== "none" && here()) map.setSelected(t.q, t.r); party(); });
    } else {
      play("correct"); map.playHit(t.q, t.r, t.maxHp ? t.hp / t.maxHp : 0, { style: fxStyle }); map.playCheer();
      celebrate($.fx, "ok", { title: "答對了！", sub: data.mode === "train" ? "訓練 +1" : `體力 −${res.hit ?? HIT}`, low });
    }
  }

  /* ---------- 說明、登出 ---------- */
  function openModal(...kids) {
    closeCard(); stopPick();
    $.modal.hidden = false; $.modal.replaceChildren(h("section.panel.sheet", { role: "dialog", "aria-modal": "true", tabIndex: -1 }, kids));
    ($.modal.querySelector(".primary") || $.modal.firstChild).focus({ preventScroll: true });
  }
  const closeModal = () => { $.modal.hidden = true; $.modal.replaceChildren(); };
  function openHelp(first) {
    if (question || starting) return;
    const li = (b, t) => h("li", {}, h("b", {}, b), t);
    openModal(h("h2", {}, first ? "歡迎來到二水！" : "怎麼玩"),
      h("ol.how", {},
        li("選一格", "點「緊貼著你的領地」的格子。找不到就按「幫我找一格」。"),
        li("答英語題", `每題用 ${ENERGY_COST} 能量，答對拿回 ${ENERGY_REFUND}。${TOUCH ? "點答案，再按「送出答案」。" : "選擇題按 1–4，Enter 送出。"}`),
        li("變成你的", `空地有 ${TILE_HP} 點體力，答對會扣：一般題 25、拼字和口說 50、填充 75。扣完就佔領！`),
        li("拿道具", `${HOW}按「道具」看看有什麼。`),
        li("保護領地", `點自己的地來訓練，每級多 ${HP_PER_LEVEL} 點體力，最高 ${MAX_LEVEL} 級。`)),
      h("ul.rules", {},
        h("li", {}, `能量每天會補滿 ${ENERGY_MAX} 點，大約 5 分鐘多 1 點。`),
        h("li", {}, `剛加入 ${PROTECT_DAYS} 天內，或只有 ${PROTECT_TILES} 塊地以下的同學，不會被挑戰。`),
        h("li", {}, (TOUCH ? "一根手指拖曳可以移動地圖，兩根手指捏合可以放大縮小。" : "滑鼠拖曳可以移動地圖，滾輪可以放大縮小。") + "水圳、河流、鐵路不能佔，走橋過去！")),
      h("div.row.mid", {}, !first && h("button.btn.big", { type: "button", onclick: () => { closeModal(); chooseAvatar(false); } }, "換角色"),
        h("button.btn.primary.big", { type: "button", onclick: closeModal }, first ? "開始探險" : "知道了")));
  }
  function askLogout() {
    if (question?.pending) return toast("先答完這一題，或按「先回地圖」，再登出。");
    if (question?.mustRead) return;
    openModal(h("h2", {}, "要登出嗎？"), h("p", {}, "你的領地和能量都會留著，下次登入可以繼續。"),
      h("div.row.mid", {}, h("button.btn.big", { type: "button", onclick: closeModal }, "繼續玩"), h("button.btn.danger.big", { type: "button", onclick: logout }, "登出")));
  }
  function logout() { stop(); onLogout(); }

  /* ---------- 事件 ---------- */
  const on = (t, ev, f, o = {}) => t.addEventListener(ev, f, { ...o, signal: listen.signal });
  let down = null;
  on(mapBox, "pointerdown", (e) => { down = [e.clientX, e.clientY]; }, { capture: true });
  on(mapBox, "pointermove", (e) => { if (down && e.buttons && card && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 40) closeCard(); }, { capture: true });
  on(mapBox, "pointerup", (e) => { pointer = [e.clientX, e.clientY]; }, { capture: true });
  on(window, "keydown", (e) => {
    if (e.key !== "Escape" || question || testing) return;
    if (picking) stopPick(); else if (!$.modal.hidden) closeModal(); else if (card) closeCard();
  });
  // 鍵盤 I：打開、關閉道具
  on(window, "keydown", (e) => {
    if (e.code !== "KeyI" || e.repeat || e.ctrlKey || e.altKey || e.metaKey || question || testing || !app.contains(hud) || items.busy || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
    e.preventDefault(); if (items.panelOpen()) closeModal(); else items.open();
  });
  on(window, "resize", () => { map?.resize(); if (question) shiftMap(); else refreshCard(); });
  on(window, "offline", () => { document.getElementById("netbar").hidden = false; });
  on(window, "online", () => { document.getElementById("netbar").hidden = true; });
  document.getElementById("netbar").hidden = navigator.onLine;

  function stop() {
    if (dead) return;
    dead = true; miniGame.stop(); testing?.stop(); testing = null; document.body.classList.remove("testing"); listen.abort(); clearTimeout(clockTimer); clearTimeout(rejoin); stopWatch?.(); stopMap?.(); question?.close(); stopPick(); items.stop(); cover.disconnect(); map?.setPaused?.(false);
    document.body.classList.remove("asking", "playing", "mini-on"); $.q.inert = false; mapBox.style.transform = ""; duck(false); clearCelebration($.fx); map?.stopEffects?.();
    document.documentElement.style.removeProperty("--qw");
    map?.setSelected(null); map?.setMe(null); map?.setTiles(new Map()); map?.setPlayers(new Map()); map?.setPass(null); map?.setAvatar(null);
  }

  document.body.classList.add("playing");
  app.replaceChildren(loading);
  stopMap = onMap(paintLoad);
  enter();
  return { stop };
}
