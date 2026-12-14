// 老師後台：登入 → 選班級 → 開放首次登入／看進度／重設密碼／重設地圖
import { call, signInTeacherGoogle, signOutAll, onUser, isEmulator } from "../common/api.js";
import { serverNow, syncClock } from "../common/clock.js";
import { DEFAULT_PASSWORD, MAX_FAILS } from "@shared/rules.js";
import { h } from "./dom.js";
import { createDesk } from "./bank/desk.js";
import { parseCls, parseSeats, sidOf, leftText, clockText, whenText, rateText } from "./format.js";

const root = document.getElementById("app");
const st = { user: null, home: null, cls: null, detail: null, making: false, minutes: 40, picked: false, at: 0, denied: false, error: "", tab: "class" };
let seq = 0; // 快速切換班級時，丟掉比較晚回來的舊資料

// ---------- 訊息與對話框 ----------
let toastTimer = 0;
const toastBox = h("div.toast", { role: "status", hidden: true });
document.body.append(toastBox);
function toast(text, bad = false) {
  toastBox.textContent = text;
  toastBox.classList.toggle("bad", bad);
  toastBox.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastBox.hidden = true; }, bad ? 9000 : 6000);
}
function ask({ title, body, ok, danger, typed }) {
  return new Promise((done) => {
    const okBtn = h(`button.btn${danger ? ".danger" : ".primary"}`, { type: "submit", disabled: Boolean(typed) }, ok);
    const input = typed && h("input.field", { type: "text", inputmode: "numeric", autocomplete: "off", maxlength: "3", id: "typed",
      oninput: (e) => { okBtn.disabled = e.target.value.trim() !== typed; } });
    const dlg = h("dialog", { "aria-labelledby": "dlg-t" },
      h("form", { method: "dialog", onsubmit: (e) => { e.preventDefault(); if (!okBtn.disabled) dlg.close("ok"); } },
        h("h2", { id: "dlg-t" }, title), body,
        typed && h("label", { for: "typed" }, `請輸入班級代號 ${typed} 確認：`), input,
        h("div.foot", {}, h("button.btn", { type: "button", onclick: () => dlg.close("") }, "取消"), okBtn)));
    dlg.addEventListener("close", () => { dlg.remove(); done(dlg.returnValue === "ok"); });
    document.body.append(dlg);
    dlg.showModal();
  });
}
// 送出期間鎖住按鈕；錯誤用中文顯示
// late：等太久沒有回覆時的說明（後端可能其實做完了）
async function run(btn, fn, late) {
  if (btn) btn.disabled = true;
  try { return await fn(); }
  catch (e) {
    if (e.code === "not-teacher" || e.code === "permission-denied") { st.denied = true; render(); }
    else if (e.code === "unauthenticated" || e.code === "not-signed-in") { toast(e.message, true); await signOutAll(); }
    else if (late && e.code === "network") toast(late, true);
    else toast(e.message || "出了一點問題，請再試一次。", true);
    return undefined;
  } finally { if (btn?.isConnected) btn.disabled = false; }
}

// ---------- 分頁：班級、指派任務、題庫 ----------
const desk = createDesk({ run, ask, toast, refresh: () => render() });
const TABS = [["class", "班級"], ["assign", "指派任務"], ["bank", "題庫"]];
async function goTab(tab) {
  if (!(await desk.leave())) return;
  Object.assign(st, { tab, making: tab === "class" && st.making });
  const got = tab === "class" ? null : desk.load(); // 每次打開都讀最新的題庫
  render(); scrollTo(0, 0);
  if (got) { await got; if (st.user) render(); }
}

// ---------- 讀資料 ----------
async function loadHome() {
  try {
    st.error = "";
    st.home = await call("teacherHome");
    st.home.classes.sort((a, b) => a.cls.localeCompare(b.cls));
    st.denied = false;
  } catch (e) {
    if (e.code === "not-teacher" || e.code === "permission-denied") st.denied = true;
    else st.error = e.message;
    return render();
  }
  if (!st.cls && st.home.classes.length) return openClass(st.home.classes[0].cls);
  if (!st.home.classes.length) st.making = true;
  render();
}
async function openClass(cls, btn) {
  const my = ++seq;
  if (st.cls !== cls) st.detail = null;
  Object.assign(st, { cls, making: false });
  if (!st.detail) render();
  const d = await run(btn, () => call("teacherClass", { cls }));
  if (my !== seq) return;
  if (d) {
    d.students.sort((a, b) => a.seat - b.seat);
    st.detail = d; st.at = serverNow();
    const c = st.home?.classes.find((x) => x.cls === cls);
    if (c) Object.assign(c, { firstLoginUntil: d.firstLoginUntil, count: d.students.length });
  } else if (!st.detail) st.detail = { failed: true };
  render();
}

