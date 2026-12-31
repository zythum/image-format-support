import { avifSupport } from "./avif.js";
import { checkImage } from "./checkImage.js";
import { heifSupport } from "./heif.js";
import { jxlSupport } from "./jxl.js";
import { resolveImage } from "./resolveImage.js";
import type {
  ImageConstructor,
  ImageFormatSupport,
  ImageLike,
  ImageOption,
  SupportOptions,
} from "./types.js";
import { webpSupport } from "./webp.js";

export type { ImageConstructor, ImageFormatSupport, ImageLike, ImageOption, SupportOptions };

/**
 * Whether the given (or global) Image implementation can decode the image
 * behind an arbitrary data URL. Not cached — the caller owns the URL.
 */
export function supportOf(dataUrl: string, options?: ImageOption): Promise<boolean> {
  return checkImage(dataUrl, resolveImage(options));
}

// One cache entry per Image implementation.
const supportCache = new WeakMap<ImageConstructor, Promise<ImageFormatSupport>>();

/** Whether the given (or global) Image implementation can decode webp, avif, heif and jxl images. */
export function imageFormatSupport(options?: SupportOptions): Promise<ImageFormatSupport> {
  const ImageCtor = resolveImage(options);
  if (!options?.freshCache) {
    const cached = supportCache.get(ImageCtor);
    if (cached) {
      return cached;
    }
  }
  const promise = Promise.all([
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
  });
  supportCache.set(ImageCtor, promise);
  return promise;
}

export { avifSupport, heifSupport, jxlSupport, webpSupport };
