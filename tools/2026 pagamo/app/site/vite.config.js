import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
const p = (s) => fileURLToPath(new URL(s, import.meta.url));
export default defineConfig({
  resolve: { alias: { "@shared": p("../functions/shared") } },
  server: { fs: { allow: [p("..")] } },
  build: { target: "es2022", rollupOptions: { input: { index: p("index.html"), teacher: p("teacher.html"), check: p("check.html") } } },
});
