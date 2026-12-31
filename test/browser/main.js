/**
 * Runs in the browser (via Vite + system Chrome). Collects the facts the Node
 * harness asserts on, and parks them on window.__result.
 */
import { imageFormatSupport, supportOf } from "image-format-support";
import { avifSupport } from "image-format-support/avif";
import { heifSupport } from "image-format-support/heif";
import { jxlSupport } from "image-format-support/jxl";
import { webpSupport } from "image-format-support/webp";

// The data URLs the library probes, read straight out of the per-format
// sources so the independent probe below tests the very same bytes.
import avifSrc from "../../src/avif.ts?raw";
import heifSrc from "../../src/heif.ts?raw";
import jxlSrc from "../../src/jxl.ts?raw";
import webpSrc from "../../src/webp.ts?raw";

// The UMD build, loaded the way a <script> tag on a CDN would load it.
import umdUrl from "../../dist/index.umd.js?url";

const sources = { webp: webpSrc, avif: avifSrc, heif: heifSrc, jxl: jxlSrc };
const urlFor = (type) => sources[type].match(/data:image\/\w+;base64,[A-Za-z0-9+/=]+/)?.[0];

/**
 * Independent probe: decode with a fresh <img>, no timeout, report whether the
 * browser produced a 2x2 bitmap. Deliberately a different code path from the
 * library's `checkImage`.
 */
function probe(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth === 2 && img.naturalHeight === 2);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

/** Inject the UMD bundle as a classic script, like a CDN <script> tag would. */
function loadUmd(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`failed to load ${url}`));
    document.head.appendChild(script);
  });
}

async function run() {
  // Ask the per-format entries first: the combined detector must reuse them.
  const perFormatPromises = {
    webp: webpSupport(),
    avif: avifSupport(),
    heif: heifSupport(),
    jxl: jxlSupport(),
  };

  const first = imageFormatSupport();
  const second = imageFormatSupport();
  // Passing the global Image explicitly must land on the same cache entry.
  const withGlobalImage = imageFormatSupport({ Image: window.Image });

  const result = await first;
  const again = await second;

  const perFormat = {
    webp: await perFormatPromises.webp,
    avif: await perFormatPromises.avif,
    heif: await perFormatPromises.heif,
    jxl: await perFormatPromises.jxl,
  };

  // Read the caches before freshCache below replaces them.
  const subpathCached = {
    webp: webpSupport() === perFormatPromises.webp,
    avif: avifSupport() === perFormatPromises.avif,
    heif: heifSupport() === perFormatPromises.heif,
    jxl: jxlSupport() === perFormatPromises.jxl,
  };

  // freshCache: probe again instead of handing back the cached promise, and
  // make the new promise the cache.
  const fresh = imageFormatSupport({ freshCache: true });
  const afterFresh = imageFormatSupport();
  const freshResult = await fresh;

  const perFresh = avifSupport({ freshCache: true });
  const perAfterFresh = avifSupport();

  // supportOf: any data URL, not cached.
  const supportOfWebp = await supportOf(urlFor("webp"));
  const supportOfBogus = await supportOf("data:image/png;base64,AAAA");
  const supportOfGarbage = await supportOf("not a data url");

  await loadUmd(umdUrl);

  return {
    ok: true,
    result,
    keyTypes: Object.fromEntries(Object.entries(result).map(([k, v]) => [k, typeof v])),
    cachedPromise: first === second,
    sameCacheAsGlobal: withGlobalImage === first,
    cachedResult: result === again,
    perFormat,
    subpathCached,
    freshCache: {
      newPromise: fresh !== first,
      replacedCache: afterFresh === fresh,
      sameResult: JSON.stringify(freshResult) === JSON.stringify(result),
      perFormatNewPromise: perFresh !== perFormatPromises.avif,
      perFormatReplacedCache: perAfterFresh === perFresh,
    },
    supportOf: { webp: supportOfWebp, bogus: supportOfBogus, garbage: supportOfGarbage },
    probe: {
      webp: await probe(urlFor("webp")),
      avif: await probe(urlFor("avif")),
      heif: await probe(urlFor("heif")),
      jxl: await probe(urlFor("jxl")),
    },
    // The UMD build shares the code but not the ESM module's cache, so it must
    // answer on its own.
    umdGlobal: typeof window.imageFormatSupport,
    umdResult: await window.imageFormatSupport(),
  };
}

try {
  window.__result = await run();
} catch (error) {
  window.__result = { ok: false, error: String(error && error.stack ? error.stack : error) };
}
