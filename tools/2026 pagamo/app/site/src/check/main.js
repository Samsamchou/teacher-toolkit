// 電腦教室檢查頁：不用登入、不上傳任何資料
import { h } from "../teacher/dom.js";
import { checkBrowser, checkGpu, checkScreen, checkNetwork } from "./system.js";
import { runMapTest, judgeMap } from "./mapTest.js";
import { playTone, openMic, MIC_ERRORS } from "./audio.js";

const root = document.getElementById("app");
const ITEMS = [["browser", "瀏覽器"], ["gpu", "顯示卡"], ["screen", "螢幕大小"], ["net", "網路"], ["load", "地圖載入"], ["fps", "地圖流暢度"], ["speaker", "喇叭／耳機"], ["mic", "麥克風"]];
const NAME = Object.fromEntries(ITEMS);
const res = {}; // id → {state, value, advice, facts}
let now = "", pcNo = "";
const SIGN = { ok: "✔", warn: "！", bad: "✘" }, WORD = { ok: "通過", warn: "注意", bad: "沒通過" };
const mark = (r) => h(`span.mark${r ? `.${r.state}` : ""}`, { role: "img", "aria-label": r ? WORD[r.state] : "還沒檢查" }, r ? SIGN[r.state] : "…");

// 左邊清單＋右邊現在的步驟
const list = h("ul.panel.list", { "aria-label": "檢查項目" }), stage = h("section.panel.stage", { "aria-live": "polite" });
const working = h("div.wrap", {}, h("div.bar", {}, h("h1", {}, "電腦檢查"), h("p", {}, "結果只留在這台電腦，不會上傳。")), h("div.cols", {}, list, stage));
function drawList() {
  list.replaceChildren(...ITEMS.map(([id, name]) => h(`li${now === id ? ".now" : ""}`, { "data-id": id, "data-state": res[id]?.state ?? "" },
    mark(res[id]), h("div", {}, h("b", {}, name), res[id] && h("small", {}, res[id].value)))));
}
const set = (id, r) => { res[id] = r; drawList(); };
const go = (id) => { now = id; drawList(); };
// 顯示一步，等使用者按其中一個按鈕
const show = (...kids) => stage.replaceChildren(...kids.filter(Boolean));
const btn = (cls, text, onclick) => h(`button.btn.big${cls}`, { type: "button", onclick }, text);

