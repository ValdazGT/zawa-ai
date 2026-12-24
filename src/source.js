// Image source handling for the high-level helpers. A source can be an http(s)
// URL, a local file path, a Buffer/Uint8Array (or ArrayBuffer), a base64 string
// or a data URL. Anything but an http(s) URL is uploaded through upload/policy
// first, because the cloud worker only fetches sources on Meitu storage.

import fs from 'node:fs';
import path from 'node:path';
import {
  uploadBuffer, sniffMime, PHOTO_TYPE, VIDEO_TYPE,
  isPhotoFile, isVideoFile, defaultSuffix,
} from './upload.js';

const HTTP_RE = /^https?:\/\//i;
const DATA_URL_RE = /^data:([^;,]*)(;base64)?,([\s\S]*)$/i;

const MIME_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/heic': 'heic',
  'image/avif': 'avif',
  'image/tiff': 'tiff',
};

function imageSize(buf) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  if (b.length >= 24 && b.readUInt32BE(0) === 0x89504e47) {
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  }
  if (b.length >= 10 && /^GIF8[79]a$/.test(b.toString('ascii', 0, 6))) {
    return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
        i += 2;
        continue;
      }
      if (marker >= 0xc0 && marker <= 0xcf &&
        marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      }
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  if (b.length >= 30 && b.toString('ascii', 0, 4) === 'RIFF' &&
    b.toString('ascii', 8, 12) === 'WEBP') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8 ') {
      return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    }
    if (kind === 'VP8L' && b.length >= 25) {
      const bits = b.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (kind === 'VP8X') {
      return {
        width: (b[24] | (b[25] << 8) | (b[26] << 16)) + 1,
        height: (b[27] | (b[28] << 8) | (b[29] << 16)) + 1,
      };
    }
  }
  if (b.length >= 26 && b[0] === 0x42 && b[1] === 0x4d) {
    return { width: b.readInt32LE(18), height: Math.abs(b.readInt32LE(22)) };
  }
  return null;
}

/**
 * Decodes an in-memory image source. Returns `{ buffer, mime, size }` or null
 * when the value is not a Buffer/Uint8Array/base64/data URL image.
 */
function decodeImageInput(input, opts = {}) {
  if (Buffer.isBuffer(input)) {
    return { buffer: input, mime: opts.mime || sniffMime(input), size: imageSize(input) };
  }
  if (input instanceof Uint8Array) {
    const b = Buffer.from(input);
    return { buffer: b, mime: opts.mime || sniffMime(b), size: imageSize(b) };
  }
  if (input instanceof ArrayBuffer) {
    const b = Buffer.from(input);
    return { buffer: b, mime: opts.mime || sniffMime(b), size: imageSize(b) };
  }
  if (typeof input !== 'string') return null;

  const data = input.match(DATA_URL_RE);
  if (data) {
    const payload = data[3];
    const buf = data[2]
      ? Buffer.from(payload.replace(/\s+/g, ''), 'base64')
      : Buffer.from(decodeURIComponent(payload), 'binary');
    return { buffer: buf, mime: data[1] || sniffMime(buf), size: imageSize(buf) };
  }

  const compact = input.replace(/\s+/g, '');
  if (compact.length >= 16 && compact.length % 4 !== 1 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(compact)) {
    const buf = Buffer.from(compact, 'base64');
    const mime = sniffMime(buf);
    if (mime) return { buffer: buf, mime, size: imageSize(buf) };
  }
  return null;
}

/**
 * Turns any supported source into a URL the cloud worker can fetch.
 * Strings are used as-is when they start with http(s)://, read from disk when
 * they point to an existing file, and otherwise tried as base64/data URL.
 *
 * @param {string|Buffer|Uint8Array|ArrayBuffer} input
 * @param {object} [opts]
 * @returns {Promise<{url: string, uploaded: boolean, mime?: string, width?: number, height?: number}>}
 */
async function resolveSource(input, opts = {}) {
  if (typeof input === 'string' && HTTP_RE.test(input)) {
    return { url: input, uploaded: false };
  }

  const isPath = typeof input === 'string' && input.length < 4096 &&
    !DATA_URL_RE.test(input) && fs.existsSync(input) && fs.statSync(input).isFile();

  let buffer;
  let mime;
  let size = null;
  let filename = opts.filename;

  if (isPath) {
    buffer = fs.readFileSync(input);
    filename = filename || path.basename(input);
    mime = opts.mime || sniffMime(buffer);
  } else {
    const decoded = decodeImageInput(input, opts);
    if (!decoded || !decoded.mime) {
      throw new Error('unsupported image input: expected http(s) URL, file path, Buffer, base64 or data URL');
    }
    buffer = decoded.buffer;
    mime = decoded.mime;
    size = decoded.size;
  }
  size = size || imageSize(buffer);

  const ext = MIME_EXT[mime] ||
    (filename ? path.extname(filename).replace(/^\./, '') : '') || 'jpg';
  filename = filename || `photo.${ext}`;
  const type = opts.type || (mime.startsWith('video/') || (isVideoFile(filename) && !isPhotoFile(filename))
    ? VIDEO_TYPE : PHOTO_TYPE);

  const uploadOpts = {
    ...opts,
    filename,
    mime,
    type,
    suffix: opts.suffix || ext || defaultSuffix(filename, type),
  };
  const up = await uploadBuffer(buffer, uploadOpts);
  return {
    url: up.url,
    uploaded: true,
    mime,
    width: size ? size.width : undefined,
    height: size ? size.height : undefined,
  };
}

export { resolveSource, decodeImageInput, sniffMime, imageSize };
