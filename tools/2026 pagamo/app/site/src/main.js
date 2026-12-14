// 學生端入口：標題 → 登入 →（第一次改密碼）→ 遊戲
import { onUser, signInStudent, signOutAll } from "./common/api.js";
import { syncClock } from "./common/clock.js";
import { loginView, changeView } from "./student/login.js";
import { mountScene } from "./student/scene.js";
import { startMap } from "./student/mapctl.js";
import { startTitle } from "./student/title.js";
import { startGame } from "./student/game.js";
import { initSound } from "./student/sound.js";
import { initDevice } from "./common/device.js";
import { soundButton } from "./student/soundbtn.js";

const app = document.getElementById("app");
let game = null, notice = "", lastSid = "", title = null;

const memory = { // 只留在這個分頁
  set: (v) => { try { sessionStorage.setItem("land-last", JSON.stringify(v ?? null)); } catch { /* 略過 */ } },
  get: () => { try { return JSON.parse(sessionStorage.getItem("land-last")); } catch { return null; } },
};

async function onSession(r) {
  memory.set(r.lastLoginAt);
  try { await signInStudent(r.token); } catch (e) { e.code = "signed-in-failed"; throw e; }
}
function showLogin(text = "") {
  title ??= startTitle();
  app.replaceChildren(loginView({ notice: text, sid: lastSid, onSession,
    onMustChange: (sid, ticket) => app.replaceChildren(changeView({ sid, ticket, onSession, onBack: (t) => { lastSid = t ? sid : ""; showLogin(t); } })) }));
  lastSid = "";
}

mountScene(document.getElementById("scene"));
initDevice();
initSound(); // 第一次按滑鼠或鍵盤之後才會真的出聲
document.body.append(soundButton());
syncClock();
let mapOn = false;
const loadMap = () => { if (!mapOn) { mapOn = true; startMap(document.getElementById("map")); } };

onUser((user, claims) => {
  game?.stop(); game = null;
  if (!user) { document.body.classList.remove("in"); showLogin(notice); notice = ""; return title.preload(loadMap); }
  if (claims.role !== "student") { notice = "這裡要用學生的學號登入。"; return signOutAll(); }
  title?.stop(); title = null;
  document.body.classList.add("in");
  loadMap();
  game = startGame({ app, user, claims, lastLogin: memory.get(),
    onLogout: () => { memory.set(null); notice = ""; signOutAll(); },
    onExpired: (t) => { memory.set(null); notice = t; signOutAll(); } });
});
