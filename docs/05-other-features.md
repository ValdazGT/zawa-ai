# 05 — The other feature families

The enhancer and resize are in [03](03-enhancer.md). This chapter is the rest of
`api.posters.meitu.com`: what runs for a guest, what is gated, and where the
unknowns are.

## Guest-usable

### Cutout / background removal — `matting/sod.json`

`CutoutTask.detectImage` posts a `CutoutMediaInfo` in the `sod` field:

```json
{
  "media_info_list": [
    { "media_data": "https://…/photo.jpg", "media_profiles": { "media_data_type": "url" } }
  ],
  "parameter": { "rsp_media_type": "png", "nMask": true, "exist_salient": false }
}
```

The answer is **synchronous** — no `msg_id`, no polling — and it is an RGBA PNG
whose alpha channel is the foreground mask (verified: 640×564, alpha covers
~44 % of the frame, 28.8 KB). `matting/sod_2c.json` is the same call with the
second model variant and gives a slightly different matte (38.2 KB).

```js
import { PosterClient, cutout } from 'zawa-ai';

const client = new PosterClient();
const cut = await cutout(client, photoUrl);                 // -> { url, profiles }
const cut2 = await cutout(client, photoUrl, { variant: '2c' });
```

`parameter` mirrors `MediaParameter`: `rsp_media_type` (default `png`), `nMask`,
`exist_salient`, `model_type`, `Kind`, `version`, `use_fe`, `return_fe`. The
drops default to `nMask:true`; `modelType` is optional.

### Text / watermark removal — `matting/eraser_watermark.json`

`DivisionTextWatermarkTask` → `wx1.s()`. No mask image; the single flag that
matters is `automatic`:

```json
{
  "parameter": {
    "rsp_media_type": "url", "requester": "design_studio_app",
    "target": "text", "automatic": true, "dilated": true,
    "return_translucent": false, "rgb_mask": false
  },
  "media_info_list": [ { "media_data": "https://…", "media_profiles": { "media_data_type": "url" } } ]
}
```

* `target` is `text` or `watermark`.
* `automatic: true` → the **inpainted image**; `automatic: false` → the **detection
  mask only** (2–7 colours, ~2 KB) — that mask is what the app shows as a preview.

Verified: near-white pixels in the text band `2614 → 36`, corner watermark
`279 → 0`, rest of the image intact:

```js
import { PosterClient, removeText } from 'zawa-ai';
const r = await removeText(new PosterClient(), photoUrl, { target: 'text' });
```

### Glasses / eye-reflection removal — `matting/rm_eye_glasses.json`

Posts a `{media_info_list, parameter}` envelope and returns a task `msg_id`
polled through `matting/query.json`. On a photo with no glasses the result is a
pass-through (RMSE 0.0025 against the source), so the endpoint works for a guest.

### Video watermark removal — `v1/mtlab/video_watermark_async`

```json
POST v1/mtlab/video_watermark_async   url=<video url>&aspect_ratio=<"1:1" …>  (aspect_ratio optional)
GET  v1/mtlab/query?msg_id=…&type=video_watermark   → data.media_info_list[0].media_data
```

`VideoWatermarkTask` (roboneo) — it is what `WatermarkCheckHelper.onDownloadAnyway`
calls when saving a feed video. A guest request is **accepted** and returns a
processed video; the job runs under `type: "video_watermark"`.

Caveat: on a synthetic overlay (white "ZAWA" text drawn top-right) the returned
video kept the text (990 → 960 white pixels in that corner, i.e. re-encode noise
only). The task exists to strip the app's own feed watermark, so it likely keys
on that overlay rather than on arbitrary text. Not verified against a real feed
video.

### OCR — `ocr/image_open_ocr.json`

`image_url=…&source=1`. Returns `data.value.text` (array of strings) and
`data.value.location` (quads per line). Read two overlaid strings correctly.

### Logo removal — `matting/logo_seg.json`

