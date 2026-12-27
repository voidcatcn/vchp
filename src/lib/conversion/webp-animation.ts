import { AnimatedGifEncoder } from "./gif";

const WEBP_ANIMATION_FLAG = 0x02;
const WEBP_ANMF_BLEND_FLAG = 0x02;
const WEBP_ANMF_DISPOSE_FLAG = 0x01;

export interface ParsedWebpFrame {
  x: number;
  y: number;
  width: number;
  height: number;
  durationMs: number;
  /** true 表示覆盖矩形区域，false 表示与已有画布做 alpha 混合 */
  noBlend: boolean;
  /** true 表示显示后将该帧矩形恢复为 ANIM 背景色 */
  disposeToBackground: boolean;
  data: Uint8Array;
}

export interface ParsedAnimatedWebp {
  width: number;
  height: number;
  loopCount: number;
  /** RGBA 字节序 */
  backgroundColor: [number, number, number, number];
  frames: ParsedWebpFrame[];
}

function readFourCC(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset]!,
    bytes[offset + 1]!,
    bytes[offset + 2]!,
    bytes[offset + 3]!,
  );
}

function readUint24LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset]! | (bytes[offset + 1]! << 8) | (bytes[offset + 2]! << 16);
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset]! |
      (bytes[offset + 1]! << 8) |
      (bytes[offset + 2]! << 16) |
      (bytes[offset + 3]! << 24)) >>>
    0
  );
}

/**
 * 解析动态 WebP 的 RIFF 动画容器。
 * 静态 WebP 或非 WebP 文件返回 null；已声明为动画但结构损坏时抛出错误。
 */
export function parseAnimatedWebp(bytes: Uint8Array): ParsedAnimatedWebp | null {
  if (
    bytes.length < 12 ||
    readFourCC(bytes, 0) !== "RIFF" ||
    readFourCC(bytes, 8) !== "WEBP"
  ) {
    return null;
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const riffSize = view.getUint32(4, true);
  const riffEnd = riffSize + 8;
  if (riffSize < 4 || riffEnd > bytes.length) {
    throw new Error("WebP 文件结构无效");
  }

  let animated = false;
  let canvasWidth = 0;
  let canvasHeight = 0;
  let loopCount = 0;
  let backgroundColor: [number, number, number, number] = [0, 0, 0, 0];
  let hasAnimationChunk = false;
  const frames: ParsedWebpFrame[] = [];

  let offset = 12;
  while (offset + 8 <= riffEnd) {
    const chunkType = readFourCC(bytes, offset);
    const chunkSize = view.getUint32(offset + 4, true);
    const payloadStart = offset + 8;
    const payloadEnd = payloadStart + chunkSize;
    if (payloadEnd > riffEnd) throw new Error("WebP 文件结构无效");

    if (chunkType === "VP8X") {
      if (chunkSize < 10) throw new Error("WebP 文件结构无效");
      animated = (bytes[payloadStart]! & WEBP_ANIMATION_FLAG) !== 0;
      canvasWidth = readUint24LE(bytes, payloadStart + 4) + 1;
      canvasHeight = readUint24LE(bytes, payloadStart + 7) + 1;
    } else if (chunkType === "ANIM") {
      if (chunkSize < 6) throw new Error("WebP 文件结构无效");
      hasAnimationChunk = true;
      backgroundColor = [
        bytes[payloadStart + 2]!,
        bytes[payloadStart + 1]!,
        bytes[payloadStart]!,
        bytes[payloadStart + 3]!,
      ];
      loopCount = view.getUint16(payloadStart + 4, true);
    } else if (chunkType === "ANMF") {
      if (chunkSize < 16) throw new Error("WebP 文件结构无效");
      const x = readUint24LE(bytes, payloadStart) * 2;
      const y = readUint24LE(bytes, payloadStart + 3) * 2;
      const width = readUint24LE(bytes, payloadStart + 6) + 1;
      const height = readUint24LE(bytes, payloadStart + 9) + 1;
      const durationMs = readUint24LE(bytes, payloadStart + 12);
      const flags = bytes[payloadStart + 15]!;
      frames.push({
        x,
        y,
        width,
        height,
        durationMs,
        noBlend: (flags & WEBP_ANMF_BLEND_FLAG) !== 0,
        disposeToBackground: (flags & WEBP_ANMF_DISPOSE_FLAG) !== 0,
        data: bytes.subarray(payloadStart + 16, payloadEnd),
      });
    }

    offset = payloadEnd + (chunkSize & 1);
  }

  if (!animated) return null;
  if (!hasAnimationChunk || canvasWidth < 1 || canvasHeight < 1 || frames.length === 0) {
    throw new Error("动态 WebP 文件结构无效");
  }
  for (const frame of frames) {
    if (
      frame.x + frame.width > canvasWidth ||
      frame.y + frame.height > canvasHeight ||
      frame.width < 1 ||
      frame.height < 1
    ) {
      throw new Error("动态 WebP 帧尺寸无效");
    }
  }

  return { width: canvasWidth, height: canvasHeight, loopCount, backgroundColor, frames };
}

function frameHasAlpha(frameData: Uint8Array): boolean {
  let offset = 0;
  while (offset + 8 <= frameData.length) {
    const chunkType = readFourCC(frameData, offset);
    const chunkSize = readUint32LE(frameData, offset + 4);
    const payloadStart = offset + 8;
    const payloadEnd = payloadStart + chunkSize;
    if (payloadEnd > frameData.length) return false;
    if (chunkType === "ALPH") return true;
    if (
      chunkType === "VP8L" &&
      chunkSize >= 5 &&
      (frameData[payloadStart + 4]! & 0x10) !== 0
    ) {
      return true;
    }
    offset = payloadEnd + (chunkSize & 1);
  }
  return false;
}

function wrapWebpFrame(frameData: Uint8Array, width: number, height: number): Blob {
  const paddedFrameLength = frameData.length + (frameData.length & 1);
  const vp8x = new Uint8Array(18);
  vp8x.set([0x56, 0x50, 0x38, 0x58], 0); // VP8X
  new DataView(vp8x.buffer).setUint32(4, 10, true);
  vp8x[8] = frameHasAlpha(frameData) ? 0x10 : 0x00;
  const widthMinusOne = width - 1;
  const heightMinusOne = height - 1;
  vp8x[12] = widthMinusOne & 0xff;
  vp8x[13] = (widthMinusOne >> 8) & 0xff;
  vp8x[14] = (widthMinusOne >> 16) & 0xff;
  vp8x[15] = heightMinusOne & 0xff;
  vp8x[16] = (heightMinusOne >> 8) & 0xff;
  vp8x[17] = (heightMinusOne >> 16) & 0xff;

  const file = new Uint8Array(12 + vp8x.length + paddedFrameLength);
  file.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  new DataView(file.buffer).setUint32(4, file.length - 8, true);
  file.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  file.set(vp8x, 12);
  file.set(frameData, 12 + vp8x.length);
  return new Blob([file], { type: "image/webp" });
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image decode failed"));
    image.src = url;
  });
}

