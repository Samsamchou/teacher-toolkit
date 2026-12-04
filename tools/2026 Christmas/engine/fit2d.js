// fit2d.js — 字幕下移後每頁找構圖（12/03）：鏡頭位置不動或往前推近，搜尋視角倍率 fk、看的高度 dy，讓人物整段最大、外框在字幕上緣 10 px 以上。
//   python -X utf8 -I probe2d.py fit2d.js L01 "window.FIT_LIM={top:60}"
//   第 9 句（門和星星要完整、只量首幀）："window.FIT_LIM={top:60,door:true,doorTop:45,ts:[0.55],dolly:[0,2,4,6,8],fk0:0.6,fk1:1.6}"
//   回傳 best[]：dz 推近公尺、fk（新 fov＝舊 fov×fk）、dy（看的高度加多少）、kidMinH 人物外框最小高度。
(async () => {
  // 每頁找構圖：鏡頭位置不動，只調視角（放大）和看的高度，讓人物整段最大、腳在字幕上緣 10 px 以上 / zoom + tilt search per page
  const THREE = await import('three'); const LIM = window.FIT_LIM, recs = []; const st = (await coverCheck(1)).subTop; if (LIM.bottom == null) LIM.bottom = st - 10;
  const wbox = (root) => { const box = new THREE.Box3(); root.traverse(o => { if (!o.visible || /-face$|-backcover$|shadow|^sky-/.test(o.name)) return; if (o.isSkinnedMesh) { o.computeBoundingBox(); box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } else if (o.isMesh) box.expandByObject(o); }); return box; };
  const TS = LIM.ts || Array.from({ length: Math.floor(DUR / 0.5) + 1 }, (_, i) => i * 0.5);
  for (const t of TS) { await renderFrame(t); const r = { p: CAMNOW.p.clone(), l: CAMNOW.l.clone(), fov: STAGE.camera.fov, kids: [] };
    for (const ch of SC.rigged()) if (ch.root.visible) r.kids.push(wbox(ch.root));
    if (LIM.door) { const door = STAGE.scene.getObjectByName('icedoor'), star = STAGE.scene.getObjectByName('star'); const db = wbox(door); db.union(wbox(star)); r.door = db; }
    recs.push(r); }
  const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 400), v = new THREE.Vector3();
  const proj = (b) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(cam); const x = (v.x + 1) / 2 * 1920, y = (1 - v.y) / 2 * 1080; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, x1, y0, y1 }; };
  const res = [];
  for (const dz of (LIM.dolly || [0])) for (let fk = (LIM.fk0 || 0.6); fk <= (LIM.fk1 || 1.001); fk += 0.02) for (let dy = -1.2; dy <= 1.2; dy += 0.05) {
    let ok = true, minH = 1e9, bot = -1e9, top = 1e9, dTop = 1e9, X0 = 1e9, X1 = -1e9, DX0 = 1e9, DX1 = -1e9;
    for (const r of recs) { cam.position.copy(r.p).addScaledVector(r.l.clone().sub(r.p).normalize(), dz); cam.fov = r.fov * fk; cam.updateProjectionMatrix(); cam.lookAt(r.l.clone().add(new THREE.Vector3(0, dy, 0))); cam.updateMatrixWorld();
      let k0 = 1e9, k1 = -1e9;
      for (const b of r.kids) { const q = proj(b); X0 = Math.min(X0, q.x0); X1 = Math.max(X1, q.x1); if (q.x0 < 30 || q.x1 > 1890) ok = false; k0 = Math.min(k0, q.y0); k1 = Math.max(k1, q.y1); minH = Math.min(minH, q.y1 - q.y0); }
      bot = Math.max(bot, k1); top = Math.min(top, k0);
      if (r.door) { const q = proj(r.door); dTop = Math.min(dTop, q.y0); DX0 = Math.min(DX0, q.x0); DX1 = Math.max(DX1, q.x1); if (q.x0 < 30 || q.x1 > 1890) ok = false; } }
    if (fk === 1 && Math.abs(dy) < 0.01 || Math.abs(fk - 1) < 0.001 && Math.abs(dy) < 0.001) window.__diag = { minH: Math.round(minH), bot: Math.round(bot), top: Math.round(top), X0: Math.round(X0), X1: Math.round(X1), dTop: Math.round(dTop), DX0: Math.round(DX0), DX1: Math.round(DX1) };
    if (bot > LIM.bottom || top < LIM.top || (LIM.door && dTop < LIM.doorTop)) ok = false;
    if (ok) res.push({ dz, fk: +fk.toFixed(2), dy: +dy.toFixed(2), kidMinH: Math.round(minH), bot: Math.round(bot), top: Math.round(top), doorTop: Math.round(dTop) });
  }
  res.sort((a, b) => b.kidMinH - a.kidMinH);
  const cur = res.find(r => r.fk === 1 && Math.abs(r.dy) < 0.01) || null;
  return { subTop: st, lim: LIM, best: res.slice(0, 5), current: cur, n: res.length, diag: window.__diag || null };
})()