`DivisionLogoTask` → `wx1.w`. Same `SmartRemoverReq` envelope with a
`LogoSegParameter`; the app passes **all defaults**:

```json
{
  "parameter": { "inpaint": true, "requester": "design_studio", "task": "logo_seg",
                 "userboxes": [], "rsp_media_type": "url" },
  "media_info_list": [ { "media_data": "https://…", "media_profiles": { "media_data_type": "url" } } ]
}
```

* `inpaint: true` → the photo with the logo painted out, and the detected box in
  `data.parameter.detected_boxes` (normalised 0–1 quad).
* `inpaint: false` → the binary mask.

Verified on a photo with a drawn blue badge + wordmark: the box landed exactly on
the badge (`[[0.664,0.062] … [0.956,0.207]]`) and the blue pixels went `11144 → 0`.
On a photo with no logo: empty mask and the inpainted image is byte-identical to
the source.

**The queue is slow for this task** — the two runs waited ~4 minutes before the
worker picked them up (`waiting_time: 263109` ms, `alg_process_time` 227 ms). Use a
long polling window; the default 5 s poll will look like a timeout otherwise.

### Subject / passerby mask — `matting/pet_ins_seg.json`

`DivisionPassersTask` → `wx1.m`, a `NormalParameter` with `rsp_media_type: "url"`
and the count box `zhuti-luren-ins-box: 1` (and `zhuti-luren-merge: 1` for the
merged mask — the combination that returns quickly):

```json
{ "parameter": { "rsp_media_type": "url", "zhuti-luren-ins-box": 1, "zhuti-luren-merge": 1 },
  "media_info_list": [ … ] }
```

Returns a binary PNG mask (640×564, 2 colours, 4.4 KB, ~44 % coverage on the test
portrait). `ins-box` alone queued past the 5-minute poll window; `merge` alone
answers `100006`.

### ai_puzzle recognition — `v2/ai_puzzle/recognition.json`

`img_url=…` → `{"category":"clothes"}`. Guest-usable. `v2/ai_puzzle/create.json`
is the next step and answered `100000 参数异常` with the fields tried
(`img_info`, `label`, `cursor`, `count`), so its parameter shape is still unknown.

### Segmentation masks

`matting/instance_multi_seg.json`, `matting/clothsegment.json`,
`v2/matting/sam_everything.json`, `matting/open_vocabulary_segm.json`,
`matting/scribbleinteractseg.json` all answer with a mask PNG URL in
`data.media_info_list[0].media_data` — synchronous. `pet_ins_seg` answers
`100006`.

## Callable, parameter shape not finished

| endpoint | what | answer |
|---|---|---|
| `matting/znxc.json` | AI eraser (image + mask) | `300004` — tried the app's `{rsp_media_type:"png", use_sod:"false", model_type:"lama"}` with image + PNG mask, still rejected |
| `matting/text_remover_img_sd.json` | AI eraser variant | task created (needs mask as 2nd media) |
| `matting/aigc_auto_ident_elim_flow.json` | auto identify & eliminate | `300022` — even with the app's exact `{target, automatic:false, rsp_media_type:"png", userboxes:"", requester:"design_studio"}` |
| `matting/aigc_passerby_remove_flow.json` | automatic passerby removal | `300025` — even with `{remove_type:"passby", img_sd_params:"{\"parameter\":{\"rsp_media_type\":\"url\"}}"}` |
| `matting/aigc_logo_remove_flow.json` | automatic logo removal | `300024` — even with `init_images={url}` + empty params |
| `matting/mtfashionrec.json` | fashion recognition | `300011` |
| `matting/poster_layering.json` | poster layering | task created, timed out |

Mask-based erasers take the mask as a **second** `media_info_list` entry (image
first, then a PNG mask):

```
RemoveGanTask   → matting/znxc.json                 parameter NormalParameter{rsp_media_type:"png", use_sod:"false", division:"lama"}
RemoveMergeTask → matting/text_remover_img_sd.json  parameter NormalParameter{model_type:"xiuxiu_pc", …}
```

