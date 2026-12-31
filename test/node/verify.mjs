/**
 * Node-side checks for image-format-support.
 *
 * The library itself only does anything in a browser, so this covers what can
 * be verified without one: the vite build's artifacts are present and shaped
 * as package.json promises, the ESM and CommonJS entries load, and the type
 * declarations match the returned object.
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

// 1. Every entry point package.json advertises must exist.
const entryPoints = [
  pkg.main,
  pkg.module,
  pkg.types,
  pkg.unpkg,
  pkg.jsdelivr,
  ...Object.values(pkg.exports["."]),
];
for (const entry of entryPoints) {
  assert.ok(entry, "package.json has an empty entry point");
  await readFile(path.join(root, entry), "utf8").catch(() => {
    throw new Error(`${entry} is missing${missing}`);
  });
}

// 2. The ESM entry exposes the named export.
const esm = await import(path.join(root, pkg.exports["."].import));
assert.deepEqual(Object.keys(esm), ["imageFormatSupport"]);
assert.equal(typeof esm.imageFormatSupport, "function");

// 3. The CommonJS entry returns the function itself, so both
//    `require('image-format-support')()` and the browser global work.
const cjs = (await import("node:module")).createRequire(import.meta.url)(path.join(root, pkg.main));
assert.equal(typeof cjs, "function", "require() should return the function itself");

// 4. The UMD file is what `<script>` tags load: it must set a global.
const umd = await readFile(path.join(root, pkg.unpkg), "utf8");
assert.match(umd, /^\(function\(global, factory\)/, "UMD wrapper is missing");
assert.match(umd, /global\.imageFormatSupport = factory\(\)/, "UMD build does not set the global");
assert.ok(umd.includes("return imageFormatSupport;"), "UMD build does not return the function");

// 5. Types are emitted by tsc and cover every field of the result.
const dts = await readFile(path.join(root, pkg.types), "utf8");
assert.match(dts, /interface ImageFormatSupport/, "index.d.ts is missing the result type");
assert.match(dts, /declare function imageFormatSupport\(\): Promise<ImageFormatSupport>;/);
for (const field of ["webp", "avif", "heif"]) {
  assert.match(dts, new RegExp(`${field}: boolean;`), `index.d.ts is missing ${field}`);
}

console.log("✔ node checks passed");
