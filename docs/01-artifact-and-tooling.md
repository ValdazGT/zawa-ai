# 01 — Artifact and tooling

## The artifact

`Zawa (X-Design)_v3.1.0(30100).apks` is a split bundle repackaged by *Apktool M*:

| member | notes |
|---|---|
| `base.apk` | 69 MB, six `classes*.dex` (~50 MB of dex) |
| `split_config.arm64_v8a.apk` | 66 MB of native code — the app is arm64-only |
| `split_config.xxhdpi.apk`, `split_config.en.apk`, `split_config.in.apk` | resources/locales |
| `manifest.json` | `com.starii.xdesign`, version 3.1.0 (30100), minSdk 32, targetSdk 36 |

There is no `.idsig`/`.properties` inside, so the bundle itself carries no earlier
build metadata; the version numbers above come from `manifest.json`.

## It is a Meitu app underneath

The dex and the native libraries are the usual Meitu stack, which is why the
signing library from Wink shows up here byte-identical:

* `libnativeff.so` — the request signer, **sha256
  `641a1ef30e6090f7f1b23bff13c445564216cc078f793870f4dc4459f317a179`**, the same
  file Wink 3.22.5 ships.
* `libvlai.so`, `libManis.so`, `libmtrteffectcore.so`, `libmtmvcore.so`,
  `libmtImageKit.so`, `libPVGImageCodec.so`, `libfantasy.so`, `libmfxkit.so` —
  Meitu's imaging/AI runtime.
* `com.meitu.poster.roboneosdk`, `com.meitu.roboneo`, `com.meitu.poster.editor` —
  the RoboNeo poster editor Zawa is built on.
* `com.meitu.library.analytics`, `com.meitu.library.mtsub` (subscriptions),
  `com.meitu.library.httpmtcc` (`x-mtcc-client` attribution),
  `com.meitu.pushkit`.

## Hosts that matter

| host | what |
|---|---|
| `https://api.posters.meitu.com/` | the poster cloud — every image feature goes here |
| `https://betaapi.posters.meitu.com/`, `https://preapi.posters.meitu.com/` | the other two environments |
| `https://api.zawa.ai` (+`betaapi`, `preapi`) | Starii's own account/agent API |
| `https://strategy.stariidata.com/`, `https://qiming-allot.starii-rover.com` | config/allot |
| `https://strategy.app.meitudata.com/` | shared upload-policy service |

The poster base URL comes from `defpackage.wk5.a()`, which reads the switchable
`ao0` triple and falls back to those three.

## Toolchain used

* `jadx` (CLI, `--show-bad-code`) over the six dex files. All of the interesting
  code is in `classes4.dex` (`api.posters.meitu.com`, the cloud tasks); the
  configuration/signing layer is in `classes3.dex`.
* `libnativeff.so` is object-identical to Wink's, so the signing analysis from
  that project transfers directly — see [02 — Request signing](02-request-signing.md).
* The emulator runs the app for traffic capture: API 32 `google_apis;x86_64` has
  `libndk_translation.so`, so the arm64-only build executes. Two things matter:
  `/dev/kvm` must be readable by the user (a restart can drop the group), and
  **Frida must attach at spawn** (`frida -U -f`) — attaching to a running process
  freezes the UI thread.

### Hooking Zawa specifically

Unlike Wink, Zawa's okhttp3 keeps the `okhttp3` package but R8 renames the
classes inside it:

| relocated | real |
|---|---|
| `okhttp3.h` | `Request` |
| `okhttp3.h$w` | `Request$Builder` |
| `okhttp3.s` | `HttpUrl` |
| `okhttp3.x` | `Response` |
| `okhttp3.z` | `RequestBody` |
| `okhttp3.o` | `FormBody` |
| `okhttp3.d` | `Interceptor` |

`Java.use('okhttp3.Request$Builder')` fails; `Java.use('okhttp3.h$w')` and hooking
`b()` (the builder's `build`) shows every outgoing request with its final URL,
headers and form body:

```js
const B = Java.use('okhttp3.h$w');
const build = B.b;
build.implementation = function () {
  const req = build.call(this);
  console.log(req.h() + ' ' + req.b().toString());   // method + url
  return req;
};
```
