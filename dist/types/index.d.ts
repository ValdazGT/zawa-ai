// Type declarations for zawa-ai.

export interface Signed {
  sig: string;
  sigTime: string;
  sigVersion: string;
}

export interface PosterResponse {
  status: number;
  body: string;
}

export interface PosterClientOptions {
  base?: string;
  signId?: string;
  accessToken?: string | null;
  gnumToken?: string | null;
  abInfo?: string | null;
  uid?: string;
  timeout?: number;
  ua?: string;
  onRequest?: (req: { method: string; url: string; body?: string }) => void;
}

export class PosterClient {
  constructor(opts?: PosterClientOptions);
  base: string;
  signId: string;
  accessToken: string | null;
  gnumToken: string | null;
  timeout: number;
  ua: string;
  headers(): Record<string, string>;
  get(path: string, params?: Array<[string, string]>): Promise<PosterResponse>;
  post(path: string, params?: Array<[string, string]>): Promise<PosterResponse>;
  enhance(algorithm: string, imageUrl: string, opts?: Record<string, unknown>): Promise<PosterResponse>;
  magnification(imageUrl: string, opts?: Record<string, unknown>): Promise<PosterResponse>;
  removeText(imageUrl: string, opts?: Record<string, unknown>): Promise<PosterResponse>;
  cutout(imageUrl: string, opts?: Record<string, unknown>): Promise<PosterResponse>;
  logoRemoval(imageUrl: string, opts?: Record<string, unknown>): Promise<PosterResponse>;
  subjectMask(imageUrl: string, opts?: Record<string, unknown>): Promise<PosterResponse>;
  query(msgId: string, func?: string | null): Promise<PosterResponse>;
}

export type ImageInput = string | Buffer | Uint8Array | ArrayBuffer;

export interface ImageSource {
  url: string;
  uploaded: boolean;
  mime?: string;
  width?: number;
  height?: number;
}

export interface DecodedImage {
  buffer: Buffer;
  mime: string | null;
  size: { width: number; height: number } | null;
}

export interface WaitOptions {
  pollMs?: number;
  timeoutMs?: number;
  onProgress?: (state: Record<string, unknown>) => void;
}

export interface EnhanceOptions extends WaitOptions {
  gear?: 'hd' | 'ultra' | 'portrait' | 'uhd' | string;
  width?: number;
  height?: number;
  png?: boolean;
}

export interface ResizeOptions extends WaitOptions {
  width: number;
  height: number;
  downscale?: boolean;
  png?: boolean;
  maxWidth?: number;
  maxHeight?: number;
  irMode?: number;
  srMode?: number;
}

export interface TaskResult {
  msgId: string;
  url: string;
  profiles: Record<string, unknown>;
  parameter?: Record<string, unknown>;
  raw?: Record<string, unknown>;
}

export interface CutoutResult {
  url: string;
  profiles: Record<string, unknown>;
  raw?: Record<string, unknown>;
}

export declare const ENHANCE_GEARS: Record<'hd' | 'ultra' | 'portrait' | 'uhd' | string, string>;
export declare const DEFAULT_BASE: string;
export declare const SIGN_ID: string;
export declare const APP_ID: string;
export declare const APP_VERSION: string;
export declare const UA: string;
export declare const SIG_VERSION: string;
export declare const SECRETS: Record<string, string>;
export declare const PHOTO_TYPE: string;
export declare const VIDEO_TYPE: string;
export declare const MODULE: string;
export declare const UPLOAD_SIGN_ID: string;

