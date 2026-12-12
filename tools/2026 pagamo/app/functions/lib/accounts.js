// 登入與改密碼
import { fail } from "./errors.js";
import { needSid, str } from "./guard.js";
import { hashPassword, verifyPassword, newTicket, hashTicket, ticketMatches } from "./password.js";
import { sourceKey, lockOf, withFail, withoutSource } from "./locks.js";
import { MAX_FAILS, TICKET_MS, NEW_PASSWORD, DEFAULT_PASSWORD, accountDocId, seatOf, classOf, uidOf } from "../shared/rules.js";

export function accountApi(ctx) {
  const { db, auth } = ctx;

  async function session(year, sid, a, prev) {
    const seat = seatOf(sid), cls = classOf(sid);
    const token = await auth.createCustomToken(uidOf(year, sid), { role: "student", cls: a.classDoc, sid, seat, sv: a.sv });
    return { token, lastLoginAt: prev ?? null, sid, seat, cls };
  }

  // meta.ip＝連線來源（index.js 從請求取出）；錯誤次數按「帳號＋來源」分開算
  async function studentLogin({ sid, password } = {}, _auth, meta = {}) {
    needSid(sid);
    if (!str(password, 64)) throw fail("bad-format");
    const year = await ctx.year(), src = sourceKey(meta.ip);
    const ref = db.doc(`accounts/${accountDocId(year, sid)}`);
    const isDefault = password === DEFAULT_PASSWORD;
    for (let i = 0; i < 4; i++) {
      const pre = (await ref.get()).data();
      if (!pre) throw fail("no-account");
      if (lockOf(pre, src, ctx.now())) throw fail("locked", { until: lockOf(pre, src, ctx.now()) });
      // 雜湊很慢，在交易外算；結果要等交易確認沒鎖住才告訴對方
      const ok = await verifyPassword(password, pre.hash, pre.salt);
      const out = await ctx.tx(async (t) => {
        const snap = await t.get(ref), a = snap.data(), now = ctx.now();
        if (!a) return { err: ["no-account"] };
        const cls = isDefault || a.mustChange ? (await t.get(db.doc(`classes/${a.classDoc}`))).data() : null;
        const until = lockOf(a, src, now);
        if (until) return { err: ["locked", { until }] };
        if (a.hash !== pre.hash || a.salt !== pre.salt) return { again: true };
        // 首次登入沒開放時，打預設密碼一律回同一句話，不透露哪些帳號還沒改過密碼
        if (isDefault && !(cls?.firstLoginUntil > now)) return { err: ["first-login-closed"] };
        if (!ok) {
          const f = withFail(a, src, now);
          t.update(ref, { locks: f.locks });
          return f.until ? { err: ["locked", { until: f.until }] } : { err: ["wrong-password", { left: Math.max(0, MAX_FAILS - f.n) }] };
        }
        if (a.mustChange) {
          if (!(cls?.firstLoginUntil > now)) return { err: ["first-login-closed"] };
          // 已經有人拿到改密碼的票：不再發第二張，免得後來的人把帳號搶走；記下來給老師看
          if (a.ticketUntil > now) {
            t.update(ref, { conflictAt: now, locks: withoutSource(a, src, now) });
            return { err: ["in-progress", { until: a.ticketUntil }] };
          }
          const ticket = newTicket();
          t.update(ref, { locks: withoutSource(a, src, now), ticketHash: hashTicket(ticket), ticketUntil: now + TICKET_MS });
          return { ticket };
        }
        t.update(ref, { locks: withoutSource(a, src, now), ticketHash: null, ticketUntil: 0, lastLoginAt: now, prevLoginAt: a.lastLoginAt ?? null });
        return { a };
      });
      if (out.again) continue;
      if (out.err) throw fail(...out.err); // 交易已寫入錯誤次數，才丟出錯誤
      if (out.ticket) return { mustChange: true, ticket: out.ticket };
      return session(year, sid, out.a, out.a.lastLoginAt);
    }
    throw fail("busy");
  }

  const validTicket = (a, ticket, now) => a && a.mustChange && a.ticketUntil > now && ticketMatches(ticket, a.ticketHash);

  async function changePassword({ sid, ticket, newPassword } = {}) {
    needSid(sid);
    if (!str(ticket, 100)) throw fail("bad-ticket");
    const year = await ctx.year();
    const ref = db.doc(`accounts/${accountDocId(year, sid)}`);
    if (!validTicket((await ref.get()).data(), ticket, ctx.now())) throw fail("bad-ticket");
    // 太弱的密碼不會用掉票，學生可以馬上重打
    if (typeof newPassword !== "string" || !NEW_PASSWORD.test(newPassword)) throw fail("weak-password");
    const next = await hashPassword(newPassword);
    const a = await ctx.tx(async (t) => {
      const cur = (await t.get(ref)).data(), now = ctx.now();
      if (!validTicket(cur, ticket, now)) throw fail("bad-ticket");
      t.update(ref, { ...next, mustChange: false, locks: {}, ticketHash: null, ticketUntil: 0,
        lastLoginAt: now, prevLoginAt: cur.lastLoginAt ?? null, changedAt: now });
      return cur;
    });
    return session(year, sid, a, a.lastLoginAt);
  }

  // 「這不是我的學號」：把票作廢，帳號的主人才不用等 10 分鐘
  async function cancelTicket({ sid, ticket } = {}) {
    needSid(sid);
    if (!str(ticket, 100)) throw fail("bad-ticket");
    const ref = db.doc(`accounts/${accountDocId(await ctx.year(), sid)}`);
    return ctx.tx(async (t) => {
      const cur = (await t.get(ref)).data();
      if (!validTicket(cur, ticket, ctx.now())) throw fail("bad-ticket");
      t.update(ref, { ticketHash: null, ticketUntil: 0 });
      return { ok: true };
    });
  }
  return { studentLogin, changePassword, cancelTicket };
}
