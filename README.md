# image-format-support

> Detect support for image formats(avif/heif/webp) in the browser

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
});

```

Also available as a UMD/global build (`index.js`) for `<script>` tags:

```html
<script src="https://unpkg.com/image-format-support/index.js"></script>
<script>
  imageFormatSupport().then(console.log);
</script>
```

## Development

```bash
npm install
npm run build   # regenerate index.js (UMD) and index.module.js from src/index.js
npm test        # node checks + browser test in Chrome
```

`src/index.js` is the only source of truth; `index.js` and `index.module.js` are
generated and committed. `npm test` fails if they drift from `src/`.