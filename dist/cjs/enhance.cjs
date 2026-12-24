var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var enhance_exports = {};
__export(enhance_exports, {
  ENHANCE_GEARS: () => ENHANCE_GEARS,
  cutout: () => cutout,
  enhance: () => enhance,
  immediateUrl: () => immediateUrl,
  removeLogo: () => removeLogo,
  removeText: () => removeText,
  resize: () => resize,
  sleep: () => sleep,
  subjectMask: () => subjectMask,
  waitFor: () => waitFor
});
module.exports = __toCommonJS(enhance_exports);
var import_api = require("./api.cjs");
var import_source = require("./source.cjs");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PENDING = /* @__PURE__ */ new Set([0, 29901, 29902]);
const ENHANCE_GEARS = {
  hd: "clearness_high",
  // 高清
  ultra: "clearness",
  // 超清
  portrait: "clearness_portrait",
  // 人像增强
  uhd: "ai_super_clear"
  // UHD / 画质增强 AI
};
async function prepareSource(image, opts = {}) {
  const src = await (0, import_source.resolveSource)(image, opts);
  const out = { ...opts, url: src.url };
  if (out.width == null && src.width != null) out.width = src.width;
  if (out.height == null && src.height != null) out.height = src.height;
  return out;
}
async function enhance(client, image, opts = {}) {
  const algorithm = ENHANCE_GEARS[opts.gear] || opts.gear;
  if (!algorithm) throw new Error("opts.gear is required (hd | ultra | portrait | uhd)");
  const o = await prepareSource(image, opts);
  const created = await client.enhance(algorithm, o.url, o);
  return waitFor(client, created, o);
}
async function resize(client, image, opts = {}) {
  if (opts.width == null || opts.height == null) throw new Error("resize needs width and height");
  const o = await prepareSource(image, opts);
  const created = await client.magnification(o.url, o);
  return waitFor(client, created, o);
}
async function removeText(client, image, opts = {}) {
  const o = await prepareSource(image, opts);
  const created = await client.removeText(o.url, o);
  return waitFor(client, created, o);
}
async function removeLogo(client, image, opts = {}) {
  const o = await prepareSource(image, opts);
  const created = await client.logoRemoval(o.url, o);
  return waitFor(client, created, o);
}
async function subjectMask(client, image, opts = {}) {
  const o = await prepareSource(image, opts);
  const created = await client.subjectMask(o.url, o);
  return waitFor(client, created, o);
}
function immediateUrl(created) {
  const body = parse(created.body);
  const d = body && body.data || {};
  if (body && body.error_code && body.error_code !== 0) {
    throw withResponse(new Error(`failed: ${body.error_code} ${body.msg || body.error || ""}`), body);
  }
  if (d.error_code && d.error_code !== 0) {
    throw withResponse(new Error(`failed: ${d.error_code} ${d.error_msg || ""}`), d);
  }
  const list = d.media_info_list || [];
  if (!list.length) throw withResponse(new Error(`no media_info_list in: ${created.body.slice(0, 200)}`), body);
  return { url: list[0].media_data, profiles: list[0].media_profiles || {}, raw: d };
}
async function cutout(client, image, opts = {}) {
  const o = await prepareSource(image, opts);
  return immediateUrl(await client.cutout(o.url, o));
}
async function waitFor(client, created, opts = {}) {
  const body = parse(created.body);
  const data = body && body.data || {};
  if (body && body.error_code && body.error_code !== 0) {
    throw withResponse(new Error(`create failed: ${body.error_code} ${body.msg || body.error || ""}`), body);
  }
  const msgId = data.msg_id;
  if (!msgId) throw withResponse(new Error(`no msg_id in: ${created.body.slice(0, 200)}`), body);
  const pollMs = opts.pollMs || 5e3;
  const deadline = Date.now() + (opts.timeoutMs || 6e5);
  while (Date.now() < deadline) {
    await sleep(pollMs);
    const q = parse((await client.query(msgId)).body) || {};
    const r = q.data || {};
    if (opts.onProgress) opts.onProgress(r);
    if (r.error_code === 0 && r.media_info_list && r.media_info_list.length) {
      const info = r.media_info_list[0];
      return { msgId, url: info.media_data, profiles: info.media_profiles || {}, parameter: r.parameter, raw: r };
    }
    if (r.error_code && !PENDING.has(r.error_code)) {
      throw withResponse(new Error(`task failed: ${r.error_code} ${r.error_msg || ""}`), r);
    }
  }
  throw new Error(`timeout waiting for ${msgId}`);
}
function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
function withResponse(err, response) {
  err.response = response;
  return err;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ENHANCE_GEARS,
  cutout,
  enhance,
  immediateUrl,
  removeLogo,
  removeText,
  resize,
  sleep,
  subjectMask,
  waitFor
});
