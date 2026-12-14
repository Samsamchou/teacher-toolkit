// 老師後台
import { fail } from "./errors.js";
import { teacherOf, needSid, needCls } from "./guard.js";
import { hashPassword } from "./password.js";
import { lockedUntilAny, locksSince } from "./locks.js";
import { DEFAULT_PASSWORD, accountDocId, classDocId, uidOf, energyNow } from "../shared/rules.js";

const two = (n) => String(n).padStart(2, "0");

export function teacherApi(ctx) {
  const { db, auth } = ctx;
  const guard = (a) => teacherOf(a, ctx.teacherEmails());
  const classDoc = async (cls) => classDocId(await ctx.year(), needCls(cls));
  const open = (c, now) => (c?.firstLoginUntil > now ? c.firstLoginUntil : 0);

  async function teacherHome(_d, a) {
    guard(a);
    const year = await ctx.year(), now = ctx.now();
    const snap = await db.collection("classes").get();
    const docs = snap.docs.filter((d) => d.id.startsWith(`${year}_`));
    const classes = await Promise.all(docs.map(async (d) => ({
      cls: d.get("cls"), firstLoginUntil: open(d.data(), now),
      count: (await db.collection("accounts").where("classDoc", "==", d.id).count().get()).data().count,
    })));
    return { year, classes: classes.sort((x, y) => x.cls.localeCompare(y.cls)) };
  }

  async function teacherClass(d, a) {
    guard(a);
    const id = await classDoc(d?.cls), now = ctx.now(), ref = db.doc(`classes/${id}`);
    const [cls, accounts, players] = await Promise.all([
      ref.get(), db.collection("accounts").where("classDoc", "==", id).get(), ref.collection("players").get()]);
    if (!cls.exists) throw fail("no-class");
    const bySid = new Map(players.docs.map((p) => [p.get("sid"), p.data()]));
    // 逐欄挑選，hash、salt、票都不會出去
    const students = accounts.docs.map((s) => {
      const v = s.data(), p = bySid.get(v.sid);
      return { sid: v.sid, seat: Number(v.sid.slice(3)), mustChange: v.mustChange, lockedUntil: lockedUntilAny(v, now),
        changing: !!(v.mustChange && v.ticketUntil > now), conflictAt: v.conflictAt ?? null, changedAt: v.changedAt ?? null,
        lastLoginAt: v.lastLoginAt ?? null, joined: !!p, tiles: p?.tiles ?? 0, answered: p?.answered ?? 0, correct: p?.correct ?? 0,
        energy: p ? energyNow(p, now) : null };
    }).sort((x, y) => x.seat - y.seat);
    // 最近 1 小時被鎖過幾次（任何來源）：很多就代表有人在亂試
    const locksLastHour = accounts.docs.reduce((n, s) => n + locksSince(s.data(), now - 3600000), 0);
    return { cls: d.cls, firstLoginUntil: open(cls.data(), now), locksLastHour, itemsOff: cls.get("itemsOff") === true, miniOff: cls.get("miniOff") === true, unitsUntil: cls.get("unitsUntil") ?? null, units: cls.get("units") ?? [], typesOff: cls.get("typesOff") ?? [], cats: cls.get("cats") ?? {}, students };
  }

  async function teacherCreateAccounts(d, a) {
    guard(a);
    const seats = d?.seats;
    if (!Array.isArray(seats) || !seats.length || seats.length > 30 || !seats.every((s) => Number.isInteger(s) && s >= 1 && s <= 30))
      throw fail("bad-format");
    const id = await classDoc(d.cls), year = await ctx.year(), cRef = db.doc(`classes/${id}`);
    const rows = await Promise.all([...new Set(seats)].map(async (s) => {
      const sid = `${d.cls}${two(s)}`;
      return { sid, ref: db.doc(`accounts/${accountDocId(year, sid)}`), pw: await hashPassword(DEFAULT_PASSWORD) };
    }));
    return ctx.tx(async (t) => {
      const [cls, ...olds] = await t.getAll(cRef, ...rows.map((x) => x.ref));
      if (!cls.exists) t.create(cRef, { cls: d.cls, firstLoginUntil: 0, createdAt: ctx.now() });
      const fresh = rows.filter((_, i) => !olds[i].exists);
      for (const x of fresh)
        t.create(x.ref, { sid: x.sid, classDoc: id, ...x.pw, mustChange: true, locks: {}, ticketHash: null, ticketUntil: 0,
          lastLoginAt: null, prevLoginAt: null, conflictAt: null, changedAt: null, sv: 1 });
      return { created: fresh.length, existing: rows.length - fresh.length };
    });
  }

  async function teacherFirstLogin(d, a) {
    guard(a);
    const m = d?.minutes;
    if (!Number.isInteger(m) || m < 0 || m > 120) throw fail("bad-format");
    const ref = db.doc(`classes/${await classDoc(d.cls)}`);
    return ctx.tx(async (t) => {
      if (!(await t.get(ref)).exists) throw fail("no-class");
      const firstLoginUntil = m ? ctx.now() + m * 60000 : 0;
      t.update(ref, { firstLoginUntil });
      return { firstLoginUntil };
    });
  }

  async function teacherResetPassword(d, a) {
    guard(a);
    const sid = needSid(d?.sid), year = await ctx.year(), uid = uidOf(year, sid);
    const ref = db.doc(`accounts/${accountDocId(year, sid)}`);
    const pw = await hashPassword(DEFAULT_PASSWORD);
    const firstLoginUntil = await ctx.tx(async (t) => {
      const acc = (await t.get(ref)).data();
      if (!acc) throw fail("no-account");
      const cRef = db.doc(`classes/${acc.classDoc}`), pRef = cRef.collection("players").doc(uid);
      const [cls, player] = await t.getAll(cRef, pRef);
      const sv = acc.sv + 1;
      t.update(ref, { ...pw, mustChange: true, locks: {}, ticketHash: null, ticketUntil: 0, conflictAt: null, sv });
      if (player.exists) t.update(pRef, { sv }); // 進度不動，只讓舊連線讀不到地圖
      return open(cls.data(), ctx.now());
    });
    // 從沒登入過的學生在 Auth 裡還沒有使用者
    await auth.revokeRefreshTokens(uid).catch((e) => { if (e?.code !== "auth/user-not-found") throw e; });
    return { ok: true, firstLoginUntil };
  }

  // 解鎖：清掉所有來源的錯誤次數；還沒改完密碼的票也作廢（學生關掉畫面後可以馬上重來）
  const unlocked = (acc) => (acc.mustChange ? { locks: {}, ticketHash: null, ticketUntil: 0 } : { locks: {} });
  async function teacherUnlock(d, a) {
    guard(a);
    const ref = db.doc(`accounts/${accountDocId(await ctx.year(), needSid(d?.sid))}`);
    return ctx.tx(async (t) => {
      const acc = (await t.get(ref)).data();
      if (!acc) throw fail("no-account");
      t.update(ref, unlocked(acc));
      return { ok: true };
    });
  }

  async function teacherUnlockClass(d, a) {
    guard(a);
    const id = await classDoc(d?.cls), now = ctx.now();
    const snap = await db.collection("accounts").where("classDoc", "==", id).get();
    // 全班解鎖只清錯誤次數，不動正在改密碼的票（不然正在改密碼的同學會失敗）
    const hit = snap.docs.filter((s) => lockedUntilAny(s.data(), now));
    const batch = db.batch();
    for (const s of hit) batch.update(s.ref, { locks: {} });
    if (hit.length) await batch.commit();
    return { unlocked: hit.length };
  }

  async function teacherResetMap(d, a) {
    guard(a);
    const id = await classDoc(d?.cls), ref = db.doc(`classes/${id}`);
    if (d.confirm !== d.cls) throw fail("need-confirm");
    if (!(await ref.get()).exists) throw fail("no-class");
    // 清除期間先擋住「進入地圖」；先刪玩家，答題交易就無法再寫土地
    await ref.update({ resettingUntil: ctx.now() + 2 * 60000 });
    await db.recursiveDelete(ref.collection("players"));
    await db.recursiveDelete(ref.collection("tiles"));
    // 背包（星星、道具、圖鑑）留著，只清掉綁在舊地圖上的效果
    const [pend, bags] = await Promise.all(["pending", "bags"].map((c) => db.collection(c).where("classDoc", "==", id).get()));
    const w = db.bulkWriter();
    pend.docs.forEach((p) => w.delete(p.ref));
    bags.docs.forEach((b) => w.update(b.ref, { armed: null, pass: null, extraChest: false, openGate: false, starBoost: 0 }));
    await w.close();
    await ref.update({ resettingUntil: 0 });
    return { ok: true };
  }

  // 道具總開關：關閉時不能抽、不能用，也不會得到星星和寶箱；原本有的都留著
  async function teacherItems(d, a) {
    guard(a);
    if (typeof d?.off !== "boolean") throw fail("bad-format");
    const ref = db.doc(`classes/${await classDoc(d.cls)}`);
    return ctx.tx(async (t) => {
      if (!(await t.get(ref)).exists) throw fail("no-class");
      t.update(ref, { itemsOff: d.off });
      return { itemsOff: d.off };
    });
  }
  // 小遊戲開關：關閉時佔領後不出現二水怪獸小遊戲；答題、佔領、道具都不受影響
  async function teacherMini(d, a) {
    guard(a);
    if (typeof d?.off !== "boolean") throw fail("bad-format");
    const ref = db.doc(`classes/${await classDoc(d.cls)}`);
    return ctx.tx(async (t) => {
      if (!(await t.get(ref)).exists) throw fail("no-class");
      t.update(ref, { miniOff: d.off });
      return { miniOff: d.off };
    });
  }
  return { teacherItems, teacherMini, teacherHome, teacherClass, teacherCreateAccounts, teacherFirstLogin, teacherResetPassword, teacherUnlock, teacherUnlockClass, teacherResetMap };
}
