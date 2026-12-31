import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../..");

export default defineConfig({
  root: here,
  resolve: {
    // Exercise the built artifact (what gets published), not src/.
    alias: {
      "image-format-support": path.resolve(repoRoot, "index.module.js"),
    },
  },
  server: {
    fs: {
      allow: [repoRoot],
    },
  },
});
