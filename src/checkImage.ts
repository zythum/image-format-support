/**
 * Decode `url` in a detached <img> and report whether the browser produced a
 * 2x2 bitmap. A 100ms deadline keeps an unsupported format from hanging — it
 * resolves `false` instead.
 */
export function checkImage(url: string): Promise<boolean> {
  return new Promise(function (resolve) {
    var img = new Image();
    var timer = setTimeout(() => {
      img.onload = img.onerror = function () {};
      clearTimeout(timer);
      resolve(false);
    }, 100);
    img.onload = img.onerror = function () {
      img.onload = img.onerror = function () {};
      clearTimeout(timer);
      resolve(img.height === 2);
    };
    img.src = url;
  });
}
