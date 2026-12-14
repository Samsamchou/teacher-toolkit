// 二水怪獸小遊戲 v2 的畫面：最上方一行說明、怪獸頭上的愛心和倒數、下方的 Attack! 按鈕、略過、結果和獎品。
// 3D 的部分在 map/mini.js；能不能玩、發什麼獎都由後端決定（miniStart／miniEnd）。一定打得完；略過沒有獎。都不影響土地。
import { call } from "../common/api.js";
import { MINI_NAMES } from "@shared/mini.js";
import { ITEMS, COIN } from "@shared/items.js";
import { h } from "./ui.js";
import { TOUCH } from "../common/device.js";
const KEY = TOUCH ? "點這裡" : "空白鍵";
import { play } from "./sound.js";
import { art, rarityTag } from "./items/art.js";

const HOW = TOUCH ? {
  button: ["點 Attack! 發射！光圈最亮時點＝會心一擊", "Tap Attack!"],
  block: ["牠會丟齒輪！飛進你面前的光圈時，點 Attack! 打回去", "Hit it back!"],
  aim: ["牠會動！用手指點牠，跳最高時點中＝會心一擊", "Tap the monster!"],
} : {
  button: ["按 Attack!（空白鍵）發射！光圈最亮時按＝會心一擊", "Press Attack!"],
  block: ["牠會丟齒輪！飛進你面前的光圈時，按 Attack!（空白鍵）打回去", "Hit it back!"],
  aim: ["牠會動！用滑鼠點牠，跳最高時打中＝會心一擊", "Click the monster!"],
};
const WAIT_MS = 6000;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * env＝{ root（蓋在整個畫面上的那一層）, map()（地圖引擎）, fatal(err), setBag(bag), enter(), leave(), view（鏡頭 "a"｜"b"） }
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
    let phase = "load", mode = null, ended = false, closeTimer = 0, raf = 0, held = false;
    const press = (e) => { e?.preventDefault(); if (phase !== "play" || held) return; held = true; map.miniInput("down"); }, release = () => { held = false; };
    const el = h("div.mgame", { role: "dialog", "aria-label": `小遊戲：${name.zh}` },
      h("p.mini-strip", {}, mini.boss && h("span.mini-boss", {}, "魔王"), h("b", {}, name.zh), h("span.en", { lang: "en" }, name.en), $.how = h("span.mini-how", {}, "怪獸出現了！"),
        $.note = h("span.mini-note", {}, mini.rewardLeft > 0 ? `打倒有獎勵（今天還有 ${mini.rewardLeft} 場）` : "今天的獎勵拿完了，純練習")),
      $.life = h("div.mini-life", { hidden: true }, $.hearts = h("span.mini-hearts", { role: "img" }), h("span.mini-time", {}, $.bar = h("i", {}))),
      $.big = h("p.mini-big", { "aria-hidden": "true" }),
      $.pad = h("div.mini-pad", { hidden: true },
        $.atk = h("button.mini-atk", { type: "button", onpointerdown: press, onpointerup: release, onpointerleave: release, onpointercancel: release }, $.ring = h("i.ring", { "aria-hidden": "true" }), h("b", { lang: "en" }, "Attack!"), $.sub = h("span", {}, KEY))),
      $.point = h("p.mini-point", { hidden: true, "aria-hidden": "true" }, h("i", {}), h("b", {}, "點牠！")),
      $.skip = h("button.btn.mini-skip", { type: "button", onclick: () => skip() }, "略過 Skip"),
      $.words = h("div.mini-words", { "aria-hidden": "true" }),
      $.end = h("section.mini-end.panel", { hidden: true, role: "status" }));
    const finish = (how) => { if (ended) return; ended = true; clearTimeout(closeTimer); cancelAnimationFrame(raf); removeEventListener("keydown", keys, true); removeEventListener("keyup", keyUp, true); el.remove(); document.body.classList.remove("mini-on"); cur = null; env.leave(); done(how); };
    cur = { stop() { map.skipMini?.(); report(mini.attemptId, "skip").catch(() => {}); finish("skipped"); } };
    function skip() { if (ended || phase === "end") return; map.skipMini(); report(mini.attemptId, "skip").then((r) => r.bag && env.setBag(r.bag), () => {}); finish("skipped"); }
    function keys(e) {
      if (e.ctrlKey || e.altKey || e.metaKey || e.key === "Tab") return;
      e.stopImmediatePropagation(); // 小遊戲進行中，題目面板和地圖都不收鍵盤
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (e.repeat) return; if (phase === "end") finish("played"); else press(); }
      else if (e.key === "Escape") { e.preventDefault(); if (phase === "end") finish("played"); }
    }
    function keyUp(e) { if (e.key === " " || e.key === "Enter") { e.stopImmediatePropagation(); release(); } }
    function paint(s) {
      if (ended || phase === "end") return;
      if (s.phase !== phase || s.mode !== mode) {
        const was = phase; phase = s.phase; if (s.mode !== mode) { held = false; mode = s.mode; const [zh, en] = HOW[mode]; $.how.replaceChildren(h("b", {}, zh), h("span.en", { lang: "en" }, en)); el.dataset.mode = mode; $.sub.textContent = mode === "aim" ? (TOUCH ? "用手指點牠" : "用滑鼠點牠") : mode === "block" ? `${KEY} 打回去` : KEY; if (was === "play") big("換一招！", 800); }
        if (phase === "ready") big("Ready…"); else if (phase === "play" && was !== "play") { big("Go!", 650); play("tick"); } else if (phase === "auto") big("時間到，全部發射！", 900);
        el.dataset.phase = phase; $.pad.hidden = phase !== "play" && phase !== "ready"; $.point.hidden = !(phase === "ready" && mode === "aim"); $.skip.hidden = phase === "fin" || phase === "back"; $.life.hidden = phase === "fin" || phase === "back";
      }
      if ($.hearts.childElementCount !== s.max) $.hearts.replaceChildren(...Array.from({ length: s.max }, () => h("i", {})));
      [...$.hearts.children].forEach((x, i) => x.classList.toggle("off", i >= s.hp)); $.hearts.setAttribute("aria-label", `愛心 ${s.hp}／${s.max}`);
      $.bar.style.width = `${(s.left / s.limit) * 100}%`; el.classList.toggle("mini-hurry", phase === "play" && s.left <= 5);
    }
    // 每一格：愛心跟著怪獸的頭、按鈕光圈、蓄力條
    function tick() {
      raf = requestAnimationFrame(tick); const i = map.miniInfo?.(); if (!i || ended) return;
      const r = el.getBoundingClientRect(); $.life.style.transform = `translate(${Math.round(i.head[0] - r.left)}px, ${Math.round(Math.max(110, i.head[1] - r.top))}px) translate(-50%, -100%)`;
      if (i.mode === "button") { $.ring.style.transform = `scale(${0.82 + i.pulse * 0.5})`; $.ring.style.opacity = String(0.35 + i.pulse * 0.65); $.atk.classList.toggle("hot", i.pulse > 0.78); }
      else if (i.mode === "block") $.atk.classList.toggle("hot", i.inZone);
      else $.atk.classList.remove("hot");
      if (!$.point.hidden && i.where) $.point.style.transform = `translate(${Math.round(i.where[0] - r.left)}px, ${Math.round(i.where[1] - r.top)}px) translate(-50%, -50%)`;
    }
    function big(text, ms = 0) { $.big.textContent = text; $.big.classList.remove("show"); void $.big.offsetWidth; $.big.classList.add("show"); if (ms) setTimeout(() => { if ($.big.textContent === text) $.big.classList.remove("show"); }, ms); }
    function word({ x, y, word: w, kind, ok, crit }) {
      if (ended) return; play(ok ? `atk_${kind}` : "tick"); if (crit) play("crit"); if (calm()) return;
      const r = el.getBoundingClientRect(), b = h(`b.mini-word${ok ? "" : ".bad"}${crit ? ".crit" : ""}`, { style: { left: `${x - r.left}px`, top: `${y - r.top}px` } }, crit ? h("span", {}, "Critical! 會心一擊") : null, w);
      $.words.append(b); setTimeout(() => b.remove(), crit ? 1000 : 700);
    }
    async function over({ crits, shots }) {
      if (ended) return; phase = "end"; $.skip.hidden = $.pad.hidden = $.life.hidden = $.point.hidden = true; $.big.classList.remove("show"); play("levelup");
      let r = null; try { r = await report(mini.attemptId, "won"); } catch (e) { if (env.fatal(e)) return finish("played"); }
      if (ended) return; if (r?.bag) env.setBag(r.bag);
      const p = r?.prize, okBtn = h("button.btn.primary.big", { type: "button", onclick: () => finish("played") }, "繼續");
      const prize = p && h("div.mini-prize", {}, p.kind === "envelope" ? [art("envelope"), h("p", {}, h("b.num", {}, `${COIN.zh} +${p.coins}`), h("span.muted", {}, "紅包"))]
        : [art(p.id), h("p", {}, h("b", {}, ITEMS[p.id].zh), rarityTag(p.rarity), h("span.muted", {}, p.overflow ? `已經有 9 個了，換成${COIN.zh}` : ITEMS[p.id].effect))]);
      $.end.replaceChildren(...[h("h2", {}, "打倒牠了！"), h("p.mini-say.num", {}, `${shots} 擊打完${crits ? `，會心一擊 ${crits} 次` : ""}`),
        h("p.mini-say", {}, p ? "送你一個獎勵：" : r?.counted === false ? "今天的獎勵已經拿完了，明天再來！" : ""), prize, okBtn].filter(Boolean));
      $.end.hidden = false; el.classList.add("mini-over"); if (p) play("prize"); okBtn.focus({ preventScroll: true });
      closeTimer = setTimeout(() => finish("played"), p ? 6000 : 3200); // 沒有按也會自己繼續
    }

    document.body.classList.add("mini-on"); env.enter(); env.root.append(el); addEventListener("keydown", keys, true); addEventListener("keyup", keyUp, true); raf = requestAnimationFrame(tick);
    map.startMini({ monster: mini.monster, boss: mini.boss, q: mini.q, r: mini.r, limitMs: mini.limitMs, view: env.view, onState: paint, onHit: word, onEnd: over })
      .then((ok) => { if (!ok && !ended) { report(mini.attemptId, "skip").catch(() => {}); finish("none"); } }, () => { if (!ended) { report(mini.attemptId, "skip").catch(() => {}); finish("none"); } });
  }
  return { run, get active() { return !!cur; }, stop() { cur?.stop(); } };
}
