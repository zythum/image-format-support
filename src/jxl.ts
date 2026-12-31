import { checkImage } from "./checkImage.js";
import { resolveImage } from "./resolveImage.js";
import type { ImageConstructor, SupportOptions } from "./types.js";

const jxl = "data:image/jxl;base64,/woIEBAJCAABADAASxiLFcJJQR6A/gAA";

// One cache entry per Image implementation: a browser <img> and node-canvas's
// Image can, and do, give different answers.
const supportCache = new WeakMap<ImageConstructor, Promise<boolean>>();

/** Whether the given (or global) Image implementation can decode jxl images. */
export function jxlSupport(options?: SupportOptions): Promise<boolean> {
  const ImageCtor = resolveImage(options);
  if (!options?.freshCache) {
    const cached = supportCache.get(ImageCtor);
    if (cached) {
      return cached;
    }
  }
  const promise = checkImage(jxl, ImageCtor);
  supportCache.set(ImageCtor, promise);
  return promise;
}
