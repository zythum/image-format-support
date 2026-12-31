import { copyFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = path.dirname(fileURLToPath(import.meta.url));

/**
 * Library build. `npm run build` runs it twice, then emits the types:
 *
 *   vite build             -> dist/index.js + dist/{avif,webp,heif}.js (ESM)
 *   vite build --mode umd  -> dist/index.umd.js  (browser global)
 *                             dist/index.umd.cjs (for `require`)
 *   tsc -p tsconfig.build.json -> dist/*.d.ts
 *
 * The ESM build has one entry per format so `image-format-support/avif` only
 * pulls the avif probe, not the other two. The UMD build has its own entry
 * (src/umd.ts) because the browser global has to stay a callable function —
 * `window.imageFormatSupport()` — while the ESM entry keeps named exports.
 */
export default defineConfig(({ mode }) => {
  const umd = mode === "umd";

  return {
    build: {
      outDir: "dist",
      emptyOutDir: !umd,
      minify: false,
      lib: umd
        ? {
            entry: path.resolve(root, "src/umd.ts"),
            name: "imageFormatSupport",
            formats: ["umd"],
            fileName: () => "index.umd.js",
          }
        : {
            entry: {
              index: path.resolve(root, "src/index.ts"),
              avif: path.resolve(root, "src/avif.ts"),
              webp: path.resolve(root, "src/webp.ts"),
              heif: path.resolve(root, "src/heif.ts"),
              jxl: path.resolve(root, "src/jxl.ts"),
            },
            formats: ["es"],
            fileName: (_format, entryName) => `${entryName}.js`,
          },
      rollupOptions: umd
        ? {}
        : {
            output: {
              // One shared chunk holds checkImage (and nothing else).
              chunkFileNames: "[name].js",
            },
          },
    },
    plugins: [
      {
        name: "image-format-support-artifacts",
        // The UMD file is duplicated as .cjs so `require()` resolves it under
        // "type": "module", while .js stays good for <script> tags on CDNs.
        writeBundle() {
          if (umd) {
            copyFileSync(path.resolve(root, "dist/index.umd.js"), path.resolve(root, "dist/index.umd.cjs"));
          }
        },
      },
    ],
  };
});
