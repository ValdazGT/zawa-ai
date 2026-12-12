// Enhance a local file with the UHD AI gear and save the result.
import fs from 'node:fs';
import { PosterClient } from '../src/api.js';
import { enhance } from '../src/enhance.js';
import { uploadFile, defaultUploadType, guessMime } from '../src/upload.js';

const file = process.argv[2] || 'photo.jpg';
const up = await uploadFile(file, {
  filename: file.split('/').pop(),
  mime: guessMime(file),
  type: defaultUploadType(file, false),
});
console.log('uploaded', up.url.slice(0, 80), '…');

const client = new PosterClient();
const r = await enhance(client, up.url, {
  gear: 'uhd',
  width: 720,
  height: 720,
  onProgress: (p) => process.stderr.write(`\r  ${p.error_code}   `),
});
process.stderr.write('\n');
console.log('result', r.url);

const buf = Buffer.from(await (await fetch(r.url)).arrayBuffer());
fs.writeFileSync('out.jpg', buf);
console.log(`saved out.jpg (${buf.length} bytes, ${r.profiles.media_data_width}x${r.profiles.media_data_height})`);
