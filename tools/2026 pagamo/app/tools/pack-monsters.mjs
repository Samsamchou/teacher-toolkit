// 怪獸模型壓縮：只留顏色貼圖（網站用 Lambert 材質），縮到 512、轉 WebP，網格 meshopt。用法：node pack.mjs <來源資料夾> <輸出資料夾>
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup, weld, textureCompress, meshopt, reorder, quantize } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import sharp from "sharp";
import fs from "node:fs";
const [src, out] = process.argv.slice(2);
const NAMES = ["ink_slime", "gear_gremlin", "paddy_frog", "boba_monster", "pencil_imp", "chalk_ghost", "boss_dragon", "boss_serpent"];
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
fs.mkdirSync(out, { recursive: true });
for (const n of NAMES) {
  const doc = await io.read(`${src}/${n}.glb`);
  for (const m of doc.getRoot().listMaterials()) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setOcclusionTexture(null); m.setEmissiveTexture(null); }
  await doc.transform(prune(), dedup(), weld(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [512, 512], quality: 82 }), reorder({ encoder: MeshoptEncoder }), quantize(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  const file = `${out}/mon_${n}.glb`; await io.write(file, doc);
  console.log(n, (fs.statSync(`${src}/${n}.glb`).size / 1024) | 0, "KB →", (fs.statSync(file).size / 1024) | 0, "KB");
}
