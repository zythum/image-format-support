declare function imageFormatSupport(): Promise<{
  webp: boolean;
  avif: boolean;
  heif: boolean;
}>;
export { imageFormatSupport };
