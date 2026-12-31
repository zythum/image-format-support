import type { ImageConstructor, ImageOption } from "./types.js";

/**
 * The image implementation to probe with: the one passed in, or the global
 * `Image`. Throws a readable error when neither exists (Node, SSR, workers).
 */
export function resolveImage(options?: ImageOption): ImageConstructor {
  const ctor = options?.Image ?? (globalThis as { Image?: ImageConstructor }).Image;
  if (typeof ctor !== "function") {
    throw new Error(
      "image-format-support: no Image implementation available here. Pass one in, " +
        "e.g. imageFormatSupport({ Image }) — node-canvas exports a compatible Image.",
    );
  }
  return ctor;
}
