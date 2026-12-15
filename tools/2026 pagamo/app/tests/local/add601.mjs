// 本機模擬器才用：加一個 601 班 1–2 號（密碼 eses1234），測六年級地圖抽題（HWG7）用
import { initializeApp, getFirestore, getAuth } from "../../functions/lib/deps.js";
import { createService } from "../../functions/lib/service.js";
import * as world from "../../functions/shared/world.js";
import { QUESTIONS } from "../../functions/data/questions.js";
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error("只能在本機模擬器執行");
initializeApp({ projectId: "demo-ershui-land" });
const svc = createService({ db: getFirestore(), auth: getAuth(), world, seed: QUESTIONS, teacherEmails: "teacher@example.com" });
const T = { uid: "teacher", token: { email: "teacher@example.com", email_verified: true, firebase: { sign_in_provider: "google.com" } } };
await svc.teacherCreateAccounts({ cls: "601", seats: [1, 2] }, T);
await svc.teacherFirstLogin({ cls: "601", minutes: 120 }, T);
for (const s of ["60101", "60102"]) { const { ticket } = await svc.studentLogin({ sid: s, password: "eses0000" }); await svc.changePassword({ sid: s, ticket, newPassword: "eses1234" }); }
console.log("601 班 1–2 號好了（eses1234）");
