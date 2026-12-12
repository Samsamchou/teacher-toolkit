import { scrypt, randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";

const run = promisify(scrypt);
const OPT = { N: 16384, r: 8, p: 1 };
const LEN = 32;

export async function hashPassword(password, salt = randomBytes(16).toString("base64")) {
  const buf = await run(password, Buffer.from(salt, "base64"), LEN, OPT);
  return { hash: buf.toString("base64"), salt };
}
export async function verifyPassword(password, hash, salt) {
  const want = Buffer.from(hash, "base64");
  const got = await run(password, Buffer.from(salt, "base64"), LEN, OPT);
  return want.length === got.length && timingSafeEqual(want, got);
}
// 票只給瀏覽器一次，資料庫只存雜湊
export const newTicket = () => randomBytes(32).toString("base64url");
export const hashTicket = (t) => createHash("sha256").update(t).digest("base64");
export function ticketMatches(ticket, stored) {
  if (!stored) return false;
  const a = Buffer.from(hashTicket(ticket)), b = Buffer.from(stored);
  return a.length === b.length && timingSafeEqual(a, b);
}
