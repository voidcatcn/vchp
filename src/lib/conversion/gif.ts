const GIF_COLOR_LEVELS = [0, 51, 102, 153, 204, 255] as const;
const GIF_TRANSPARENT_INDEX = 255;
const GIF_UINT16_MAX = 0xffff;
const GIF_BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;

export interface AnimatedGifFrame {
  imageData: ImageData;
  durationMs: number;
}

function createGifPalette(): Uint8Array<ArrayBuffer> {
  const palette = new Uint8Array(768);
  let paletteIndex = 0;
  for (const r of GIF_COLOR_LEVELS) {
    for (const g of GIF_COLOR_LEVELS) {
      for (const b of GIF_COLOR_LEVELS) {
        palette[paletteIndex * 3] = r;
        palette[paletteIndex * 3 + 1] = g;
        palette[paletteIndex * 3 + 2] = b;
        paletteIndex += 1;
      }
    }
  }
  for (let i = 0; i < 39; i++) {
    const value = Math.round((i / 38) * 255);
    palette[paletteIndex * 3] = value;
    palette[paletteIndex * 3 + 1] = value;
    palette[paletteIndex * 3 + 2] = value;
    paletteIndex += 1;
  }
  return palette;
}

const GIF_PALETTE: Uint8Array<ArrayBuffer> = createGifPalette();
const GIF_TRAILER: Uint8Array<ArrayBuffer> = new Uint8Array([0x3b]);

function assertGifDimensions(width: number, height: number): void {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > GIF_UINT16_MAX ||
    height > GIF_UINT16_MAX
  ) {
    throw new Error("GIF 尺寸超出支持范围");
  }
}

function writeGifSubBlocks(data: Uint8Array): Uint8Array<ArrayBuffer> {
  const blockCount = Math.ceil(data.length / 255);
  const blocks = new Uint8Array(data.length + blockCount + 1);
  let cursor = 0;
  for (let offset = 0; offset < data.length; offset += 255) {
    const chunk = data.subarray(offset, offset + 255);
    blocks[cursor++] = chunk.length;
    blocks.set(chunk, cursor);
    cursor += chunk.length;
  }
  blocks[cursor] = 0;
  return blocks.subarray(0, cursor + 1);
}

function encodeGifLzw(indices: Uint8Array, minCodeSize: number): Uint8Array<ArrayBuffer> {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let nextCode = endCode + 1;
  let codeSize = minCodeSize + 1;
  let bitBuffer = 0;
  let bitCount = 0;
  const output: number[] = [];
  let dictionary = new Map<number, number>();

  const emit = (code: number) => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      output.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };
  // 编码器码表比解码器领先一项：先按旧位宽输出，再在下一项前升位。
  const advanceCodeSize = () => {
    if (nextCode >= 1 << codeSize && codeSize < 12) codeSize += 1;
  };

  emit(clearCode);
  let current = indices[0] ?? 0;
  for (let i = 1; i < indices.length; i++) {
    const next = indices[i]!;
    const key = current * 256 + next;
    const found = dictionary.get(key);
    if (found !== undefined) {
      current = found;
      continue;
    }

    emit(current);
    advanceCodeSize();
    if (nextCode < 4096) {
      dictionary.set(key, nextCode++);
    } else {
      emit(clearCode);
      dictionary = new Map();
      nextCode = endCode + 1;
      codeSize = minCodeSize + 1;
    }
    current = next;
  }
  emit(current);
  advanceCodeSize();
  emit(endCode);
  if (bitCount > 0) output.push(bitBuffer & 0xff);
  return new Uint8Array(output);
}

function gifColorIndex(r: number, g: number, b: number, x: number, y: number): number {
  // 6×6×6 web-safe cube + 39 级灰阶；轻量 Bayer 抖动改善大面积渐变。
  if (Math.max(r, g, b) - Math.min(r, g, b) <= 6) {
    return 216 + Math.round(((r + g + b) / 3 / 255) * 38);
  }
  const dither = (GIF_BAYER_4[(y & 3) * 4 + (x & 3)]! + 0.5) / 16 - 0.5;
  const quantize = (value: number) =>
    Math.min(5, Math.max(0, Math.round((value + dither * 51) / 51)));
  return quantize(r) * 36 + quantize(g) * 6 + quantize(b);
}

function imageDataToGifIndices(imageData: ImageData): Uint8Array {
  const { width, height, data } = imageData;
  const indexed = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4;
      indexed[y * width + x] =
        data[offset + 3]! < 128
          ? GIF_TRANSPARENT_INDEX
          : gifColorIndex(data[offset]!, data[offset + 1]!, data[offset + 2]!, x, y);
    }
  }
  return indexed;
}

