// Public surface of zawa-ai: a signed client for Meitu's poster cloud, the
// enhancer helpers on top of it, and the upload path the worker needs.
//
//   import { PosterClient, enhance } from 'zawa-ai';
//   const { PosterClient, enhance } = require('zawa-ai');

import { PosterClient, DEFAULT_BASE, SIGN_ID, APP_ID, APP_VERSION, UA } from './api.js';
import {
  enhance, resize, removeText, removeLogo, subjectMask, cutout,
  waitFor, ENHANCE_GEARS, sleep,
} from './enhance.js';
import { sign, signedParams, pathOf, md5NibbleSwapHex } from './sig.js';
import { SECRETS, SIG_VERSION, secretFor } from './secrets.js';
import {
  requestPolicy, uploadBuffer, uploadFile,
  PHOTO_TYPE, VIDEO_TYPE, MODULE, UPLOAD_SIGN_ID,
  defaultUploadType, defaultSuffix, guessMime, sniffMime, isPhotoFile, isVideoFile,
} from './upload.js';
import { resolveSource, decodeImageInput, imageSize } from './source.js';

export {
  PosterClient, DEFAULT_BASE, SIGN_ID, APP_ID, APP_VERSION, UA,
  enhance, resize, removeText, removeLogo, subjectMask, cutout,
  waitFor, ENHANCE_GEARS, sleep,
  sign, signedParams, pathOf, md5NibbleSwapHex,
  SECRETS, SIG_VERSION, secretFor,
  requestPolicy, uploadBuffer, uploadFile,
  PHOTO_TYPE, VIDEO_TYPE, MODULE, UPLOAD_SIGN_ID,
  defaultUploadType, defaultSuffix, guessMime, sniffMime, isPhotoFile, isVideoFile,
  resolveSource, decodeImageInput, imageSize,
};

export default {
  PosterClient, DEFAULT_BASE, SIGN_ID, APP_ID, APP_VERSION, UA,
  enhance, resize, removeText, removeLogo, subjectMask, cutout,
  waitFor, ENHANCE_GEARS, sleep,
  sign, signedParams, pathOf, md5NibbleSwapHex,
  SECRETS, SIG_VERSION, secretFor,
  requestPolicy, uploadBuffer, uploadFile,
  PHOTO_TYPE, VIDEO_TYPE, MODULE, UPLOAD_SIGN_ID,
  defaultUploadType, defaultSuffix, guessMime, sniffMime, isPhotoFile, isVideoFile,
  resolveSource, decodeImageInput, imageSize,
};
