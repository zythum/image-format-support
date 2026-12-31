import { checkImage } from "./checkImage.js";
import type { SupportOptions } from "./types.js";

const webp = "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoCAAIAAUAmJaQAA3AA/vz0AAA=";

let supportCache: Promise<boolean> | null = null;

/** Whether the browser can decode webp images. */
export function webpSupport(options?: SupportOptions): Promise<boolean> {
  if (!options?.freshCache && supportCache) {
    return supportCache;
  }
  return (supportCache = checkImage(webp));
}
