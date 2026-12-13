// 指派：班級（左邊選好）→ 冊次 → 單元（可以複選）→ 每個單元開哪幾類學習內容 → 題型
import { h } from "../dom.js";
import { TYPES, CATS, BOOKS, unitsOf, unitName, bookName } from "@shared/qtypes.js";

/** now＝{ units: ["HWG5-U3", …], typesOff: ["speak"], cats: { "HWG5-U4": ["word"] } }（cats 沒寫的單元＝5 類全開）；count(冊, 單元, 題型?, 學習內容?) → 已發布題數 */
export function assignView({ cls, now, count, onSave }) {
  const pick = new Set(now.units), off = new Set(now.typesOff), box = h("section.card.assign"), ALL = Object.keys(CATS);
  let cats = structuredClone(now.cats ?? {});
  const keyOf = (c) => JSON.stringify([...pick].sort().filter((k) => c[k]).map((k) => [k, [...c[k]].sort()]));
  // 「全部」的時候點一類＝只開那一類；之後再點就加上或拿掉
  const flip = (k, c) => () => { const l = cats[k]; const next = !l ? [c] : l.includes(c) ? l.filter((x) => x !== c) : [...l, c]; if (next.length && next.length < ALL.length) cats[k] = next; else delete cats[k]; paint(); };
  let book = [...pick][0]?.split("-")[0] ?? { 3: "G3", 4: "G4", 6: "HWG7" }[cls[0]] ?? "HWG5";
  const same = (a, b) => a.size === b.length && b.every((x) => a.has(x));
  const toggle = (s, k) => () => { s.has(k) ? s.delete(k) : s.add(k); paint(); };
  function paint() {
    const kinds = Object.keys(TYPES).filter((t) => !off.has(t)), dirty = !same(pick, now.units) || !same(off, now.typesOff) || keyOf(cats) !== keyOf(now.cats ?? {});
    const names = BOOKS.map(([b]) => [b, unitsOf(b).filter(([u]) => pick.has(`${b}-${u}`)).map(([u, t]) => { const c = cats[`${b}-${u}`]; return c ? `${t}（只開${ALL.filter((x) => c.includes(x)).map((x) => CATS[x].zh).join("、")}）` : t; })]).filter(([, l]) => l.length);
    const total = [...pick].reduce((s, k) => s + kinds.reduce((a, t) => a + (cats[k] ? cats[k].reduce((m, c) => m + count(...k.split("-"), t, c), 0) : count(...k.split("-"), t)), 0), 0);
    const step = (n, title, small, ...kids) => h("div.step", {}, h("h3", {}, h("i.num", {}, n), title, small && h("small", {}, small)), kids);
    const inBook = (b) => [...pick].filter((k) => k.startsWith(`${b}-`)).length;
    const undo = () => { pick.clear(); now.units.forEach((x) => pick.add(x)); off.clear(); now.typesOff.forEach((x) => off.add(x)); cats = structuredClone(now.cats ?? {}); paint(); };
    box.replaceChildren(...[
      h("div.head", {}, h("h2", {}, `${cls} 班｜指派任務`), h("p.muted", {}, "學生只會抽到勾選單元的題目；儲存後馬上生效。")),
      step(1, "選冊次", "", h("div.seg.books", { role: "radiogroup", "aria-label": "冊次" }, BOOKS.map(([b, name]) => h("button", { type: "button", role: "radio", "aria-checked": String(book === b), onclick: () => { book = b; paint(); } }, name, inBook(b) > 0 && h("span.num", {}, `已選 ${inBook(b)}`))))),
      step(2, "選單元", "可以選好幾個", h("div.units", {}, unitsOf(book).map(([u, t]) => {
        const n = count(book, u), k = `${book}-${u}`, on = pick.has(k);
        return h("button.unit", { type: "button", role: "checkbox", "aria-checked": String(on), disabled: !n && !on, onclick: toggle(pick, k) }, h("i", { "aria-hidden": "true" }), h("b", {}, t), h("span", {}, n ? `${n} 題` : "還沒有題目"));
      }))),
      pick.size > 0 && step(3, "選學習內容", "點一類就只開那一類，可以再加別類", h("div.cat-rows", {}, [...pick].sort().map((k) => { const [b, u] = k.split("-"); return /^HWG/.test(b) && h("div.cat-row", {}, h("b", {}, `${bookName(b)} ${unitName(u)}`),
        h("button.cc", { type: "button", "aria-pressed": String(!cats[k]), onclick: () => { delete cats[k]; paint(); } }, "全部", h("span.num", {}, count(b, u))),
        ALL.map((c) => { const m = count(b, u, "", c); return h("button.cc", { type: "button", "aria-pressed": String(!!cats[k]?.includes(c)), disabled: !m && !cats[k]?.includes(c), onclick: flip(k, c) }, CATS[c].zh, h("span.num", {}, m)); })); }))),
      step(pick.size ? 4 : 3, "題型", "例如麥克風壞了，可以先關口說", h("div.kinds", {}, Object.entries(TYPES).map(([k, t]) => h("button.kind", { type: "button", role: "switch", "aria-checked": String(!off.has(k)), onclick: toggle(off, k) }, h("i", { "aria-hidden": "true" }), t.zh)))),
      h("div.sum", {}, h("div", {}, h("b", {}, pick.size ? names.map(([b, l]) => `${bookName(b)} ${l.join("、")}`).join("；") : "還沒有選單元"),
        h("p", {}, pick.size ? `學生會從 ${total} 題裡面抽題。${total < 20 ? "題目有點少，很快就會重複。" : ""}` : "沒有選單元時，會抽到這個年級的全部題目。")),
      dirty ? h("button.btn", { type: "button", onclick: undo }, "取消修改") : "",
      h("button.btn.primary.big", { type: "button", disabled: !dirty || !kinds.length, onclick: () => onSave({ units: [...pick], typesOff: [...off], cats: Object.fromEntries([...pick].filter((k) => cats[k]).map((k) => [k, cats[k]])) }) }, dirty ? "儲存並開放" : "已經儲存"))].filter(Boolean));
  }
  paint();
  return { el: box };
}
