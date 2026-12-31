import { checkImage } from "./checkImage.js";

const webp = "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoCAAIAAUAmJaQAA3AA/vz0AAA=";

let supportCache: Promise<boolean> | null = null;

/** Whether the browser can decode webp images. */
export function webpSupport(): Promise<boolean> {
  if (!supportCache) {
    supportCache = checkImage(webp);
  }
  return supportCache;
}
