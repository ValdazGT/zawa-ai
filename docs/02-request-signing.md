# 02 — Request signing

Every call to `api.posters.meitu.com` carries `sig`, `sigTime` and `sigVersion`.
The signer is `libnativeff.so` — and Zawa ships the *same* file as Wink 3.22.5
(sha256 `641a1ef30e6090f7f1b23bff13c445564216cc078f793870f4dc4459f317a179`), so the
algorithm and the 108-entry `clientId → secret` table are shared. `src/sig.js` and
`src/secrets.js` are therefore the same code that Wink's port uses.

## The algorithm

```
path    = URL path, with a leading `vN/` or `/` removed      ("/matting/query.json" -> "matting/query.json")
values  = [Access-Token header, if present] + every query value in order + every form value
key     = the signing clientId
sigTime = now in milliseconds, decimal

payload = path + join(sort(values)) + secret(key) + sigTime     (UTF-8)
digest  = MD5(payload)
sig     = lowercase hex of the digest, with the two digits of every byte swapped
sigVersion = "1.2"
```

The nibble swap is load-bearing: the unswapped digest is rejected.

`src/sig.js` implements it; `src/secrets.js` holds the table. Nothing in the table
has to be brute-forced for `sigTime`, the values list is sorted by the native
signer itself, and `Access-Token` is folded into the payload — the app's
`HeaderInterceptor` sets it to the literal `abcdefg` when no account exists.

## Finding the clientId

The Java side is `com.meitu.secret.SigEntity.generatorSig(path, values, key,
context)` called from `defpackage.b9b` (the `SigInterceptor`), and the key it
passes is `com.meitu.poster.modulebase.appconfig.e.d()` → `PosterConfig.p0()`.
That returns `6363893311003183725` — and the server answers **every** request
signed with it with:

```json
{"error_code":1010,"msg":"签名异常"}
```

`e.d()` is evidently not what the transport actually signs with. Rather than trust
the decompiled call path, the working key was found by sweeping the 108 ids from
the native secret table: sign the same probe request with each and look for an
answer that is not `1010`.

```
>>> 6184556633574670337  {"error_code":0, "data":{"error_code":29900,"error_msg":"RECORD_NOT_FOUND"}}
```

One match out of 108. With it the same probe returns a normal
`RECORD_NOT_FOUND` for a made-up `msg_id`, i.e. the request was authenticated and
processed. `SIGN_ID` in `src/api.js` is that value.

## Headers

`defpackage.bh5` (`HeaderInterceptor`) adds, in this order:

| header | value |
|---|---|
| `Access-Token` | account token, or the literal `abcdefg` when there is none |
| `Gnum-Token` | device token from the Gnum/GS SDK; optional |
| `Client-Ogroupid`, `Client-OID` | `0` |
| `ab_info` | the AB list, when known |
| `App-Id` | `178` |
| `x-mtcc-client` | `{"uid": ""}` |
| `User-Agent`, `MT-User-Agent` | `MTSJS-MTXX/3.1.0` |

Only `Access-Token` participates in the signature. A guest request works with
none of the token headers set at all — that is how every result in
[03 — The enhancer](03-enhancer.md) was produced.

## Verifying a signature by hand

```js
import { sign } from 'zawa-ai';

console.log(sign('matting/query.json', ['probe-does-not-exist'], '6184556633574670337'));
// { sig: '…', sigTime: '…', sigVersion: '1.2' }
```

That is enough to reproduce any request in `curl`.
