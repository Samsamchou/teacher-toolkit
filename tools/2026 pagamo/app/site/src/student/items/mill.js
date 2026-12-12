// 抽獎機：八堡圳的水車。十個水桶裝著道具，轉一轉，停在最上面的那一桶就是獎品。
// 獎品是後端決定的；畫面只負責把「已經抽到的那一個」停到最上面（換圖的時候，那一桶正在水裡，看不到）。
import { h } from "../ui.js";
import { play } from "../sound.js";
import { art } from "./art.js";

const N = 10, SPEED = 1.05, SLOW = 1.75, MIN_RUN = 620; // 每秒轉幾圈、減速花幾秒、至少先轉多久（毫秒）→ 全部約 2.5 秒
const FIRST = ["guava", "shield", "rice", "envelope", "ticket", "pomelo", "honey", "bucket", "envelope", "inkstone"];
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const C = (r, a) => `${(100 + r * Math.sin(a * Math.PI * 2)).toFixed(1)} ${(100 - r * Math.cos(a * Math.PI * 2)).toFixed(1)}`;

const WHEEL = `<svg viewBox="0 0 200 200" aria-hidden="true">
  ${Array.from({ length: N }, (_, i) => `<path d="M${C(14, i / N - .06)} L${C(78, i / N - .011)} L${C(78, i / N + .011)} L${C(14, i / N + .06)}z" fill="${i % 2 ? "#a8692f" : "#b97a3a"}" stroke="#5f3613" stroke-width="1.5"/>`).join("")}
  <circle cx="100" cy="100" r="74" fill="none" stroke="#5f3613" stroke-width="11"/><circle cx="100" cy="100" r="74" fill="none" stroke="#c98a45" stroke-width="8"/><circle cx="100" cy="100" r="47" fill="none" stroke="#5f3613" stroke-width="7"/><circle cx="100" cy="100" r="47" fill="none" stroke="#b97a3a" stroke-width="4.5"/>
  <circle cx="100" cy="100" r="17" fill="#8a5424" stroke="#5f3613" stroke-width="3"/><circle cx="100" cy="100" r="7" fill="#e8c07a" stroke="#5f3613" stroke-width="2"/></svg>`;
const BACK = `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M66 190 94 96h12l28 94h-13L104 120h-8L79 190z" fill="#8a5424" stroke="#5f3613" stroke-width="2"/></svg>`;
const FRONT = `<svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path class="w1" d="M-40 14q10-9 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0V60H-40z" fill="#58b9dc"/><path class="w2" d="M-40 24q10-9 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0V60H-40z" fill="#2a92bd"/><path class="w1" d="M-40 37q10-7 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0V60H-40z" fill="#1c7fa8"/></svg>`;
const raw = (sel, html) => { const e = h(sel, {}); e.innerHTML = html; return e; }; // 寫死在程式裡的圖，不是外來文字

export function createMill() {
  const pails = FIRST.map((id, i) => { const pic = h("span.pail-pic", {}, art(id)), keep = h("span.pail", {}, pic, h("i", {})); return { id, pic, keep, el: h("span.pail-at", { style: { left: `${50 + 41 * Math.sin((i / N) * Math.PI * 2)}%`, top: `${50 - 41 * Math.cos((i / N) * Math.PI * 2)}%` } }, keep) }; });
  const wheel = h("div.mill-wheel", {}, raw("span.mill-wood", WHEEL), pails.map((p) => p.el));
  const el = h("div.mill", {}, raw("span.mill-back", BACK), wheel, raw("span.mill-water", FRONT), h("span.mill-mark", { "aria-hidden": "true" }));
  let a = 0, raf = 0, hurry = false, running = false;
  const place = () => { wheel.style.transform = `rotate(${a}turn)`; for (const p of pails) p.keep.style.transform = `rotate(${-a}turn)`; };
  const put = (i, id) => { const p = pails[i]; if (p.id === id) return; p.id = id; p.pic.replaceChildren(art(id)); };
  const go = (to) => { if (Math.floor(to * N + 1e-6) !== Math.floor(a * N + 1e-6)) play("spin"); a = to; place(); };
  place();

  /** 先轉起來，等 result（後端的回應）到了才慢慢停。傳回停好之後的獎品 */
  async function spin(result, idOf) {
    running = true; hurry = false; el.classList.add("on"); for (const p of pails) p.el.classList.remove("win");
    let got, bad, settled = false;
    result.then((x) => { got = x; }, (e) => { bad = e; }).finally(() => { settled = true; });
    try {
      if (calm()) { // 減少動態：不轉，直接換好
        await result; const i = ((-Math.round(a * N)) % N + N) % N; put(i, idOf(got)); pails[i].el.classList.add("win"); await new Promise((ok) => setTimeout(ok, 350)); return got;
      }
      await new Promise((ok) => {
        const t0 = performance.now(); let last = t0, stop = null;
        const frame = (now) => {
          const dt = Math.min(0.05, (now - last) / 1000), t = now - t0; last = now;
          if (!stop) {
            go(a + SPEED * Math.min(1, 0.25 + t / 350) * dt);
            if (settled && (t > MIN_RUN || hurry)) {
              const to = Math.ceil((a + (SPEED * SLOW) / 2) * N) / N, far = to - a; stop = { at: now, from: a, to, far, T: (2 * far) / SPEED, i: ((-Math.round(to * N)) % N + N) % N, put: false };
            }
          } else {
            const s = (now - stop.at) / 1000, end = s >= stop.T || hurry;
            const next = end ? stop.to : stop.from + SPEED * s - (SPEED * s * s) / (2 * stop.T);
            if (!stop.put && next >= stop.to - 0.5 && !bad) { stop.put = true; put(stop.i, idOf(got)); } // 正在水裡：換成抽到的獎品
            go(next);
            if (end) { a = ((stop.to % 1) + 1) % 1; place(); if (!bad) pails[stop.i].el.classList.add("win"); return ok(); }
          }
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
      });
      if (bad) throw bad;
      if (!hurry) await new Promise((ok) => setTimeout(ok, 260));
      return got;
    } finally { running = false; el.classList.remove("on"); cancelAnimationFrame(raf); }
  }
  return { el, spin, skip() { hurry = true; }, get running() { return running; } };
}
