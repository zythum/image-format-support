import { copyFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = path.dirname(fileURLToPath(import.meta.url));
const formats = ["avif", "webp", "heif", "jxl"];

/**
 * Library build. `npm run build` runs it three times, then emits the types:
 *
 *   vite build             -> dist/index.js + dist/{avif,webp,heif,jxl}.js (ESM)
 *   vite build --mode cjs  -> dist/{avif,webp,heif,jxl}.cjs (for `require`)
 *   vite build --mode umd  -> dist/index.umd.js  (browser global)
 *                             dist/index.umd.cjs (for `require`)
 *   tsc -p tsconfig.build.json -> dist/*.d.ts
 *
 * The ESM build has one entry per format so `image-format-support/avif` only
 * pulls the avif probe, not the other two. The UMD build has its own entry
 * (src/umd.ts) because the browser global has to stay a callable function —
 * `window.imageFormatSupport()` — while the ESM entry keeps named exports.
 *
 * `target: "es2017"` keeps the output parseable for older browsers (Safari 11+,
 * Chrome 58+, Firefox 52+): they should get `false` from the probes, not a
 * SyntaxError from `?.` / `??`.
 */
export default defineConfig(({ mode }) => {
  const umd = mode === "umd";
  const cjs = mode === "cjs";
  const perFormatEntries = Object.fromEntries(
    formats.map((format) => [format, path.resolve(root, `src/${format}.ts`)]),
  );

  return {
    build: {
      outDir: "dist",
      emptyOutDir: !umd && !cjs,
      minify: false,
      target: "es2017",
      lib: umd
        ? {
            entry: path.resolve(root, "src/umd.ts"),
            name: "imageFormatSupport",
            formats: ["umd"],
            fileName: () => "index.umd.js",
          }
        : cjs
          ? {
              entry: perFormatEntries,
              formats: ["cjs"],
              fileName: (_format, entryName) => `${entryName}.cjs`,
            }
          : {
              entry: { index: path.resolve(root, "src/index.ts"), ...perFormatEntries },
              formats: ["es"],
              fileName: (_format, entryName) => `${entryName}.js`,
            },
      rollupOptions: umd
        ? {}
        : {
            output: {
              // One shared chunk holds checkImage + resolveImage.
              chunkFileNames: cjs ? "[name].cjs" : "[name].js",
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
