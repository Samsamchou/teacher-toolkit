// 二水怪獸小遊戲：開始一場（miniStart）、回報結果領獎（miniEnd）。只新增，不改作答和道具的流程。
// 一場小遊戲綁在「剛剛佔領或升級成功的那一次作答」上：沒有那筆紀錄就不能開始，同一筆只能玩一次。
// 小遊戲本身在學生的電腦上跑，輸贏是學生端回報的；所以每天只有前 3 場有獎勵，時間不合理的回報不給獎。
import { fail } from "./errors.js";
import { studentOf, checkSession, isObj, ATTEMPT_ID } from "./guard.js";
import { boardOf } from "./board.js";
import { loadBag, bagView, taipeiDay } from "./items.js";
import { miniPrize, playedToday, rewardLeft } from "./mini.js";
import { key, neighbors } from "../shared/hex.js";
import { MAX_LEVEL } from "../shared/rules.js";
import { MINI_MONSTERS, MINI_BOSSES, MINI_LIMIT_MS, MINI_BOSS_LIMIT_MS, MINI_OPEN_MS, MINI_MIN_MS, MINI_GRACE_MS, MINI_PER_DAY } from "../shared/mini.js";

const KEEP = 20; // 記住最近幾筆玩過的作答
const OUTCOMES = new Set(["won", "lost", "skip"]);

export function miniApi(ctx) {
  const { db, fruitPerDay, log } = ctx;
  const { refs } = boardOf(ctx);
  const miniRef = (me) => db.doc(`minis/${me.uid}`);
  const none = (why) => ({ mini: null, why });

  /** 搶回自己被搶走的地？＝這塊地在自己的出生區，或以前佔領過。查不到（例如索引還沒好）就當作不是，不影響遊戲 */
  async function regained(me, a, home) {
    if (home && [[home.q, home.r], ...neighbors(home.q, home.r)].some(([q, r]) => key(q, r) === key(a.q, a.r))) return true;
    try {
      const s = await db.collection("attempts").where("uid", "==", me.uid).where("q", "==", a.q).where("r", "==", a.r).where("result.captured", "==", true).limit(2).get();
      return s.size >= 2; // 這一次也算一筆
    } catch (e) { log.warn(`miniStart: regained ${e?.code ?? e?.message}`); return false; }
  }

  // 開始一場：回傳 { mini: { attemptId, monster, boss, limitMs, rewardLeft } }；不能玩＝{ mini: null, why }
  async function miniStart(data, auth) {
    const me = studentOf(auth), R = refs(me), { attemptId } = isObj(data) ? data : {};
    if (typeof attemptId !== "string" || !ATTEMPT_ID.test(attemptId)) throw fail("bad-format");
    const aSnap = await db.doc(`attempts/${attemptId}`).get(), a = aSnap.data();
    const mine = a?.uid === me.uid && a.result?.correct && !a.result.note && (a.result.captured || a.result.leveled);
    const back = mine && a.result.captured && a.mode === "attack" ? await regained(me, a, (await R.player.get()).get("home")) : false;
    return ctx.tx(async (t) => {
      const now = ctx.now(), [acc, cls, mSnap] = await t.getAll(R.account, R.cls, miniRef(me));
      checkSession(me, acc);
      if (cls.get("itemsOff") === true || cls.get("miniOff") === true) return none("off"); // 老師關掉道具或關掉小遊戲時，小遊戲不出現
      if (!mine) return none("no-capture");
      const m = mSnap.data() ?? {};
      if (m.game?.attemptId === attemptId) return { mini: { ...view(m.game), rewardLeft: rewardLeft(m, now) } }; // 重送：同一場
      if ((m.done ?? []).includes(attemptId) || now - a.at > MINI_OPEN_MS || now < a.at) return none("used");
      const boss = back || (a.result.leveled && a.result.tile?.level >= MAX_LEVEL), list = boss ? MINI_BOSSES : MINI_MONSTERS;
      const game = { attemptId, monster: list[ctx.randomInt(list.length)], boss, q: a.q, r: a.r, startedAt: now, limitMs: boss ? MINI_BOSS_LIMIT_MS : MINI_LIMIT_MS };
      t.set(miniRef(me), { uid: me.uid, classDoc: me.classDoc, day: m.day ?? "", played: m.played ?? 0, done: m.done ?? [], last: m.last ?? null, game });
      return { mini: { ...view(game), rewardLeft: rewardLeft(m, now) } };
    });
  }
  const view = (g) => ({ attemptId: g.attemptId, monster: g.monster, boss: g.boss, q: g.q, r: g.r, limitMs: g.limitMs });

  // 回報結果：outcome＝won｜lost｜skip。回傳 { outcome, counted（這一場有沒有算進每天 3 場）, prize, rewardLeft, bag }
  async function miniEnd(data, auth) {
    const me = studentOf(auth), R = refs(me), { attemptId, outcome } = isObj(data) ? data : {};
    if (typeof attemptId !== "string" || !ATTEMPT_ID.test(attemptId) || !OUTCOMES.has(outcome)) throw fail("bad-format");
    return ctx.tx(async (t) => {
      const now = ctx.now(), [acc, cls, mSnap, bSnap] = await t.getAll(R.account, R.cls, miniRef(me), R.bag);
      checkSession(me, acc);
      const m = mSnap.data() ?? {}, bag = loadBag(bSnap.data(), me), off = cls.get("itemsOff") === true;
      const reply = (r, mm) => ({ ...r, rewardLeft: rewardLeft(mm, now), bag: bagView(bag, now, off, fruitPerDay) });
      if (m.last?.attemptId === attemptId) return reply(m.last.result, m); // 重送：回傳第一次的結果，不會再發一次獎
      const g = m.game;
      if (!g || g.attemptId !== attemptId) throw fail("no-mini");
      const ms = now - g.startedAt;
      if (outcome === "won" && ms < MINI_MIN_MS) throw fail("bad-format"); // 不可能這麼快
      let result;
      const next = { uid: me.uid, classDoc: me.classDoc, day: taipeiDay(now), played: playedToday(m, now), done: [...(m.done ?? []), attemptId].slice(-KEEP), game: null };
      if (outcome === "skip") result = { outcome: "skip", counted: false, prize: null };
      else if (ms > g.limitMs + MINI_GRACE_MS) result = { outcome: "late", counted: false, prize: null }; // 拖太久才回報：不算
      else {
        const counted = !off && next.played < MINI_PER_DAY, won = outcome === "won";
        const prize = won && counted ? miniPrize(bag, g.boss, now, ctx.randomInt) : null;
        if (!off) next.played += 1;
        if (prize) t.set(R.bag, bag);
        result = { outcome, counted, prize };
      }
      next.last = { attemptId, result };
      t.set(miniRef(me), next);
      return reply(result, next);
    });
  }
  return { miniStart, miniEnd };
}
