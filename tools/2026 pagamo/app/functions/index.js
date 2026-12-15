// 二水英語領地爭奪戰：Cloud Functions 入口（只做轉接，邏輯在 lib/）
import { setGlobalOptions } from "firebase-functions/v2";
import { onCall } from "firebase-functions/v2/https";
import { defineString } from "firebase-functions/params";
import * as logger from "firebase-functions/logger";
import { initializeApp, getFirestore, getAuth, getStorage } from "./lib/deps.js";
import { createService } from "./lib/service.js";
import { clientIp } from "./lib/guard.js";
import { storageMedia } from "./lib/media.js";
import { googleVoice } from "./lib/voice.js";
import * as world from "./shared/world.js";
import { QUESTIONS } from "./data/questions.js";
import { PAPERS } from "./data/papers.js";
import { PRACTICE } from "./data/practice.js";
import { HANLIN, HANLIN_VERSION } from "./data/hanlin.js";

// 老師信箱（逗號分隔）放在 functions/.env，不進 Git
const TEACHER_EMAILS = defineString("TEACHER_EMAILS");
// App Check（reCAPTCHA Enterprise）：前端 firebase-config.js 填好 appCheckSiteKey 之後，
// 在 functions/.env 加一行 ENFORCE_APP_CHECK=true 再部署才會強制（沒有 App Check 憑證的請求一律拒絕）
const ENFORCE_APP_CHECK = process.env.ENFORCE_APP_CHECK === "true";

setGlobalOptions({ region: "asia-east1", maxInstances: 5, memory: "512MiB", timeoutSeconds: 60 });
initializeApp();
// 圖片和音檔：functions/.env 的 MEDIA_BUCKET。口說 AI 評分：SPEAK_ON=true（只開評分，老師 2026-12-14 同意）；VOICE_ON=true＝評分＋自動語音合成。都沒設定時，其他功能照常，只是不能上傳、不出口說題
const { MEDIA_BUCKET, VOICE_ON, SPEAK_ON, SPEAK_MODEL = "gemini-3.5-flash", LAND_LOCAL_VOICE, GCLOUD_PROJECT, FIREBASE_STORAGE_EMULATOR_HOST: local } = process.env;
const media = MEDIA_BUCKET ? storageMedia({ bucket: getStorage().bucket(MEDIA_BUCKET), ...(local && { host: `http://${local}` }) }) : null;
const fake = (name) => async (x) => (await import(LAND_LOCAL_VOICE))[name](x); // 本機試玩：tests/local/win-voice.mjs
const voice = LAND_LOCAL_VOICE ? { speak: fake("speak"), judge: fake("judge") } : VOICE_ON === "true" ? googleVoice({ project: GCLOUD_PROJECT, model: SPEAK_MODEL, log: logger })
  : SPEAK_ON === "true" ? { judge: googleVoice({ project: GCLOUD_PROJECT, model: SPEAK_MODEL, log: logger }).judge } : {};
const api = createService({ db: getFirestore(), auth: getAuth(), world, seed: QUESTIONS, papers: PAPERS, practice: PRACTICE, bulk: { key: "hanlin", version: HANLIN_VERSION, questions: HANLIN }, voice, media, teacherEmails: () => TEACHER_EMAILS.value(), log: logger });
// 每次回應（成功或錯誤）都附上伺服器時間 now：教室電腦的時鐘常常不準，倒數要靠它
const on = (name, opt = {}) => onCall({ enforceAppCheck: ENFORCE_APP_CHECK, ...opt }, async (req) => {
  try { return { ...(await api[name](req.data, req.auth, { ip: clientIp(req.rawRequest) })), now: Date.now() }; }
  catch (e) { if (e.details) e.details.now = Date.now(); throw e; }
});

export const studentLogin = on("studentLogin");
export const changePassword = on("changePassword");
export const cancelTicket = on("cancelTicket");
export const enterGame = on("enterGame");
export const setAvatar = on("setAvatar");
export const startQuestion = on("startQuestion");
export const submitAnswer = on("submitAnswer");
export const submitSpeech = on("submitSpeech");
export const micBroken = on("micBroken");
export const myMistakes = on("myMistakes");
export const myBag = on("myBag");
export const drawPrize = on("drawPrize");
export const buyPack = on("buyPack");
export const useItem = on("useItem");
export const setHat = on("setHat");
export const teacherHome = on("teacherHome");
export const teacherClass = on("teacherClass");
export const teacherCreateAccounts = on("teacherCreateAccounts");
export const teacherFirstLogin = on("teacherFirstLogin");
export const teacherResetPassword = on("teacherResetPassword");
export const teacherUnlock = on("teacherUnlock");
export const teacherUnlockClass = on("teacherUnlockClass");
export const teacherItems = on("teacherItems");
export const teacherMini = on("teacherMini");
export const teacherBank = on("teacherBank");
export const teacherQuestionSave = on("teacherQuestionSave");
export const teacherQuestionPublish = on("teacherQuestionPublish");
export const teacherQuestionState = on("teacherQuestionState");
export const teacherAssign = on("teacherAssign");
export const teacherUpload = on("teacherUpload");
export const teacherJudge = on("teacherJudge");
export const teacherSpeak = on("teacherSpeak");
export const myTests = on("myTests");
export const testStart = on("testStart");
export const testSave = on("testSave");
export const testSubmit = on("testSubmit", { timeoutSeconds: 120 });
export const testResult = on("testResult");
export const teacherPapers = on("teacherPapers");
export const teacherTestAssign = on("teacherTestAssign");
export const teacherTestReport = on("teacherTestReport", { timeoutSeconds: 120 });
export const teacherResetMap = on("teacherResetMap", { timeoutSeconds: 300 });
// 二水怪獸小遊戲（2026-12-14 新增）
export const miniStart = on("miniStart");
export const miniEnd = on("miniEnd");
