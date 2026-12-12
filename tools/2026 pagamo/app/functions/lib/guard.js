import { fail } from "./errors.js";
import { STUDENT_ID } from "../shared/rules.js";

export const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
export const str = (v, max = 100) => typeof v === "string" && v.length > 0 && v.length <= max;
export const CLASS_ID = /^[3-6](0[1-9]|[1-9]\d)$/;
export const ATTEMPT_ID = /^[A-Za-z0-9_-]{16,40}$/;

export function needSid(sid) {
  if (typeof sid !== "string" || !STUDENT_ID.test(sid)) throw fail("bad-format");
  return sid;
}
export function needCls(cls) {
  if (typeof cls !== "string" || !CLASS_ID.test(cls)) throw fail("bad-format");
  return cls;
}

// 學生身分只看伺服器簽的 claims，不看前端傳來的資料
export function studentOf(auth) {
  if (!auth) throw fail("not-signed-in");
  const t = auth.token ?? {};
  if (t.role !== "student" || !str(t.cls) || !str(t.sid)) throw fail("not-student");
  const year = t.cls.split("_")[0];
  return { uid: auth.uid, sid: t.sid, seat: t.seat, sv: t.sv, classDoc: t.cls, accountId: `${year}_${t.sid}` };
}
// 重設密碼後 sv 會變，舊的登入立刻失效
export function checkSession(me, snap) {
  const a = snap.data();
  if (!a || a.mustChange || a.sv !== me.sv || a.classDoc !== me.classDoc) throw fail("session-ended");
  return a;
}

export function teacherOf(auth, emails) {
  if (!auth) throw fail("not-signed-in");
  const t = auth.token ?? {};
  const email = String(t.email ?? "").trim().toLowerCase();
  const ok = t.role !== "student" && t.email_verified === true &&
    t.firebase?.sign_in_provider === "google.com" && email !== "" && emails.includes(email);
  if (!ok) throw fail("not-teacher");
  return { uid: auth.uid };
}
export const parseEmails = (s) => String(s ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
// 連線來源：Google 前端把真正的來源 IP 加在 X-Forwarded-For 最後面；前面的值可能是瀏覽器自己填的，不能信
export function clientIp(raw) {
  const xff = String(raw?.headers?.["x-forwarded-for"] ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  return xff.at(-1) || raw?.ip || "unknown";
}
