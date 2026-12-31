import type { ImageConstructor } from "./types.js";

/**
 * Decode `url` in a detached image and report whether it produced a 2x2 bitmap.
 *
 * Uses `img.decode()` when the implementation has it (browser <img>), so there
 * is no "decoding took longer than the timeout" race; otherwise falls back to
 * the load/error events (node-canvas's Image).
 */
export function checkImage(url: string, ImageCtor: ImageConstructor): Promise<boolean> {
  const img = new ImageCtor();

  if (typeof img.decode === "function") {
    img.src = url;
    return img.decode().then(
      () => img.naturalHeight === 2,
      () => false,
    );
  }

  return new Promise(function (resolve) {
    img.onload = () => resolve(img.naturalHeight === 2);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}
