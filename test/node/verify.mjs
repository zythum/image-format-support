/**
 * Node-side checks for image-format-support.
 *
 * The library only does anything in a browser, so this test covers what can be
 * verified without one: the committed artifacts are in sync with src/, the
 * CommonJS entry loads, and package.json's entry points resolve.
 *
 * Run with: npm run test:node
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { build, render } from "../../scripts/build.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const require = createRequire(import.meta.url);
const pkg = require(path.join(root, "package.json"));

// 1. The committed artifacts must match what src/ builds to.
//    `write: false` so a drifted checkout is reported, not silently fixed.
for (const { file, changed } of await build({ write: false })) {
  assert.ok(!changed, `${file} is out of date — run \`npm run build\``);
}

// 2. The UMD build must be a pure wrapper around the ESM source: same code,
//    `export { ... };` swapped for the factory's return value.
const src = await readFile(path.join(root, "src/index.js"), "utf8");
const { "index.js": umd } = render(src);
assert.match(umd, /^\(function \(root, factory\) \{/, "index.js is not UMD-wrapped");
assert.match(umd, /\nreturn \{ imageFormatSupport \};\n\n\}\)\);$/, "index.js does not return the export");
assert.ok(umd.includes(src.slice(0, src.lastIndexOf("export"))), "index.js body drifted from src/");
assert.equal((umd.match(/imageFormatSupport/g) || []).length, 2, "index.js should name the export twice");

// 3. package.json entry points exist on disk.
for (const field of ["main", "module", "types"]) {
  const file = pkg[field];
  assert.ok(file, `package.json is missing "${field}"`);
  const content = await readFile(path.join(root, file), "utf8");
  assert.ok(content.includes("imageFormatSupport"), `${file} does not mention imageFormatSupport`);
}
assert.equal(pkg.main, "index.js");
assert.equal(pkg.module, "index.module.js");
assert.equal(pkg.types, "index.d.ts");

// 4. The CommonJS entry loads in Node and exposes the function. Calling it
//    would hit `new Image()`, which Node does not have — that is browser-only.
const cjs = require(path.join(root, pkg.main));
assert.deepEqual(Object.keys(cjs), ["imageFormatSupport"]);
assert.equal(typeof cjs.imageFormatSupport, "function");

// 5. The type declaration matches the returned shape.
const dts = await readFile(path.join(root, pkg.types), "utf8");
for (const field of ["webp", "avif", "heif"]) {
  assert.match(dts, new RegExp(`${field}: boolean;`), `index.d.ts is missing ${field}`);
}

console.log("✔ node checks passed");
