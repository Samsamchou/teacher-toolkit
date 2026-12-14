import { HttpsError } from "firebase-functions/v2/https";
import { FRUIT_PER_DAY } from "../shared/items.js";

// 代碼 → [gRPC 狀態, 給學生／老師看的中文]
const TABLE = {
  "bad-format": ["invalid-argument", "輸入的格式不對，請檢查一下。"],
  "no-account": ["not-found", "找不到這個學號，請檢查或問老師。"],
  "wrong-password": ["permission-denied", "密碼不對，再試一次。"],
  "locked": ["resource-exhausted", "密碼錯太多次，先休息 5 分鐘，或請老師解鎖。"],
  "first-login-closed": ["failed-precondition", "首次登入還沒開放，請等老師開放。"],
  "bad-ticket": ["failed-precondition", "改密碼的時間過了，請重新登入。"],
  "in-progress": ["failed-precondition", "這個帳號剛剛已經有人用預設密碼登入，正在改密碼。如果不是你，請馬上告訴老師。"],
  "weak-password": ["invalid-argument", "新密碼是 eses 加 4 個數字，而且不能是 0000。"],
  "not-signed-in": ["unauthenticated", "請先登入。"],
  "not-student": ["permission-denied", "這個功能要用學生帳號登入。"],
  "session-ended": ["unauthenticated", "這次登入已經失效，請重新登入。"],
  "not-entered": ["failed-precondition", "請先進入地圖。"],
  "map-full": ["resource-exhausted", "地圖上沒有空地了，請告訴老師。"],
  "bad-avatar": ["invalid-argument", "沒有這個角色。"],
  "not-ownable": ["failed-precondition", "這裡不能佔領。"],
  "not-adjacent": ["failed-precondition", "只能選你的領地旁邊的土地。"],
  "protected": ["failed-precondition", "這位同學還在保護中，不能搶他的地。"],
  "low-energy": ["resource-exhausted", "能量不夠，休息一下再來。"],
  "max-level": ["failed-precondition", "這塊地已經是最高等級了。"],
  "no-attempt": ["not-found", "找不到這一題，請重新選一塊地。"],
  "no-mini": ["not-found", "這一場小遊戲已經結束了。"],
  "expired": ["deadline-exceeded", "這一題超過時間了，請重新選一塊地。"],
  // 道具
  "items-off": ["failed-precondition", "老師先把道具關起來了，等一下再用。"],
  "bad-item": ["invalid-argument", "沒有這個東西喔。"],
  "no-item": ["failed-precondition", "你現在沒有這個道具。"],
  "no-stars": ["failed-precondition", "星星還不夠，再答對幾題就可以抽獎了。"],
  "no-chest": ["failed-precondition", "現在沒有寶箱，佔領一塊地就會有一個。"],
  "no-coins": ["failed-precondition", "柚子幣還不夠，再收集一些吧。"],
  "daily-limit": ["resource-exhausted", "今天的抽獎次數用完了，明天再來。"],
  "op-used": ["already-exists", "這個動作剛剛已經做過了，請看看你的背包。"],
  "aid-used": ["failed-precondition", "這一題已經用過道具了，一題只能用一個。"],
  "need-question": ["failed-precondition", "這個道具要在作答的時候用。"],
  "before-only": ["failed-precondition", "這個道具要在出題之前先準備好。"],
  "question-open": ["failed-precondition", "還有一題沒答完，先完成那一題吧。"],
  "cant-help": ["failed-precondition", "這個道具幫不上這一題，先留著吧。"],
  "removed-choice": ["invalid-argument", "這個選項已經被刪掉了，選別的吧。"],
  "effect-active": ["failed-precondition", "這個效果還在，用完再用下一個。"],
  "energy-full": ["failed-precondition", "能量已經滿了，等一下再吃。"],
  "fruit-limit": ["resource-exhausted", `能量水果一天最多吃 ${FRUIT_PER_DAY} 個。這個幫你留著，明天再吃吧。`],
  "shielded": ["failed-precondition", "這塊地有圳水護盾，現在不能搶。"],
  "tile-full": ["failed-precondition", "這塊地的體力是滿的，不用補。"],
  "not-yours": ["failed-precondition", "這個道具只能用在自己的地。"],
  "not-far": ["failed-precondition", "這塊地不用火車票，直接選就可以了。"],
  "pass-active": ["failed-precondition", "你還有一張火車票正在使用，先去那塊地吧。"],
  "hat-locked": ["failed-precondition", "收集完一整套，才能戴這頂帽子。"],
  // 題庫、口說
  "no-question": ["failed-precondition", "現在沒有可以作答的題目，請告訴老師。"],
  "judging": ["aborted", "正在聽你的錄音，等一下再按一次。"],
  "no-such-question": ["not-found", "找不到這一題，請重新整理題庫。"],
  "not-ready": ["failed-precondition", "這一題還沒填完，或還沒試答正確，不能發布。"],
  "bad-media": ["invalid-argument", "這個檔案不能用。圖片請用 PNG、JPG、WebP；音檔請用 MP3、WAV、M4A、OGG；最大 10 MB。"],
  "no-voice": ["unavailable", "語音服務現在沒有回應，請等一下再試。"],
  "bad-units": ["invalid-argument", "沒有這個冊次或單元。"],
  "busy": ["aborted", "太多人同時在搶，請再按一次。"],
  "not-teacher": ["permission-denied", "這個 Google 帳號不是老師帳號。"],
  "no-class": ["not-found", "還沒有這個班級，請先建立帳號。"],
  "need-confirm": ["failed-precondition", "請輸入班級代號來確認重設地圖。"],
  // 線上小考
  "no-paper": ["not-found", "找不到這份考卷，請告訴老師。"],
  "test-closed": ["failed-precondition", "這份小考還沒開放，或已經關閉了。"],
  "test-over": ["failed-precondition", "這份小考已經過了截止時間。"],
  "bad-until": ["invalid-argument", "截止時間要在 10 分鐘後到 60 天內。"],
  "test-no-tries": ["failed-precondition", "這份小考的次數用完了。"],
  "no-run": ["not-found", "找不到這份試卷，請重新整理。"],
  "test-done": ["failed-precondition", "這份試卷已經交出去了。"],
  "test-time-up": ["failed-precondition", "時間到了，試卷已經自動交出去。"],
  "internal": ["internal", "系統出了一點問題，請再試一次。"],
};

export const fail = (code, extra = {}) => {
  const [status, message] = TABLE[code] ?? TABLE.internal;
  return new HttpsError(status, message, { code, ...extra });
};
export const isFail = (e) => e instanceof HttpsError;
// Firestore 交易搶不到鎖：ABORTED(10)、DEADLINE(4)、UNAVAILABLE(14)
export const isContention = (e) => [4, 10, 14].includes(e?.code);