// ---------- 動作 ----------
async function firstLogin(minutes, btn) {
  const cls = st.cls;
  const r = await run(btn, () => call("teacherFirstLogin", { cls, minutes }));
  if (!r) return;
  const c = st.home.classes.find((x) => x.cls === cls);
  if (c) c.firstLoginUntil = r.firstLoginUntil;
  st.picked = false;
  if (st.detail?.cls === cls) st.detail.firstLoginUntil = r.firstLoginUntil;
  toast(minutes ? `${cls} 班可以首次登入了，到 ${clockText(r.firstLoginUntil)} 自動關閉。` : `${cls} 班的首次登入已經關閉。`);
  render();
}
async function setItems(off, btn) {
  const cls = st.cls, r = await run(btn, () => call("teacherItems", { cls, off }));
  if (!r) return;
  if (st.detail?.cls === cls) st.detail.itemsOff = r.itemsOff;
  toast(r.itemsOff ? `${cls} 班的道具已經關閉，學生的東西都留著。` : `${cls} 班的道具已經開放。`);
  render(); document.getElementById("items-switch")?.focus();
}
async function unlock(s, btn) {
  if ((await run(btn, () => call("teacherUnlock", { sid: s.sid }))) === undefined) return;
  toast(`${s.sid} 已經解鎖，可以馬上再試。`);
  await openClass(st.cls);
}
async function unlockClass(btn) {
  const r = await run(btn, () => call("teacherUnlockClass", { cls: st.cls }));
  if (!r) return;
  toast(r.unlocked ? `解開了 ${r.unlocked} 個帳號。` : "現在沒有被鎖住的帳號。");
  await openClass(st.cls);
}
async function resetPassword(s) {
  const ok = await ask({
    title: `重設 ${s.sid} 的密碼？`, ok: "重設密碼",
    body: h("ul", {},
      h("li", {}, h("b", {}, "遊戲進度會保留："), "領地、能量和答題紀錄都不會不見。"),
      h("li", {}, `密碼會變回 ${DEFAULT_PASSWORD}，學生下次登入要自己改新密碼。`),
      h("li", {}, "如果這位學生正在玩，會被登出。"),
      h("li", {}, "要先「開放首次登入」，學生才能用預設密碼登入。")),
  });
  if (!ok) return;
  const r = await run(null, () => call("teacherResetPassword", { sid: s.sid }));
  if (r === undefined) return;
  const open = (r?.firstLoginUntil ?? st.detail?.firstLoginUntil) > serverNow();
  toast(`${s.sid} 的密碼已經重設，進度都還在。${open ? "現在就可以登入改密碼。" : "接著請按「開放首次登入」。"}`);
  await openClass(st.cls);
}
async function resetMap() {
  const cls = st.cls;
  const ok = await ask({
    title: `重設 ${cls} 班的地圖？`, ok: "清空地圖", danger: true, typed: cls,
    body: h("ul", {},
      h("li", {}, "全班的領地、能量和答題數，都會回到剛開始的樣子。"),
      h("li", {}, "學生的帳號和密碼不會改變。"),
      h("li", {}, h("b", {}, "清空以後不能復原。"))),
  });
  if (!ok) return;
  if ((await run(null, () => call("teacherResetMap", { cls, confirm: cls }, { timeout: 300000 }), "清空需要久一點，請過 1 分鐘再按「重新整理」，看看格數是不是歸零了。")) === undefined) return;
  toast(`${cls} 班的地圖已經清空。`);
  await openClass(cls);
}

// ---------- 畫面 ----------
function gate(...kids) { return h("main.gate", {}, h("div.panel", {}, kids)); }

