/**
 * Browser test for image-format-support.
 *
 * Starts a Vite dev server for test/browser, opens it in the system Chrome via
 * playwright-core, and checks that imageFormatSupport() answers correctly in a
 * real browser — for both the ESM build and the UMD build.
 *
 * Run with: npm run test:browser
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { chromium } from "playwright-core";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../..");

const server = await createServer({
  configFile: path.join(here, "vite.config.mjs"),
  logLevel: "error",
  server: { port: 0, strictPort: false },
});

let browser;
try {
  await server.listen();
  const port = server.httpServer?.address()?.port;
  if (!port) throw new Error("Vite dev server did not expose a port");

  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage();
  page.on("console", (message) => console.log(`[browser] ${message.type()}: ${message.text()}`));
  page.on("pageerror", (error) => console.error(`[pageerror] ${error.message}`));

  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => window.__result !== undefined, null, { timeout: 30_000 });
  const result = await page.evaluate(() => window.__result);

  console.log(JSON.stringify(result, null, 2));

  assert.equal(result.ok, true, `imageFormatSupport() threw in the browser:\n${result.error}`);
  assert.deepEqual(Object.keys(result.result).sort(), ["avif", "heif", "jxl", "webp"]);
  assert.deepEqual(result.keyTypes, { webp: "boolean", avif: "boolean", heif: "boolean", jxl: "boolean" });

  // Chrome has shipped WebP and AVIF for years — both must report true.
  assert.equal(result.result.webp, true, "Chrome should support webp");
  assert.equal(result.result.avif, true, "Chrome should support avif");

  // HEIF and JXL depend on the browser/OS decoders, so compare against an
  // independent probe instead of asserting a fixed answer. The same goes for
  // webp/avif: the library must agree with a plain <img> decode of the same bytes.
  for (const format of ["webp", "avif", "heif", "jxl"]) {
    assert.equal(
      result.result[format],
      result.probe[format],
      `${format}: library said ${result.result[format]}, independent probe said ${result.probe[format]}`,
    );
  }

  // The promise is memoised: repeated calls share one probe and one result.
  assert.equal(result.cachedPromise, true, "imageFormatSupport() should cache its promise");
  assert.equal(result.cachedResult, true, "imageFormatSupport() should cache its result");
  assert.equal(
    result.sameCacheAsGlobal,
    true,
    "passing the global Image ({ Image: window.Image }) should hit the same cache",
  );

  // The per-format entries agree with the combined result, and the combined
  // detector reuses them instead of probing a second time.
  assert.deepEqual(result.perFormat, result.result, "per-format entries disagree with imageFormatSupport()");
  assert.deepEqual(
    result.subpathCached,
    { webp: true, avif: true, heif: true, jxl: true },
    "per-format probes should be cached",
  );

  // freshCache re-runs the probe and hands the new promise to the cache.
  assert.equal(result.freshCache.newPromise, true, "freshCache should not return the cached promise");
  assert.equal(result.freshCache.replacedCache, true, "freshCache should replace the cache");
  assert.equal(result.freshCache.sameResult, true, "a re-probe should agree with the first result");
  assert.equal(result.freshCache.perFormatNewPromise, true, "subpath freshCache should re-probe");
  assert.equal(result.freshCache.perFormatReplacedCache, true, "subpath freshCache should replace its cache");

  // supportOf: probes whatever data URL it is given, and fails closed.
  assert.equal(result.supportOf.webp, result.probe.webp, "supportOf should agree with the probe");
  assert.equal(result.supportOf.bogus, false, "a broken data URL must report false");
  assert.equal(result.supportOf.garbage, false, "a non-URL must report false");

  // The UMD build must register the global in a plain <script> environment.
  assert.equal(result.umdGlobal, "function", "UMD build did not set window.imageFormatSupport");
  assert.deepEqual(result.umdResult, result.result, "UMD and ESM builds disagree");

  console.log("✔ browser test passed");
} finally {
  await browser?.close();
  await server.close();
}
