// 進地圖、出題、判分、佔領
import { unitsNow } from "./bank.js";
import { fail } from "./errors.js";
import { studentOf, checkSession, isObj, ATTEMPT_ID } from "./guard.js";
import { settleEnergy } from "./energy.js";
import { boardOf, blank, isLive, isProtected, isShielded, paidOf, tileView } from "./board.js";
import { loadBag, giveBack, passOf, rewardOf } from "./items.js";
import { explainOf, withExplain, mistakesOf } from "./questions.js";
import { poolOf } from "./bank.js";
import { canSpeak, schoolDay, speakApi } from "./speakApi.js";
import { FieldValue } from "./deps.js";
import { TYPES, HONEY_HIT, grade, answerOk } from "../shared/qtypes.js";
import { key, neighbors, distance } from "../shared/hex.js";
import { ENERGY_MAX, ENERGY_COST, ENERGY_REFUND, MAX_LEVEL, TILE_HP, AVATARS, maxHp, energyNow } from "../shared/rules.js";

export { isProtected, tileView };
const MISTAKE_SCAN = 2000; // 錯題本一次最多看幾筆作答紀錄

export function gameApi(ctx) {
  const { db, world } = ctx;
  const { classRef, refs, playerRef, tileRef, around, newQuestion, questionReply } = boardOf(ctx);
  const cluster = (c) => [[c.q, c.r], ...around(c.q, c.r)].filter(([q, r]) => world.ownable(q, r));

  // 原本的起點被佔走時，找最近的空地；盡量不壓到其他座號的起點
  async function findHome(me) {
    const spawn = world.SPAWNS[me.seat];
    const snap = await classRef(me).collection("tiles").select("owner").get();
    const taken = new Set(snap.docs.filter((d) => d.get("owner")).map((d) => d.id));
    const kept = new Set(world.SPAWNS.flatMap((s, seat) => (s && seat !== me.seat ? cluster(s).map(([q, r]) => key(q, r)) : [])));
    let best = null;
    for (const t of world.TILES.values()) {
      if (!world.ownable(t.q, t.r) || taken.has(key(t.q, t.r))) continue;
      const around = cluster(t).map(([q, r]) => key(q, r));
      const free = around.filter((k) => !taken.has(k)).length;
      const clean = free === 7 && !around.some((k) => kept.has(k)) ? 1 : 0;
      const d = distance([t.q, t.r], [spawn.q, spawn.r]);
      if (!best || clean > best.clean || (clean === best.clean && (free > best.free || (free === best.free && d < best.d))))
        best = { q: t.q, r: t.r, free, clean, d };
    }
    if (!best) throw fail("map-full");
    return { q: best.q, r: best.r };
  }

  async function enterGame(_data, auth) {
    const me = studentOf(auth), R = refs(me);
    if (!world.SPAWNS[me.seat]) throw fail("not-student");
    let home = { q: world.SPAWNS[me.seat].q, r: world.SPAWNS[me.seat].r };
    for (let i = 0; i < 8; i++) {
      const out = await ctx.tx(async (t) => {
        const spots = cluster(home), now = ctx.now();
        const [acc, player, cls, pend, bag, ...tiles] = await t.getAll(R.account, R.player, R.cls, R.pending, R.bag, ...spots.map(([q, r]) => tileRef(me, q, r)));
        checkSession(me, acc);
        // 還沒答完的題目（只給位置和期限，不給題目）：重新整理網頁後畫面才知道可以「繼續剛才那一題」
        const d = pend.data();
        const pending = isLive(d, now) ? { q: d.q, r: d.r, expiresAt: d.expiresAt } : null;
        if (player.exists) return { player: player.data(), pending };
        if (cls.get("resettingUntil") > now) throw fail("busy");
        if (tiles[0].get("owner")) return { taken: true };
        const mine = spots.filter((_, j) => !tiles[j].get("owner"));
        for (const [q, r] of mine)
          t.set(tileRef(me, q, r), { ...blank(q, r), owner: me.uid, seat: me.seat, updatedAt: now });
        const p = { sid: me.sid, seat: me.seat, avatar: null, energy: ENERGY_MAX, energyAt: now, tiles: mine.length,
          correct: 0, answered: 0, joinedAt: now, home, hat: bag.get("hat") ?? null, blessUntil: 0, sv: me.sv };
        t.set(R.player, p);
        return { player: p };
      });
      if (out.player) return { player: { uid: me.uid, ...out.player }, pending: out.pending ?? null };
      home = await findHome(me);
    }
    throw fail("busy");
  }

  async function setAvatar(data, auth) {
    const me = studentOf(auth), R = refs(me), avatar = data?.avatar;
    if (!AVATARS.includes(avatar)) throw fail("bad-avatar");
    return ctx.tx(async (t) => {
      const [acc, player] = await t.getAll(R.account, R.player);
      checkSession(me, acc);
      if (!player.exists) throw fail("not-entered");
      t.update(R.player, { avatar });
      return { avatar };
    });
  }

  async function startQuestion(data, auth) {
    const me = studentOf(auth), R = refs(me);
    const { q, r } = isObj(data) ? data : {};
    if (!Number.isInteger(q) || !Number.isInteger(r) || !world.TILES.has(key(q, r))) throw fail("bad-format");
    if (!world.ownable(q, r)) throw fail("not-ownable");
    const { live, all } = await ctx.bank.fresh();
    // 有口說題、瀏覽器有麥克風、評分服務開著，才看今天全校用了幾次
    const mic = !!ctx.voice?.judge && data.mic !== false && live.some((x) => x.type === "speak");
    const school = mic ? (await schoolDay(db, ctx.now()).get()).get("speak") ?? 0 : 0;
    return ctx.tx(async (t) => {
      const now = ctx.now();
      const [acc, pSnap, pend, cls, bSnap, sSnap, tSnap, ...near] = await t.getAll(R.account, R.player, R.pending, R.cls, R.bag, R.speak, tileRef(me, q, r),
        ...around(q, r).map(([a, b]) => tileRef(me, a, b)));
      checkSession(me, acc);
      if (!pSnap.exists) throw fail("not-entered");
      const p = pSnap.data(), old = pend.data(), tile = tSnap.data() ?? blank(q, r);
      // 重新整理網頁：同一塊地、還沒過期 → 同一題，不再扣能量
      const same = isLive(old, now) && old.q === q && old.r === r ? old.x ?? all.get(old.questionId) : null;
      if (same) return questionReply(me, old, tile, energyNow(p, now), same);
      const pool = poolOf(live, { grade: Number(me.sid[0]), units: unitsNow(cls, ctx.now()), typesOff: cls.get("typesOff"), cats: cls.get("cats"), speakOk: mic && canSpeak(sSnap.data(), now, school) });
      if (!pool.length) throw fail("no-question");

      const bag = loadBag(bSnap.data(), me), off = cls.get("itemsOff") === true; // 道具關閉時：準備好的道具、火車票都先不算，也不消耗
      const mode = tile.owner === me.uid ? "train" : tile.owner ? "attack" : "claim";
      if (mode === "train") {
        if (tile.level >= MAX_LEVEL) throw fail("max-level");
      } else {
        const pass = off ? null : passOf(bag, now);
        if (!near.some((s) => s.get("owner") === me.uid) && !(pass?.q === q && pass?.r === r)) throw fail("not-adjacent");
        if (mode === "attack") {
          if (isShielded(tile, now)) throw fail("shielded");
          if (isProtected((await t.get(playerRef(me, tile.owner))).data(), now)) throw fail("protected");
        }
      }
      // 上一題放著沒答：龍眼蜜還沒打到，還給學生；其他輔助道具跟著那一題結束
      const honeyBack = !!old?.attemptId && old.aid === "honey";
      if (honeyBack) giveBack(bag, "honey");
      const aid = off ? null : bag.armed;
      if (aid) bag.armed = null;

      const paid = aid === "rice" ? 0 : ENERGY_COST, have = energyNow(p, now);
      if (have < paid) throw fail("low-energy", { energy: have, need: paid });
      const d = { uid: me.uid, classDoc: me.classDoc, q, r, mode, owner: tile.owner, ...newQuestion(old?.recent ?? [], now, pool), aid, paid };
      const e = settleEnergy(p, now, -paid);
      t.update(R.player, e);
      t.set(R.pending, d);
      if (aid || honeyBack) t.set(R.bag, bag);
      return questionReply(me, d, tile, e.energy);
    });
  }

  async function submitAnswer(data, auth) {
    const me = studentOf(auth), { attemptId, choice } = isObj(data) ? data : {}, answer = isObj(data) ? data.answer ?? choice : undefined; // choice＝第一版網頁送的
    const flat = Number.isInteger(answer) || (Array.isArray(answer) && answer.length <= 20 && answer.every((v) => Number.isInteger(v) || (typeof v === "string" && v.length <= 60)));
    if (typeof attemptId !== "string" || !ATTEMPT_ID.test(attemptId) || !flat) throw fail("bad-format");
    const { all } = await ctx.bank.fresh();
    return finish(me, { attemptId, answer, key: Number.isInteger(answer) ? answer : JSON.stringify(answer), all });
  }

  // 每題被答過幾次、對幾次（老師在題庫看）。交易可能重跑，所以等交易成功後才記；記失敗不影響學生
  async function finish(me, o) {
    let fresh = null;
    const out = await ctx.tx((t) => { fresh = null; return settle(t, me, { ...o, note: (id, ok) => { fresh = { id, ok }; } }); });
    if (fresh) await db.doc(`qstats/${fresh.id}`).set({ answered: FieldValue.increment(1), right: FieldValue.increment(fresh.ok ? 1 : 0) }, { merge: true }).catch((e) => ctx.log.warn(`qstats: ${e?.message}`));
    return out;
  }

  /** 結算一題（每種題型都走這裡）。verdict＝口說的 AI 評分 {ok, score, heard}；key＝分辨「同一個答案重送」；also(t)＝要一起寫的資料 */
  async function settle(t, me, { attemptId, answer, key, verdict = null, all = null, also = null, note: tell }) {
      const R = refs(me), aRef = db.doc(`attempts/${attemptId}`), now = ctx.now();
      const [acc, pSnap, pend, cls, bSnap, done, sSnap] = await t.getAll(R.account, R.player, R.pending, R.cls, R.bag, aRef, R.speak);
      checkSession(me, acc);
      if (done.exists) { // 重送：回傳第一次的結果，不重算
        if (done.get("uid") !== me.uid) throw fail("no-attempt");
        // 改版前的紀錄沒有詳細解答：用題庫補上，畫面才不會缺一塊
        return withExplain(done.get("result"), all?.get(done.get("questionId")), done.get("order"));
      }
      if (!pSnap.exists) throw fail("not-entered");
      const d = pend.data(), p = pSnap.data();
      if (d?.attemptId !== attemptId) throw fail("no-attempt");
      if (!verdict && d.expiresAt <= now) throw fail("expired"); // 口說在開始評分前就檢查過了
      const x = d.x ?? all?.get(d.questionId);
      if (!x) throw fail("no-attempt");
      if (!verdict && !answerOk(x, d.order, answer)) throw fail("bad-format");

      const pickOne = Number.isInteger(answer), { ok: correct, parts = [] } = verdict ?? grade(x, d.order, answer), heard = verdict ? { score: verdict.score, heard: verdict.heard } : {};
      const aid = d.aid ?? null, first = d.retryChoice ?? null; // 螺溪石硯：第一次送出的答案
      if (aid === "inkstone" && !correct) {
        // 第一次答錯：只說「再試一次」，不給答案和解說，也不記錄。同一個答案重送＝同樣的回應
        const removed = pickOne ? [answer] : [];
        if (first === null) { t.update(R.pending, { retryChoice: key, removed, judging: 0, heard }); also?.(t, sSnap.data()); return { retry: true, removed, ...heard }; }
        if (first === key) return { retry: true, removed, ...heard };
      }
      if (pickOne && d.removed?.includes(answer)) throw fail("removed-choice");

      const bag = loadBag(bSnap.data(), me), off = cls.get("itemsOff") === true;
      const tRef = tileRef(me, d.q, d.r);
      // 答對才需要再確認「還貼著自己的地」：作答時旁邊的地可能被同學搶走
      const spots = correct && d.mode !== "train" ? around(d.q, d.r) : [];
      const [tSnap, ...near] = await t.getAll(tRef, ...spots.map(([a, b]) => tileRef(me, a, b)));
      const pass = off ? null : passOf(bag, now), byPass = pass?.q === d.q && pass?.r === d.r; // 火車票：這塊地不用相鄰
      const tile = tSnap.data() ?? blank(d.q, d.r);
      const hit = TYPES[x.type].hit + (aid === "honey" ? HONEY_HIT : 0);
      let captured = false, leveled = false, note = null, next = tile, victimRef = null, victim = null;

      if (correct) {
        if (tile.owner !== d.owner) note = "taken"; // 作答時土地換了主人：不扣血
        else if (d.mode !== "train" && !byPass && !near.some((n) => n.get("owner") === me.uid)) note = "not-adjacent"; // 旁邊已經沒有自己的地
        else if (d.mode === "attack" && isShielded(tile, now)) note = "shielded"; // 作答時對方放了圳水護盾
        else if (d.mode === "attack") {
          victimRef = playerRef(me, tile.owner);
          victim = (await t.get(victimRef)).data() ?? null;
          if (isProtected(victim, now)) note = "protected";
        } else if (d.mode === "train" && tile.level >= MAX_LEVEL) note = "max-level";
        if (!note) {
          const goal = d.mode === "train" ? TILE_HP : maxHp(tile.level);
          const sum = (tile.hits?.[me.uid] ?? 0) + hit;
          if (sum < goal) next = { ...tile, hits: { ...tile.hits, [me.uid]: sum } };
          else if (d.mode === "train") {
            const { [me.uid]: _used, ...others } = tile.hits ?? {};
            leveled = true;
            next = { ...tile, level: tile.level + 1, hits: others };
          } else {
            captured = true;
            next = { ...blank(d.q, d.r), owner: me.uid, seat: me.seat }; // 全新的地：傷害、護盾都清掉
          }
        }
      }
      // 獎勵：星星、寶箱、開閘多一塊地。道具關閉時都沒有，效果也不消耗
      const free = spots.filter((_, i) => !near[i].get("owner"));
      const gain = off ? { stars: 0, chests: 0, bonusTile: null } : rewardOf(bag, { correct, captured, free, base: TYPES[x.type].stars }, ctx.randomInt);
      const aidBack = aid === "honey" && (!correct || !!note); // 龍眼蜜沒打到：留到下一題
      if (aidBack) giveBack(bag, aid);
      const got = [captured && d, gain.bonusTile].filter(Boolean);
      if (bag.pass && got.some((g) => g.q === bag.pass.q && g.r === bag.pass.r)) bag.pass = null;

      // 能量只退「這一題真的付過的」：免費的題目答對不退，苦瓜答錯全退
      const paid = paidOf(d), back = correct ? Math.min(ENERGY_REFUND, paid) : aid === "bittermelon" ? paid : 0;
      const player = { ...settleEnergy(p, now, back), tiles: p.tiles + got.length,
        correct: p.correct + (correct ? 1 : 0), answered: p.answered + 1 };
      const result = { correct, answerIndex: pickOne ? d.order.indexOf(x.answer) : -1, explainZh: x.explainZh ?? "", explainEn: x.explainEn ?? "", hit: correct && !note ? hit : 0,
        ...explainOf(x, d.order, verdict ? null : { answer, parts }), ...heard, tile: tileView(next, me.uid), captured, leveled, note, player,
        loot: { stars: gain.stars, chests: gain.chests, starsTotal: bag.stars, chestsTotal: bag.chests, bonusTile: gain.bonusTile }, aid, aidBack };

      if (next !== tile) t.set(tRef, { ...next, updatedAt: now });
      if (gain.bonusTile) {
        const { q, r } = gain.bonusTile;
        t.set(tileRef(me, q, r), { ...blank(q, r), owner: me.uid, seat: me.seat, updatedAt: now });
      }
      if (captured && victim) t.update(victimRef, { tiles: Math.max(0, victim.tiles - 1) });
      t.update(R.player, player);
      t.update(R.pending, { attemptId: null, x: null, aid: null, removed: [], retryChoice: null, judging: 0 });
      if (!off || aidBack) t.set(R.bag, bag);
      t.create(aRef, { uid: me.uid, sid: me.sid, classDoc: me.classDoc, questionId: x.id, type: x.type, q: d.q, r: d.r, mode: d.mode,
        answer: pickOne ? d.order[answer] : answer ?? null, choice: pickOne ? answer : null, order: d.order, correct, at: now, aid, firstChoice: first, result });
      also?.(t, sSnap.data()); tell(x.id, correct);
      return result;
  }
  // 錯題本：只讀自己的作答紀錄（uid 來自登入憑證），只取三個欄位，不扣能量
  async function myMistakes(_data, auth) {
    const me = studentOf(auth), R = refs(me);
    checkSession(me, await R.account.get());
    const snap = await db.collection("attempts").where("uid", "==", me.uid).select("questionId", "correct", "at").limit(MISTAKE_SCAN).get();
    return { items: mistakesOf(snap.docs.map((d) => d.data()), (await ctx.bank.fresh()).all) };
  }
  return { enterGame, setAvatar, startQuestion, submitAnswer, myMistakes, ...speakApi(ctx, { finish }) };
}
