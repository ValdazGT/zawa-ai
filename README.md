# zawa-hd

Run **Zawa (X-Design)** cloud image features from Node.js — **without an account**.

Zawa is Starii's design app (`com.starii.xdesign`) built on Meitu's RoboNeo/poster
stack. Its image features are ordinary Meitu poster-cloud tasks
(`api.posters.meitu.com`): signed forms, create → poll → download. This module
replays that protocol.

## What works

| command | gear | endpoint |
|---|---|---|
| `enhance --gear hd` | 高清 (`clearness_high`) | `matting/image_restoration.json` |
| `enhance --gear ultra` | 超清 (`clearness`) | same |
| `enhance --gear portrait` | 人像增强 (`clearness_portrait`) | same |
| `enhance --gear uhd` | **UHD AI** (`ai_super_clear`) | same |
| `resize --width --height` | 无损改尺寸 (super resolution) | `matting/imagesr.json` |
| `remove-text [--target text\|watermark]` | automatic text / watermark removal | `matting/eraser_watermark.json` |
| `cutout [--variant 2c]` | background removal (RGBA PNG) | `matting/sod.json` |
| `remove-logo [--mask]` | logo detection + removal | `matting/logo_seg.json` |

Verified without an account: a 720×720 JPEG comes back at 2560×2560 from the UHD
gear; `resize` took a 200×265 source to 800×1060.

## Install and use

```sh
node cli.js enhance ./photo.jpg --gear uhd --width 720 --height 720 --out out.jpg
node cli.js resize  ./photo.jpg --width 2000 --height 2000 --out big.jpg
node cli.js enhance https://example.com/in.jpg --gear ultra
node cli.js remove-text ./photo.jpg --target text --out clean.jpg
node cli.js cutout ./photo.jpg --out cutout.png
node cli.js remove-logo ./photo.jpg --out clean.jpg   # --mask untuk masknya saja
node cli.js query <msg_id>
node cli.js gears
```

Or from code:

```js
import { PosterClient, enhance } from 'zawa-hd';

const client = new PosterClient();
const r = await enhance(client, 'https://…/photo.jpg', { gear: 'uhd', width: 720, height: 720 });
console.log(r.url);
```

Local files are uploaded through Meitu's shared `upload/policy` service first,
because the cloud worker only fetches sources on Meitu storage — a third-party URL
leaves the task queued forever. See [04 — Uploading](docs/04-uploading.md).

## Layout

```
zawa-hd/
├── cli.js                  command line
├── src/
│   ├── api.js              signed client for api.posters.meitu.com
│   ├── enhance.js          create + poll helpers for the enhancer and resize
│   ├── sig.js              the libnativeff.so signer
│   ├── secrets.js          108 clientId → secret pairs from the native table
│   └── upload.js           Meitu upload/policy flow for local files
├── docs/
│   ├── 01-artifact-and-tooling.md
│   ├── 02-request-signing.md
│   ├── 03-enhancer.md
│   └── 04-uploading.md
└── examples/enhance.mjs
```

## Documentation

Read [docs/](docs/README.md). Start with
[03 — The enhancer](docs/03-enhancer.md) for the request shapes, and
[02 — Request signing](docs/02-request-signing.md) for how the requests are
authenticated, including the clientId mismatch that has to be worked around.

## Status

Early. The enhancer family and resize are done and verified. Text/watermark removal, cutout (background removal) and logo removal are ported
and verified too (logo tasks queue for minutes — see docs). The mask-based erasers and segmentation routes accept requests but need more
parameters; the whole `imagefixer` repair family, `expand` and
`ai_image_manipulation` answer `401 未登录` for a guest. See
[05 — The other feature families](docs/05-other-features.md) for the map.

Licence: private, all rights reserved.