function buildGifHeader(
  width: number,
  height: number,
  backgroundIndex: number,
): Uint8Array<ArrayBuffer> {
  const header = new Uint8Array(13);
  header.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]); // GIF89a
  const view = new DataView(header.buffer);
  view.setUint16(6, width, true);
  view.setUint16(8, height, true);
  header[10] = 0xf7; // global 256-color table, 8-bit color resolution
  header[11] = backgroundIndex;
  return header;
}

function buildGifFrameParts(
  imageData: ImageData,
  delayCentiseconds: number,
  disposalMethod: 0 | 2,
): Uint8Array<ArrayBuffer>[] {
  const { width, height } = imageData;
  const gce = new Uint8Array([
    0x21,
    0xf9,
    0x04,
    0x01 | (disposalMethod << 2),
    delayCentiseconds & 0xff,
    (delayCentiseconds >> 8) & 0xff,
    GIF_TRANSPARENT_INDEX,
    0x00,
  ]);
  const descriptor = new Uint8Array(10);
  descriptor[0] = 0x2c;
  const descriptorView = new DataView(descriptor.buffer);
  descriptorView.setUint16(5, width, true);
  descriptorView.setUint16(7, height, true);

  const indexed = imageDataToGifIndices(imageData);
  const lzw = encodeGifLzw(indexed, 8);
  return [gce, descriptor, new Uint8Array([8]), writeGifSubBlocks(lzw)];
}

function buildLoopExtension(loopCount: number): Uint8Array<ArrayBuffer> {
  const extension = new Uint8Array(19);
  extension.set([0x21, 0xff, 0x0b]);
  extension.set([0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30], 3);
  extension.set([0x03, 0x01], 14);
  const safeLoopCount = Number.isFinite(loopCount)
    ? Math.min(GIF_UINT16_MAX, Math.max(0, Math.round(loopCount)))
    : 0;
  extension[16] = safeLoopCount & 0xff;
  extension[17] = (safeLoopCount >> 8) & 0xff;
  extension[18] = 0x00;
  return extension;
}

function durationToCentiseconds(durationMs: number): number {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return 0;
  return Math.min(GIF_UINT16_MAX, Math.max(1, Math.round(durationMs / 10)));
}

/** 内置静态 GIF89a 编码器：256 色全局调色板 + 1-bit 透明。 */
export function encodeGif(imageData: ImageData): Blob {
  const { width, height } = imageData;
  assertGifDimensions(width, height);
  const parts = [
    buildGifHeader(width, height, 0),
    GIF_PALETTE,
    ...buildGifFrameParts(imageData, 0, 0),
    GIF_TRAILER,
  ];
  return new Blob(parts, { type: "image/gif" });
}

/** 流式动画 GIF 编码器：复用全局色表，逐帧压缩以控制峰值内存。 */
export class AnimatedGifEncoder {
  private readonly parts: Uint8Array<ArrayBuffer>[] = [];
  private frameCount = 0;
  private finished = false;

  constructor(
    readonly width: number,
    readonly height: number,
    loopCount = 0,
  ) {
    assertGifDimensions(width, height);
    this.parts.push(
      buildGifHeader(width, height, GIF_TRANSPARENT_INDEX),
      GIF_PALETTE,
      buildLoopExtension(loopCount),
    );
  }

  addFrame(imageData: ImageData, durationMs: number): void {
    if (this.finished) throw new Error("GIF 编码器已结束");
    if (imageData.width !== this.width || imageData.height !== this.height) {
      throw new Error("动画 GIF 每帧尺寸必须一致");
    }
    this.parts.push(
      ...buildGifFrameParts(imageData, durationToCentiseconds(durationMs), 2),
    );
    this.frameCount += 1;
  }

  finish(): Blob {
    if (this.finished) throw new Error("GIF 编码器已结束");
    if (this.frameCount === 0) throw new Error("动画 GIF 至少需要一帧");
    this.finished = true;
    this.parts.push(GIF_TRAILER);
    return new Blob(this.parts, { type: "image/gif" });
  }
}

export function encodeAnimatedGif(
  frames: readonly AnimatedGifFrame[],
  loopCount = 0,
): Blob {
  if (frames.length === 0) throw new Error("动画 GIF 至少需要一帧");
  const first = frames[0]!.imageData;
  const encoder = new AnimatedGifEncoder(first.width, first.height, loopCount);
  for (const frame of frames) {
    encoder.addFrame(frame.imageData, frame.durationMs);
  }
  return encoder.finish();
}
