// 二水怪獸小遊戲的畫面：怪獸名字、玩法提示、倒數條、進度、略過、結果和獎品。
// 3D 的部分在 map/mini.js；能不能玩、發什麼獎都由後端決定（miniStart／miniEnd）。輸、贏、略過都不影響土地。
import { call } from "../common/api.js";
import { MINI_NAMES } from "@shared/mini.js";
import { ITEMS, COIN } from "@shared/items.js";
import { h } from "./ui.js";
import { play } from "./sound.js";
import { art, rarityTag } from "./items/art.js";

const HOW = {
  tap: ["一直點牠，把牠點到變小！", "Click it again and again!", "點到變小"],
  time: ["光球轉到黃色的地方時，按空白鍵（或點一下）！", "Press Space on the yellow part!", "對準黃色"],
  pop: ["牠跳到哪一格，就點牠！", "Click it when it pops up!", "點到牠"],
};
const WAIT_MS = 2500;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * env＝{ root（蓋在整個畫面上的那一層）, map()（地圖引擎）, fatal(err), setBag(bag), enter(), leave() }
 * run(attemptId, alive) → Promise<"played"|"skipped"|"none">；alive()＝這一題的畫面還在嗎。結束後由 game.js 接著播「佔領成功」
 */
export function createMiniGame(env) {
  let cur = null; // 正在玩的這一場
  const report = (attemptId, outcome) => call("miniEnd", { attemptId, outcome });

  async function run(attemptId, alive = () => true) {
    if (cur) return "none";
    let mini = null, late = false;
    // 後端太久沒回應（剛睡醒要好幾秒）就不等了，直接慶祝；晚到的那一場自動略過
    const asked = call("miniStart", { attemptId }).then((r) => { if (late && r.mini) report(attemptId, "skip").catch(() => {}); return r; });
    try { ({ mini } = await Promise.race([asked, new Promise((ok) => setTimeout(() => { late = true; ok({ mini: null }); }, WAIT_MS))])); } catch (e) { if (env.fatal(e)) return "none"; console.warn("[mini]", e.code ?? e.message); return "none"; }
    if (!mini) return "none";
    if (!alive() || cur) { report(attemptId, "skip").catch(() => {}); return "none"; } // 學生已經按了下一步
    return new Promise((done) => play1(mini, done));
  }

  function play1(mini, done) {
    const map = env.map(), name = MINI_NAMES[mini.monster] ?? { zh: "怪獸", en: "Monster" }, $ = {};
    let phase = "load", mode = null, ended = false, closeTimer = 0, lastGot = 0;
    const el = h("div.mgame", { role: "dialog", "aria-label": `小遊戲：${name.zh}` },
      h("section.mini-top.panel", {},
        h("p.mini-name", {}, mini.boss && h("span.mini-boss", {}, "魔王"), h("b", {}, `${name.zh}出現了！`), h("span.en", { lang: "en" }, name.en)),
        $.how = h("p.mini-how", {}, "怪獸正在跑過來…"),
        h("div.mini-row", {}, $.stage = h("span.mini-stage.num", { hidden: true }), $.goal = h("span.mini-goal", {}), $.pips = h("span.mini-pips", { role: "img" }), $.meter = h("span.mini-meter", { hidden: true }, $.fill = h("i", {}))),
        h("div.mini-time", { role: "timer" }, $.bar = h("i", {}), $.sec = h("span.num", {}, ""))),
      $.big = h("p.mini-big", { "aria-hidden": "true" }),
      h("div.mini-foot", {},
        $.note = h("span.mini-note", {}, mini.rewardLeft > 0 ? `挑戰成功有獎勵！今天還有 ${mini.rewardLeft} 場有獎勵` : "今天的獎勵拿完了，這一場純練習"),
        $.skip = h("button.btn.big.mini-skip", { type: "button", onclick: () => skip() }, "略過 Skip")),
      $.words = h("div.mini-words", { "aria-hidden": "true" }),
      $.end = h("section.mini-end.panel", { hidden: true, role: "status" }));
    const finish = (how) => { if (ended) return; ended = true; clearTimeout(closeTimer); removeEventListener("keydown", keys, true); el.remove(); document.body.classList.remove("mini-on"); cur = null; env.leave(); done(how); };
    cur = { stop() { map.skipMini?.(); report(mini.attemptId, "skip").catch(() => {}); finish("skipped"); } };
    function skip() { if (ended || phase === "end") return; map.skipMini(); report(mini.attemptId, "skip").then((r) => r.bag && env.setBag(r.bag), () => {}); finish("skipped"); }
    function keys(e) {
      if (e.ctrlKey || e.altKey || e.metaKey || e.key === "Tab") return;
      e.stopImmediatePropagation(); // 小遊戲進行中，題目面板和地圖都不收鍵盤
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (e.repeat) return; if (phase === "end") finish("played"); else if (phase === "play" && mode === "time") map.pressMini(); }
      else if (e.key === "Escape") { e.preventDefault(); if (phase === "end") finish("played"); }
    }
    function paint(s) {
      if (ended) return;
      if (s.phase !== phase || s.mode !== mode) {
        const first = phase === "load"; phase = s.phase; mode = s.mode; lastGot = 0;
        const [zh, en, goal] = HOW[s.mode]; $.how.replaceChildren(h("b", {}, zh), h("span.en", { lang: "en" }, en)); $.goal.textContent = goal;
        $.stage.hidden = s.stages < 2; $.stage.textContent = `第 ${s.stage + 1}／${s.stages} 關`;
        const bar = s.need > 6; $.meter.hidden = !bar; $.pips.hidden = bar; if (!bar) $.pips.replaceChildren(...Array.from({ length: s.need }, () => h("i", {})));
        if (s.phase === "ready") big("Ready…"); else if (s.phase === "play") { big(first || s.stage === 0 ? "Go!" : "Next!", 700); if (s.stage === 0) play("tick"); }
      }
      if (s.got > lastGot) play("star"); lastGot = s.got;
      $.fill.style.width = `${Math.round((s.got / s.need) * 100)}%`; [...$.pips.children].forEach((p, i) => p.classList.toggle("on", i < s.got)); $.pips.setAttribute("aria-label", `${s.got}／${s.need}`);
      const left = s.phase === "ready" ? s.limit : s.left; $.bar.style.width = `${(left / s.limit) * 100}%`; $.sec.textContent = `${Math.ceil(left)} 秒`; el.classList.toggle("mini-hurry", s.phase === "play" && left <= 5);
    }
    function big(text, ms = 0) { $.big.textContent = text; $.big.classList.remove("show"); void $.big.offsetWidth; $.big.classList.add("show"); if (ms) setTimeout(() => { if ($.big.textContent === text) $.big.classList.remove("show"); }, ms); }
    function word({ x, y, word: w, ok }) {
      if (ended || calm()) return; const r = el.getBoundingClientRect(), b = h(`b.mini-word${ok ? "" : ".bad"}`, { style: { left: `${x - r.left}px`, top: `${y - r.top}px` } }, w);
      $.words.append(b); setTimeout(() => b.remove(), 700); if (!ok) play("wrong");
    }
    async function over({ won }) {
      if (ended) return; phase = "end"; $.skip.hidden = true; $.big.classList.remove("show"); play(won ? "levelup" : "wrong");
      let r = null; try { r = await report(mini.attemptId, won ? "won" : "lost"); } catch (e) { if (env.fatal(e)) return finish("played"); }
      if (ended) return; if (r?.bag) env.setBag(r.bag);
      if (r) $.note.textContent = r.rewardLeft > 0 ? `今天還有 ${r.rewardLeft} 場有獎勵` : "今天有獎勵的 3 場都玩完了，明天再來！";
      const p = r?.prize, okBtn = h("button.btn.primary.big", { type: "button", onclick: () => finish("played") }, "繼續");
      const prize = p && h("div.mini-prize", {}, p.kind === "envelope" ? [art("envelope"), h("p", {}, h("b.num", {}, `${COIN.zh} +${p.coins}`), h("span.muted", {}, "紅包"))]
        : [art(p.id), h("p", {}, h("b", {}, ITEMS[p.id].zh), rarityTag(p.rarity), h("span.muted", {}, p.overflow ? `已經有 9 個了，換成${COIN.zh}` : ITEMS[p.id].effect))]);
      $.end.replaceChildren(h("h2", {}, won ? "挑戰成功！" : "差一點！"),
        h("p.mini-say", {}, !won ? "沒關係，這塊地還是你的。" : p ? "送你一個獎勵：" : r?.counted === false && r?.outcome === "won" ? "今天的獎勵已經拿完了，明天再來！" : "你打倒牠了！"), ...[prize, okBtn].filter(Boolean));
      $.end.hidden = false; el.classList.add("mini-over", won ? "mini-won" : "mini-lost"); if (p) play("prize"); okBtn.focus({ preventScroll: true });
      closeTimer = setTimeout(() => finish("played"), p ? 6000 : 3200); // 沒有按也會自己繼續
    }

    document.body.classList.add("mini-on"); env.enter(); env.root.append(el); addEventListener("keydown", keys, true);
    map.startMini({ monster: mini.monster, boss: mini.boss, q: mini.q, r: mini.r, limitMs: mini.limitMs, onState: paint, onHit: word, onEnd: over })
      .then((ok) => { if (!ok && !ended) { report(mini.attemptId, "skip").catch(() => {}); finish("none"); } }, () => { if (!ended) { report(mini.attemptId, "skip").catch(() => {}); finish("none"); } });
  }
  return { run, get active() { return !!cur; }, stop() { cur?.stop(); } };
}
