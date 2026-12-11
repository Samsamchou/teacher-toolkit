---
rdq_version: 1
edition: claude-code
task: 第二集講解段 v2：放慢＋I／He／She 對照＋動詞表完整句
domain: video
date: 2026-12-11
status: confirmed
telemetry: { mode: lite, rounds: 1, questions: 3, q4_adopted: 5, revisions: 0 }
downstream: self
---

# RDQ 需求規格：第二集講解段 v2

> 2026-12-11 老師「照這份開始」→ confirmed。

## 已確認（老師：1A、2B、3C；建議①–⑤全採）
- 老師回饋：v1 前三段（回顧、Ken 午餐 haves、魔法雪人）太快；回顧改成 I 句與 He／She 句同畫面對照；動詞表 have／has 要完整句。
- 圖示（1A）：Codex 畫一組**原創**圓形扁平頭像——I＝小孩手指自己、He＝手指向男生、She＝手指向女生（0 元；不使用老師給的參考圖本身）。
- 對照 6 組（2B）：I get up／**He gets up**、I take a shower／**He takes a shower**、I go to school／**He goes to school**、I go home／**She goes home**、I do my homework／**She does her homework**、I have lunch／**He has lunch**。
- 放慢（3C）：停頓拉長，每組對照**念兩次**（I 句 → He／She 句 → 再一次）。
- ① 出場順序：左 I 句先出、停 1 秒 → 右 He／She 句滑入 → 火苗飛到字尾、s／es 變紅。
- ② 動詞表改兩欄完整句（I 句 → He／She 句），太擠就分兩頁。
- ③ 每組後加中文小卡，例如「主詞是 he → get 要加 s」。
- ⑤ Ken 午餐、魔法雪人兩段放慢，每個新畫面先空 1 秒再念。

## 待確認假設
- 老師寫的「He does her homework」視為筆誤 → 用 **She does her homework**。
- 第 6 組「I have lunch／He ___ lunch?」放在對照段最後，直接接到 haves 打叉 → 魔法雪人變 has（取代 v1 的 Ken 午餐畫面），不提前揭曉 has。
- 動詞表 5 列：get up、take a shower、go home、do my homework、have lunch（go to school 只在對照段）。
- 配音聲音、速度不變（0.8 倍）；I 句用 Ken 的聲音、He／She 句用旁白。
- 問句段（What time does he get up?）與 KEN'S DAY 轉場照 v1 不改。

## 本次不納入
- 故事段、KIE 動作鏡頭（講解 v2 通過後才做）。

## 片長（④）
- 講解段 1:28 → 約 **3:00**（念兩次＋小卡＋停頓，比原估 2:30 長）；全片約 6:15。

## 一段式需求規格
重做第二集講解段 v2（`output/verb-s-es-ies-ep2/`）：開頭回顧改成 6 組 I／He／She 同畫面對照（get up、take a shower、go to school、go home、do my homework→**She does her homework**、have lunch→He ___ lunch? 接 haves 打叉與魔法雪人 has），每組左邊 I 句先出、停 1 秒、右邊 He／She 句滑入、火苗飛到字尾變紅、加中文小卡、整組念兩次；I／He／She 用 Codex 新畫的原創指人頭像（0 元）；Ken 午餐與魔法雪人段每個新畫面先空 1 秒；動詞表改兩欄完整句（必要時兩頁）；問句段照舊。講解段約 3:00，輸出試片＋720p 給老師看。

## 驗收條件
- [ ] 6 組對照同畫面、圖示清楚、每組念兩次
- [ ] 動詞表每列都是完整句，has 那列 I have lunch. → He has lunch.
- [ ] 老師看過講解試片 v2 覺得速度合適
