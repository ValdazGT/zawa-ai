#!/usr/bin/env node
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var import_node_fs = __toESM(require("node:fs"), 1);
var import_api = require("./api.cjs");
var import_enhance = require("./enhance.cjs");
var import_sig = require("./sig.cjs");
var import_api2 = require("./api.cjs");
var import_upload = require("./upload.cjs");
function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      out[k] = v === void 0 ? argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true : v;
    } else out._.push(a);
  }
  return out;
}
const USAGE = `zawa-ai \u2014 Zawa (X-Design) cloud image features from the CLI

  node cli.js enhance <image_url|file> [--gear hd|ultra|portrait|uhd]
                                  [--width N --height N] [--png] [--out file]
  node cli.js resize  <image_url|file> --width N --height N [--downscale] [--out file]
  node cli.js remove-text <image_url|file> [--target text|watermark] [--out file]
  node cli.js cutout    <image_url|file> [--variant 2c] [--out file]
  node cli.js remove-logo <image_url|file> [--mask] [--out file]
  node cli.js query   <msg_id>
  node cli.js gears
  node cli.js sign    <path> [values...]

Options: --poll-ms N --timeout-ms N --json`;
const client = new import_api.PosterClient({
  gnumToken: process.env.ZAWA_GNUM_TOKEN || null,
  accessToken: process.env.ZAWA_ACCESS_TOKEN || null
});
async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  const onProgress = (r) => {
    if (args.json) return;
    process.stderr.write(`\r  ${r.error_code === 29901 ? "queued" : "working"} ${r.error_code || ""}   `);
  };
  if (!cmd) {
    console.log(USAGE);
    return;
  }
  if (cmd === "gears") {
    for (const [k, v] of Object.entries(import_enhance.ENHANCE_GEARS)) console.log(`${k.padEnd(9)} ${v}`);
    return;
  }
  if (cmd === "sign") {
    const [, path, ...values] = args._;
    if (!path) throw new Error("sign needs a path");
    const r = (0, import_sig.sign)(path, values.length ? values : [], args.key || import_api2.SIGN_ID, args.ts ? Number(args.ts) : void 0);
    console.log(JSON.stringify(r, null, 2));
    return;
  }
  if (cmd === "query") {
    const r = await client.query(args._[1]);
    console.log(args.json ? r.body : JSON.stringify(JSON.parse(r.body), null, 2));
    return;
  }
  let url = args._[1];
  if (!url) throw new Error("need an image URL or a local file");
  if (!/^https?:\/\//i.test(url)) {
    if (!import_node_fs.default.existsSync(url)) throw new Error(`not a URL and not a file: ${url}`);
    process.stderr.write("  uploading...");
    const name = url.split("/").pop();
    const up = await (0, import_upload.uploadFile)(url, {
      filename: name,
      mime: (0, import_upload.guessMime)(url),
      type: (0, import_upload.defaultUploadType)(url, (0, import_upload.isVideoFile)(url) && !(0, import_upload.isPhotoFile)(url))
    });
    process.stderr.write(" ok\n");
    url = up.url;
  }
  const common = {
    pollMs: args["poll-ms"] ? Number(args["poll-ms"]) : void 0,
    timeoutMs: args["timeout-ms"] ? Number(args["timeout-ms"]) : void 0,
    png: !!args.png,
    onProgress
  };
  let result;
  if (cmd === "enhance") {
    if (!args.gear) throw new Error("--gear is required (hd | ultra | portrait | uhd)");
    result = await (0, import_enhance.enhance)(client, url, {
      ...common,
      gear: args.gear,
      width: args.width ? Number(args.width) : void 0,
      height: args.height ? Number(args.height) : void 0
    });
  } else if (cmd === "remove-logo" || cmd === "logo") {
    result = await (0, import_enhance.removeLogo)(client, url, { ...common, inpaint: !args.mask });
  } else if (cmd === "cutout" || cmd === "sod") {
    result = await (0, import_enhance.cutout)(client, url, { ...common, variant: args.variant || "1", modelType: args["model-type"] ? Number(args["model-type"]) : void 0 });
  } else if (cmd === "remove-text" || cmd === "removeText") {
    result = await (0, import_enhance.removeText)(client, url, { ...common, target: args.target || "text" });
  } else if (cmd === "resize") {
    result = await (0, import_enhance.resize)(client, url, {
      ...common,
      width: Number(args.width),
      height: Number(args.height),
      downscale: !!args.downscale
    });
  } else {
    throw new Error(`unknown command: ${cmd}`);
  }
  process.stderr.write("\r                        \r");
  if (args.json) console.log(JSON.stringify(result, null, 2));
  else console.log(result.url);
  if (args.out) {
    const res = await fetch(result.url);
    const buf = Buffer.from(await res.arrayBuffer());
    import_node_fs.default.writeFileSync(args.out, buf);
    process.stderr.write(`saved ${args.out} (${buf.length} bytes)
`);
  }
}
main().catch((e) => {
  console.error("error:", e.message);
  process.exit(1);
});
