// 第一次進入時選角色（之後可以在說明裡更換）
import { call } from "../common/api.js";
import { PORTRAIT } from "./scene.js";
import { h } from "./ui.js";

export const NAMES = { ken: ["Ken", "Ken"], zunbo: ["圳寶", "Zunbo"], shuiling: ["水鈴", "Shuiling"] };
const INTRO = { ken: "喜歡探險的男孩", zunbo: "守護八堡圳的機器人", shuiling: "戴著稻穗的水精靈" };

export function avatarView({ current, onDone, onCancel, onError }) {
  let pick = current || null, busy = false;
  const msg = h("p.note.bad", { role: "alert", hidden: true });
  const cards = Object.keys(NAMES).map((id, i) => h("button.hero", { type: "button", role: "radio", "data-id": id, onclick: () => { pick = id; paint(); }, ondblclick: () => ok.click() },
    h("img", { src: PORTRAIT[id], alt: "" }), h("b", {}, NAMES[id][0]), id === "ken" ? null : h("span", { lang: "en" }, NAMES[id][1]), h("small", {}, INTRO[id]), h("kbd", {}, String(i + 1))));
  const ok = h("button.btn.primary.big", { type: "button", onclick: save }, "就選這個角色");
  const paint = () => { cards.forEach((c) => c.setAttribute("aria-checked", String(c.dataset.id === pick))); ok.disabled = !pick || busy; };
  async function save() {
    if (!pick || busy) return;
    busy = true; paint(); ok.textContent = "準備中…"; msg.hidden = true;
    try { await call("setAvatar", { avatar: pick }); removeEventListener("keydown", keys); onDone(pick); } catch (e) {
      busy = false; ok.textContent = "就選這個角色"; paint();
      if (onError?.(e)) return removeEventListener("keydown", keys);
      msg.textContent = e.message; msg.hidden = false;
    }
  }
  const keys = (e) => {
    if (!root.isConnected) return removeEventListener("keydown", keys);
    const i = "123".indexOf(e.key);
    if (i >= 0 && e.key) { pick = cards[i].dataset.id; paint(); cards[i].focus(); }
    if (e.key === "Escape" && onCancel) { removeEventListener("keydown", keys); onCancel(); }
  };
  addEventListener("keydown", keys);
  paint();
  const root = h("section.center-screen", {}, h("div.panel.heroes", {},
    h("h2", {}, "選一個角色陪你探險"), h("p.muted", { lang: "en" }, "Choose your character"),
    h("div.hero-row", { role: "radiogroup", "aria-label": "角色" }, cards), msg,
    h("div.row.mid", {}, onCancel && h("button.btn.big", { type: "button", onclick: () => { removeEventListener("keydown", keys); onCancel(); } }, "不換了"), ok)));
  return root;
}
