// 正式站的 Firebase 網頁設定。現在是佔位；部署時才填入（apiKey 是公開識別碼，不是密碼）。
// 本機（localhost、網址沒有 ?prod）不會用到這個檔案。
export const firebaseConfig = {
  apiKey: "AIzaSyDtPxalTZzAKG2MUTXPn846gfKVsSW80Tc",
  authDomain: "hwg6u02ouch.firebaseapp.com",
  projectId: "hwg6u02ouch",
  appId: "1:134621132561:web:556ecb03a73000e9a0feb0",
  // App Check（reCAPTCHA Enterprise）的 site key；填了才會啟用，也要在 functions/.env 設 ENFORCE_APP_CHECK=true
  appCheckSiteKey: "",
};
export const isConfigured = () => Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
