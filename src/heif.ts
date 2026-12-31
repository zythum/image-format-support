import { checkImage } from "./checkImage.js";
import { resolveImage } from "./resolveImage.js";
import type { ImageConstructor, SupportOptions } from "./types.js";

const heif = "data:image/heif;base64,AAAAGGZ0eXBoZWljAAAAAG1pZjFoZWljAAABL21ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAHBpY3QAAAAAAAAAAAAAAAAAAAAADnBpdG0AAAAAAAEAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABodmMxAAAAAK9pcHJwAAAAkmlwY28AAAB2aHZjQwEBYAAAAAAAAAAAAADwAPz9+PgAACcDoAABAB5AAQwG//8BYAAAAwAAAwAAAwAAAwAAAwAAreTLgSChAAEAI0IBBwFgAAADAAADAAADAAADAAADAAChInJJlreTLySZNdggogABAAdEAcA98DMkAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAVaXBtYQAAAAAAAAABAAECgQIAAAAiaWxvYwAAAABEQAABAAEAAAAAAU8AAQAAAAAAAAAOAAAAFm1kYXQAAAAKJgGvLvkQwuWM4A==";

// One cache entry per Image implementation: a browser <img> and node-canvas's
// Image can, and do, give different answers.
const supportCache = new WeakMap<ImageConstructor, Promise<boolean>>();

/** Whether the given (or global) Image implementation can decode heif images. */
export function heifSupport(options?: SupportOptions): Promise<boolean> {
  const ImageCtor = resolveImage(options);
  if (!options?.freshCache) {
    const cached = supportCache.get(ImageCtor);
    if (cached) {
      return cached;
    }
  }
  const promise = checkImage(heif, ImageCtor);
  supportCache.set(ImageCtor, promise);
  return promise;
}
