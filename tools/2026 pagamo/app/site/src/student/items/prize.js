// 開寶箱、開紅包、開道具包、獎品卡：蓋在最上面的一層。任何時候按 Enter、空白鍵或滑鼠都可以跳過動畫
import { ITEMS, OVERFLOW_COINS, COIN } from "@shared/items.js";
import { h } from "../ui.js";
import { play } from "../sound.js";
import { bits } from "../celebrate.js";
import { art, itemArt, rarityTag, itemName } from "./art.js";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const SOUND = { common: "prize", uncommon: "prize2", rare: "prize3" }, RANK = { common: 0, uncommon: 1, rare: 2 };

export function createPrize({ root, onClose }) {
  let open = false, skips = [], showing = false, back = null;
  const skip = () => { for (const f of skips.splice(0)) f(); };
  const pause = (ms) => new Promise((ok) => { const t = setTimeout(done, calm() ? Math.min(ms, 120) : ms); function done() { clearTimeout(t); ok(); } skips.push(done); });
  function keys(e) {
    if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (showing) close(); else skip(); return; }
    if (!showing && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) skip(); return; }
    if (showing && e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault(); // 一直按著不放，不要把獎品直接關掉
    if (e.key === "Tab") { // 焦點留在這一層
      const b = [...root.querySelectorAll("button:not(:disabled)")]; if (!b.length) return e.preventDefault();
      const i = b.indexOf(document.activeElement), n = e.shiftKey ? (i <= 0 ? b.length - 1 : i - 1) : (i + 1) % b.length; e.preventDefault(); b[n].focus();
    }
    e.stopPropagation();
  }
  function begin(label) {
    if (!open) { back = document.activeElement; addEventListener("keydown", keys, { capture: true }); }
    open = true; showing = false; skips = []; root.hidden = false; document.body.classList.add("prizing");
    root.setAttribute("aria-label", label); root.onpointerdown = () => { if (!showing) skip(); };
  }
  function close() {
    if (!open) return; open = false; skip(); removeEventListener("keydown", keys, { capture: true });
    root.hidden = true; root.replaceChildren(); document.body.classList.remove("prizing");
    if (back?.isConnected && !back.disabled) back.focus({ preventScroll: true }); onClose?.();
  }

  /** 等後端回應時先搖一搖：what＝寶箱或道具包的圖 */
  async function shake(what, result, label) {
    begin(label);
    const pic = art(what, "stage-pic"); root.replaceChildren(h("div.stage.shaking", {}, pic, h("p.stage-tip", {}, label))); root.tabIndex = -1; root.focus({ preventScroll: true });
    let bad; result.catch((e) => { bad = e; }); const pre = pause(900);
    const res = await result.catch(() => null); await pre;
    if (bad) { close(); throw bad; }
    return res;
  }
  async function chest(result) {
    const res = await shake("chest-closed", result, "正在打開寶箱…"); if (!open) return res;
    play("chest"); root.replaceChildren(h("div.stage.opened", {}, art("chest-open", "stage-pic"), h("span.flash", {}))); await pause(520);
    return res;
  }
  async function pack(name, result) {
    const res = await shake(`pack-${name}`, result, "正在打開道具包…"); if (!open) return res;
    play("chest"); root.replaceChildren(h("div.stage.opened.gone", {}, art(`pack-${name}`, "stage-pic"), h("span.flash", {}))); await pause(360);
    return res;
  }

  const note = (p) => [p.fresh && !p.overflow && h("span.fresh", {}, "圖鑑新發現！"), p.overflow && h("p.over", {}, `已經有 9 個了，換成 ${OVERFLOW_COINS} 枚${COIN.zh}`)];
  function itemCard(p, small) {
    return h(`section.prize-card.${p.rarity}${small ? ".mini" : ""}`, {}, itemArt(p.id, "big"), h("div.prize-text", {}, h("p", {}, rarityTag(p.rarity), note(p)[0]), h("h2", {}, itemName(p.id)), h("p.prize-eff", {}, ITEMS[p.id].effect), note(p)[1]));
  }
  // 按鈕一開始就排好位置（先隱形），出現時畫面才不會跳一下
  function buttons(list, extra) {
    let at = Infinity;
    const row = h("div.row.mid.prize-btns.soon", {}, extra, list.map(([label, fn, main, f]) => h(`button.btn.big${main ? ".primary" : ""}`, { type: "button", "data-f": f, onclick: () => { if (performance.now() - at < 350) return; close(); fn?.(); } }, label)));
    row.reveal = () => { at = performance.now(); row.classList.remove("soon"); row.querySelector(".primary")?.focus({ preventScroll: true }); }; // 剛出現時不接受連按，免得還沒看到獎品就關掉
    return row;
  }
  const party = (r) => { const n = calm() ? 0 : { common: 0, uncommon: 16, rare: 54 }[r]; return n ? h("div.prize-bits", { "aria-hidden": "true" }, bits(n, r === "rare" ? "fall" : "burst")) : null; };

  /** 顯示獎品。actions＝[[按鈕文字, 按下去做什麼, 主要嗎]…]；extra＝另外加的按鈕（例如戴上帽子） */
  async function show(prizes, { actions, extra, label = "你的獎品" }) {
    begin(label); const row = buttons(actions, extra);
    if (prizes.length === 1 && prizes[0].kind === "envelope") await envelope(prizes[0].coins, row);
    else {
      const best = prizes.reduce((b, p) => (RANK[p.rarity] > RANK[b] ? p.rarity : b), "common"), many = prizes.length > 1;
      const title = h("h2.prize-title", {}, many ? "打開了！" : "得到道具！"), cards = prizes.map((p) => itemCard(p, many));
      const cheer = (r) => { // 稀有的慶祝比較大
        if (r === "common") return; title.className = `prize-title ${r}`; title.textContent = r === "rare" ? "稀有道具！" : "少見的道具！";
        if (r === "rare") root.prepend(h("span.rays", { "aria-hidden": "true" })); const bitsEl = party(r); if (bitsEl) root.append(bitsEl);
      };
      root.replaceChildren(title, h(`div.prize-cards${many ? ".three" : ""}`, {}, cards), row);
      if (many) { for (const c of cards) c.classList.add("wait"); for (const [i, c] of cards.entries()) { c.classList.remove("wait"); play(SOUND[prizes[i].rarity]); if (prizes[i].rarity === best) cheer(best); await pause(prizes[i].rarity === "rare" ? 800 : 480); if (!open) return; } }
      else { play(SOUND[best]); cheer(best); await pause(best === "rare" ? 900 : 420); }
    }
    if (!open) return;
    showing = true; row.reveal();
  }
  async function envelope(coins, row) {
    const n = h("b.num", {}, "0"), env = h("div.env", {}, art("envelope", "stage-pic"));
    root.replaceChildren(h("h2.prize-title.env-t", {}, "是紅包！"), h("div.stage.env-stage", {}, env)); play("prize"); await pause(750); if (!open) return;
    const fly = calm() ? null : Array.from({ length: 9 }, (_, i) => h("i.coin-fly", { style: { "--x": `${(i - 4) * 46}px`, "--y": `${-130 - (i % 3) * 46}px`, "--d": `${i * 0.05}s` } }, art("coin")));
    env.classList.add("open"); play("coins");
    root.replaceChildren(h("h2.prize-title.env-t", {}, "紅包打開了！"), h("section.prize-card.env-card", {}, h("div.env-pics", {}, art("envelope", "big"), art("coin", "big"), fly), h("div.prize-text", {}, h("h2", {}, h("b", {}, COIN.zh), h("span.en", { lang: "en" }, COIN.en)), h("p.env-n", {}, "+", n), h("p.prize-eff", {}, "可以在商店換道具包"))), row);
    const t0 = performance.now(), T = calm() ? 1 : 900; let end = false; skips.push(() => { end = true; });
    await new Promise((ok) => { const f = (now) => { const k = end ? 1 : Math.min(1, (now - t0) / T); n.textContent = Math.round(coins * k); if (k < 1 && open) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    n.textContent = coins;
  }
  return { chest, pack, show, close, get open() { return open; } };
}
