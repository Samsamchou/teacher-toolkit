// 登入與第一次登入強制改密碼
import { call } from "../common/api.js";
import { serverNow } from "../common/clock.js";
import { STUDENT_ID, NEW_PASSWORD, LOCK_MS } from "@shared/rules.js";
import { h, clockText, halfWidth, imeGuard, imeHint } from "./ui.js";

const wordmark = () => h("header.wordmark", {},
  h("p.kicker", {}, "二水英語"), h("h1", {}, "領地爭奪戰"), h("p.en", { lang: "en" }, "Ershui English Land Battle"));

// 學號哪裡不對：打了 5 個數字的話，說清楚是年級、班級還是座號
export function sidProblem(id) {
  if (!id) return "請先輸入學號。";
  if (id.length !== 5) return `學號是 5 個數字（你打了 ${id.length} 個）：年級、班級、座號，例如 50102。`;
  if (!/^[3-6]/.test(id)) return "學號第 1 個數字是年級，要是 3、4、5 或 6。";
  if (id.slice(1, 3) === "00") return "學號第 2、3 個數字是班級，不能是 00。";
  return "學號最後 2 個數字是座號，要在 01 到 30 之間。";
}

const locks = new Map(); // 學號 → 解鎖時間（performance.now 基準，不怕電腦時鐘不準）

