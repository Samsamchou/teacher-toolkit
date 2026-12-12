// 題目的圖片和音檔：存到這個專案的 Storage。檔名用內容算出來（同一個檔案只存一份），網址帶一段猜不到的權杖，
// 只有拿到題目的人才知道網址；資料夾本身不公開，也不能列出來。
import { createHash, randomBytes } from "node:crypto";
import { fail } from "./errors.js";

export const MAX_BYTES = 10 * 1024 * 1024;
const at = (b, i, s) => b.subarray(i, i + s.length).equals(Buffer.from(s, "latin1"));
/** 看檔案內容判斷種類，不相信檔名。回傳 [副檔名, MIME]，不認得就 null */
export function sniff(b) {
  if (at(b, 0, "\x89PNG\r\n\x1a\n")) return ["png", "image/png"];
  if (at(b, 0, "\xff\xd8\xff")) return ["jpg", "image/jpeg"];
  if (at(b, 0, "RIFF") && at(b, 8, "WEBP")) return ["webp", "image/webp"];
  if (at(b, 0, "RIFF") && at(b, 8, "WAVE")) return ["wav", "audio/wav"];
  if (at(b, 0, "ID3") || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return ["mp3", "audio/mpeg"];
  if (at(b, 0, "OggS")) return ["ogg", "audio/ogg"];
  if (at(b, 4, "ftypM4A") || at(b, 4, "ftypmp42") || at(b, 4, "ftypisom")) return ["m4a", "audio/mp4"];
  return null;
}
export function storageMedia({ bucket, host = "https://firebasestorage.googleapis.com" }) {
  const base = `${host}/v0/b/${bucket.name}/o/bank%2F`;
  return {
    ok: (url) => url.startsWith(base) && /^[\w.]+\?alt=media&token=[\w-]+$/.test(url.slice(base.length)),
    async save(buf) {
      const kind = buf.length > 100 && buf.length <= MAX_BYTES ? sniff(buf) : null;
      if (!kind) throw fail("bad-media");
      const name = `${createHash("sha256").update(buf).digest("hex").slice(0, 32)}.${kind[0]}`, f = bucket.file(`bank/${name}`);
      let token = (await f.exists())[0] ? (await f.getMetadata())[0].metadata?.firebaseStorageDownloadTokens?.split(",")[0] : null;
      if (!token) {
        token = randomBytes(18).toString("base64url");
        await f.save(buf, { resumable: false, metadata: { contentType: kind[1], cacheControl: "public, max-age=31536000, immutable", metadata: { firebaseStorageDownloadTokens: token } } });
      }
      return { url: `${base}${name}?alt=media&token=${token}` };
    },
  };
}
