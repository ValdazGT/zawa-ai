# zawa-ai

Run Zawa (X-Design) cloud image features from Node.js, without an account.

Zawa is Starii's design app (`com.starii.xdesign`) built on Meitu's RoboNeo/poster
stack. Its image features are ordinary Meitu poster-cloud tasks
(`api.posters.meitu.com`): signed forms, create → poll → download. This module
replays that protocol.

## What works

| function | gear | endpoint |
|---|---|---|
| `enhance({ gear: 'hd' })` | 高清 (`clearness_high`) | `matting/image_restoration.json` |
| `enhance({ gear: 'ultra' })` | 超清 (`clearness`) | same |
| `enhance({ gear: 'portrait' })` | 人像增强 (`clearness_portrait`) | same |
| `enhance({ gear: 'uhd' })` | UHD AI (`ai_super_clear`) | same |
| `resize` | 无损改尺寸 (super resolution) | `matting/imagesr.json` |
| `removeText` | automatic text / watermark removal | `matting/eraser_watermark.json` |
| `cutout` | background removal (RGBA PNG) | `matting/sod.json` |
| `removeLogo` | logo detection + removal | `matting/logo_seg.json` |
| `subjectMask` | subject / passerby mask | `matting/pet_ins_seg.json` |

Verified without an account: a 720×720 JPEG comes back at 2560×2560 from the UHD
gear; `resize` took a 200×265 source to 800×1060.

## Install

```bash
npm install zawa-ai
```

Node.js 18+ (uses global `fetch`). No runtime dependencies.

## Usage

ESM:

```js
import { PosterClient, enhance } from 'zawa-ai';

const client = new PosterClient();
const r = await enhance(client, 'https://…/photo.jpg', { gear: 'uhd', width: 720, height: 720 });
console.log(r.url);
```

CommonJS:

```js
const { PosterClient, enhance } = require('zawa-ai');

const client = new PosterClient();
enhance(client, 'https://…/photo.jpg', { gear: 'ultra' }).then((r) => console.log(r.url));
```

Image sources can be an http(s) URL, a local file path, a `Buffer`/`Uint8Array`,
a base64 string or a data URL. Anything other than an http(s) URL is uploaded
through Meitu's shared `upload/policy` service first, because the cloud worker
only fetches sources on Meitu storage; a third-party URL leaves the task queued
forever.

```js
import fs from 'node:fs';
import { PosterClient, enhance } from 'zawa-ai';

const client = new PosterClient();
const buf = fs.readFileSync('photo.jpg');

const fromBuffer = await enhance(client, buf, { gear: 'uhd' });
const fromBase64 = await enhance(client, buf.toString('base64'), { gear: 'hd' });
const fromPath = await enhance(client, 'photo.jpg', { gear: 'ultra' });
const fromDataUrl = await enhance(client, 'data:image/jpeg;base64,' + buf.toString('base64'), { gear: 'portrait' });

fs.writeFileSync('out.jpg', Buffer.from(await (await fetch(fromBuffer.url)).arrayBuffer()));
```

For UHD the source dimensions are detected from the buffer (JPEG, PNG, WebP,
GIF, BMP); pass `width`/`height` when the format is not detected or the input is
a URL. `uploadFile(path)` and `uploadBuffer(buf)` are still there when you want
the Meitu URL without running a task.

Other helpers (`client` is a `PosterClient`; `url` is a Meitu-uploaded image URL):

```js
import { resize, removeText, cutout, removeLogo, subjectMask } from 'zawa-ai';

const big = await resize(client, url, { width: 2000, height: 2000 });
const clean = await removeText(client, url, { target: 'text' });
const cut = await cutout(client, url);
const mask = await removeLogo(client, url, { inpaint: false });
const subject = await subjectMask(client, url);
```

`resize` returns `{ url, profiles }` like the enhancer. `removeText` defaults to
`target: 'text'` and also accepts `'watermark'`. `cutout` answers synchronously
with an RGBA PNG URL, so there is nothing to poll, and `removeLogo` with
`inpaint: false` returns the detection mask instead of the cleaned photo.
`subjectMask` resolves to a binary mask.

See [docs/03 — The enhancer](docs/03-enhancer.md) for the request shapes,
[04 — Uploading](docs/04-uploading.md) for the upload step and the create → poll
loop, and [02 — Request signing](docs/02-request-signing.md) for the signer.

## Layout

`src/` is the source of truth. `npm run build` writes:

* `dist/esm/`: ESM build mirroring the files in `src/` (plus a `package.json` with `"type": "module"`)
* `dist/cjs/`: CommonJS build mirroring the files in `src/`, with `.cjs` extensions
* `dist/types/index.d.ts`: type declarations

`package.json` maps `import` to `dist/esm/index.js` and `require` to
`dist/cjs/index.cjs`. The committed `dist/` is the output of the same build.

```
zawa-ai/
├── scripts/build.mjs       esbuild: src/ -> dist/esm + dist/cjs + dist/types
├── src/
│   ├── index.js            public surface (named + default export)
│   ├── index.d.ts          type declarations
│   ├── api.js              signed client for api.posters.meitu.com
│   ├── enhance.js          create + poll helpers for the enhancer/resize/etc
│   ├── sig.js              the libnativeff.so signer
│   ├── secrets.js          108 clientId → secret pairs from the native table
│   └── upload.js           Meitu upload/policy flow for local files
├── test/                   node:test suites (ESM vs CJS parity, signer vector)
├── docs/
│   ├── 01-artifact-and-tooling.md
│   ├── 02-request-signing.md
│   ├── 03-enhancer.md
│   ├── 04-uploading.md
│   └── 05-other-features.md
└── examples/enhance.mjs
```

Development:

```bash
git clone https://github.com/ValdazGT/zawa-ai.git
cd zawa-ai
npm install # esbuild, build-time only
npm run build # src/ -> dist/
npm test
```

## Documentation

Read [docs/](docs/README.md). Start with
[03 — The enhancer](docs/03-enhancer.md) for the request shapes, and
[02 — Request signing](docs/02-request-signing.md) for how the requests are
authenticated, including the clientId mismatch that has to be worked around.

## Status

The enhancer family and resize are done and verified. Text/watermark removal,
cutout (background removal), logo removal and subject masks are ported and
verified too (logo tasks queue for minutes; see the docs). The mask-based erasers
and segmentation routes accept requests but need more parameters. The whole
`imagefixer` repair family, `expand` and `ai_image_manipulation` answer
`401 未登录` for a guest. See
[05 — The other feature families](docs/05-other-features.md) for the map.

Licence: MIT.
