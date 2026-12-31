/**
 * Runs in the browser (via Vite + system Chrome). Collects the facts the Node
 * harness asserts on, and parks them on window.__result.
 */
import { imageFormatSupport } from "image-format-support";

// The data URLs the library probes, read straight out of the source so the
// independent probe below tests the very same bytes.
import srcText from "../../src/index.ts?raw";

// The UMD build, loaded the way a <script> tag on a CDN would load it.
import umdUrl from "../../dist/index.umd.js?url";

const dataUrls = [...srcText.matchAll(/data:image\/\w+;base64,[A-Za-z0-9+/=]+/g)].map((m) => m[0]);
const urlFor = (type) => dataUrls.find((url) => url.startsWith(`data:image/${type}`));

/**
 * Independent probe: decode with a fresh <img>, no timeout, report whether the
 * browser produced a 2x2 bitmap. Deliberately a different code path from the
 * library's `checkImage` (which also has a 100ms deadline).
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
  const first = imageFormatSupport();
  const second = imageFormatSupport();

  const result = await first;
  const again = await second;

  await loadUmd(umdUrl);

  return {
    ok: true,
    result,
    keyTypes: Object.fromEntries(Object.entries(result).map(([k, v]) => [k, typeof v])),
    cachedPromise: first === second,
    cachedResult: result === again,
    probe: {
      webp: await probe(urlFor("webp")),
      avif: await probe(urlFor("avif")),
      heif: await probe(urlFor("heif")),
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
