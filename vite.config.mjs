import { copyFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = path.dirname(fileURLToPath(import.meta.url));

/**
 * Library build. `npm run build` runs it twice:
 *
 *   vite build             -> dist/index.js  (ESM, named export) + dist/index.d.ts
 *   vite build --mode umd  -> dist/index.umd.js  (browser global)
 *                             dist/index.umd.cjs (for `require`)
 *
 * The UMD build has its own entry (src/umd.js) because the browser global has
 * to stay a callable function — `window.imageFormatSupport()` — while the ESM
 * entry keeps the named export.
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
            entry: path.resolve(root, "src/umd.js"),
            name: "imageFormatSupport",
            formats: ["umd"],
            fileName: () => "index.umd.js",
          }
        : {
            entry: path.resolve(root, "src/index.js"),
            formats: ["es"],
            fileName: () => "index.js",
          },
    },
    plugins: [
      {
        name: "image-format-support-artifacts",
        // Types are hand-written in src/ and copied alongside the bundle. The
        // UMD file is duplicated as .cjs so `require()` resolves it under
        // "type": "module", while .js stays good for <script> tags on CDNs.
        writeBundle() {
          if (umd) {
            copyFileSync(path.resolve(root, "dist/index.umd.js"), path.resolve(root, "dist/index.umd.cjs"));
          } else {
            copyFileSync(path.resolve(root, "src/index.d.ts"), path.resolve(root, "dist/index.d.ts"));
          }
        },
      },
    ],
  };
});
