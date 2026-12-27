import { encodeGif } from "./gif";
import { convertAnimatedWebpToGif } from "./webp-animation";

/**
 * 图片格式转换（Canvas 原生 + @jsquash WASM 兜底）。
 *
 * 支持 PNG / JPEG / WebP / AVIF / GIF / SVG / BMP 互相转换；有损格式提供质量参数。
 * GIF 输出为 256 色（透明区保留）；动态 WebP 转 GIF 会逐帧合成并保留帧时长。
 * SVG 输出为内嵌 PNG 位图，SVG 输入会先按文件尺寸/viewBox 栅格化。全部在本地完成。
 *
 * 导出策略（修复部分浏览器 toBlob 静默回退 PNG 的问题）：
 * 1. 优先 Canvas 原生 toBlob —— 快，且 png/jpeg 全平台可用；
 * 2. 校验产物 blob.type 必须与目标 mime 一致 —— Safari 等浏览器对不支持的
 *    格式会静默回退 PNG，产物名不副实；
 * 3. 原生失败或类型不符时回退 @jsquash WASM 编码器（动态 import，
 *    仅在需要时下载对应 codec chunk，不增加首屏体积）；
 * 4. GIF 使用内置 GIF89a + LZW 编码器；BMP 使用内置 24 位 BMP 编码器；
 *    SVG 使用内嵌 PNG 位图的 SVG 包装器（不做矢量描摹）。
 */
export interface ImageFormat {
  id: string;
  label: string;
  mime: string;
  ext: string;
  /** 有损格式支持质量参数 */
  lossy: boolean;
  note?: string;
}

export const imageFormats: ImageFormat[] = [
  { id: "png", label: "PNG", mime: "image/png", ext: "png", lossy: false },
  { id: "jpeg", label: "JPEG", mime: "image/jpeg", ext: "jpg", lossy: true },
  {
    id: "webp",
    label: "WebP",
    mime: "image/webp",
    ext: "webp",
    lossy: true,
    note: "不支持时自动 WASM 编码",
  },
  {
    id: "avif",
    label: "AVIF",
    mime: "image/avif",
    ext: "avif",
    lossy: true,
    note: "WASM 编码，全平台支持",
  },
  {
    id: "gif",
    label: "GIF",
    mime: "image/gif",
    ext: "gif",
    lossy: false,
    note: "动态 WebP 保留动画",
  },
  {
    id: "svg",
    label: "SVG",
    mime: "image/svg+xml",
    ext: "svg",
    lossy: false,
    note: "内嵌 PNG 位图",
  },
  {
    id: "bmp",
    label: "BMP",
    mime: "image/bmp",
    ext: "bmp",
    lossy: false,
    note: "体积较大",
  },
];

/** 输出文件名：保留原文件主名，替换扩展名 */
export function imageOutputName(fileName: string, format: ImageFormat): string {
  return `${fileName.replace(/\.[^.]+$/, "")}.${format.ext}`;
}

/**
 * 内置 24 位 BMP 编码器（无 alpha，透明区由调用方铺白底）。
 *
 * 结构：14 字节 BITMAPFILEHEADER + 40 字节 BITMAPINFOHEADER +
 * 自下而上、行宽 4 字节对齐的 BGR 像素数据。
 */
export function encodeBmp(imageData: ImageData): Blob {
  const { width, height, data } = imageData;
  const rowSize = Math.ceil((width * 3) / 4) * 4;
  const pixelSize = rowSize * height;
  const fileSize = 54 + pixelSize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);
  view.setUint8(0, 0x42); // "B"
  view.setUint8(1, 0x4d); // "M"
  view.setUint32(2, fileSize, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(30, 0, true);
  view.setUint32(34, pixelSize, true);
  let offset = 54;
  for (let y = height - 1; y >= 0; y--) {
    const rowStart = offset;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      view.setUint8(offset++, data[i + 2]);
      view.setUint8(offset++, data[i + 1]);
      view.setUint8(offset++, data[i]);
    }
    offset = rowStart + rowSize;
  }
  return new Blob([buffer], { type: "image/bmp" });
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