function viewSignIn() {
  const msg = h("p.note.bad", { role: "alert", hidden: true });
  const go = async (e) => {
    const b = e.currentTarget; b.disabled = true; msg.hidden = true;
    try { await signInTeacherGoogle(); }
    catch (x) {
      const quiet = ["popup-closed-by-user", "cancelled-popup-request"].includes(x.code);
      msg.textContent = quiet ? "登入視窗關掉了，還沒有登入。"
        : x.code === "popup-blocked" ? "瀏覽器擋住了登入視窗。請按網址列右邊的圖示，選「一律允許」，再按一次登入。"
        : ["network", "not-configured"].includes(x.code) ? x.message : "登入沒有成功，請再試一次。";
      msg.hidden = false;
    } finally { b.disabled = false; }
  };
  return gate(h("h1", {}, "老師後台"), h("p", {}, "二水英語領地爭奪戰"),
    h("p", {}, "請用老師的 Google 帳號登入。學生請回到", h("a", { href: "/" }, "遊戲首頁"), "。"),
    h("button.btn.primary.big", { type: "button", onclick: go }, "用 Google 帳號登入"), msg,
    h("p.muted", {}, "關掉這個分頁就會自動登出。"));
}
function viewDenied() {
  return gate(h("h1", {}, "這個帳號還不能使用後台"),
    h("p", {}, "你已經登入 Google，但這個帳號不在老師名單裡：", h("br"), h("b", {}, st.user?.email ?? "")),
    h("p", {}, "如果你有另一個老師用的 Google 帳號，請換成那個帳號登入。如果應該要能使用，請網站管理老師把你的帳號加進名單。"),
    h("button.btn.primary.big", { type: "button", onclick: () => signOutAll() }, "換一個帳號"));
}
function viewError() {
  return gate(h("h1", {}, "資料讀不到"), h("p.note.bad", {}, st.error),
    h("button.btn.primary.big", { type: "button", onclick: (e) => run(e.currentTarget, loadHome) }, "再試一次"));
}

function sideView() {
  return h("nav.side", { "aria-label": "班級" },
    h("h2", {}, `${st.home.year} 學年度的班級`),
    st.home.classes.map((c) => {
      const open = c.firstLoginUntil > serverNow();
      return h("button.cls", { type: "button", "aria-current": String(!st.making && st.cls === c.cls), onclick: () => openClass(c.cls) },
        h("b", {}, c.cls), h("span", {}, `${c.count} 人`, h("br"),
          h("span", { class: open ? "open" : "", "data-until": String(c.firstLoginUntil || 0), "data-kind": "side" }, open ? "首次登入開放中" : "首次登入關閉")));
    }),
    h(`button.btn${st.making ? ".primary" : ""}`, { type: "button", onclick: () => { st.making = true; st.tab = "class"; render(); } }, "＋ 建立學生帳號"));
}

function makeView() {
  const cls = h("input.field", { id: "mk-cls", inputmode: "numeric", maxlength: "3", autocomplete: "off", placeholder: "501", "aria-describedby": "mk-msg" });
  const seats = h("input.field", { id: "mk-seats", autocomplete: "off", placeholder: "1-28", "aria-describedby": "mk-msg" });
  const msg = h("p.note", { id: "mk-msg", role: "status" }), list = h("ul.ids");
  const btn = h("button.btn.primary.big", { type: "submit", disabled: true }, "建立帳號");
  let plan = null;
  const preview = () => {
    const c = parseCls(cls.value), s = parseSeats(seats.value);
    const has = new Set(st.detail?.cls === c ? (st.detail.students ?? []).map((x) => x.seat) : []);
    plan = c && !s.error ? { cls: c, seats: s.seats } : null;
    const typedCls = cls.value.trim().length >= 3;
    cls.setAttribute("aria-invalid", String(typedCls && !c));
    seats.setAttribute("aria-invalid", String(Boolean(seats.value.trim() && s.error)));
    const fresh = s.seats.filter((x) => !has.has(x)).length;
    const bad = (typedCls && !c) || (seats.value.trim() && s.error);
    msg.className = `note${bad ? " bad" : plan ? " good" : ""}`;
    msg.textContent = typedCls && !c ? "班級代號是 3 個數字，第一個是年級 3 到 6，例如 501。"
      : seats.value.trim() && s.error ? s.error
      : plan ? `按下後會建立 ${fresh} 個帳號，從 ${sidOf(c, s.seats[0])} 到 ${sidOf(c, s.seats.at(-1))}。${has.size ? `其中 ${s.seats.length - fresh} 個已經有了，不會變動。` : "已經有的帳號不會變動。"}`
      : "輸入班級和座號，這裡會先列出學號給你檢查。";
    list.replaceChildren(...(plan ? s.seats.map((x) => h(`li${has.has(x) ? ".old" : ""}.num`, { title: has.has(x) ? "已經有這個帳號" : "" }, sidOf(c, x))) : []));
    btn.disabled = !plan || !fresh;
    btn.textContent = plan && fresh ? `建立 ${fresh} 個帳號` : "建立帳號";
  };
  cls.addEventListener("input", preview); seats.addEventListener("input", preview);
  const submit = async (e) => {
    e.preventDefault();
    if (!plan) return;
    const p = plan, r = await run(btn, () => call("teacherCreateAccounts", p), "等太久沒有回覆，可能已經建好了。請再按一次「建立」，已經有的帳號不會重複。");
    if (!r) return;
    const n = (v) => (Array.isArray(v) ? v.length : Number(v) || 0);
    toast(`${p.cls} 班新增 ${n(r.created)} 個帳號${n(r.existing) ? `，${n(r.existing)} 個本來就有` : ""}。`);
    st.cls = p.cls; st.detail = null; st.making = false;
    await loadHome(); await openClass(p.cls);
  };
  const el = h("form.card.make", { onsubmit: submit },
    h("h2", {}, "建立學生帳號"),
    h("p", {}, "學號＝年級 1 碼＋班級 2 碼＋座號 2 碼，不用輸入姓名。"),
    h("div.fields", {},
      h("label", { for: "mk-cls" }, "班級代號", cls, h("small", {}, "例如五年一班是 501")),
      h("label", { for: "mk-seats" }, "座號", seats, h("small", {}, "連號寫 1-28；有空號寫 1-10,12,15"))),
    msg, list,
    h("p.muted", {}, `新帳號的預設密碼都是 ${DEFAULT_PASSWORD}，要等你按「開放首次登入」才有效。`),
    h("div", {}, btn));
  preview();
  return el;
}

