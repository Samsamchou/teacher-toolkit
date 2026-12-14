// 老師後台的「題庫」和「指派任務」：把畫面（list、editor、assign）接上後端
import { untilText } from "./until.js";
import { call } from "../../common/api.js";
import { h } from "../dom.js";
import { editor, newQuestion } from "./editor.js";
import { bankList } from "./list.js";
import { assignView } from "./assign.js";
import { papersView, testAssignView, reportView, rewardText } from "./papers.js";
import { testView, resultView } from "../../student/test/test.js";
import { createRec, toBase64 } from "../../student/rec.js";

const MAX = 10 * 1024 * 1024, SIDE = 1600;
const oops = (text) => Object.assign(new Error(text), { code: "file" });

/** 圖片縮到最長邊 1600，學生載入才快；透明背景改成白色 */
export async function shrink(file) {
  let bmp; try { bmp = await createImageBitmap(file); } catch { throw oops("這張圖打不開，請換成 PNG、JPG 或 WebP。"); }
  const k = Math.min(1, SIDE / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(oops("這張圖沒辦法縮小，請換一張。"))), "image/webp", 0.86));
}
const seconds = (file) => new Promise((ok, no) => { const a = new Audio(), u = URL.createObjectURL(file); a.preload = "metadata"; a.onloadedmetadata = () => { URL.revokeObjectURL(u); ok(a.duration); }; a.onerror = () => { URL.revokeObjectURL(u); no(oops("這個音檔打不開，請換成 MP3、WAV、M4A 或 OGG。")); }; a.src = u; });

