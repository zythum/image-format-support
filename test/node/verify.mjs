/**
 * Node-side checks for image-format-support.
 *
 * The library itself only does anything where an Image implementation exists,
 * so this covers what can be verified without a browser: the vite build's
 * artifacts are present and shaped as package.json promises, the entries load,
 * the per-format builds only carry their own format, the types are emitted,
 * and — with node-canvas's Image passed in — the probes really run in Node.
 *
 * Run with: npm run test:node (or `npm test`, which builds first)
 */
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const require = createRequire(import.meta.url);
const pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
const { Image: CanvasImage } = require("canvas");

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

// 3. The CommonJS entry returns the function itself, so both
//    `require('image-format-support')()` and the browser global work.
const cjs = require(path.join(root, pkg.main));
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

  // The subpath also has a CommonJS build, so `require` works on any Node.
  const cjsSub = require(path.join(root, entry.require));
  assert.equal(typeof cjsSub[`${format}Support`], "function", `${format}.cjs has no ${format}Support`);
}

// 4b. The build targets ES2017: no `?.`, `??` or async syntax that older
//     browsers would choke on.
const distFiles = (await readdir(path.join(root, "dist"))).filter((file) => /\.(c?js)$/.test(file));
for (const file of distFiles) {
  const code = await readFile(path.join(root, "dist", file), "utf8");
  for (const syntax of ["?.", "??", "async "]) {
    assert.ok(!code.includes(syntax), `dist/${file} still contains ${JSON.stringify(syntax)}`);
  }
}

// 5. There is no global Image in Node: say so, and say what to do about it.
assert.equal(typeof globalThis.Image, "undefined", "Node is expected to have no global Image");
for (const call of [
  () => esm.imageFormatSupport(),
  () => esm.avifSupport(),
  () => esm.supportOf("data:image/png;base64,AAAA"),
]) {
  assert.throws(call, /no Image implementation available here/);
}
assert.throws(() => esm.imageFormatSupport(), /Pass one in/);
assert.throws(() => esm.imageFormatSupport({ Image: null }), /no Image implementation available here/);

// 6. Pass an implementation in and the probes run in Node: node-canvas's Image
//    decodes PNG, and none of avif/webp/heif/jxl.
const pngDataUrl = `data:image/png;base64,${await readFile(path.join(root, "samples/sample_2x2.png"), "base64")}`;
assert.equal(await esm.supportOf(pngDataUrl, { Image: CanvasImage }), true);
assert.equal(
  await esm.supportOf("data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoCAAIAAUAmJaQAA3AA/vz0AAA=", { Image: CanvasImage }),
  false,
);
const viaCanvas = await esm.imageFormatSupport({ Image: CanvasImage });
assert.deepEqual(viaCanvas, { webp: false, avif: false, heif: false, jxl: false });
assert.equal(await esm.avifSupport({ Image: CanvasImage }), false);

// 7. Caches are keyed by the Image implementation: a different one gets its
//    own probes and its own answer.
class AlwaysTwoImage {
  constructor() {
    this.onload = null;
    this.onerror = null;
    this.naturalHeight = 2;
  }
  set src(_value) {
    queueMicrotask(() => this.onload?.());
  }
}
assert.deepEqual(await esm.imageFormatSupport({ Image: AlwaysTwoImage }), {
  webp: true,
  avif: true,
  heif: true,
  jxl: true,
});
assert.equal(esm.imageFormatSupport({ Image: CanvasImage }), esm.imageFormatSupport({ Image: CanvasImage }));
assert.equal(esm.avifSupport({ Image: AlwaysTwoImage }), esm.avifSupport({ Image: AlwaysTwoImage }));
assert.notEqual(
  esm.avifSupport({ Image: AlwaysTwoImage }),
  esm.avifSupport({ Image: CanvasImage }),
  "different Image implementations must not share a cache entry",
);

// freshCache re-probes only the Image it was asked about.
const stale = esm.avifSupport({ Image: AlwaysTwoImage });
const fresh = esm.avifSupport({ Image: AlwaysTwoImage, freshCache: true });
assert.notEqual(fresh, stale, "freshCache should not hand back the cached promise");
assert.equal(esm.avifSupport({ Image: AlwaysTwoImage }), fresh, "freshCache should replace that cache");
assert.equal(
  esm.avifSupport({ Image: CanvasImage }),
  esm.avifSupport({ Image: CanvasImage }),
  "the other Image's cache should be untouched",
);

// 8. decode() can resolve before naturalHeight is populated (Safari's lazy
//    decoding of data URLs): that must still count as supported.
class LateDimensionImage {
  constructor() {
    this.naturalHeight = 0;
  }
  set src(_value) {
    setTimeout(() => {
      this.naturalHeight = 2;
    }, 0);
  }
  decode() {
    return Promise.resolve();
  }
}
assert.deepEqual(await esm.imageFormatSupport({ Image: LateDimensionImage }), {
  webp: true,
  avif: true,
  heif: true,
  jxl: true,
});

// If the height never shows up, the format stays unsupported, and a decode()
// rejection (what an unsupported format does) is unsupported too.
class ZeroHeightImage {
  constructor() {
    this.naturalHeight = 0;
  }
  set src(_value) {}
  decode() {
    return Promise.resolve();
  }
}
assert.deepEqual(await esm.imageFormatSupport({ Image: ZeroHeightImage }), {
  webp: false,
  avif: false,
  heif: false,
  jxl: false,
});

class RejectingImage {
  set src(_value) {}
  decode() {
    return Promise.reject(new Error("EncodingError"));
  }
}
assert.equal(await esm.avifSupport({ Image: RejectingImage }), false);

// 9. The UMD file is what `<script>` tags load: it must set a global.
const umd = await readFile(path.join(root, pkg.unpkg), "utf8");
assert.match(umd, /^\(function\(global, factory\)/, "UMD wrapper is missing");
assert.match(umd, /global\.imageFormatSupport = factory\(\)/, "UMD build does not set the global");
assert.ok(umd.includes("return imageFormatSupport;"), "UMD build does not return the function");

// 10. Types are emitted by tsc and cover every field of the result.
const dts = await readFile(path.join(root, pkg.types), "utf8");
assert.match(dts, /export type \{ [^}]*ImageFormatSupport[^}]*\}/, "index.d.ts does not export the types");
assert.match(dts, /declare function imageFormatSupport\(options\?: SupportOptions\)/);
assert.match(dts, /declare function supportOf\(dataUrl: string, options\?: ImageOption\)/);

const typesDts = await readFile(path.join(root, "dist/types.d.ts"), "utf8");
assert.match(typesDts, /interface ImageLike/, "types.d.ts is missing ImageLike");
assert.match(typesDts, /type ImageConstructor/, "types.d.ts is missing ImageConstructor");
assert.match(typesDts, /interface ImageOption/, "types.d.ts is missing ImageOption");
assert.match(typesDts, /interface SupportOptions/, "types.d.ts is missing SupportOptions");
assert.match(typesDts, /interface ImageFormatSupport/, "types.d.ts is missing the result type");
for (const field of ["webp", "avif", "heif", "jxl"]) {
  assert.match(typesDts, new RegExp(`${field}: boolean;`), `types.d.ts is missing ${field}`);
  assert.match(
    await readFile(path.join(root, pkg.exports[`./${field}`].types), "utf8"),
    new RegExp(`declare function ${field}Support\\(options\\?: SupportOptions\\): Promise<boolean>;`),
    `${field}.d.ts is missing ${field}Support`,
  );
}

console.log("✔ node checks passed");
