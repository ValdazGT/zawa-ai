# 05 — The other feature families

The enhancer and resize are done ([03](03-enhancer.md)). This is what the rest of
`api.posters.meitu.com` looks like, as far as it can be driven from outside the
app.

## Working without an account

### Text / watermark removal

`POST matting/eraser_watermark.json`, field `params` = a `SmartRemoverReq`
(`{parameter, media_info_list}`), no mask image needed:

```json
{
  "parameter": {
    "rsp_media_type": "url",
    "requester": "design_studio_app",
    "target": "text",
    "automatic": true,
    "dilated": true,
    "return_translucent": false,
    "rgb_mask": false
  },
  "media_info_list": [
    { "media_data": "https://…/photo.jpg", "media_profiles": { "media_data_type": "url" } }
  ]
}
```

* `target` is `text` or `watermark`; the app picks it from the tool the user is in
  (`text` when the mask type is text, `LAYER_WATERMARK` otherwise).
* **`automatic` decides what comes back**: `true` runs detection and returns the
  inpainted image, `false` returns the *detection mask* only (2–7 colours, a few
  kilobytes). The app uses the mask as a preview, which is why its own call sets
  `rgb_mask`/`return_translucent` to true.
* `requester` is a billing bucket string; `design_studio_app` is the app's own.

Verified on a photo with two overlay strings: near-white pixels in the text band
went `2614 → 36`, and the corner watermark `279 → 0`, with the rest of the image
intact. `node cli.js remove-text photo.jpg --target text` runs it.

Source: `com/meitu/poster/editor/smartremover/model/DivisionTextWatermarkTask.java`
→ `wx1.s()` → `matting/eraser_watermark.json`; `TextWatermarkParameter`.

## Callable, parameter shape not finished

These accept a request and answer with a `msg_id`, so the transport and signature
are right; the algorithm wants more arguments than are documented here.

| endpoint | what it is | current answer |
|---|---|---|
| `matting/logo_seg.json` | logo detection / removal | task created, then `100007 服务异常请重试` |
| `matting/znxc.json` | AI eraser (image + mask) | `300004` — wants more of `NormalParameter` |
| `matting/text_remover_img_sd.json` | AI eraser variant (image + mask) | task created |
| `matting/scribbleinteractseg.json` | scribble-guided matting | task created |
| `matting/open_vocabulary_segm.json` | open-vocabulary segmentation | task created |
| `v2/matting/sam_everything.json` | SAM | returns inline data |
| `matting/instance_multi_seg.json` | instance segmentation | returns inline data |
| `matting/clothsegment.json` | clothing segmentation | returns inline data |
| `ocr/image_open_ocr.json` | OCR | returns inline data |
| `matting/pet_ins_seg.json` | pet segmentation | `100006` |

The mask-based ones take the mask as a **second** `media_info_list` entry (the
image first, then a PNG mask), built by `SmartRemoverReq`:

```
RemoveGanTask     → matting/znxc.json                parameter NormalParameter{rsp_media_type:"png", use_sod:"false", division:"lama"}
RemoveMergeTask   → matting/text_remover_img_sd.json parameter NormalParameter{model_type:"xiuxiu_pc", …}
```

`NormalParameter`'s wire keys, for reference: `rsp_media_type`, `use_sod`,
`is_text`, `model_type`, `seed`, `division`, `show_mask`, `keep_shadow`,
`text_remove_param`, `force_origin_resolution`, `high_quality_encode`,
`pre_crop_params`, `zhuti-luren-ins-box`, `zhuti-luren-merge`.

## Needs an account

| endpoint | what it is | answer |
|---|---|---|
| `ai_image_expand/expand.json` | AI expand / outpainting | `401 未登录` |
| `ai_image_manipulation/create_task` | AI reimage | `401 未登录` |

Both are signed correctly — the `401` is the server's own login check, before any
work happens, so these cannot be driven by a guest. `expand` would otherwise be an
easy one: `{parameter:{rsp_media_type:"url", expand_ratio:1.5}, media_info_list:[…]}`
plus `transfer_id` and `ticket`, polling `ai_image_expand/show.json?msg_id=`.

## What is not a cloud endpoint at all

Cutout (背景移除) in the editor is not one of these routes: the editor exposes it
through `FUNC_TYPE` → `sod`, and the request shapes found so far belong to the
segmentation family above. Treat it as unresolved rather than absent.