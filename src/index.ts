import { avifSupport } from "./avif.js";
import { checkImage } from "./checkImage.js";
import { heifSupport } from "./heif.js";
import { jxlSupport } from "./jxl.js";
import type { ImageFormatSupport, SupportOptions } from "./types.js";
import { webpSupport } from "./webp.js";

export type { ImageFormatSupport, SupportOptions };

/**
 * Whether the browser can decode the image format behind an arbitrary data URL.
 * Not cached — the caller owns the URL.
 */
export function supportOf(dataUrl: string): Promise<boolean> {
  return checkImage(dataUrl);
}

let imageSupportCache: Promise<ImageFormatSupport> | null = null;

/** Whether the browser can decode webp, avif, heif and jxl images. */
export function imageFormatSupport(options?: SupportOptions): Promise<ImageFormatSupport> {
  if (!options?.freshCache && imageSupportCache) {
    return imageSupportCache;
  }
  return (imageSupportCache = Promise.all([
    webpSupport(options),
    avifSupport(options),
    heifSupport(options),
    jxlSupport(options),
  ]).then(function (results) {
    return {
      webp: results[0],
      avif: results[1],
      heif: results[2],
      jxl: results[3],
    };
  }));
}

export { avifSupport, heifSupport, jxlSupport, webpSupport };
