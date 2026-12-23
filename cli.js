#!/usr/bin/env node
// Command line for zawa-hd. All cloud calls work without an account.
import fs from 'node:fs';
import { PosterClient } from './src/api.js';
import { enhance, resize, removeText, removeLogo, subjectMask, cutout, ENHANCE_GEARS } from './src/enhance.js';
import { sign } from './src/sig.js';
import { SIGN_ID } from './src/api.js';
import { uploadFile, defaultUploadType, guessMime, isPhotoFile, isVideoFile } from './src/upload.js';

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      out[k] = v === undefined ? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true) : v;
    } else out._.push(a);
  }
  return out;
}

const USAGE = `zawa-hd — Zawa (X-Design) cloud image features from the CLI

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

const client = new PosterClient({
  gnumToken: process.env.ZAWA_GNUM_TOKEN || null,
  accessToken: process.env.ZAWA_ACCESS_TOKEN || null,
});

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  const onProgress = (r) => {
    if (args.json) return;
    process.stderr.write(`\r  ${r.error_code === 29901 ? 'queued' : 'working'} ${r.error_code || ''}   `);
  };

  if (!cmd) { console.log(USAGE); return; }

  if (cmd === 'gears') {
    for (const [k, v] of Object.entries(ENHANCE_GEARS)) console.log(`${k.padEnd(9)} ${v}`);
    return;
  }

  if (cmd === 'sign') {
    const [, path, ...values] = args._;
    if (!path) throw new Error('sign needs a path');
    const r = sign(path, values.length ? values : [], args.key || SIGN_ID, args.ts ? Number(args.ts) : undefined);
    console.log(JSON.stringify(r, null, 2));
    return;
  }

  if (cmd === 'query') {
    const r = await client.query(args._[1]);
    console.log(args.json ? r.body : JSON.stringify(JSON.parse(r.body), null, 2));
    return;
  }

  let url = args._[1];
  if (!url) throw new Error('need an image URL or a local file');
  // Local files go through Meitu's upload service first; the worker only fetches
  // sources it can reach.
  if (!/^https?:\/\//i.test(url)) {
    if (!fs.existsSync(url)) throw new Error(`not a URL and not a file: ${url}`);
    process.stderr.write('  uploading...');
    const name = url.split('/').pop();
    const up = await uploadFile(url, {
      filename: name,
      mime: guessMime(url),
      type: defaultUploadType(url, isVideoFile(url) && !isPhotoFile(url)),
    });
    process.stderr.write(' ok\n');
    url = up.url;
  }

  const common = {
    pollMs: args['poll-ms'] ? Number(args['poll-ms']) : undefined,
    timeoutMs: args['timeout-ms'] ? Number(args['timeout-ms']) : undefined,
    png: !!args.png,
    onProgress,
  };

  let result;
  if (cmd === 'enhance') {
    if (!args.gear) throw new Error('--gear is required (hd | ultra | portrait | uhd)');
    result = await enhance(client, url, {
      ...common, gear: args.gear,
      width: args.width ? Number(args.width) : undefined,
      height: args.height ? Number(args.height) : undefined,
    });
  } else if (cmd === 'remove-logo' || cmd === 'logo') {
    result = await removeLogo(client, url, { ...common, inpaint: !args.mask });
  } else if (cmd === 'cutout' || cmd === 'sod') {
    result = await cutout(client, url, { ...common, variant: args.variant || '1', modelType: args['model-type'] ? Number(args['model-type']) : undefined });
  } else if (cmd === 'remove-text' || cmd === 'removeText') {
    result = await removeText(client, url, { ...common, target: args.target || 'text' });
  } else if (cmd === 'resize') {
    result = await resize(client, url, {
      ...common,
      width: Number(args.width), height: Number(args.height), downscale: !!args.downscale,
    });
  } else {
    throw new Error(`unknown command: ${cmd}`);
  }

  process.stderr.write('\r                        \r');
  if (args.json) console.log(JSON.stringify(result, null, 2));
  else console.log(result.url);

  if (args.out) {
    const res = await fetch(result.url);
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(args.out, buf);
    process.stderr.write(`saved ${args.out} (${buf.length} bytes)\n`);
  }
}

main().catch((e) => { console.error('error:', e.message); process.exit(1); });
