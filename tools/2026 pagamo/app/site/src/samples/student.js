// 學生作答畫面樣張：samples.html?q=choice｜listen｜blank｜order｜match｜fill｜spell｜speak
import { h } from "../student/ui.js";
import { hpBar } from "../student/question.js";
import { answerView, hintOf, player } from "../student/answer/answer.js";
import { toPublic, TYPES, grade } from "@shared/qtypes.js";
import { Q, fakeRec } from "./data.js";

const p0 = new URLSearchParams(location.search), q = Q[p0.get("q") ?? "choice"];
let seed = 7; const { pub, order } = toPublic(q, () => (seed = (seed * 16807) % 2147483647) / 2147483647), hit = TYPES[q.type].hit, speak = q.type === "speak";
if (p0.get("given")) pub.given = pub.cards.indexOf(q.word[0]); // 錯過 2 次：先給第一個字母
const body = h("div.q-body"), send = h("button.btn.primary.big.submit", { type: "button", disabled: true }, "送出答案");
let v = null;
v = answerView(pub, { rec: fakeRec, onEnter: () => send.click(), onChange: () => { if (v) send.disabled = !v.ready(); } });
body.append(...[h("p.prompt", { lang: "en" }, pub.prompt), ...v.top, v.el]);
const foot = h("footer.q-foot", {}, h("span.num.left", {}, "剩下 9:42"), h("span.tip.muted", {}, hintOf(pub)), speak && h("button.btn", { type: "button" }, "麥克風不能用"), send);
const el = h("section.panel.question", { "data-fit": "0" }, h("header.q-head", {}, h("span.mode.claim", {}, "佔領空地"), hit > 25 && h("span.lv", {}, `難題：扣 ${hit} 點`), hpBar(75, 75, "claim"), h("button.btn.small", { type: "button" }, "先回地圖")), body, foot);
document.getElementById("app").append(el);
document.body.style.background = "#a9d06a url(/samples-media/map.jpg) 0 0 / cover";
const fit = () => { for (let i = 0; i <= 4; i++) { el.dataset.fit = String(i); if (body.scrollHeight <= body.clientHeight + 1) break; } };
fit(); document.fonts.ready.then(fit); addEventListener("resize", fit);
addEventListener("keydown", (e) => { if (v.key(e)) e.preventDefault(); else if (e.key === "Enter" && !send.disabled) { e.preventDefault(); send.click(); } });
send.addEventListener("click", () => { const r = speak ? { ok: true, parts: [] } : grade(q, order, v.value()); window.__r = r; show(r); });

function show(r) { // 答完的畫面
  v.lock(true); v.mark?.(r.parts);
  const result = h(`div.result.${r.ok ? "good" : "bad"}`, {}, h("p.r-title", {}, h("b", {}, r.ok ? "答對了！" : "差一點！"), h("span", {}, r.ok ? `扣掉 ${hit} 點體力，再答對 ${Math.ceil((75 - hit) / 25)} 題就能佔領。` : "沒關係，看看解說，下一題再加油。")));
  const mine = speak ? [
    h("div.score", {}, h("span", {}, h("span.big.num", {}, "92"), h("span.of", {}, " 分")), h("span.meter", {}, h("i", { style: { width: "92%" } }))),
    h("div", {}, h("p.muted", {}, "AI 聽到你唸的："), h("p.heard", { lang: "en" }, ["How", "many", "koala", "are", "there?"].map((w) => h(`span.${w === "koala" ? "no" : "ok"}`, {}, w)))),
    h("div.row", {}, player("/samples-media/koala.mp3", { big: false, label: "聽標準唸法" }).el),
  ] : [pub.mode === "letters" ? h("div.q-kept.with-pic", {}, v.top[1], v.el) : v.top[0], pub.mode !== "letters" && v.el];
  const full = h("div.full", {}, h("span.tag", {}, q.type === "spell" ? "正確的拼法" : "正確的句子"), h("p.full-en", { lang: "en" }, q.fullEn), h("p.full-zh", {}, q.fullZh));
  body.replaceChildren(...[result, ...mine, full, h("p.tipbox", {}, h("b", {}, speak ? "再進步一點" : "為什麼"), h("span", {}, speak ? "koalas 後面的 s 要唸出來，像 /z/。" : q.explainZh))].filter(Boolean));
  foot.replaceChildren(h("span.tip.muted", {}, r.ok ? "Enter：繼續　Esc：回地圖" : "先看看哪裡不一樣，看懂了再按「我懂了」。"), ...(r.ok ? [h("button.btn.big", {}, "回到地圖")] : []), h("button.btn.primary.big", {}, r.ok ? "再答一題" : "我懂了"));
  el.classList.add("done"); fit();
}
window.__v = v;
