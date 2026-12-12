// 背包的資料：向後端拿、送出動作、答題後在這台電腦上自己更新。真正的判定都在後端。
import { call } from "../../common/api.js";
import { serverNow } from "../../common/clock.js";
import { STARS_PER_DRAW, DRAWS_PER_DAY, PITY } from "@shared/items.js";

const EMPTY = { stars: 0, coins: 0, chests: 0, items: {}, seen: {}, drawsLeft: DRAWS_PER_DAY, pityLeft: PITY, armed: null, extraChest: false, openGate: false, starBoost: 0, pass: null, hat: null, hats: [], off: false, fruitLeft: null };
const LOST = new Set(["network", "server-error"]); // 沒收到回應：不知道有沒有做成
const opId = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => "abcdefghijklmnopqrstuvwxyz012345"[b & 31]).join("");
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

export function createStore({ onChange }) {
  let bag = EMPTY, state = "idle", busy = false, loading = null, version = 0;
  const kept = new Map(); // 沒收到回應的動作 → 編號。同一個動作再按一次會用同一個編號，後端不會做兩次
  const set = (b) => { bag = { ...EMPTY, ...b, fruitLeft: b.fruitLeft ?? null }; version++; state = "ready"; onChange(); };
  const patch = (x) => { bag = { ...bag, ...x }; version++; onChange(); };

  function load() {
    return (loading ??= (async () => {
      const v = version;
      try {
        const { bag: b } = await call("myBag");
        if (v === version) set(b); else { state = "ready"; loading = null; return load(); } // 讀取期間又有新的動作：再讀一次才準
        return true;
      } catch (e) { if (state !== "ready") state = "failed"; onChange(); throw e; } finally { loading = null; }
    })());
  }
  /** 會改變背包的動作：一次只做一個；連按兩下只算一次（傳回 null）。斷線時自動用同一個編號重送一次 */
  async function act(name, args = {}) {
    if (busy) return null;
    busy = true; onChange();
    const sig = name + JSON.stringify(args), id = name === "setHat" ? undefined : kept.get(sig) ?? opId();
    if (id) kept.set(sig, id);
    try {
      for (let n = 0; ; n++) {
        try {
          const res = await call(name, id ? { ...args, opId: id } : args);
          kept.delete(sig); if (res.bag) set(res.bag); return res;
        } catch (e) {
          if (LOST.has(e.code) && n < 1) { await wait(800); continue; }
          if (!LOST.has(e.code)) { kept.delete(sig); load().catch(() => {}); } // 被拒絕：背包可能和畫面不一樣，重新讀
          throw e;
        }
      }
    } finally { busy = false; onChange(); }
  }
  return {
    load, act, patch,
    get bag() { return bag; }, get state() { return state; }, get busy() { return busy; },
    /** 老師的開關（班級資料即時通知） */
    setOff(off) { if (bag.off !== off) patch({ off }); },
    pass() { return !bag.off && bag.pass?.until > serverNow() ? bag.pass : null; },
    armed() { return bag.off ? null : bag.armed; },
    canDraw() { return !bag.off && bag.stars >= STARS_PER_DRAW && bag.drawsLeft > 0; },
    /** 出題了：準備好的道具已經用在這一題 */
    started(data) { if (data.aid && data.aid === bag.armed) patch({ armed: null }); else if (data.aid === "honey" || (bag.armed && !bag.off)) load().catch(() => {}); },
    /** 答完一題 */
    answered(res) {
      const l = res.loot; if (!l) return;
      const p = { stars: l.starsTotal, chests: l.chestsTotal };
      if (!bag.off) {
        if (bag.starBoost > 0) p.starBoost = bag.starBoost - 1;
        if (res.captured) { p.extraChest = false; if (l.bonusTile) p.openGate = false; }
      }
      const t = res.captured && res.tile; if (t && bag.pass && bag.pass.q === t.q && bag.pass.r === t.r) p.pass = null;
      if (res.aidBack) { if (bag.armed) load().catch(() => {}); else p.armed = "honey"; }
      patch(p);
    },
  };
}