export declare function enhance(client: PosterClient, image: ImageInput, opts?: EnhanceOptions): Promise<TaskResult>;
export declare function resize(client: PosterClient, image: ImageInput, opts?: ResizeOptions): Promise<TaskResult>;
export declare function removeText(client: PosterClient, image: ImageInput, opts?: WaitOptions & { target?: 'text' | 'watermark'; [k: string]: unknown }): Promise<TaskResult>;
export declare function removeLogo(client: PosterClient, image: ImageInput, opts?: WaitOptions & { inpaint?: boolean }): Promise<TaskResult>;
export declare function subjectMask(client: PosterClient, image: ImageInput, opts?: WaitOptions & { merge?: boolean }): Promise<TaskResult>;
export declare function cutout(client: PosterClient, image: ImageInput, opts?: { variant?: '1' | '2c'; modelType?: number; rspMediaType?: string; nMask?: boolean }): Promise<CutoutResult>;
export declare function waitFor(client: PosterClient, created: PosterResponse, opts?: WaitOptions): Promise<TaskResult>;

export declare function sign(path: string, values: string[], clientId: string, tsMs?: number): Signed;
export declare function signedParams(urlPath: string, params: Array<[string, string]>, clientId: string, opts?: { token?: string; tsMs?: number }): Array<[string, string]>;
export declare function pathOf(urlPath: string): string;
export declare function md5NibbleSwapHex(buf: Buffer | Uint8Array | string): string;
export declare function secretFor(clientId: string): string;

export declare function requestPolicy(opts?: Record<string, unknown>): Promise<Record<string, unknown>>;
export declare function uploadBuffer(data: Buffer | Uint8Array, opts?: Record<string, unknown>): Promise<{ url: string; storage: string; policy: Record<string, unknown>; response: unknown }>;
export declare function uploadFile(path: string, opts?: Record<string, unknown>): Promise<{ url: string; storage: string; policy: Record<string, unknown>; response: unknown }>;
export declare function defaultUploadType(file?: string, video?: boolean): string;
export declare function defaultSuffix(file: string, type: string): string;
export declare function guessMime(file: string): string;
export declare function sniffMime(buf: Buffer | Uint8Array): string | null;
export declare function decodeImageInput(input: ImageInput, opts?: { mime?: string }): DecodedImage | null;
export declare function resolveSource(input: ImageInput, opts?: Record<string, unknown>): Promise<ImageSource>;
export declare function imageSize(buf: Buffer | Uint8Array): { width: number; height: number } | null;
export declare function isPhotoFile(file?: string): boolean;
export declare function isVideoFile(file?: string): boolean;
export declare function sleep(ms: number): Promise<void>;

declare const _default: {
  PosterClient: typeof PosterClient;
  DEFAULT_BASE: string;
  SIGN_ID: string;
  APP_ID: string;
  APP_VERSION: string;
  UA: string;
  enhance: typeof enhance;
  resize: typeof resize;
  removeText: typeof removeText;
  removeLogo: typeof removeLogo;
  subjectMask: typeof subjectMask;
  cutout: typeof cutout;
  waitFor: typeof waitFor;
  ENHANCE_GEARS: typeof ENHANCE_GEARS;
  sleep: typeof sleep;
  sign: typeof sign;
  signedParams: typeof signedParams;
  pathOf: typeof pathOf;
  md5NibbleSwapHex: typeof md5NibbleSwapHex;
  SECRETS: typeof SECRETS;
  SIG_VERSION: string;
  secretFor: typeof secretFor;
  requestPolicy: typeof requestPolicy;
  uploadBuffer: typeof uploadBuffer;
  uploadFile: typeof uploadFile;
  PHOTO_TYPE: string;
  VIDEO_TYPE: string;
  MODULE: string;
  UPLOAD_SIGN_ID: string;
  defaultUploadType: typeof defaultUploadType;
  defaultSuffix: typeof defaultSuffix;
  guessMime: typeof guessMime;
  sniffMime: typeof sniffMime;
  isPhotoFile: typeof isPhotoFile;
  isVideoFile: typeof isVideoFile;
  resolveSource: typeof resolveSource;
  decodeImageInput: typeof decodeImageInput;
  imageSize: typeof imageSize;
};

export default _default;
