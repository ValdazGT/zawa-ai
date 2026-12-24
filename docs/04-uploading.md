# 04 — Uploading and the task pipeline

## Why an upload step exists

The cloud worker downloads `media_data` itself, and it only trusts Meitu's own
storage. Point a task at a third-party URL and there is no error at all: the task
stays at `29901` (queued) forever, because no worker ever fetches it.

The app uploads through Meitu's **Puff** SDK (`com.meitu.puff`,
`BaseEditorImageTmpUploadPool`). The service underneath is Meitu's shared
`upload/policy`, which is the same one Wink uses, so `src/upload.js` is taken from
that port unchanged:

1. `GET https://strategy.app.meitudata.com/upload/policy?…`, signed with the
   dedicated upload clientId `6184556760494309377`;
2. the response carries provider credentials, here an OSS/qiniu order;
3. the file is `multipart/form-data` posted to that provider;
4. the provider's callback gives the final URL, e.g.
   `https://oss-vesdk-wink-priv.meitudata.com/mtlab_photo/….jpg?k=…&t=…`.

That URL is what goes into `media_data`. Verified end to end: a local 720×720 JPEG
uploaded this way, enhanced with the `uhd` gear, came back at 2560×2560.

```js
import fs from 'node:fs';
import { PosterClient, enhance } from 'zawa-ai';

const buf = fs.readFileSync('photo.jpg');
const r = await enhance(new PosterClient(), buf, { gear: 'uhd' });
fs.writeFileSync('out.jpg', Buffer.from(await (await fetch(r.url)).arrayBuffer()));
```

`enhance`, `resize`, `removeText`, `cutout`, `removeLogo` and `subjectMask`
take any of these as the image argument:

* an http(s) URL (used as-is);
* a local file path (read and uploaded);
* a `Buffer`, `Uint8Array` or `ArrayBuffer` (MIME sniffed from the magic bytes,
  and for JPEG/PNG/WebP/GIF/BMP the dimensions too);
* a base64 string, optionally a `data:image/...;base64,` URL.

Non-URL sources are uploaded through the same `upload/policy` flow below.
`resolveSource(input)` exposes that step on its own and returns
`{ url, uploaded, mime, width, height }`.

## Task pipeline

```
upload (optional)         → media_data URL
POST matting/image_restoration.json  (or matting/imagesr.json)
   └── data.msg_id
GET  matting/query.json?msg_id=…      every few seconds
   ├── error_code 29901  → keep waiting
   ├── error_code 0      → media_info_list[0].media_data is the result URL
   └── anything else     → failed, see 03-enhancer.md for the codes
```

`src/enhance.js` implements exactly that in `enhance()` / `resize()`, with
`onProgress` for each poll.

## What does not need an account

Everything in this module:

* signing (the guest `Access-Token: abcdefg` is folded into the payload, or omitted
  entirely and the payload is one value shorter);
* task creation, polling and result download;
* the shared upload policy.

Only `ticket`/`transfer_id` (coin billing) and the `Gnum-Token` device header
relate to an account. Both can be empty, and every result documented here was
produced with them empty. Paid gears are gated by the app's UI (subscription
checks before the request), not by the API.