/** 将 PNG 位图包装为自包含的 SVG（不做矢量描摹）。 */
export function encodeSvg(pngBytes: Uint8Array, width: number, height: number): Blob {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  const encoded = bytesToBase64(pngBytes);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${safeWidth}" height="${safeHeight}" ` +
    `viewBox="0 0 ${safeWidth} ${safeHeight}">` +
    `<image width="${safeWidth}" height="${safeHeight}" href="data:image/png;base64,${encoded}"/>` +
    "</svg>";
  return new Blob([svg], { type: "image/svg+xml" });
}

/** 有损格式质量 0~1 → 编码器所需 0~100 */
function qualityPercent(quality: number): number {
  return Math.round(Math.min(1, Math.max(0, quality)) * 100);
}

/**
 * @jsquash WASM 编码器兜底：动态 import，各 codec 独立 chunk，
 * 只有原生导出不可用时才会下载对应的 wasm。
 */
async function encodeWithJsquash(
  format: ImageFormat,
  imageData: ImageData,
  quality: number,
): Promise<Blob> {
  switch (format.id) {
    case "webp": {
      const { default: encodeWebp } = await import("@jsquash/webp/encode.js");
      return new Blob(
        [await encodeWebp(imageData, { quality: qualityPercent(quality) })],
        { type: format.mime },
      );
    }
    case "avif": {
      const { default: encodeAvif } = await import("@jsquash/avif/encode.js");
      return new Blob(
        [await encodeAvif(imageData, { quality: qualityPercent(quality), bitDepth: 8 })],
        { type: format.mime },
      );
    }
    case "jpeg": {
      const { default: encodeJpeg } = await import("@jsquash/jpeg/encode.js");
      return new Blob(
        [await encodeJpeg(imageData, { quality: qualityPercent(quality) })],
        { type: format.mime },
      );
    }
    case "png": {
      const { default: encodePng } = await import("@jsquash/png/encode.js");
      return new Blob([await encodePng(imageData, { bitDepth: 8 })], {
        type: format.mime,
      });
    }
    default:
      throw new Error(`当前浏览器不支持导出 ${format.label} 格式，请换一种格式`);
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

async function encodePngBlob(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): Promise<Blob> {
  const nativeBlob = await canvasToBlob(canvas, "image/png");
  if (nativeBlob?.type === "image/png") return nativeBlob;
  const pngFormat = imageFormats.find((format) => format.id === "png")!;
  return encodeWithJsquash(pngFormat, ctx.getImageData(0, 0, width, height), 1);
}

function isSvgFile(file: File): boolean {
  return file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
}

function parseSvgLength(value: string | null): number | null {
  if (!value) return null;
  const match = /^\s*([0-9]*\.?[0-9]+)\s*(px)?\s*$/i.exec(value);
  if (!match) return null;
  const number = Number(match[1]);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function prepareSvg(text: string): { blob: Blob; width: number; height: number } {
  const documentNode = new DOMParser().parseFromString(text, "image/svg+xml");
  const root = documentNode.documentElement;
  if (
    !root ||
    root.nodeName.toLowerCase() !== "svg" ||
    documentNode.querySelector("parsererror")
  ) {
    throw new Error("SVG 文件内容无效");
  }

  let width = parseSvgLength(root.getAttribute("width"));
  let height = parseSvgLength(root.getAttribute("height"));
  if (!width || !height) {
    const viewBox = root
      .getAttribute("viewBox")
      ?.trim()
      .split(/[\s,]+/)
      .map(Number);
    if (
      viewBox &&
      viewBox.length === 4 &&
      viewBox.every(Number.isFinite) &&
      viewBox[2]! > 0 &&
      viewBox[3]! > 0
    ) {
      width ??= viewBox[2]!;
      height ??= viewBox[3]!;
    }
  }

  const safeWidth = Math.max(1, Math.round(width ?? 300));
  const safeHeight = Math.max(1, Math.round(height ?? 150));
  root.setAttribute("width", String(safeWidth));
  root.setAttribute("height", String(safeHeight));
  const blob = new Blob([new XMLSerializer().serializeToString(documentNode)], {
    type: "image/svg+xml",
  });
  return { blob, width: safeWidth, height: safeHeight };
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

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function decodeImageFile(file: File): Promise<DecodedImage> {
  if (isSvgFile(file)) {
    try {
      const prepared = prepareSvg(await file.text());
      const url = URL.createObjectURL(prepared.blob);
      try {
        const image = await loadImageElement(url);
        return {
          source: image,
          width: prepared.width,
          height: prepared.height,
          release: () => URL.revokeObjectURL(url),
        };
      } catch (error) {
        URL.revokeObjectURL(url);
        throw error;
      }
    } catch {
      throw new Error("无法解码该图片，请确认 SVG 文件内容有效");
    }
  }

  try {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close(),
    };
  } catch {
    // 继续尝试 HTMLImageElement：覆盖 createImageBitmap 对 GIF/BMP 等支持不完整的浏览器。
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await loadImageElement(url);
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error("invalid image dimensions");
    return {
      source: image,
      width,
      height,
      release: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("无法解码该图片，请确认文件是受支持的图片格式");
  }
}

/**
 * 把图片文件解码后重编码为目标格式。
 * @param file 任意浏览器可解码的图片（PNG/JPEG/WebP/GIF/SVG/BMP/AVIF…）
 * @param format 目标格式
 * @param quality 有损格式质量（0~1），无损格式忽略
 * @returns 目标格式 Blob 与原图尺寸
 */
export async function convertImage(
  file: File,
  format: ImageFormat,
  quality = 0.9,
): Promise<{ blob: Blob; width: number; height: number }> {
  if (format.mime === "image/gif") {
    const animatedWebp = await convertAnimatedWebpToGif(file);
    if (animatedWebp) return animatedWebp;
  }

  const decoded = await decodeImageFile(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = decoded.width;
    canvas.height = decoded.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("当前浏览器不支持 Canvas 2D，无法转换图片");

    // JPEG/BMP 无透明通道，先铺白底避免透明区域变黑。
    if (format.mime === "image/jpeg" || format.mime === "image/bmp") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(decoded.source, 0, 0, decoded.width, decoded.height);

    if (format.mime === "image/gif") {
      return {
        blob: encodeGif(ctx.getImageData(0, 0, canvas.width, canvas.height)),
        width: decoded.width,
        height: decoded.height,
      };
    }
    if (format.mime === "image/svg+xml") {
      const pngBlob = await encodePngBlob(canvas, ctx, canvas.width, canvas.height);
      return {
        blob: encodeSvg(
          new Uint8Array(await pngBlob.arrayBuffer()),
          decoded.width,
          decoded.height,
        ),
        width: decoded.width,
        height: decoded.height,
      };
    }

    // BMP：无 toBlob 支持且 jsquash 无对应 codec，走内置编码器。
    if (format.mime === "image/bmp") {
      return {
        blob: encodeBmp(ctx.getImageData(0, 0, canvas.width, canvas.height)),
        width: decoded.width,
        height: decoded.height,
      };
    }

    // 原生优先：png/jpeg 全平台可用，webp 视浏览器而定。
    const nativeBlob = await canvasToBlob(
      canvas,
      format.mime,
      format.lossy ? quality : undefined,
    );
    if (nativeBlob && nativeBlob.type === format.mime) {
      return {
        blob: nativeBlob,
        width: decoded.width,
        height: decoded.height,
      };
    }

    // 原生不可用（或被静默回退）→ @jsquash WASM 编码兜底。
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const blob = await encodeWithJsquash(format, imageData, quality);
    return { blob, width: decoded.width, height: decoded.height };
  } finally {
    decoded.release();
  }
}