// ---------- 各步驟 ----------
async function stepSystem() {
  show(h("h2", {}, "正在檢查電腦和網路"), h("p", {}, "大約 10 秒，請等一下。"));
  for (const [id, fn] of [["browser", checkBrowser], ["gpu", checkGpu], ["screen", checkScreen], ["net", checkNetwork]]) {
    go(id); await new Promise((r) => setTimeout(r, 120));
    set(id, await fn());
  }
}
async function stepMap() {
  go("load");
  if (res.gpu?.noGl) {
    set("load", { state: "bad", value: "沒有測（不能畫 3D）", advice: "先處理顯示卡那一項，再按「重測」。" });
    set("fps", { ...res.load });
    return;
  }
  const label = h("span", {}, "正在載入地圖…"), num = h("span.num"), fill = h("i");
  const canvas = h("canvas"), box = h("div.mapbox", { "data-phase": "load" }, canvas, h("div.strip", {}, h("p", {}, label, num), h("div.prog", {}, fill)));
  document.body.append(box);
  let shown = 0, quality = "";
  try {
    const m = await runMapTest(canvas, (phase, p, stats) => {
      fill.style.transform = `scaleX(${p || 0})`;
      const t = performance.now();
      if (box.dataset.phase !== phase) { box.dataset.phase = phase; label.textContent = "測試流暢度 10 秒，請不要切換視窗"; now = "fps"; }
      if (phase === "run" && stats?.quality && stats.quality !== quality) {
        if (quality) label.textContent = "已自動調整畫質，重新測 10 秒，請不要切換視窗";
        quality = stats.quality;
      }
      if (t - shown > 400) { shown = t; num.textContent = phase === "load" ? `${Math.round((p || 0) * 100)}%` : stats?.fps ? `每秒 ${Math.round(stats.fps)} 格` : ""; }
    });
    const r = judgeMap(m);
    set("load", r.load); set("fps", r.run);
  } catch (e) {
    console.error(e);
    const slow = e.code === "timeout";
    set("load", { state: "bad", value: slow ? "等超過 90 秒還沒好" : "地圖打不開", advice: "請重新整理這一頁再試一次。還是不行，先看網路和顯示卡兩項。", facts: { error: String(e.message || e).slice(0, 160) } });
    set("fps", { state: "bad", value: "沒有測到", advice: "地圖載入成功後才能測，請先處理上一項。" });
  } finally { box.remove(); }
}
async function stepSpeaker() {
  go("speaker");
  await new Promise((done) => {
    let tries = 0;
    const yes = btn(".yes", "✔ 聽到了", () => { set("speaker", { state: "ok", value: "聽得到測試音" }); done(); });
    const no = btn(".no", "✘ 沒聽到", () => {
      if (tries < 2) { tip.hidden = false; play.textContent = "再播一次"; play.focus(); tries = 2; return; }
      set("speaker", { state: "bad", value: "聽不到測試音", advice: "請檢查：耳機插頭插對孔（綠色，或有耳機圖案）、Windows 右下角喇叭沒有靜音、輸出裝置選對。處理好再按「重測」。" }); done();
    });
    yes.disabled = no.disabled = true;
    const tip = h("p.note.warn", { hidden: true }, "先把耳機插緊，確認右下角的喇叭沒有靜音，再按一次「再播一次」。還是沒有聲音，就再按一次「沒聽到」。");
    const play = btn(".primary", "播放測試音", async () => {
      play.disabled = true; play.textContent = "播放中…"; tries++;
      try { await playTone(); } catch (e) { console.error(e); }
      play.disabled = yes.disabled = no.disabled = false; play.textContent = "再播一次";
    });
    show(h("h2", {}, "喇叭測試"), h("p", {}, "戴上耳機，按下按鈕，會聽到三個音：Do、Mi、Sol。"), h("div.acts", {}, play), tip, h("div.acts", {}, yes, no));
  });
}
async function stepMic() {
  go("mic");
  await new Promise((done) => {
    let mic = null, raf = 0, url = "", audioEl = null;
    const finish = (r) => {
      cancelAnimationFrame(raf); audioEl?.pause(); mic?.stop(); if (url) URL.revokeObjectURL(url);
      set("mic", r); done();
    };
    const skip = btn("", "這台沒有麥克風，跳過", () => finish({ state: "bad", value: "沒有麥克風", advice: "口說題需要麥克風。插上耳機麥克風以後，再按「重測」。" }));
    const ask = () => show(h("h2", {}, "麥克風測試"), h("p", {}, "按下按鈕後，瀏覽器會問能不能用麥克風，請選「允許」。"),
      h("div.acts", {}, btn(".primary", "打開麥克風", () => open()), skip));
    async function open(id) {
      show(h("h2", {}, "等你按「允許」"), h("p", {}, "請看網址列下面的小視窗，選「允許」。"));
      try { mic?.stop(); mic = null; mic = await openMic(id); }
      catch (e) {
        console.warn("mic", e.name, e.message);
        const [title, advice] = MIC_ERRORS[e.name] ?? ["麥克風打不開", "請重新插拔麥克風，再按「再試一次」。"];
        show(h("h2", {}, `✘ ${title}`), h("p.note.bad", { role: "alert" }, advice), h("div.acts", {}, btn(".primary", "再試一次", () => open()),
          btn("", "先跳過", () => finish({ state: "bad", value: title, advice: advice.replace("再試一次", "重測"), facts: { micError: e.name } }))));
        return;
      }
      ready();
    }
    const fill = h("i"), meter = h("div.meter", { role: "img", "aria-label": "音量" }, fill);
    function loop() {
      cancelAnimationFrame(raf);
      let v = 0; const tick = () => { v = Math.max(mic.level(), v - 0.02); fill.style.clipPath = `inset(0 ${Math.round((1 - v) * 100)}% 0 0)`; raf = requestAnimationFrame(tick); };
      tick();
    }
    function ready() {
      loop();
      const pick = mic.devices.length > 1 && h("label", {}, "使用的麥克風：", h("select", { onchange: (e) => open(e.target.value) },
        mic.devices.map((d, i) => h("option", { value: d.deviceId, selected: d.deviceId === mic.deviceId }, d.label || `麥克風 ${i + 1}`))));
      const msg = h("p", {}, "對著麥克風說話，綠色的條會動。準備好就按「錄音 3 秒」。");
      const count = h("span.big-count.num", { hidden: true });
      const yes = btn(".yes", "✔ 聽得清楚", () => finish({ state: "ok", value: `聽得清楚（${mic.label}）`, facts: { mic: mic.label } }));
      const no = btn(".no", "✘ 聽不清楚", () => finish({ state: "bad", value: "錄音聽不清楚", facts: { mic: mic.label }, advice: "請把麥克風拉到嘴巴旁邊 5 公分；到 Windows「音效設定 → 輸入」選對麥克風、把音量調到 80 以上，再按「重測」。" }));
      yes.disabled = no.disabled = true;
      const quiet = h("p.note.warn", { hidden: true }, "剛才幾乎沒有聲音進來。請檢查麥克風有沒有靜音開關、插頭插對孔，或換一支麥克風，再錄一次。");
      const again = btn("", "再聽一次", () => play()); again.hidden = true;
      async function play() {
        again.disabled = true; msg.textContent = "正在播放你的錄音，仔細聽。";
        audioEl = new Audio(url);
        await new Promise((r) => { audioEl.onended = audioEl.onerror = r; audioEl.play().catch(r); setTimeout(r, 6000); });
        msg.textContent = "聽得清楚嗎？"; again.disabled = yes.disabled = no.disabled = false;
      }
      const rec = btn(".primary", "錄音 3 秒", async () => {
        rec.disabled = yes.disabled = no.disabled = true; again.hidden = quiet.hidden = true; count.hidden = false;
        msg.textContent = "錄音中，請說：Hello! I live in Ershui.";
        const r = await mic.record(3000, (t) => { count.textContent = String(Math.max(1, Math.ceil((3000 - t) / 1000))); });
        count.hidden = true; rec.textContent = "重新錄音";
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(r.blob); quiet.hidden = r.peak > 0.2; again.hidden = false;
        stage.dataset.bytes = String(r.blob.size); stage.dataset.peak = r.peak.toFixed(2);
        await play(); rec.disabled = false;
      });
      show(h("h2", {}, "麥克風測試"), msg, meter, pick, quiet, h("div.acts", {}, rec, again, count), h("div.acts", {}, yes, no));
    }
    ask();
  });
}

