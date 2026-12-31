# image-format-support

> Detect support for image formats(avif/heif/webp/jxl) in the browser

[![npm version](https://img.shields.io/npm/v/image-format-support?logo=npm&logoColor=white)](https://www.npmjs.com/package/image-format-support)
[![npm downloads](https://img.shields.io/npm/dm/image-format-support?logo=npm&logoColor=white)](https://www.npmjs.com/package/image-format-support)
[![types](https://img.shields.io/npm/types/image-format-support)](https://www.npmjs.com/package/image-format-support)
[![license](https://img.shields.io/npm/l/image-format-support)](./LICENSE)

## Install

```
npm i image-format-support
```

## Usage

```ts
import { imageFormatSupport } from 'image-format-support';

imageFormatSupport().then((result) => {
  console.log(`supports webp:` + result.webp);
  console.log(`supports avif:` + result.avif);
  console.log(`supports heif:` + result.heif);
  console.log(`supports jxl:` + result.jxl);
});

```

The result is cached per image implementation, so calling it again costs
nothing. Pass `{ freshCache: true }` to probe again (and replace that cache):

```ts
imageFormatSupport({ freshCache: true }).then(console.log);
```

### One format at a time

Each format has its own entry, so a bundler only pulls the probe image you
actually use. They are also re-exported from the main entry, and all of them
take the same options.

```ts
import { avifSupport } from 'image-format-support/avif';
import { webpSupport } from 'image-format-support/webp';
import { heifSupport } from 'image-format-support/heif';
import { jxlSupport } from 'image-format-support/jxl';

avifSupport().then((supported) => console.log(`supports avif:` + supported));
```

### Custom probe

`supportOf(dataUrl)` checks whether the image behind any data URL can be
decoded, using the same detection. It is not cached.

```ts
import { supportOf } from 'image-format-support';

supportOf('data:image/jxl;base64,/woIEBAJCAABADAASxiLFcJJQR6A/gAA').then(console.log);
```

### Node / your own Image

The probe needs an image implementation. In a browser it uses the global
`Image`; anywhere else — Node, SSR, workers — pass one in. node-canvas ships a
compatible `Image`:

```ts
import { Image } from 'canvas';
import { imageFormatSupport } from 'image-format-support';

const result = await imageFormatSupport({ Image });
```

Without a global `Image` and without the option, the call throws:

```
image-format-support: no Image implementation available here. Pass one in,
e.g. imageFormatSupport({ Image }) — node-canvas exports a compatible Image.
```

Caches are kept per image implementation, so a browser `<img>` and node-canvas's
`Image` never share results — they decode different formats.

### Script tags

For `<script>` tags, the UMD build exposes the function as a global:

```html
<script src="https://unpkg.com/image-format-support/dist/index.umd.js"></script>
<script>
  imageFormatSupport().then(console.log);
</script>
```

Under CommonJS, `require('image-format-support')` is the function itself:

```js
const imageFormatSupport = require('image-format-support');

imageFormatSupport().then(console.log);
```

## API

| Export | Signature |
| --- | --- |
| `imageFormatSupport` | `(options?: SupportOptions) => Promise<ImageFormatSupport>` |
| `avifSupport`, `webpSupport`, `heifSupport`, `jxlSupport` | `(options?: SupportOptions) => Promise<boolean>` |
| `supportOf` | `(dataUrl: string, options?: ImageOption) => Promise<boolean>` |

`SupportOptions`:

| Option | Type | Description |
| --- | --- | --- |
| `Image` | `new () => ImageLike` | Image implementation to probe with. Defaults to the global `Image`; required where there is none (Node, SSR, workers). |
| `freshCache` | `boolean` | Ignore the cached probe for this Image and run it again, replacing the cache. |

`ImageFormatSupport` is `{ webp: boolean; avif: boolean; heif: boolean; jxl: boolean }`.

Types ship with the package (`dist/*.d.ts`): `ImageFormatSupport`,
`SupportOptions`, `ImageOption`, `ImageConstructor`, `ImageLike`.

## How it works

Each format ships a tiny (2x2) data URL of that format. The probe loads it into
a detached image and checks that it decodes to a 2x2 bitmap — via `img.decode()`
when available, otherwise via the load/error events (node-canvas). A format the
browser cannot decode fails, and the probe reports `false`.

Results are cached per image implementation (`WeakMap` keyed by the
constructor), so repeated calls are free.

## Compatibility

- ESM, CommonJS and a UMD global (`window.imageFormatSupport()`): the main
  entry ships all three, and each format subpath ships ESM + CJS.
- Needs `Promise` and `WeakMap` (ES2015) — the same as 0.0.x.
- Built to ES2017 syntax (`build.target`), so browsers as old as Safari 11 /
  Chrome 58 / Firefox 52 can parse it and report `false` instead of throwing.

## Browser support (measured)

What `imageFormatSupport()` reports on macOS, cross-checked against a plain
`<img>` decode of the same bytes:

| Format | Chrome (headless) | Safari 27.2 |
| --- | --- | --- |
| webp | ✅ | ✅ |
| avif | ✅ | ✅ |
| heif | ❌ | ✅ |
| jxl | ✅ | ✅ |

HEIF is the interesting one: Safari decodes it with the macOS decoders, Chrome
does not. That is why the tests compare every probe against an independent
`<img>` decode instead of asserting a fixed answer.

### JPEG XL

JPEG XL only recently became default-on, so support is still uneven (MDN /
caniuse, December 2026):

| Browser | JPEG XL |
| --- | --- |
| Chrome | 155+ |
| Edge | not supported |
| Firefox | 158+ |
| Safari | 17+ — still images only, rendered after the whole file has downloaded |

For comparison, WebP is supported everywhere (Chrome 32+, Edge 18+, Firefox
65+, Safari 14+) and AVIF since Chrome 85 / Edge 121 / Firefox 93 / Safari 16.4.

## Development

```bash
npm install
npm run dev        # demo page at http://localhost:5173/demo/
npm run build      # vite -> dist/ (ESM, CJS, UMD) + tsc -> dist/*.d.ts
npm run typecheck  # tsc --noEmit
npm test           # build + typecheck + node checks + browser test in Chrome
```

```
src/index.ts         imageFormatSupport, supportOf + re-exports
src/avif.ts          avif probe -> image-format-support/avif
src/webp.ts          webp probe -> image-format-support/webp
src/heif.ts          heif probe -> image-format-support/heif
src/jxl.ts           jxl probe  -> image-format-support/jxl
src/checkImage.ts    shared probe helper (decode() / load events + 2x2 check)
src/resolveImage.ts  picks the Image implementation, throws when there is none
src/types.ts         ImageFormatSupport, SupportOptions, ImageOption, ImageLike
src/umd.ts           browser-global entry
samples/             sample images used by the demo
demo/                demo page, served by `npm run dev`
test/                node checks (node-canvas) + browser test (Vite + system Chrome)
```

`dist/` is generated by Vite and is not committed.