export function loginView({ onSession, onMustChange, notice, sid: preset = "" }) {
  let busy = false, timer = 0;
  const hint = imeHint();
  const msg = h("p.note.bad", { role: "alert", hidden: !notice }, notice || "");
  const sid = h("input.field.num", { id: "sid", name: "land-sid", inputMode: "numeric", maxLength: 12, autocomplete: "off", spellcheck: false, value: preset, placeholder: "例如 50102" });
  // one-time-code：共用電腦，不要讓瀏覽器記住密碼
  const pw = h("input.field", { id: "pw", name: "land-pw", type: "password", maxLength: 20, autocomplete: "one-time-code", autocapitalize: "off", spellcheck: false });
  const eye = h("button.btn.small.eye", { type: "button", "aria-pressed": "false", onclick: () => {
    const show = pw.type === "password";
    pw.type = show ? "text" : "password"; eye.textContent = show ? "隱藏" : "顯示"; eye.setAttribute("aria-pressed", String(show)); pw.focus();
  } }, "顯示");
  const go = h("button.btn.primary.big", { type: "submit" }, "登入");
  const freed = h("button.btn", { type: "button", hidden: true, onclick: () => { locks.delete(cleanSid()); paintLock(); say("請再打一次密碼。", "good"); pw.focus(); } }, "老師幫我解鎖了，再試一次");
  imeGuard(sid, hint); imeGuard(pw, hint);

  const say = (text, kind = "bad") => { msg.textContent = text; msg.className = `note ${kind}`; msg.hidden = !text; };
  const cleanSid = () => halfWidth(sid.value).replace(/\D/g, "");
  const lockLeft = () => (locks.get(cleanSid()) ?? 0) - performance.now();
  const paintLock = () => {
    clearTimeout(timer);
    const left = lockLeft();
    freed.hidden = left <= 0;
    if (left <= 0) {
      if (msg.dataset.lock) { delete msg.dataset.lock; say(locks.has(cleanSid()) ? "可以再試一次了。慢慢打，不要急。" : "", "good"); locks.delete(cleanSid()); }
      go.disabled = busy; return;
    }
    msg.dataset.lock = "1"; go.disabled = true;
    say(`密碼錯太多次了。${clockText(left)} 後可以再試，或請老師幫你解鎖。`);
    timer = setTimeout(() => form.isConnected && paintLock(), 250);
  };
  sid.addEventListener("input", () => { sid.removeAttribute("aria-invalid"); paintLock(); });
  pw.addEventListener("input", () => pw.removeAttribute("aria-invalid"));
  const caps = (e) => { const on = e.getModifierState?.("CapsLock"); capsNote.hidden = !on; };
  const capsNote = h("p.note.warn.hint", { hidden: true }, "大寫鎖定（Caps Lock）開著，沒關係，我們會自動改成小寫。");
  pw.addEventListener("keydown", caps);

  async function submit(e) {
    e.preventDefault();
    if (busy || lockLeft() > 0) return;
    const id = cleanSid(), pass = halfWidth(pw.value).trim().toLowerCase();
    sid.value = id;
    if (!STUDENT_ID.test(id)) { sid.setAttribute("aria-invalid", "true"); sid.focus(); sid.select(); return say(sidProblem(id)); }
    if (!pass) { pw.setAttribute("aria-invalid", "true"); pw.focus(); return say("請輸入密碼。"); }
    busy = true; go.disabled = true; go.textContent = "登入中…"; say("");
    try {
      const r = await call("studentLogin", { sid: id, password: pass });
      pw.value = "";
      if (r.mustChange) return onMustChange(id, r.ticket);
      await onSession(r);
    } catch (err) {
      busy = false; go.disabled = false; go.textContent = "登入";
      const d = err.details || {};
      if (err.code === "locked") {
        let ms = d.until - serverNow();
        if (!(ms > 0 && ms <= LOCK_MS + 2000)) ms = LOCK_MS;
        locks.set(id, performance.now() + ms); pw.value = ""; paintLock(); return;
      }
      if (err.code === "wrong-password") {
        say(`密碼不對。還可以試 ${d.left ?? "幾"} 次，再錯就要等 5 分鐘。`);
        pw.setAttribute("aria-invalid", "true"); pw.focus(); pw.select(); return;
      }
      if (err.code === "no-account") { say("找不到這個學號。請檢查有沒有打錯，或請老師幫你建立帳號。"); sid.setAttribute("aria-invalid", "true"); sid.focus(); sid.select(); return; }
      if (err.code === "first-login-closed") return say("第一次登入現在沒有開放。請舉手告訴老師，請老師按「開放首次登入」。", "warn");
      if (err.code === "in-progress") return say("這個學號剛剛已經有人用預設密碼登入，正在改密碼。如果不是你，請馬上舉手告訴老師。如果是你剛剛關掉了畫面，請老師按「解鎖」，或等 10 分鐘。", "warn");
      if (err.code === "bad-format") return say("學號或密碼的格式不對，請再檢查一次。");
      say(err.message || "登入沒有成功，請再試一次。");
    }
  }

  const form = h("form.panel.login", { onsubmit: submit, autocomplete: "off", noValidate: true },
    h("label", { htmlFor: "sid" }, "學號 ", h("small", { lang: "en" }, "Student ID")), sid,
    h("label", { htmlFor: "pw" }, "密碼 ", h("small", { lang: "en" }, "Password")), h("div.pwrow", {}, pw, eye),
    hint, capsNote, msg, freed, go,
    h("p.muted.tip", {}, "第一次登入請用預設密碼"),
    h("a.teacher-link", { href: "/teacher.html", tabIndex: -1 }, "老師登入"));  // 學生按 Tab 不會跳到這裡
  queueMicrotask(() => { (preset ? pw : sid).focus(); paintLock(); });
  return h("section.title-screen", {}, wordmark(), form);
}

// 四個大數字格
function digitRow(label, hint, onFull, onChange) {
  const boxes = Array.from({ length: 4 }, (_, i) => h("input.digit.num", {
    type: "password", inputMode: "numeric", maxLength: 2, autocomplete: "one-time-code", "aria-label": `${label} 第 ${i + 1} 個數字`,
  }));
  boxes.forEach((b, i) => {
    imeGuard(b, hint);
    b.addEventListener("focus", () => b.select());
    b.addEventListener("input", () => {
      const ds = halfWidth(b.value).replace(/\D/g, "");
      b.value = ds.slice(-1);
      onChange();
      if (b.value) (boxes[i + 1] ? boxes[i + 1].focus() : value().length === 4 && onFull());
    });
    b.addEventListener("paste", (e) => {
      e.preventDefault();
      const ds = halfWidth(e.clipboardData.getData("text")).replace(/\D/g, "").slice(0, 4 - i);
      [...ds].forEach((d, k) => { boxes[i + k].value = d; });
      onChange(); (value().length === 4 ? onFull() : boxes[Math.min(3, i + ds.length)].focus());
    });
    b.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !b.value && i) { boxes[i - 1].value = ""; boxes[i - 1].focus(); onChange(); e.preventDefault(); }
      if (e.key === "ArrowLeft" && i) { boxes[i - 1].focus(); e.preventDefault(); }
      if (e.key === "ArrowRight" && i < 3) { boxes[i + 1].focus(); e.preventDefault(); }
    });
  });
  const value = () => boxes.map((b) => b.value).join("");
  return { value, boxes, focus: () => boxes[0].focus(), clear: () => boxes.forEach((b) => { b.value = ""; }),
    el: h("div.digits", { role: "group", "aria-label": label }, h("span.label", {}, label), h("span.eses", { lang: "en" }, "eses"), boxes) };
}

