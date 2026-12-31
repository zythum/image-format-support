import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../..");

// Exercise the built artifacts (what gets published), not src/.
const dist = (file) => path.resolve(repoRoot, "dist", file);

export default defineConfig({
  root: here,
  resolve: {
    alias: [
      { find: /^image-format-support\/avif$/, replacement: dist("avif.js") },
      { find: /^image-format-support\/webp$/, replacement: dist("webp.js") },
      { find: /^image-format-support\/heif$/, replacement: dist("heif.js") },
      { find: /^image-format-support\/jxl$/, replacement: dist("jxl.js") },
      { find: /^image-format-support$/, replacement: dist("index.js") },
    ],
  },
  server: {
    fs: {
      allow: [repoRoot],
    },
  },
});
