export interface ImageFormatSupport {
  webp: boolean;
  avif: boolean;
  heif: boolean;
  jxl: boolean;
}

export interface SupportOptions {
  /** Ignore the cached probe and run it again, replacing the cache. */
  freshCache?: boolean;
}
