// firebase-admin 的唯一入口，測試也從這裡拿，避免載入兩份
export { initializeApp, getApps } from "firebase-admin/app";
export { getFirestore, FieldValue } from "firebase-admin/firestore";
export { getStorage } from "firebase-admin/storage";
export { getAuth } from "firebase-admin/auth";
export { HttpsError } from "firebase-functions/v2/https";
