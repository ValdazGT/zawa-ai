import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esm from 'zawa-ai';

const require = createRequire(import.meta.url);
const cjs = require('zawa-ai');

test('ESM and CJS entry points expose the same core API', () => {
  for (const name of ['PosterClient', 'enhance', 'resize', 'cutout', 'removeText', 'removeLogo',
    'subjectMask', 'sign', 'uploadFile', 'uploadBuffer', 'ENHANCE_GEARS']) {
    const kind = name === 'ENHANCE_GEARS' ? 'object' : 'function';
    assert.equal(typeof esm[name], kind, `esm ${name}`);
    assert.equal(typeof cjs[name], kind, `cjs ${name}`);
  }
});

test('signer produces the known vector in both builds', () => {
  const args = ['matting/query.json', ['abc', 'def'], '6184556633574670337', 1700000000000];
  const expected = 'd54720705890a6adbb640d30294c07d7';
  assert.equal(esm.sign(...args).sig, expected);
  assert.equal(cjs.sign(...args).sig, expected);
  assert.deepEqual(esm.sign(...args), cjs.sign(...args));
});

test('default export works from both entry points', () => {
  assert.equal(typeof esm.default.PosterClient, 'function');
  assert.equal(typeof cjs.default.PosterClient, 'function');
  assert.equal(esm.default.SIGN_ID, cjs.default.SIGN_ID);
  assert.equal(esm.default.SIGN_ID, '6184556633574670337');
});

test('the enhancer gear table is identical in both builds and holds the real algorithm names', () => {
  assert.deepEqual(esm.ENHANCE_GEARS, cjs.ENHANCE_GEARS);
  for (const alg of ['clearness_high', 'clearness', 'clearness_portrait', 'ai_super_clear']) {
    assert.ok(Object.values(esm.ENHANCE_GEARS).includes(alg), alg);
  }
});

test('upload helpers work from the CJS build', () => {
  assert.equal(cjs.PHOTO_TYPE, 'vesdk-wink-photo');
  assert.equal(cjs.defaultUploadType('photo.jpg', false), 'vesdk-wink-photo');
  assert.equal(cjs.guessMime('x.png'), 'image/png');
});

test('every file in src is present in dist/esm and dist/cjs', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const src = fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js')).sort();
  const esmFiles = fs.readdirSync(path.join(root, 'dist/esm')).filter((f) => f.endsWith('.js')).sort();
  const cjsFiles = fs.readdirSync(path.join(root, 'dist/cjs')).filter((f) => f.endsWith('.cjs')).sort();
  assert.deepEqual(esmFiles, src);
  assert.deepEqual(cjsFiles, src.map((f) => f.replace(/\.js$/, '.cjs')));
  assert.ok(fs.existsSync(path.join(root, 'dist/types/index.d.ts')));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, 'dist/esm/package.json'), 'utf8')), { type: 'module' });
});

test('buffer and base64 image inputs are decoded without network', () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  for (const build of [esm, cjs]) {
    const fromBuf = build.decodeImageInput(png);
    assert.equal(fromBuf.mime, 'image/png');
    assert.deepEqual(fromBuf.size, { width: 1, height: 1 });
    const fromB64 = build.decodeImageInput(png.toString('base64'));
    assert.equal(fromB64.mime, 'image/png');
    const fromDataUrl = build.decodeImageInput('data:image/png;base64,' + png.toString('base64'));
    assert.equal(fromDataUrl.mime, 'image/png');
    assert.ok(fromDataUrl.buffer.equals(png));
    assert.equal(build.sniffMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
    assert.equal(build.decodeImageInput('photo.jpg'), null);
  }
});

test('resolveSource passes URLs through and rejects unknown strings', async () => {
  const r = await esm.resolveSource('https://example.com/a.jpg');
  assert.deepEqual(r, { url: 'https://example.com/a.jpg', uploaded: false });
  await assert.rejects(() => esm.resolveSource('not-an-image'), /unsupported image input/);
});
