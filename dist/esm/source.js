import fs from "node:fs";
import path from "node:path";
import {
  uploadBuffer,
  sniffMime,
  PHOTO_TYPE,
  VIDEO_TYPE,
  isPhotoFile,
  isVideoFile,
  defaultSuffix
} from "./upload.js";
const HTTP_RE = /^https?:\/\//i;
const DATA_URL_RE = /^data:([^;,]*)(;base64)?,([\s\S]*)$/i;
const MIME_EXT = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/bmp": "bmp",
  "image/heic": "heic",
  "image/avif": "avif",
  "image/tiff": "tiff"
};
function imageSize(buf) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  if (b.length >= 24 && b.readUInt32BE(0) === 2303741511) {
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  }
  if (b.length >= 10 && /^GIF8[79]a$/.test(b.toString("ascii", 0, 6))) {
    return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
  }
  if (b.length >= 4 && b[0] === 255 && b[1] === 216) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 255) {
        i++;
        continue;
      }
      const marker = b[i + 1];
      if (marker === 216 || marker === 1 || marker >= 208 && marker <= 217) {
        i += 2;
        continue;
      }
      if (marker >= 192 && marker <= 207 && marker !== 196 && marker !== 200 && marker !== 204) {
        return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      }
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  if (b.length >= 30 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const kind = b.toString("ascii", 12, 16);
    if (kind === "VP8 ") {
      return { width: b.readUInt16LE(26) & 16383, height: b.readUInt16LE(28) & 16383 };
    }
    if (kind === "VP8L" && b.length >= 25) {
      const bits = b.readUInt32LE(21);
      return { width: (bits & 16383) + 1, height: (bits >> 14 & 16383) + 1 };
    }
    if (kind === "VP8X") {
      return {
        width: (b[24] | b[25] << 8 | b[26] << 16) + 1,
        height: (b[27] | b[28] << 8 | b[29] << 16) + 1
      };
    }
  }
  if (b.length >= 26 && b[0] === 66 && b[1] === 77) {
    return { width: b.readInt32LE(18), height: Math.abs(b.readInt32LE(22)) };
  }
  return null;
}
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
  if (typeof input !== "string") return null;
  const data = input.match(DATA_URL_RE);
  if (data) {
    const payload = data[3];
    const buf = data[2] ? Buffer.from(payload.replace(/\s+/g, ""), "base64") : Buffer.from(decodeURIComponent(payload), "binary");
    return { buffer: buf, mime: data[1] || sniffMime(buf), size: imageSize(buf) };
  }
  const compact = input.replace(/\s+/g, "");
  if (compact.length >= 16 && compact.length % 4 !== 1 && /^[A-Za-z0-9+/]+={0,2}$/.test(compact)) {
    const buf = Buffer.from(compact, "base64");
    const mime = sniffMime(buf);
    if (mime) return { buffer: buf, mime, size: imageSize(buf) };
  }
  return null;
}
async function resolveSource(input, opts = {}) {
  if (typeof input === "string" && HTTP_RE.test(input)) {
    return { url: input, uploaded: false };
  }
  const isPath = typeof input === "string" && input.length < 4096 && !DATA_URL_RE.test(input) && fs.existsSync(input) && fs.statSync(input).isFile();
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
      throw new Error("unsupported image input: expected http(s) URL, file path, Buffer, base64 or data URL");
    }
    buffer = decoded.buffer;
    mime = decoded.mime;
    size = decoded.size;
  }
  size = size || imageSize(buffer);
  const ext = MIME_EXT[mime] || (filename ? path.extname(filename).replace(/^\./, "") : "") || "jpg";
  filename = filename || `photo.${ext}`;
  const type = opts.type || (mime.startsWith("video/") || isVideoFile(filename) && !isPhotoFile(filename) ? VIDEO_TYPE : PHOTO_TYPE);
  const uploadOpts = {
    ...opts,
    filename,
    mime,
    type,
    suffix: opts.suffix || ext || defaultSuffix(filename, type)
  };
  const up = await uploadBuffer(buffer, uploadOpts);
  return {
    url: up.url,
    uploaded: true,
    mime,
    width: size ? size.width : void 0,
    height: size ? size.height : void 0
  };
}
export {
  decodeImageInput,
  imageSize,
  resolveSource,
  sniffMime
};
