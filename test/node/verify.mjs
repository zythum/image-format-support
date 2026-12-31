/**
 * Node-side checks for image-format-support.
 *
 * The library itself only does anything in a browser, so this covers what can
 * be verified without one: the vite build's artifacts are present and shaped
 * as package.json promises, the ESM / CommonJS / per-format entries load, the
 * per-format builds only carry their own format, the type declarations cover
 * the returned object, and calling the detectors outside a browser (SSR)
 * resolves instead of throwing.
 *
 * Run with: npm run test:node (or `npm test`, which builds first)
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));

const missing = " — run `npm run build` first";
const formats = ["avif", "webp", "heif", "jxl"];

// 1. Every entry point package.json advertises must exist.
const entryPoints = [
  pkg.main,
  pkg.module,
  pkg.types,
  pkg.unpkg,
  pkg.jsdelivr,
  ...Object.values(pkg.exports["."]),
  ...formats.flatMap((format) => Object.values(pkg.exports[`./${format}`])),
];
for (const entry of entryPoints) {
  assert.ok(entry, "package.json has an empty entry point");
  await readFile(path.join(root, entry), "utf8").catch(() => {
    throw new Error(`${entry} is missing${missing}`);
  });
}

// 2. The ESM entry exposes the combined detector, the per-format ones and the
//    generic probe.
const esm = await import(path.join(root, pkg.exports["."].import));
assert.deepEqual(Object.keys(esm).sort(), [
  "avifSupport",
  "heifSupport",
  "imageFormatSupport",
  "jxlSupport",
  "supportOf",
  "webpSupport",
]);
for (const name of Object.keys(esm)) {
  assert.equal(typeof esm[name], "function", `${name} should be a function`);
}

// 3. The CommonJS entry returns the function itself, so both
//    `require('image-format-support')()` and the browser global work.
const cjs = (await import("node:module")).createRequire(import.meta.url)(path.join(root, pkg.main));
assert.equal(typeof cjs, "function", "require() should return the function itself");

// 4. Each `image-format-support/<format>` subpath loads on its own and only
//    ships its own data URI — that is the whole point of the split.
for (const format of formats) {
  const entry = pkg.exports[`./${format}`];
  const mod = await import(path.join(root, entry.import));
  assert.deepEqual(Object.keys(mod), [`${format}Support`]);

  const code = await readFile(path.join(root, entry.import), "utf8");
  assert.ok(code.includes(`data:image/${format};base64,`), `${format} bundle has no probe image`);
  for (const other of formats.filter((f) => f !== format)) {
    assert.ok(
      !code.includes(`data:image/${other};base64,`),
      `${format} bundle leaks the ${other} probe image`,
    );
  }
}

// 5. No <img> here (SSR / Node / worker): the detectors must resolve false
//    rather than reject — and the result is cached like any other.
const ssr = await esm.imageFormatSupport();
assert.deepEqual(ssr, { webp: false, avif: false, heif: false, jxl: false });
assert.equal(await esm.avifSupport(), false);
assert.equal(await esm.supportOf("data:image/webp;base64,AAAA"), false);

// 6. Caching and freshCache.
const cached = esm.imageFormatSupport();
assert.equal(esm.imageFormatSupport(), cached, "the probe promise should be cached");
const fresh = esm.imageFormatSupport({ freshCache: true });
assert.notEqual(fresh, cached, "freshCache should not hand back the cached promise");
assert.equal(esm.imageFormatSupport(), fresh, "freshCache should replace the cache");

// 7. The UMD file is what `<script>` tags load: it must set a global.
const umd = await readFile(path.join(root, pkg.unpkg), "utf8");
assert.match(umd, /^\(function\(global, factory\)/, "UMD wrapper is missing");
assert.match(umd, /global\.imageFormatSupport = factory\(\)/, "UMD build does not set the global");
assert.ok(umd.includes("return imageFormatSupport;"), "UMD build does not return the function");

// 8. Types are emitted by tsc and cover every field of the result.
const dts = await readFile(path.join(root, pkg.types), "utf8");
assert.match(dts, /export type \{ ImageFormatSupport, SupportOptions \}/, "index.d.ts does not export the types");
assert.match(dts, /declare function imageFormatSupport\(options\?: SupportOptions\)/);
assert.match(dts, /declare function supportOf\(dataUrl: string\): Promise<boolean>/);

const typesDts = await readFile(path.join(root, "dist/types.d.ts"), "utf8");
assert.match(typesDts, /interface ImageFormatSupport/, "types.d.ts is missing the result type");
assert.match(typesDts, /interface SupportOptions/, "types.d.ts is missing SupportOptions");
for (const field of ["webp", "avif", "heif", "jxl"]) {
  assert.match(typesDts, new RegExp(`${field}: boolean;`), `types.d.ts is missing ${field}`);
  assert.match(
    await readFile(path.join(root, pkg.exports[`./${field}`].types), "utf8"),
    new RegExp(`declare function ${field}Support\\(options\\?: SupportOptions\\): Promise<boolean>;`),
    `${field}.d.ts is missing ${field}Support`,
  );
}

console.log("✔ node checks passed");