interface DecodedWebpFrame {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function decodeWebpFrame(frame: ParsedWebpFrame): Promise<DecodedWebpFrame> {
  const blob = wrapWebpFrame(frame.data, frame.width, frame.height);
  try {
    const bitmap = await createImageBitmap(blob);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close(),
    };
  } catch {
    // createImageBitmap 不可用或解码失败时，回退到 HTMLImageElement。
  }

  const url = URL.createObjectURL(blob);
  try {
    const image = await loadImageElement(url);
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error("invalid frame dimensions");
    return {
      source: image,
      width,
      height,
      release: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("无法解码动态 WebP 帧");
  }
}

function isWebpCandidate(file: File): boolean {
  return file.type === "image/webp" || /\.webp$/i.test(file.name);
}

export interface AnimatedWebpConversion {
  blob: Blob;
  width: number;
  height: number;
}

/**
 * 将动态 WebP 逐帧合成并转为动画 GIF；静态 WebP 返回 null 交给普通静态路径。
 */
export async function convertAnimatedWebpToGif(
  file: File,
): Promise<AnimatedWebpConversion | null> {
  if (!isWebpCandidate(file)) return null;
  const parsed = parseAnimatedWebp(new Uint8Array(await file.arrayBuffer()));
  if (!parsed) return null;

  const encoder = new AnimatedGifEncoder(parsed.width, parsed.height, parsed.loopCount);
  const canvas = document.createElement("canvas");
  canvas.width = parsed.width;
  canvas.height = parsed.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("当前浏览器不支持 Canvas 2D，无法转换图片");

  const background = parsed.backgroundColor;
  const backgroundStyle = `rgba(${background[0]}, ${background[1]}, ${background[2]}, ${background[3] / 255})`;
  ctx.fillStyle = backgroundStyle;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const frame of parsed.frames) {
    const decoded = await decodeWebpFrame(frame);
    try {
      if (decoded.width !== frame.width || decoded.height !== frame.height) {
        throw new Error("动态 WebP 帧尺寸不匹配");
      }
      if (frame.noBlend) {
        ctx.clearRect(frame.x, frame.y, frame.width, frame.height);
      }
      ctx.drawImage(decoded.source, frame.x, frame.y, frame.width, frame.height);
    } finally {
      decoded.release();
    }

    encoder.addFrame(
      ctx.getImageData(0, 0, canvas.width, canvas.height),
      frame.durationMs,
    );
    if (frame.disposeToBackground) {
      ctx.clearRect(frame.x, frame.y, frame.width, frame.height);
      ctx.fillStyle = backgroundStyle;
      ctx.fillRect(frame.x, frame.y, frame.width, frame.height);
    }
  }

  return {
    blob: encoder.finish(),
    width: parsed.width,
    height: parsed.height,
  };
}
