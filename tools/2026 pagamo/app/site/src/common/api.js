// 前端唯一的後端出入口（學生端、教師端、檢查頁共用）。畫面程式不要直接 import firebase。
//
// call(name, data, {timeout}) → 呼叫 Cloud Function，回傳 data；失敗丟 Error，.code＝契約代碼、.details＝後端細節、.message＝中文
// （studentLogin 的錯誤次數按「帳號＋來源網路」分開算，見 functions/lib/locks.js）
// signInStudent(token)  → 用後端給的 token 登入
// signInTeacherGoogle() → Google 彈出視窗登入
// signOutAll()          → 登出
// onUser(cb)            → cb(user|null, claims|null)，回傳取消函式
// watchClass(classDoc, {players(Map uid→doc), tiles(Map "q_r"→doc), cls(班級資料), error(err)}) → 回傳取消函式
// isEmulator            → 現在是不是連本機模擬器
import { initializeApp } from "firebase/app";
import {
  initializeAuth, connectAuthEmulator, browserSessionPersistence, browserPopupRedirectResolver,
  signInWithCustomToken, signInWithPopup, GoogleAuthProvider, signOut, onIdTokenChanged,
} from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { getFirestore, connectFirestoreEmulator, collection, doc, onSnapshot } from "firebase/firestore";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { firebaseConfig, isConfigured } from "./firebase-config.js";
import { noteServerTime } from "./clock.js";

const host = location.hostname;
export const isEmulator =
  (host === "localhost" || host === "127.0.0.1") && !new URLSearchParams(location.search).has("prod");
export const isReady = isEmulator || isConfigured();

const app = initializeApp(
  isReady && !isEmulator ? firebaseConfig : { apiKey: "demo-key", projectId: "demo-ershui-land", authDomain: "localhost" },
);
// App Check：只讓我們自己的網頁呼叫後端（擋掉外面的程式大量亂試密碼）
if (!isEmulator && isReady && firebaseConfig.appCheckSiteKey)
  initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(firebaseConfig.appCheckSiteKey), isTokenAutoRefreshEnabled: true });
// 電腦教室是共用電腦：登入只留在這個分頁，關掉就登出
const auth = initializeAuth(app, { persistence: browserSessionPersistence });
const functions = getFunctions(app, "asia-east1");
const db = getFirestore(app);
if (isEmulator) {
  connectAuthEmulator(auth, "http://127.0.0.1:9199", { disableWarnings: true });
  connectFunctionsEmulator(functions, "127.0.0.1", 5101);
  connectFirestoreEmulator(db, "127.0.0.1", 8180);
}

function apiError(code, message, details = null) {
  return Object.assign(new Error(message), { code, details });
}
const NET_MSG = "網路好像斷線了，請等一下再試一次。";

// 把 Firebase 的錯誤統一成契約代碼
function normalize(e) {
  if (e?.details?.code) return apiError(e.details.code, String(e.message).replace(/ \[\d+\]$/, ""), e.details); // SDK 會在句尾加「 [429]」，不給學生看
  const raw = String(e?.code || "").replace(/^(functions|auth|firestore)\//, "");
  if (!navigator.onLine || ["unavailable", "deadline-exceeded", "network-request-failed"].includes(raw))
    return apiError("network", NET_MSG, e?.details);
  if (["unauthenticated", "user-token-expired", "user-disabled", "invalid-user-token"].includes(raw))
    return apiError("unauthenticated", "登入已經失效，請重新登入。", e?.details);
  // SDK 連不上伺服器時也回 internal／message 同樣是 internal
  if (raw === "internal" || raw === "unknown" || !raw)
    return apiError("server-error", "伺服器沒有回應，請再試一次。", e?.details);
  return apiError(raw, e.message, e?.details);
}

const cache = {};
export async function call(name, data = {}, { timeout = 20000 } = {}) {
  if (!isReady) throw apiError("not-configured", "網站還沒有完成設定，請告訴老師。");
  try {
    cache[name] ??= httpsCallable(functions, name, { timeout });
    const out = (await cache[name](data)).data;
    noteServerTime(out?.now);
    return out;
  } catch (e) {
    noteServerTime(e?.details?.now);
    throw normalize(e);
  }
}

export async function signInStudent(token) {
  try { return (await signInWithCustomToken(auth, token)).user; } catch (e) { throw normalize(e); }
}
export async function signInTeacherGoogle() {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account" });
  try { return (await signInWithPopup(auth, p, browserPopupRedirectResolver)).user; } catch (e) { throw normalize(e); }
}
export const signOutAll = () => signOut(auth);

// 只在「換人」時通知，token 每小時自動更新不會重複觸發
export function onUser(cb) {
  let last;
  return onIdTokenChanged(auth, async (user) => {
    const uid = user?.uid ?? null;
    if (uid === last) return;
    last = uid;
    if (!user) return cb(null, null);
    let claims = {};
    try { claims = (await user.getIdTokenResult()).claims; } catch { /* 交給後端判定 */ }
    if (last === uid) cb(user, claims);
  });
}

export function watchClass(classDoc, { players, tiles, cls, error } = {}) {
  const stops = [];
  const watch = (name, cb) => {
    if (!cb) return;
    stops.push(onSnapshot(
      collection(db, "classes", classDoc, name),
      (snap) => cb(new Map(snap.docs.map((d) => [d.id, d.data()]))),
      (e) => error?.(normalize(e)),
    ));
  };
  watch("players", players);
  watch("tiles", tiles);
  if (cls) stops.push(onSnapshot(doc(db, "classes", classDoc), (snap) => cls(snap.data() ?? {}), (e) => error?.(normalize(e))));
  return () => stops.splice(0).forEach((f) => f());
}