/** run(按鈕, 動作)＝main.js 的錯誤處理；ask＝確認視窗；refresh＝重畫整頁 */
export function createDesk({ run, ask, toast, refresh }) {
  let list = null, speak = null, cur = null, view = null, loading = null, papers = null, paperLoad = null, report = null, sheet = null;
  /** 線上小考的考卷（測驗題庫、派考都用） */
  const loadPapers = () => (paperLoad ??= run(null, () => call("teacherPapers", {}, { timeout: 60000 })).then((r) => { paperLoad = null; if (r) { papers = r.papers; view = null; } return !!r; }));
  const st = { book: "HWG5", unit: "", type: "", state: "", find: "" };
  const load = () => (loading ??= run(null, () => call("teacherBank", {}, { timeout: 60000 })).then((r) => { loading = null; if (r) { list = r.questions; speak = r.speak ?? null; view = null; } return !!r; }));
  const put = (q) => { const i = list.findIndex((x) => x.id === q.id), old = list[i]; const next = { ...q, answered: old?.answered ?? 0, right: old?.right ?? 0 }; if (i < 0) list.unshift(next); else list[i] = next; };
  const pack = (q) => ({ ...(q.id ? { id: q.id } : {}), q, tried: q.tried === true });

  const api = {
    rec: createRec(),
    upload: (file) => run(null, async () => {
      if (file.size > MAX) throw oops("檔案太大了，最大 10 MB。");
      let blob = file;
      if (file.type.startsWith("image/")) blob = await shrink(file); else if ((await seconds(file)) > 61) throw oops("音檔太長了，最長 60 秒。");
      const { url } = await call("teacherUpload", { data: await toBase64(blob) }, { timeout: 120000 }); return { url };
    }),
    speak: ({ text, voice }) => run(null, async () => { const { url } = await call("teacherSpeak", { text, voice }, { timeout: 60000 }); return { url }; }),
    judge: (clip, sentence) => run(null, async () => call("teacherJudge", { audio: await toBase64(clip.blob), mime: clip.mime, sentence }, { timeout: 60000 })),
    async save(q) { const r = await run(null, () => call("teacherQuestionSave", pack(q))); if (!r) return false; q.id = r.question.id; put(r.question); toast(r.question.changed ? "改好的內容存起來了。學生看到的還是舊的，按「發布修改」才會換。" : "草稿存好了。"); return true; },
    async publish(q) { const r = await run(null, () => call("teacherQuestionPublish", pack(q))); if (!r) return; put(r.question); cur = null; view = null; toast("發布了！有開放這個單元的班級，現在就抽得到。"); refresh(); },
  };
  const open = (q) => { cur = editor({ q: { ...newQuestion(q.type), ...structuredClone(q) }, api, onClose: async () => { if (await leave()) refresh(); } }); view = null; refresh(); };
  /** 有還沒存的內容時先問一聲；可以離開就回傳 true */
  async function leave() {
    if (cur?.dirty() && !(await ask({ title: "還沒有存檔", ok: "不存，離開", danger: true, body: h("p", {}, "剛才改的內容還沒有存。離開以後就不見了。") }))) return false;
    cur?.stop(); cur = null; view = null; return true;
  }
  addEventListener("beforeunload", (e) => { if (cur?.dirty()) e.preventDefault(); });

  const wait = () => h("section.card", { "aria-busy": "true" }, h("p.muted", {}, "讀取題庫中…"));
  const again = () => h("section.card", {}, h("p", {}, "題庫讀不到。"), h("button.btn.primary", { type: "button", onclick: () => { load().then(refresh); refresh(); } }, "再試一次"));
  const need = () => (loading ? wait() : again());
  function bankView() {
    if (cur) return cur.el;
    if (!list) return need();
    const state = async (q) => { const r = await run(null, () => call("teacherQuestionState", { id: q.id, off: q.status !== "off" })); if (!r) return; put(r.question); toast(r.question.status === "off" ? "停用了，學生抽不到這一題。紀錄都還在。" : "恢復了。"); view = null; refresh(); };
    const today = speak && h("div.speak-today", {}, speak.on ? `🎤 今天全校口說 AI 評分 ${speak.today}／${speak.limit} 次（打開題庫時的數字）` : "🎤 口說 AI 評分沒有開，學生不會抽到口說題。");
    view ??= bankList({ note: today, list, st, papers: () => { if (papers) return papersView({ papers, onTry: tryPaper }).el; if (!paperLoad) loadPapers().then(refresh); return h("p.muted", {}, "讀取考卷中…"); }, onOpen: open, onNew: () => open(newQuestion("choice", { book: st.book, unit: st.unit || (/^G/.test(st.book) ? "ALL" : "") })), onState: state,
      onCopy: ({ id, answered, right, changed, ...q }) => { open({ ...q, status: "draft", tried: false }); toast("複製好了，改完要存檔或發布。"); } }).el;
    return view;
  }
  /** 老師試考：整個畫面變成試卷，不記分 */
  async function tryPaper(p, btn) {
    const paper = await run(btn, () => call("testStart", { paperId: p.id }, { timeout: 30000 }));
    if (!paper) return;
    const close = () => { sheet?.stop(); sheet?.el.remove(); sheet = null; document.body.classList.remove("testing"); refresh(); };
    const t = testView(paper, { note: "老師試考：交卷後看得到分數和詳解，但不會記到任何班級。", onError: (e) => toast(e.message, true),
      onDone: (r) => { t.el.remove(); const v = resultView(r, { onBack: close, backText: "回到後台" }); sheet = { el: v.el, stop() {} }; document.body.append(v.el); } });
    sheet = t; document.body.classList.add("testing"); document.body.append(t.el);
  }
  /** 指派任務裡的「線上小考」：派考設定，或某一份考卷的成績報表 */
  function testsOf(detail) {
    if (!papers) { if (!paperLoad) loadPapers().then(refresh); return h("section.card", { "aria-busy": "true" }, h("p.muted", {}, "讀取線上小考…")); }
    if (report?.cls === detail.cls) return reportView(report.data, { onBack: () => { report = null; refresh(); } }).el;
    return testAssignView({ cls: detail.cls, papers,
      onSave: async (p, v, btn) => {
        const r = await run(btn, () => call("teacherTestAssign", { cls: detail.cls, paperId: p.id, ...v }));
        if (!r) return;
        const c = p.classes.find((x) => x.cls === detail.cls), row = { cls: detail.cls, on: r.on, minutes: r.minutes, maxTries: r.maxTries, reward: r.reward, until: r.until ?? null };
        if (c) Object.assign(c, row); else p.classes.push(row);
        toast(r.on ? `${detail.cls} 班可以考「${p.title}」了（${r.minutes} 分鐘，${r.maxTries ? `可以考 ${r.maxTries} 次` : "不限次數"}，第一次交卷送${rewardText(r.reward)}${r.until ? `；到 ${untilText(r.until)} 截止` : "；沒有最後期限"}）。` : `${detail.cls} 班的「${p.title}」關閉了，成績都還在。`);
        refresh();
      },
      onReport: async (p, btn) => { const d = await run(btn, () => call("teacherTestReport", { cls: detail.cls, paperId: p.id }, { timeout: 120000 })); if (d) { report = { cls: detail.cls, data: d }; refresh(); } } }).el;
  }
  let taskBox = null; // { key, list, el }：畫好的「指派任務」區塊
  function assign(detail, onSaved) {
    if (!list) return need();
    const count = (b, u, t, c) => list.reduce((n, q) => n + (q.status === "live" && q.book === b && q.unit === u && (!t || q.type === t) && (!c || q.cat === c) ? 1 : 0), 0);
    // 上面的小考清單讀完或存檔時整頁會重畫：指派任務的設定沒變就沿用同一塊，老師還沒儲存的勾選才不會不見
    const key = JSON.stringify([detail.cls, detail.units ?? [], detail.typesOff ?? [], detail.cats ?? {}, detail.unitsUntil ?? null]);
    if (!taskBox || taskBox.key !== key || taskBox.list !== list) taskBox = { key, list, el: assignView({ cls: detail.cls, now: { units: detail.units ?? [], typesOff: detail.typesOff ?? [], cats: detail.cats ?? {}, until: detail.unitsUntil ?? null }, count, onSave: async (v) => { const r = await run(null, () => call("teacherAssign", { cls: detail.cls, ...v })); if (r) { toast(r.units.length ? `${detail.cls} 班的任務開放了，學生下一題就會抽到${r.unitsUntil ? `；到 ${untilText(r.unitsUntil)} 截止` : ""}。` : `${detail.cls} 班現在會抽到這個年級的全部題目。`); onSaved(r); } } }).el };
    return h("div.assign-page", {}, testsOf(detail), taskBox.el);
  }
  return { load, leave, bankView, assign, reset() { cur?.stop(); sheet?.stop(); sheet?.el.remove(); sheet = null; cur = list = view = papers = report = null; } };
}
