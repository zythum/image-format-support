import type { ImageConstructor, ImageLike } from "./types.js";

/**
 * Safari can resolve `decode()` before the image dimensions are populated for
 * data URLs ("lazy decoding"), so a height of 0 right after the promise settles
 * does not mean the format is unsupported. Give the event loop a turn — and
 * then a short delay — before giving up.
 */
async function settleHeight(img: ImageLike): Promise<boolean> {
  if (img.naturalHeight === 2) {
    return true;
  }
  await new Promise((resolve) => setTimeout(resolve, 0));
  if (img.naturalHeight === 2) {
    return true;
  }
  await new Promise((resolve) => setTimeout(resolve, 50));
  return img.naturalHeight === 2;
}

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
      () => settleHeight(img),
      () => false,
    );
  }

  return new Promise(function (resolve) {
    img.onload = () => resolve(img.naturalHeight === 2);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}
