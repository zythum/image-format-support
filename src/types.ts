/** The parts of an image element that the probe touches. */
export interface ImageLike {
  /** Source to load. Only data URLs are ever assigned. */
  src: unknown;
  /** Intrinsic height once the image has loaded; the probe images are 2x2. */
  readonly naturalHeight?: number;
  /** `HTMLImageElement.decode()`, used when present. */
  decode?: () => Promise<void>;
  onload?: unknown;
  onerror?: unknown;
}

/**
 * Anything that constructs an image: the global `Image`, or node-canvas's
 * `Image` (which has `src` / `naturalHeight` / `onload` / `onerror`).
 */
export type ImageConstructor = new () => ImageLike;

export interface ImageOption {
  /**
   * Image implementation to probe with. Defaults to the global `Image`;
   * pass one in where there is no global (Node, SSR, workers) — e.g.
   * node-canvas's `Image`.
   */
  Image?: ImageConstructor;
}

export interface SupportOptions extends ImageOption {
  /** Ignore the cached probe and run it again, replacing the cache. */
  freshCache?: boolean;
}

export interface ImageFormatSupport {
  webp: boolean;
  avif: boolean;
  heif: boolean;
  jxl: boolean;
}