`NormalParameter` keys: `rsp_media_type`, `use_sod`, `is_text`, `model_type`,
`seed`, `division`, `show_mask`, `keep_shadow`, `text_remove_param`,
`force_origin_resolution`, `high_quality_encode`, `pre_crop_params`,
`zhuti-luren-ins-box`, `zhuti-luren-merge`.

## Login-gated

### The imagefixer (repair) pipeline

`imagefixer/*` (`dja`) is a second delivery-style family, separate from
`matting/image_restoration.json`. It has its own task types
(`pja.w.b(level, isVideo)`):

| app level | photo `type` | video `type` |
|---|---|---|
| `imagefixer_hd` | `hd_pic` | `hd_video` |
| `imagefixer_uhd` | `uhd_pic` | `uhd_video` |
| `imagefixer_uhd_ai` | `uhd_ai_pic` | — |
| `imagefixer_hd_human` | `hd_human_pic` | `hd_human_video` |
| `imagefixer_uhd_goods` | `uhd_goods_pic` | — |
| `imagefixer_text` | `text_pic` | — |

Endpoints: `imagefixer/init`, `imagefixer/generate_group_task_id`,
`imagefixer/delivery` (fields `type`, `media_info`, `group_task_id`, `ext_params`
= `RepairExtParams{file_id, open_degree}`, `task_param` = `RepairParameter`, plus
`open_degree` and `transfer_id`), `imagefixer/query`, `imagefixer/batch_query`,
`imagefixer/task_list`.

**All of it answers `401 未登录`** — the whole family is behind a login (and the
price tips mention 美豆 per use and 会员专属特权 for `imagefixer_uhd`). `init` is
readable without an account and lists the server's own gear names and prices:

```
imagefixer_hd       高清-图片：每日限免次数 / 高清-视频：2美豆/分钟
imagefixer_hd_human 人像增强-图片：会员专属特权 / 视频 4美豆/分钟
imagefixer_uhd      超清-图片：会员专属特权 / 视频 3美豆/分钟
imagefixer_text     文字增强-图片：会员专属特权
imagefixer_uhd_ai, imagefixer_uhd_goods, clearness_anime, clearness_concert,
clearness_deblur, clearness_omni, clearness_rephoto
```

The `clearness_*` names from `init` are **not** valid `with_algorithm` values on
`matting/image_restoration.json` (`100000 参数异常`) — those run only through the
imagefixer pipeline.

### The rest

| endpoint | what | answer |
|---|---|---|
| `ai_image_expand/expand.json` | AI expand / outpainting | `401 未登录` |
| `ai_image_manipulation/create_task` | AI reimage | `401 未登录` |
| `ai_product/*`, `ai_model/*`, `ai_text_poster/*`, `ai_poster/*` | the AI studio features | all carry the login gate |
| `image_compress/create.json` | image compression | `401 未登录` (`get_init_data` / `total` are readable) |
| `v1/video/remove_watermark*` | another video-watermark route | `11001` |
| `v1/mtlab/ai_text`, `v1/mtlab/ai_video_watermark_async` | — | `10007` |
| `api.zawa.ai/*` | account, subscription, agent | login by definition |

The `401` is the server's own login check, before any work happens — the request
signature is fine (the same client signs every guest-usable call above).

## Guest-readable config (no output, but useful)

These answer a guest and are how the app discovers its own gear names and
prices:

| endpoint | what it gives |
|---|---|
| `imagefixer/init` | every repair gear + price tip (see above) |
| `ai_poster/get_conf` | 12 KB of poster categories/formulas |
| `ai_puzzle/get_conf` | puzzle labels |
| `ai_product/model_list` | AI Goods models (`flux` …) |
| `ai_logo/init` | 38 KB, points at `titan-h5.meitu.com` for the logo flow |
| `ai_image_manipulation/get_init_data` | preset prompts, mask flags |
| `image_compress/init` | compression gears |
| `sample/images` | sample gallery |
| `panel/tab_list` | home tabs |
