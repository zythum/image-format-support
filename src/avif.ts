import { checkImage } from "./checkImage.js";
import { resolveImage } from "./resolveImage.js";
import type { ImageConstructor, SupportOptions } from "./types.js";

const avif = "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAGhbWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAsaWxvYwAAAABEAAACAAEAAAABAAAB3gAAABkAAgAAAAEAAAHJAAAAFQAAAEJpaW5mAAAAAAACAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAAAaaW5mZQIAAAAAAgAAYXYwMUFscGhhAAAAABppcmVmAAAAAAAAAA5hdXhsAAIAAQABAAAA12lwcnAAAACxaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIAAoAAAAAUaXNwZQAAAAAAAAACAAAAAgAAAA5waXhpAAAAAAEIAAAADGF2MUOBABwAAAAAOGF1eEMAAAAAdXJuOm1wZWc6bXBlZ0I6Y2ljcDpzeXN0ZW1zOmF1eGlsaWFyeTphbHBoYQAAAAAeaXBtYQAAAAAAAAACAAEEAQKDBAACBAUGhwgAAAA2bWRhdBIACgQYADLVMgsWQBhhIAQqrNj/+BIACgUYADLEoDIOFkADDDDCQAACDaqCCb4=";

// One cache entry per Image implementation: a browser <img> and node-canvas's
// Image can, and do, give different answers.
const supportCache = new WeakMap<ImageConstructor, Promise<boolean>>();

/** Whether the given (or global) Image implementation can decode avif images. */
export function avifSupport(options?: SupportOptions): Promise<boolean> {
  const ImageCtor = resolveImage(options);
  if (!options?.freshCache) {
    const cached = supportCache.get(ImageCtor);
    if (cached) {
      return cached;
    }
  }
  const promise = checkImage(avif, ImageCtor);
  supportCache.set(ImageCtor, promise);
  return promise;
}
