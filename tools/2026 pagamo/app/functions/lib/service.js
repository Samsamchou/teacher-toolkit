// 把資料庫、時鐘、地圖、題庫組起來；測試可以換掉其中任何一個
import { randomInt } from "node:crypto";
import { fail, isFail, isContention } from "./errors.js";
import { parseEmails } from "./guard.js";
import { accountApi } from "./accounts.js";
import { gameApi } from "./game.js";
import { itemApi } from "./itemApi.js";
import { teacherApi } from "./teacher.js";
import { bankApi } from "./bankApi.js";
import { testApi } from "./testApi.js";
import { miniApi } from "./miniApi.js";
import { createBank } from "./bank.js";
import { SCHOOL_YEAR } from "../shared/rules.js";
import { FRUIT_PER_DAY } from "../shared/items.js";

const YEAR_CACHE_MS = 60000;

// questions＝固定題庫（測試用）；seed＝第一次使用時搬進資料庫的題目；bulk＝大批匯入的題目（翰林光碟題庫，版本號變了才匯入一次）；voice＝{judge, speak}；media＝{save, ok}
export function createService({ db, auth, world, questions, seed, papers = [], practice = [], bulk = null, voice = {}, media = null, teacherEmails, now = Date.now, random = randomInt, fruitPerDay = FRUIT_PER_DAY, log = console }) {
  let cache = null;
  const ctx = {
    db, auth, world, bank: createBank({ db, questions, seed, papers, practice, bulk, log }), papers, voice, media, log, now, randomInt: random, fruitPerDay,
    teacherEmails: () => parseEmails(typeof teacherEmails === "function" ? teacherEmails() : teacherEmails),
    async year() {
      if (!cache || Math.abs(now() - cache.at) > YEAR_CACHE_MS)
        cache = { at: now(), year: (await db.doc("config/app").get()).get("year") ?? SCHOOL_YEAR };
      return cache.year;
    },
    // 全班同時搶同一塊地時多試幾次
    tx: (fn) => db.runTransaction(fn, { maxAttempts: 12 }),
  };
  const api = { ...accountApi(ctx), ...gameApi(ctx), ...itemApi(ctx), ...teacherApi(ctx), ...bankApi(ctx), ...testApi(ctx), ...miniApi(ctx) };
  const out = {};
  for (const [name, fn] of Object.entries(api))
    out[name] = async (data, authCtx, meta = {}) => {
      try { return await fn(data ?? {}, authCtx, meta); } catch (e) {
        if (isFail(e)) throw e;
        if (isContention(e)) { log.warn(`${name}: busy (${e.code})`); throw fail("busy"); }
        log.error(`${name}: ${e?.stack ?? e}`); // 只記錯誤本身，不記傳入資料
        throw fail("internal");
      }
    };
  return out;
}
