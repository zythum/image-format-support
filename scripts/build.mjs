#!/usr/bin/env node
/**
 * Build image-format-support from src/index.js.
 *
 * The package ships two artifacts that must stay in sync:
 *   - index.module.js : the ESM source, copied as-is
 *   - index.js        : the same code wrapped in a UMD wrapper
 *
 * Both are committed to git, so the published files are always reviewable in
 * the diff. `npm test` runs this in check mode and fails if they drift.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcPath = path.join(root, "src/index.js");

/**
 * The UMD wrapper the package has shipped since 0.0.1. Kept byte-for-byte so
 * rebuilding 0.0.2 reproduces the published artifacts exactly.
 */
const UMD_HEADER = `(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    // AMD. Register as an anonymous module.
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    // Node. Does not work with strict CommonJS, but
    // only CommonJS-like environments that support module.exports,
    // like Node.
    module.exports = factory();
  } else {
    // Browser globals (root is window)
    Object.assign(root, factory());
}
}(typeof self !== 'undefined' ? self : this, function () {

`;

// The ESM source ends with `export { a, b };`; in the UMD build that becomes
// the factory's return value.
const EXPORT_RE = /\nexport\s*\{([^}]*)\};?\s*$/;

/** Render the two published artifacts from the ESM source. */
export function render(src) {
  const match = src.match(EXPORT_RE);
  if (!match) {
    throw new Error("src/index.js must end with `export { ... };`");
  }
  const body = src.slice(0, match.index);
  return {
    "index.module.js": src,
    "index.js": `${UMD_HEADER}${body}\nreturn {${match[1]}};\n\n}));`,
  };
}

/**
 * Build the artifacts. With `write: false` nothing touches the disk; the
 * returned entries say whether each file is already up to date.
 */
export async function build({ write = true } = {}) {
  const src = await readFile(srcPath, "utf8");
  const outputs = render(src);
  const results = [];

  for (const [file, content] of Object.entries(outputs)) {
    const filePath = path.join(root, file);
    const current = await readFile(filePath, "utf8").catch(() => null);
    const changed = current !== content;
    if (changed && write) await writeFile(filePath, content);
    results.push({ file, changed });
  }

  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = await build();
  for (const { file, changed } of results) {
    console.log(`${changed ? "wrote" : "up to date"} ${file}`);
  }
}