export function changeView({ sid, ticket, onSession, onBack }) {
  let busy = false;
  const hint = imeHint();
  const msg = h("p.note.bad", { role: "alert", hidden: true });
  const say = (t) => { msg.textContent = t; msg.hidden = !t; };
  const save = h("button.btn.primary.big", { type: "submit", disabled: true }, "存好新密碼，開始玩");
  const check = () => { save.disabled = busy || a.value().length < 4 || b.value().length < 4; };
  const zero = () => { if (a.value() !== "0000") return false; say("0000 是預設密碼，大家都知道，請換 4 個別的數字。"); a.clear(); b.clear(); a.focus(); check(); return true; };
  const a = digitRow("新密碼", hint, () => { if (!zero()) { say(""); b.focus(); } }, check);
  const b = digitRow("再打一次", hint, () => { if (!differs()) { say(""); save.focus(); } }, check);
  const differs = () => { if (a.value() === b.value()) return false; say("兩次打的數字不一樣，請再打一次。"); b.clear(); b.focus(); check(); return true; };
  const eye = h("button.btn.small", { type: "button", "aria-pressed": "false", onclick: () => {
    const show = a.boxes[0].type === "password";
    [...a.boxes, ...b.boxes].forEach((x) => { x.type = show ? "text" : "password"; });
    eye.textContent = show ? "隱藏數字" : "顯示數字"; eye.setAttribute("aria-pressed", String(show));
  } }, "顯示數字");

  async function submit(e) {
    e.preventDefault();
    if (busy || a.value().length < 4 || b.value().length < 4 || zero() || differs()) return;
    const newPassword = "eses" + a.value();
    if (!NEW_PASSWORD.test(newPassword)) return say("請打 4 個數字，而且不能是 0000。");
    busy = true; check(); save.textContent = "儲存中…"; say("");
    try {
      await onSession(await call("changePassword", { sid, ticket, newPassword }));
    } catch (err) {
      busy = false; save.textContent = "存好新密碼，開始玩"; check();
      if (err.code === "bad-ticket") return onBack("等太久了，請用預設密碼再登入一次。");
      if (err.code === "signed-in-failed") return onBack("新密碼存好了！請用新密碼登入。");
      say(err.code === "weak-password" ? "這個密碼不能用，請換 4 個別的數字（不能是 0000）。" : err.message);
    }
  }
  // 把票作廢，帳號真正的主人才不會被擋 10 分鐘；失敗也照樣回登入
  async function notMine() {
    if (busy) return;
    busy = true; check();
    await call("cancelTicket", { sid, ticket }).catch(() => {});
    onBack("");
  }
  queueMicrotask(() => a.focus());
  return h("section.center-screen", {},
    h("form.panel.change", { onsubmit: submit, autocomplete: "off", noValidate: true },
      h("h2", {}, "設定你自己的密碼"),
      h("p", {}, "學號 ", h("b.num", {}, sid), " 第一次登入，要先換密碼才能進入遊戲。密碼前面固定是 ", h("b", { lang: "en" }, "eses"), "，後面 4 個數字自己選。"),
      a.el, b.el,
      h("div.row", {}, eye, h("button.linkish", { type: "button", onclick: notMine }, "這不是我的學號，回到登入")),
      h("p.note", {}, "選一個自己記得住、同學猜不到的 4 個數字，想用生日也可以，但同學可能猜得到。"),
      hint, msg, save));
}
