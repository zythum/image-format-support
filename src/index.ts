import { avifSupport } from "./avif.js";
import { heifSupport } from "./heif.js";
import { webpSupport } from "./webp.js";

export interface ImageFormatSupport {
  webp: boolean;
  avif: boolean;
  heif: boolean;
}

let imageSupportCache: Promise<ImageFormatSupport> | null = null;

/** Whether the browser can decode webp, avif and heif images. */
export function imageFormatSupport(): Promise<ImageFormatSupport> {
  if (imageSupportCache) {
    return imageSupportCache;
  }
  return (imageSupportCache = Promise.all([
    webpSupport(),
    avifSupport(),
    heifSupport(),
  ]).then(function (results) {
    return {
      webp: results[0],
      avif: results[1],
      heif: results[2],
    };
  }));
}

export { avifSupport, heifSupport, webpSupport };
