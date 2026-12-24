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
var index_exports = {};
__export(index_exports, {
  APP_ID: () => import_api.APP_ID,
  APP_VERSION: () => import_api.APP_VERSION,
  DEFAULT_BASE: () => import_api.DEFAULT_BASE,
  ENHANCE_GEARS: () => import_enhance.ENHANCE_GEARS,
  MODULE: () => import_upload.MODULE,
  PHOTO_TYPE: () => import_upload.PHOTO_TYPE,
  PosterClient: () => import_api.PosterClient,
  SECRETS: () => import_secrets.SECRETS,
  SIGN_ID: () => import_api.SIGN_ID,
  SIG_VERSION: () => import_secrets.SIG_VERSION,
  UA: () => import_api.UA,
  UPLOAD_SIGN_ID: () => import_upload.UPLOAD_SIGN_ID,
  VIDEO_TYPE: () => import_upload.VIDEO_TYPE,
  cutout: () => import_enhance.cutout,
  decodeImageInput: () => import_source.decodeImageInput,
  default: () => index_default,
  defaultSuffix: () => import_upload.defaultSuffix,
  defaultUploadType: () => import_upload.defaultUploadType,
  enhance: () => import_enhance.enhance,
  guessMime: () => import_upload.guessMime,
  imageSize: () => import_source.imageSize,
  isPhotoFile: () => import_upload.isPhotoFile,
  isVideoFile: () => import_upload.isVideoFile,
  md5NibbleSwapHex: () => import_sig.md5NibbleSwapHex,
  pathOf: () => import_sig.pathOf,
  removeLogo: () => import_enhance.removeLogo,
  removeText: () => import_enhance.removeText,
  requestPolicy: () => import_upload.requestPolicy,
  resize: () => import_enhance.resize,
  resolveSource: () => import_source.resolveSource,
  secretFor: () => import_secrets.secretFor,
  sign: () => import_sig.sign,
  signedParams: () => import_sig.signedParams,
  sleep: () => import_enhance.sleep,
  sniffMime: () => import_upload.sniffMime,
  subjectMask: () => import_enhance.subjectMask,
  uploadBuffer: () => import_upload.uploadBuffer,
  uploadFile: () => import_upload.uploadFile,
  waitFor: () => import_enhance.waitFor
});
module.exports = __toCommonJS(index_exports);
var import_api = require("./api.cjs");
var import_enhance = require("./enhance.cjs");
var import_sig = require("./sig.cjs");
var import_secrets = require("./secrets.cjs");
var import_upload = require("./upload.cjs");
var import_source = require("./source.cjs");
var index_default = {
  PosterClient: import_api.PosterClient,
  DEFAULT_BASE: import_api.DEFAULT_BASE,
  SIGN_ID: import_api.SIGN_ID,
  APP_ID: import_api.APP_ID,
  APP_VERSION: import_api.APP_VERSION,
  UA: import_api.UA,
  enhance: import_enhance.enhance,
  resize: import_enhance.resize,
  removeText: import_enhance.removeText,
  removeLogo: import_enhance.removeLogo,
  subjectMask: import_enhance.subjectMask,
  cutout: import_enhance.cutout,
  waitFor: import_enhance.waitFor,
  ENHANCE_GEARS: import_enhance.ENHANCE_GEARS,
  sleep: import_enhance.sleep,
  sign: import_sig.sign,
  signedParams: import_sig.signedParams,
  pathOf: import_sig.pathOf,
  md5NibbleSwapHex: import_sig.md5NibbleSwapHex,
  SECRETS: import_secrets.SECRETS,
  SIG_VERSION: import_secrets.SIG_VERSION,
  secretFor: import_secrets.secretFor,
  requestPolicy: import_upload.requestPolicy,
  uploadBuffer: import_upload.uploadBuffer,
  uploadFile: import_upload.uploadFile,
  PHOTO_TYPE: import_upload.PHOTO_TYPE,
  VIDEO_TYPE: import_upload.VIDEO_TYPE,
  MODULE: import_upload.MODULE,
  UPLOAD_SIGN_ID: import_upload.UPLOAD_SIGN_ID,
  defaultUploadType: import_upload.defaultUploadType,
  defaultSuffix: import_upload.defaultSuffix,
  guessMime: import_upload.guessMime,
  sniffMime: import_upload.sniffMime,
  isPhotoFile: import_upload.isPhotoFile,
  isVideoFile: import_upload.isVideoFile,
  resolveSource: import_source.resolveSource,
  decodeImageInput: import_source.decodeImageInput,
  imageSize: import_source.imageSize
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  APP_ID,
  APP_VERSION,
  DEFAULT_BASE,
  ENHANCE_GEARS,
  MODULE,
  PHOTO_TYPE,
  PosterClient,
  SECRETS,
  SIGN_ID,
  SIG_VERSION,
  UA,
  UPLOAD_SIGN_ID,
  VIDEO_TYPE,
  cutout,
  decodeImageInput,
  defaultSuffix,
  defaultUploadType,
  enhance,
  guessMime,
  imageSize,
  isPhotoFile,
  isVideoFile,
  md5NibbleSwapHex,
  pathOf,
  removeLogo,
  removeText,
  requestPolicy,
  resize,
  resolveSource,
  secretFor,
  sign,
  signedParams,
  sleep,
  sniffMime,
  subjectMask,
  uploadBuffer,
  uploadFile,
  waitFor
});