function firstView(d) {
  const open = d.firstLoginUntil > serverNow();
  // 開放中時，選項是「重新計時要多久」，不預先勾選，免得看起來像是現在只開這麼久
  const mins = h("fieldset.mins", { "aria-label": open ? "重新計時要開放多久" : "開放多久" }, [20, 40, 90, 120].map((m) =>
    h("label", {}, h("input", { type: "radio", name: "mins", value: String(m), checked: (!open || st.picked) && st.minutes === m,
      onchange: () => { st.minutes = m; st.picked = true; go.disabled = false; go.title = ""; } }), h("span", {}, `${m} 分鐘`))));
  const go = h(`button.btn${open ? "" : ".primary.big"}`, { type: "button", disabled: open && !st.picked, title: open && !st.picked ? "先選要開放多久" : "",
    onclick: (e) => firstLogin(st.minutes, e.currentTarget) }, open ? "重新計時" : "開放首次登入");
  return h(`section.card.first${open ? ".on" : ""}`, { "data-open": String(open) },
    h("div", {}, h("h3", {}, open ? "首次登入開放中" : "首次登入關閉中"),
      h("p", {}, open ? `到 ${clockText(d.firstLoginUntil)} 自動關閉。還沒改密碼的學生，現在可以用 ${DEFAULT_PASSWORD} 登入。`
        : `全班都知道預設密碼，所以只在你看著的時候開放。已經改過密碼的學生不受影響，隨時可以登入。`)),
    open ? h("div.left.num", { "data-until": String(d.firstLoginUntil), "data-kind": "left", role: "timer", "aria-label": "剩下的時間" }, leftText(d.firstLoginUntil - serverNow())) : h("span"),
    h("div.ctl", { style: "grid-column:1/-1" }, mins, go,
      open && h("button.btn.danger", { type: "button", onclick: (e) => firstLogin(0, e.currentTarget) }, "立即關閉")));
}

async function setMini(off, btn) {
  const cls = st.cls, r = await run(btn, () => call("teacherMini", { cls, off }));
  if (!r) return;
  if (st.detail?.cls === cls) st.detail.miniOff = r.miniOff;
  toast(r.miniOff ? `${cls} 班的小遊戲已經關閉，佔領後直接回到地圖。` : `${cls} 班的小遊戲已經開放。`);
  render(); document.getElementById("mini-switch")?.focus();
}
function miniView(d) {
  const on = !d.miniOff;
  return h("section.card.items-card", { "data-on": String(on) },
    h("div", {}, h("h3", {}, "二水怪獸小遊戲"), h("p", {}, "學生佔領或升級成功後，會玩一場大約 20 秒的小遊戲。關閉後不會出現小遊戲，答題、佔領和道具都不受影響。")),
    h("button.switch", { id: "mini-switch", type: "button", role: "switch", "aria-checked": String(on), "aria-label": `${d.cls} 班的小遊戲`, onclick: (e) => setMini(on, e.currentTarget) }, h("i", { "aria-hidden": "true" }), h("b", {}, on ? "小遊戲：開放" : "小遊戲：關閉")));
}

