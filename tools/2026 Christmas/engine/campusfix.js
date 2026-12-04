// campusfix.js — 12/03 審片後：校園／群育館外面的兩個畫面問題（只給彩蛋 egB、egC 用）。
// Two fixes found by the 12/03 review, used by the egg's campus scenes only.
//   farTiles(scene)：鋪很多次的地面貼圖遠處會出現波紋（最近點取樣、沒有 mipmap）→ 縮小時改用 mipmap＋各向異性過濾，近處還是像素風。
//     tiled ground textures shimmered into moire bands far away (nearest sampling, no mipmaps) → mipmapped, anisotropic minification; close up stays pixelated.
//   contactShadow(scene)：太陽陰影的 bias 太大，陰影從腳底往後退約 8 公分，看起來像人浮在地上 → bias 調小。
//     the sun's shadow bias pushed the shadow about 8 cm away from the soles, so the kids looked like they hovered → smaller bias.
import * as THREE from 'three';

export function farTiles(scene, { minRepeat = 4, aniso = 8 } = {}) {
  const done = new Set(); let n = 0;
  scene.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { const t = m && m.map; if (!t || done.has(t)) continue; done.add(t);
    if (t.repeat.x * t.repeat.y < minRepeat) continue;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; n++; } });
  return n;
}

export function contactShadow(scene, { bias = -0.00008, normalBias = 0.02 } = {}) {
  let n = 0; scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) { o.shadow.bias = bias; o.shadow.normalBias = normalBias; n++; } }); return n;
}

// footShadows(scene, chars, groundY)：每隻腳底下一塊柔和的接地陰影（太陽從側後方照，腳下的地是亮的，看起來像離地）。
//   腳抬起來就變淡、變小；每格呼叫 update()。
// a soft contact shadow under each foot (with the sun behind-side the ground right under the sole was lit, so the kids read as hovering); fades as the foot lifts; call update() every frame.
export function footShadows(scene, chars, groundY, { r = 0.17, alpha = 0.42 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c), blobs = [];
  for (const ch of chars) for (const side of ['Left', 'Right']) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: alpha }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 1; m.name = 'foot-shadow'; scene.add(m); blobs.push({ ch, side, m });
  }
  const p = new THREE.Vector3(), U = 1.6;
  return { update() { for (const b of blobs) { const bone = b.ch.bones[b.side + 'Foot']; if (!bone || !b.ch.root.visible) { b.m.visible = false; continue; }
    bone.getWorldPosition(p); const lift = Math.max(0, p.y - groundY - 0.09 * U), k = Math.max(0, 1 - lift / (0.25 * U)), s = r * U * (0.75 + 0.25 * k) * (b.ch.name === 'Ken' ? 1 : 0.85);
    b.m.visible = k > 0.02; b.m.position.set(p.x, groundY + 0.004 * U, p.z); b.m.scale.set(s * 1.3, s * 1.8, 1); b.m.rotation.z = b.ch.root.rotation.y; b.m.material.opacity = alpha * k; } } };
}
