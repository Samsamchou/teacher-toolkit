// deer.js — Tripo 馴鹿（一整塊模型）拆成身體、頭頸、四條腿，各掛在自己的轉軸上，由程式擺動作。
// The Tripo reindeer is one mesh; split it into body, head+neck and four legs, each on its own pivot.
// 模型座標（高度 1）：頭朝 −X、尾巴朝 +X；腿 y < 0.245；頭頸 x < −0.03 且 y > 0.5。量法見 HANDOFF（側面輪廓圖）。
//   const d = await loadDeer(2.4); scene.add(d.root); d.pose({ neck: -20, legs: [10, -10, -10, 10], nod: 5 });
//   d.root 朝向：模型的頭朝 −X，root 內層已轉成頭朝 +Z（和人物一樣）。
import * as THREE from 'three';
import { loadProp, splitByCentroid } from './models.js';
export async function loadDeer(height = 2.4) {
  const prop = await loadProp('../tripo/glb/reindeer.glb', height); let mesh = null; prop.traverse(o => { if (o.isMesh) mesh = o; });
  const part = (x, y, z) => y < 0.245 ? ((x < 0 ? 'F' : 'H') + (z < 0 ? 'a' : 'b')) : (x < -0.03 && y > 0.5) ? 'neck' : 'body';
  const geo = splitByCentroid(mesh, part); mesh.geometry = geo.body; prop.updateMatrixWorld(true);
  const toProp = new THREE.Matrix4().copy(prop.matrixWorld).invert().multiply(mesh.matrixWorld);   /* 模型座標 → prop 座標 */
  const mat = mesh.material.clone(); mat.side = THREE.DoubleSide; mesh.material = mat;   /* 切口看得到裡面，兩面都畫 / the cuts expose the inside, draw both sides */
  const P = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(toProp);
  const mk = (key, pivotModel) => { const piv = new THREE.Group(), p = P(...pivotModel); piv.position.copy(p); prop.add(piv);
    const m = new THREE.Mesh(geo[key], mat); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrix.makeTranslation(-p.x, -p.y, -p.z).multiply(toProp); piv.add(m); return piv; };
  const neck = mk('neck', [-0.1, 0.5, 0]);
  const legs = [mk('Fa', [-0.15, 0.25, -0.09]), mk('Fb', [-0.15, 0.25, 0.09]), mk('Ha', [0.17, 0.25, -0.09]), mk('Hb', [0.17, 0.25, 0.09])];
  const root = new THREE.Group(); prop.rotation.y = Math.PI / 2; root.add(prop); root.userData.actor = 'Reindeer';   /* 頭由 −X 轉到 +Z / head from −X to +Z */
  // 嘴的位置（模型座標，口鼻前端）／頭頂 / muzzle tip and head top in model space
  const muzzle = new THREE.Object3D(); muzzle.position.copy(P(-0.305, 0.6, 0).sub(neck.position)); neck.add(muzzle);
  const face = new THREE.Object3D(); face.position.copy(P(-0.2, 0.66, 0).sub(neck.position)); neck.add(face);
  const d2r = Math.PI / 180;
  // neck：頭頸前後點頭（正＝低頭）；turn：左右轉；legs：四條腿前後擺（度）；bob：身體上下（格）
  function pose({ neck: n = 0, turn = 0, legs: L = [0, 0, 0, 0], bob = 0, shake = 0 } = {}) {
    neck.rotation.set(0, turn * d2r, n * d2r);            /* prop 座標裡頭朝 −X，繞 Z 轉正值＝低頭 / in prop space the head points to −X */
    legs.forEach((g, i) => { g.rotation.z = (L[i] || 0) * d2r; });
    prop.position.y = bob; prop.position.x = shake;
  }
  const walk = (ph, amt = 1) => { const s = Math.sin(ph * Math.PI * 2) * 24 * amt; pose({ legs: [s, -s, -s, s], bob: Math.abs(Math.cos(ph * Math.PI * 2)) * 0.04 * amt, neck: Math.sin(ph * Math.PI * 4) * 2 * amt }); };
  return { root, prop, neck, legs, muzzle, face, pose, walk, height };
}