function itemsView(d) {
  const on = !d.itemsOff;
  return h("section.card.items-card", { "data-on": String(on) },
    h("div", {}, h("h3", {}, "道具"), h("p", {}, "關閉後，學生暫時不能抽獎、買東西、用道具，也不會得到星星和寶箱；已經有的道具都會留著，再開放就能用。")),
    h("button.switch", { id: "items-switch", type: "button", role: "switch", "aria-checked": String(on), "aria-label": `${d.cls} 班的道具`, onclick: (e) => setItems(on, e.currentTarget) }, h("i", { "aria-hidden": "true" }), h("b", {}, on ? "道具：開放" : "道具：關閉")));
}

function tableView(d) {
  const now = serverNow();
  const rows = d.students.map((s) => {
    const locked = s.lockedUntil > now, untouched = s.mustChange && !locked && !s.lastLoginAt; // 還是預設密碼，不用重設
    const num = (v) => (s.joined === false || v === null || v === undefined ? "—" : String(v)); // 還沒進過遊戲就沒有數字
    return h("tr", { "data-sid": s.sid },
      h("td.sid.num", {}, s.sid),
      h("td", {}, s.mustChange ? h("span.tag.wait", {}, "還沒改") : h("span.tag.good", {}, "已改密碼")),
      h("td", {}, locked || s.changing || s.conflictAt ? h("div.lockcell", {},
        locked && h("span.tag.bad.num", {}, "鎖定中 ", h("span", { "data-until": String(s.lockedUntil), "data-kind": "left" }, leftText(s.lockedUntil - now))),
        s.changing && !locked && h("span.tag.wait", { title: "已經用預設密碼登入，還沒存好新密碼（10 分鐘內有效）" }, "正在改密碼"),
        s.conflictAt && s.mustChange && h("span.tag.bad", { title: "首次登入時，有第二個人也用預設密碼登入這個帳號" }, `⚠ ${whenText(s.conflictAt, now)} 有人重複登入`),
        s.conflictAt && !s.mustChange && h("span.tag.bad", { title: "首次登入時，有第二個人也用預設密碼登入這個帳號。請確認現在的密碼是學生本人設定的，不是的話請重設密碼。" }, `⚠ ${whenText(s.conflictAt, now)} 有人重複登入，請確認`),
        (locked || s.changing) && h("button.btn.small", { type: "button", "aria-label": `解鎖 ${s.sid}`, title: s.changing ? "作廢還沒完成的改密碼，學生可以重新登入" : "", onclick: (e) => unlock(s, e.currentTarget) }, "解鎖"))
        : h("span.muted", {}, "—")),
      h("td.num", {}, s.lastLoginAt ? whenText(s.lastLoginAt, now) : h("span.muted", {}, "還沒登入過")),
      h("td.n.num", {}, num(s.tiles)), h("td.n.num", {}, num(s.answered)), h("td.n.num", {}, rateText(s.correct, s.answered)), h("td.n.num", {}, num(s.energy)),
      h("td.act", {}, untouched ? h("span.muted", {}, "預設密碼") : h("button.btn.small", { type: "button", "aria-label": `重設 ${s.sid} 的密碼`, onclick: () => resetPassword(s) }, "重設密碼")));
  });
  return h("div.scroll", {}, h("table.seats", {},
    h("thead", {}, h("tr", {}, ["學號", "密碼", "鎖定", "上次登入"].map((t) => h("th", { scope: "col" }, t)),
      ["格數", "答題數", "正確率", "能量"].map((t) => h("th.n", { scope: "col" }, t)), h("th", { scope: "col", "aria-label": "動作" }))),
    h("tbody", {}, rows)));
}