// ---------- 結果卡 ----------
const STEPS = { browser: stepSystem, gpu: stepSystem, screen: stepSystem, net: stepSystem, load: stepMap, fps: stepMap, speaker: stepSpeaker, mic: stepMic };
const overall = () => { const s = ITEMS.map(([id]) => res[id]?.state); return s.includes("bad") ? "bad" : s.includes("warn") ? "warn" : "ok"; };
const verdict = () => {
  const n = (x) => ITEMS.filter(([id]) => res[id]?.state === x).length;
  return { ok: "✔ 這台電腦可以用", warn: `！可以用，有 ${n("warn")} 項要注意`, bad: `✘ 有 ${n("bad")} 項要處理` }[overall()];
};
const stamp = () => new Date().toLocaleString("zh-TW", { year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
function resultText(time) {
  const facts = Object.assign({}, ...ITEMS.map(([id]) => res[id]?.facts ?? {}));
  return [`【電腦檢查】電腦編號：${pcNo || "（沒填）"}　${verdict()}`, `時間：${time}`,
    ...ITEMS.map(([id, name]) => `${SIGN[res[id].state]} ${name}：${res[id].value}`),
    `詳細：${JSON.stringify({ ...facts, cores: navigator.hardwareConcurrency, memGB: navigator.deviceMemory, ua: navigator.userAgent })}`].join("\n");
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 改用舊方法 */ }
  const t = h("textarea", { style: "position:fixed;opacity:0" }); t.value = text; document.body.append(t); t.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch { /* 不支援 */ } t.remove(); return ok;
}
function showResult() {
  now = "";
  const time = stamp(), input = h("input.field", { id: "pc", maxlength: "6", autocomplete: "off", placeholder: "？", oninput: (e) => { pcNo = e.target.value.trim(); } });
  input.value = pcNo;
  const said = h("span", { role: "status" });
  const todo = ITEMS.filter(([id]) => res[id].advice);
  const redo = async (id) => { root.replaceChildren(working); await STEPS[id](); showResult(); };
  root.replaceChildren(h("div.wrap", {},
    h(`section.result.${overall()}`, { "aria-label": "檢查結果" },
      h("header", {}, h("div.verdict", {}, verdict()), h("label", { for: "pc" }, "電腦編號", input)),
      h("ul", {}, ITEMS.map(([id, name]) => h("li", { "data-id": id, "data-state": res[id].state }, mark(res[id]), h("div", {}, h("b", {}, name), h("span", {}, res[id].value))))),
      h("footer", {}, h("span", {}, "二水英語領地爭奪戰"), h("span.num", {}, time))),
    h("div.after", {}, h("button.btn.primary", { type: "button", onclick: async () => {
      const ok = await copy(resultText(time)); said.textContent = ok ? "已經複製，可以貼到任何地方。" : "複製沒有成功，請直接拍照。";
    } }, "複製結果"), h("button.btn", { type: "button", onclick: begin }, "全部重測"), said,
      h("span.muted", {}, "填上電腦編號，再拍照或複製。結果不會上傳。")),
    todo.length > 0 && h("section.todo", {}, h("h2", {}, "怎麼處理"), todo.map(([id]) => h("div", {},
      h("p", {}, h("b", {}, `${NAME[id]}：`), res[id].advice), h("button.btn.small", { type: "button", "aria-label": `重測${NAME[id]}`, onclick: () => redo(id) }, "重測"))))));
  scrollTo(0, 0);
}

async function begin() {
  for (const k of Object.keys(res)) delete res[k];
  drawList(); root.replaceChildren(working); scrollTo(0, 0);
  await stepSystem(); await stepMap(); await stepSpeaker(); await stepMic();
  showResult();
}
root.replaceChildren(h("div.wrap", {}, h("section.panel.start", {},
  h("h1", {}, "這台電腦可以玩嗎？"),
  h("p", {}, "檢查顯示卡、網路、地圖、喇叭和麥克風，大約 1 分鐘。"),
  h("p", {}, "請先戴上耳機，把其他分頁關掉。"),
  h("button.btn.primary.big", { type: "button", onclick: begin }, "開始檢查"),
  h("p.muted", {}, "不用登入。檢查結果和錄音都只留在這台電腦，不會上傳。"))));
