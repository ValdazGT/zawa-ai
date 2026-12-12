# 03 — The enhancer (HD / Ultra HD / UHD AI)

This is the feature the port started from: the "make clear" gears the save dialog
and the 变清晰 tool offer. All of them are one endpoint with a different
`with_algorithm`, and all of them work **without an account**.

## Where the contract comes from

* `com/meitu/poster/editor/cloud/executor/task/ClarityNewTask.java` — the gear
  strings ("clearness_high", "clearness", "clearness_portrait", "ai_super_clear")
  and how each one fills the parameter object.
* `defpackage/wv1.java` — the UI list that maps those three plus the AI gear.
* `com/meitu/poster/editor/cloud/executor/task/ClarityTask.java` — the older
  variant used by the save-quality path (`isSHD` → `ir_mode 4`, `with_version
  "V3"`; `isUHD` → `with_algorithm "ai_super_clear"`).
* `defpackage.wx1` — the Retrofit interface; the endpoint is
  `@POST("matting/image_restoration.json")` with form fields.

## Request

`POST https://api.posters.meitu.com/matting/image_restoration.json`
(`application/x-www-form-urlencoded`, plus the `sig` triple):

| field | value |
|---|---|
| `with_algorithm` | `clearness_high` \| `clearness` \| `clearness_portrait` \| `ai_super_clear` |
| `params` | JSON, see below |
| `ticket` | coin ticket; empty for a guest |
| `transfer_id` | empty for a guest |
| `origin_img_width`, `origin_img_height` | only for `ai_super_clear` |

`params` is a `ClarityReq`, i.e. an object with **two** members — this is the part
that is easy to get wrong:

```json
{
  "parameter": {
    "rsp_media_type": "url",
    "ir_mode": 3,
    "save_photo_format": 1
  },
  "media_info_list": [
    { "media_data": "https://.../photo.jpg",
      "media_profiles": { "media_data_type": "url" } }
  ]
}
```

`parameter` per gear:

| gear | `ir_mode` | extra |
|---|---|---|
| `clearness_high` (高清) | `0` | |
| `clearness` (超清) | `3` | |
| `clearness_portrait` (人像增强) | `4` | `use_hd_face_opt: 1` |
| `ai_super_clear` (UHD AI) | omitted | `create_value: 100`, `resemblance_value: 80`, `custom_size_flag: 1`, `hdr_value: 0`, plus the source dimensions as top-level fields |

`save_photo_format` is `2` for PNG sources and `1` otherwise.

## Response and polling

Create answers with the task id:

```json
{"ret":0,"error_code":0,"data":{"msg_id":"0f2c…-r00919faaf96"}}
```

Then `GET matting/query.json?msg_id=…` until `error_code` is `0`:

```json
{"error_code":0,"media_info_list":[
  {"media_data":"https://xiuxiu-pro-new.meitudata.com/mtopen/…jpeg",
   "media_profiles":{"media_data_type":"url","media_data_width":889,
                     "media_data_height":1178,"media_data_size":206889}}]}
```

## Verified runs

All of these were produced from this client with a guest `gid`, no account, on a
720×720 source:

| gear | command | result |
|---|---|---|
| hd | `enhance photo.jpg --gear hd --width 720 --height 720` | result URL |
| ultra | `--gear ultra` | result URL |
| portrait | `--gear portrait` | result URL |
| uhd | `--gear uhd` | 720×720 → **2560×2560** |

`ir_mode 3` (`clearness`) on a larger photo returns the same dimensions as the
source with the enhancement applied; the UHD gear returns a larger result.

## The other endpoint: 无损改尺寸

`POST matting/imagesr.json` resizes/upscales (the app's `MagnificationTask`,
`j0i`/magnification view models). Same `ClarityReq`-style envelope, a
`MagnificationParameter` instead:

```json
{ "parameter": { "rsp_media_type": "url", "ir_mode": 0, "sr_mode": 2,
                 "max_width": 8000, "max_height": 8000,
                 "sr_size_w": 800, "sr_size_h": 1060, "save_photo_format": 1 },
  "media_info_list": [ { "media_data": "https://…", "media_profiles": { "media_data_type": "url" } } ] }
```

with `with_method=async`. `sr_size_w/h` is the requested output size, capped by
`max_width/max_height`; `sr_mode` 2 is what the app sends. Downscaling uses
`matting/dldownscaling.json` with the same body. Verified: 200×265 → 800×1060.

## Error codes seen

| code | message | meaning |
|---|---|---|
| `29901` | — | queued; the worker has not picked the task up yet |
| `20301` | `MTLABSDK - UNKNOWN ERROR` | the parameter envelope was wrong (this is what a doubly-nested `media_info_list` produces) |
| `21101` | `PARAMETER ERROR: [Loc=media_info_list, Message=Field required]` | `media_info_list` missing or malformed |
| `20001` | `MTLABSDK - ALGO MODEL CRASH` | the algorithm ran and failed on the input (seen on tiny webp thumbnails) |
| `29900` | `RECORD_NOT_FOUND` | unknown `msg_id` — also the sign of a *successful* signature probe |

## Notes

* The worker only fetches sources it can reach; a third-party URL leaves the task
  at `29901` forever. Use the upload path in
  [04 — Uploading and the task pipeline](04-uploading.md).
* `ticket`/`transfer_id` are coin accounting. Empty strings are accepted and the
  job still runs, so no account or balance is needed.
* `media_profiles` accepts `media_data_width`/`media_data_height`, but the server
  does not require them; `{"media_data_type":"url"}` is enough.
