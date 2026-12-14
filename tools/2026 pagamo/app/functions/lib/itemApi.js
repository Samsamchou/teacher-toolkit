// 背包、抽獎、道具包、使用道具、帽子。規則在 items.js，這裡負責交易
import { unitsNow } from "./bank.js";
import { fail } from "./errors.js";
import { studentOf, checkSession, isObj, ATTEMPT_ID } from "./guard.js";
import { settleEnergy } from "./energy.js";
import { boardOf, blank, isLive, isProtected, isShielded, tileView } from "./board.js";
import { loadBag, bagView, hatsOf, passOf, draw, openPack, takeItem, replayOf, remember, eatFruit } from "./items.js";
import { ITEMS, HATS } from "../shared/items.js";
import { ENERGY_MAX, energyNow } from "../shared/rules.js";
import { poolOf } from "./bank.js";

export function itemApi(ctx) {
  const { db, world, fruitPerDay } = ctx;
  const { refs, playerRef, tileRef, around, onMap, newQuestion, questionReply } = boardOf(ctx);

  async function myBag(_data, auth) {
    const me = studentOf(auth), R = refs(me);
    const [acc, cls, bag] = await db.getAll(R.account, R.cls, R.bag);
    checkSession(me, acc);
    return { bag: bagView(loadBag(bag.data(), me), ctx.now(), cls.get("itemsOff") === true, fruitPerDay) };
  }

  // 每個會改變背包的動作都走這裡：檢查登入 → 重送就回傳上次結果 → 檢查開關 → 做事 → 記住結果
  // work 先讀完再寫；回傳要給學生的結果（不含 bag，bag 每次都給最新的）
  async function operate(auth, name, opId, parts, extra, work) {
    const me = studentOf(auth), R = refs(me), sig = [name, ...parts.map((x) => x ?? "")].join("|");
    if (typeof opId !== "string" || !ATTEMPT_ID.test(opId)) throw fail("bad-format");
    return ctx.tx(async (t) => {
      const now = ctx.now();
      const [acc, cls, bSnap, ...more] = await t.getAll(R.account, R.cls, R.bag, ...extra.map((k) => R[k]));
      checkSession(me, acc);
      const bag = loadBag(bSnap.data(), me), off = cls.get("itemsOff") === true;
      let result = replayOf(bag, opId, sig);
      if (!result) {
        if (off) throw fail("items-off");
        result = await work({ t, me, R, now, bag, cls }, ...more);
        remember(bag, opId, name, sig, result);
        t.set(R.bag, bag);
      }
      return { ...result, bag: bagView(bag, now, off, fruitPerDay) };
    });
  }

  async function drawPrize(data, auth) {
    const { source, opId } = isObj(data) ? data : {};
    if (source !== "star" && source !== "chest") throw fail("bad-format");
    return operate(auth, "drawPrize", opId, [source], [], ({ bag, now }) => ({ prize: draw(bag, source, now, ctx.randomInt) }));
  }
  async function buyPack(data, auth) {
    const { pack, opId } = isObj(data) ? data : {};
    if (typeof pack !== "string") throw fail("bad-item");
    return operate(auth, "buyPack", opId, [pack.slice(0, 20)], [], ({ bag, now }) => ({ prizes: openPack(bag, pack, now, ctx.randomInt) }));
  }

  // 作答輔助：一題最多 1 個。有 attemptId＝用在正在作答的題目；沒有＝先準備好，下一題自動使用
  async function useAid(c, item, attemptId, p, pend, bank) {
    const { t, me, R, now, bag, cls } = c, d = pend.data(), when = ITEMS[item].when;
    if (attemptId === undefined) {
      if (when === "during") throw fail("need-question");
      if (isLive(d, now)) throw fail("question-open");
      if (bag.armed) throw fail("effect-active");
      bag.armed = item;
      return {};
    }
    if (when === "before") throw fail("before-only");
    if (d?.attemptId !== attemptId) throw fail("no-attempt");
    if (d.expiresAt <= now) throw fail("expired");
    if (d.aid) throw fail("aid-used");
    const x = d.x ?? bank.all.get(d.questionId);
    if (!x) throw fail("no-attempt");
    if (item === "eggplant") {
      if (!x.options) throw fail("cant-help"); // 只有選擇和聽力有選項可以刪
      const wrong = d.order.map((o, i) => (x.answer === o ? -1 : i)).filter((i) => i >= 0);
      if (wrong.length < 2) throw fail("cant-help"); // 至少要留一個錯的選項，不然等於直接給答案
      const removed = [wrong[ctx.randomInt(wrong.length)]];
      t.update(R.pending, { aid: item, removed });
      return { removed };
    }
    if (item === "monkeycard") {
      const pool = poolOf(bank.live, { grade: Number(me.sid[0]), units: unitsNow(cls, ctx.now()), typesOff: cls.get("typesOff"), cats: cls.get("cats"), speakOk: false, not: d.questionId });
      if (!pool.length) throw fail("cant-help");
      const tile = (await t.get(tileRef(me, d.q, d.r))).data() ?? blank(d.q, d.r);
      // 同一塊地、同樣已付的能量，只換題目；舊的 attemptId 從此失效
      const next = { ...d, ...newQuestion(d.recent ?? [], now, pool), aid: item, judging: 0 };
      t.set(R.pending, next);
      return questionReply(me, next, tile, energyNow(p, now));
    }
    t.update(R.pending, { aid: item }); // 苦瓜、石硯、龍眼蜜：送出答案時才生效
    return {};
  }

  async function useOnTile({ t, me, now, bag }, item, q, r) {
    if (!onMap(q, r)) throw fail("bad-format");
    if (!world.ownable(q, r)) throw fail("not-ownable");
    const ref = tileRef(me, q, r);
    if (item === "ticket") {
      const [snap, ...near] = await t.getAll(ref, ...around(q, r).map(([a, b]) => tileRef(me, a, b)));
      const tile = snap.data();
      if (passOf(bag, now)) throw fail("pass-active");
      if (tile?.owner === me.uid || near.some((s) => s.get("owner") === me.uid)) throw fail("not-far");
      if (isShielded(tile, now)) throw fail("shielded");
      if (tile?.owner && isProtected((await t.get(playerRef(me, tile.owner))).data(), now)) throw fail("protected");
      bag.pass = { q, r, until: now + ITEMS.ticket.ms };
      return {};
    }
    const tile = (await t.get(ref)).data();
    if (tile?.owner !== me.uid) throw fail("not-yours");
    let next;
    if (item === "bucket") {
      const hits = tile.hits ?? {}, mine = hits[me.uid];
      if (!Object.entries(hits).some(([uid, n]) => uid !== me.uid && n > 0)) throw fail("tile-full");
      next = { ...tile, hits: mine ? { [me.uid]: mine } : {} }; // 自己的升級進度留著
    } else {
      if (isShielded(tile, now)) throw fail("effect-active");
      next = { ...tile, shieldUntil: now + ITEMS.shield.ms };
    }
    t.set(ref, { ...next, updatedAt: now });
    return { tile: { ...tileView(next, me.uid), shieldUntil: next.shieldUntil ?? 0 } };
  }

  async function useItem(data, auth) {
    const { item, opId, q, r, ...rest } = isObj(data) ? data : {};
    const attemptId = rest.attemptId ?? undefined; // Firebase 前端套件會把 undefined 送成 null
    if (typeof item !== "string" || !Object.hasOwn(ITEMS, item)) throw fail("bad-item");
    const it = ITEMS[item];
    if (it.aid && attemptId !== undefined && (typeof attemptId !== "string" || !ATTEMPT_ID.test(attemptId))) throw fail("bad-format");
    if (it.target && !onMap(q, r)) throw fail("bad-format");
    const bank = it.aid && attemptId !== undefined ? await ctx.bank.fresh() : null;
    const parts = [item, ...(it.target ? [q, r] : []), ...(it.aid ? [attemptId] : [])];
    return operate(auth, "useItem", opId, parts, ["player", "pending"], async (c, pSnap, pend) => {
      const { t, R, now, bag } = c, p = pSnap.data();
      if (!p) throw fail("not-entered");
      takeItem(bag, item); // 後面只要拒絕，整筆交易取消，道具不會少
      if (it.aid) return { item, ...(await useAid(c, item, attemptId, p, pend, bank)) };
      if (it.target) return { item, ...(await useOnTile(c, item, q, r)) };
      if (it.energy) {
        eatFruit(bag, now, fruitPerDay);
        if (energyNow(p, now) >= ENERGY_MAX) throw fail("energy-full");
        const player = settleEnergy(p, now, it.energy);
        t.update(R.player, player);
        return { item, player };
      }
      if (item === "blessing") {
        if (p.blessUntil > now) throw fail("effect-active");
        const blessUntil = now + it.ms;
        t.update(R.player, { blessUntil });
        return { item, blessUntil };
      }
      const field = { petals: "extraChest", sluice: "openGate", scarf: "starBoost" }[item];
      if (bag[field]) throw fail("effect-active");
      bag[field] = it.questions ?? true;
      return { item };
    });
  }

  async function setHat(data, auth) {
    const me = studentOf(auth), R = refs(me), hat = isObj(data) ? data.hat : undefined;
    if (hat !== null && !HATS.includes(hat)) throw fail("bad-item");
    return ctx.tx(async (t) => {
      const [acc, bSnap, player] = await t.getAll(R.account, R.bag, R.player);
      checkSession(me, acc);
      const bag = loadBag(bSnap.data(), me);
      if (hat && !hatsOf(bag.seen).includes(hat)) throw fail("hat-locked");
      t.set(R.bag, { ...bag, hat });
      if (player.exists) t.update(R.player, { hat });
      return { hat };
    });
  }
  return { myBag, drawPrize, buyPack, useItem, setHat };
}
