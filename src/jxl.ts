import { checkImage } from "./checkImage.js";
import type { SupportOptions } from "./types.js";

const jxl = "data:image/jxl;base64,/woIEBAJCAABADAASxiLFcJJQR6A/gAA";

let supportCache: Promise<boolean> | null = null;

/** Whether the browser can decode jxl images. */
export function jxlSupport(options?: SupportOptions): Promise<boolean> {
  if (!options?.freshCache && supportCache) {
    return supportCache;
  }
  return (supportCache = checkImage(jxl));
}
