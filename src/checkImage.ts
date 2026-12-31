/**
 * Decode `url` in a detached <img> and report whether the browser produced a
 * 2x2 bitmap.
 *
 * `img.decode()` settles once the bitmap is really decoded (or has failed), so
 * there is no "decoding took longer than the timeout" race. Environments
 * without <img> — Node, SSR, workers — resolve `false`.
 */
export function checkImage(url: string): Promise<boolean> {
  if (typeof Image === "undefined") {
    return Promise.resolve(false);
  }

  const img = new Image();

  if (typeof img.decode !== "function") {
    // Very old browsers only have the load/error events.
    return new Promise(function (resolve) {
      img.onload = () => resolve(img.naturalHeight === 2);
      img.onerror = () => resolve(false);
      img.src = url;
    });
  }

  img.src = url;
  return img.decode().then(
    () => img.naturalHeight === 2,
    () => false,
  );
}
