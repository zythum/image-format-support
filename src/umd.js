import { imageFormatSupport } from "./index.js";

// Browser-global / UMD entry. Default-exporting the function keeps
// `window.imageFormatSupport()` callable, the way the 0.0.x UMD build worked.
export default imageFormatSupport;
