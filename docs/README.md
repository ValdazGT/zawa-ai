# zawa-ai documentation

| # | chapter | what it covers |
|---|---|---|
| 01 | [Artifact and tooling](01-artifact-and-tooling.md) | the `.apks`, the Meitu libraries it ships, the hosts, and how to hook the app |
| 02 | [Request signing](02-request-signing.md) | `sig`/`sigTime`/`sigVersion`, the shared `libnativeff.so`, and how the working clientId was found |
| 03 | [The enhancer](03-enhancer.md) | HD / Ultra HD / Portrait / UHD AI request shapes, both cloud endpoints, error codes |
| 04 | [Uploading and the task pipeline](04-uploading.md) | why the worker needs a Meitu URL, `upload/policy`, and the create → poll → download loop |
| 05 | [The other feature families](05-other-features.md) | cutout, logo removal, text/watermark removal, OCR, segmentation masks, and the login-gated imagefixer family |