function classView() {
  const d = st.detail;
  if (!d) return h("section.card", { "aria-busy": "true" }, h("h2", {}, `${st.cls} 班`), h("p.muted", {}, "讀取中…"));
  const refresh = h("button.btn", { type: "button", onclick: (e) => openClass(st.cls, e.currentTarget) }, "重新整理");
  if (d.failed) return h("section.card", {}, h("h2", {}, `${st.cls} 班`), h("p", {}, "這個班級的資料讀不到，請按重新整理。"), refresh);
  const changed = d.students.filter((s) => !s.mustChange).length;
  return h("div.main", {},
    h("div.head", {}, h("h2", {}, `${d.cls} 班`), h("p", {}, `共 ${d.students.length} 人，${changed} 人已改密碼，${d.students.length - changed} 人還沒改`),
      h("div.end", {}, h("span.muted.num", {}, `${clockText(st.at)} 更新`), refresh)),
    firstView(d), itemsView(d), miniView(d),
    h("section.card", {},
      d.locksLastHour > 0 && h("div.row.lockinfo", {}, h("p", {}, `最近 1 小時，有 ${d.locksLastHour} 次因為密碼錯太多被鎖住。`,
        d.locksLastHour >= 5 ? "次數很多，可能有人在亂試別人的帳號；校外的人猜錯只會鎖住他自己，不會擋住教室裡的學生。" : ""),
        d.students.some((s) => s.lockedUntil > serverNow()) && h("button.btn.small", { type: "button", onclick: (e) => unlockClass(e.currentTarget) }, "全班解鎖")),
      tableView(d)),
    h("section.card", {}, h("h3", {}, "學生忘記密碼怎麼辦？"),
      h("p", {}, `沒有人看得到學生的密碼，老師和網站管理者也看不到，因為系統只存無法還原的加密結果。請在上面的表按「重設密碼」，密碼會變回 ${DEFAULT_PASSWORD}，遊戲進度會保留。`),
      h("p", {}, `密碼打錯 ${MAX_FAILS} 次會鎖 5 分鐘，時間到會自動解鎖，你也可以按「解鎖」讓學生馬上再試。只會鎖住打錯的那個網路：校外的人亂猜，不會把教室裡的學生擋在外面。`)),
    h("section.card.danger-zone", {}, h("div.row", {},
      h("div", {}, h("h3", {}, "重設全班地圖"), h("p", {}, "清空這個班的領地和答題數，能量也重新開始算。帳號和密碼不變，清空後不能復原。")),
      h("button.btn.danger", { type: "button", onclick: resetMap }, "重設地圖"))));
}

function assignPage() {
  const d = st.detail;
  if (!d || d.failed) return classView();
  return desk.assign(d, (r) => { if (st.detail?.cls === d.cls) Object.assign(st.detail, r); render(); });
}
function render() {
  let view;
  if (!st.user) view = viewSignIn();
  else if (st.denied) view = viewDenied();
  else if (st.error) view = viewError();
  else if (!st.home) view = gate(h("h1", {}, "老師後台"), h("p", {}, "讀取中…"));
  else view = h("div", {},
    h("header.top", {}, h("h1", {}, "二水英語領地爭奪戰｜老師後台"),
      h("nav.tabs", { "aria-label": "後台功能" }, TABS.map(([k, t]) => h("button", { type: "button", "data-tab": k, "aria-current": String(st.tab === k), onclick: () => goTab(k) }, t))),
      h("span.who", {}, st.user.email ?? ""), h("button.btn.small", { type: "button", onclick: () => signOutAll() }, "登出")),
    st.tab === "bank" ? desk.bankView() : h("div.desk", {}, sideView(), h("main", {}, st.making || !st.cls ? makeView() : st.tab === "assign" ? assignPage() : classView())));
  const y = scrollY;
  root.replaceChildren(view);
  scrollTo(0, y);
}

// 倒數：每秒只改文字；時間到才重畫
setInterval(() => {
  const now = serverNow();
  let over = false;
  for (const el of document.querySelectorAll("[data-until]")) {
    const left = Number(el.dataset.until) - now;
    if (el.dataset.kind === "left") { if (left > 0) el.textContent = leftText(left); else over = true; }
    else if (left <= 0 && el.classList.contains("open")) { el.classList.remove("open"); el.textContent = "首次登入關閉"; }
  }
  if (over && !document.querySelector("dialog[open]")) render();
}, 1000);

onUser((user, claims) => {
  // 同一個分頁剛才是學生登入：老師要另外登入
  if (claims?.role === "student") user = null;
  seq++; desk.reset();
  Object.assign(st, { tab: "class", user, home: null, cls: null, detail: null, making: false, denied: false, error: "" });
  render();
  if (user) loadHome();
});
syncClock();
render();
if (isEmulator) document.documentElement.dataset.emulator = "1";
