import { describe, expect, it } from "vitest";
import { encodeAnimatedGif, encodeGif } from "@/lib/conversion/gif";
import { encodeSvg } from "@/lib/conversion/image";

function imageData(
  width: number,
  height: number,
  pixels: Array<[number, number, number, number]>,
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  pixels.forEach(([r, g, b, a], index) => {
    const offset = index * 4;
    data[offset] = r;
    data[offset + 1] = g;
    data[offset + 2] = b;
    data[offset + 3] = a;
  });
  return { width, height, data, colorSpace: "srgb" } as ImageData;
}

describe("encodeGif（静态 GIF89a 编码器）", () => {
  it("输出 GIF89a 头、尺寸、全局色表与结尾标记", async () => {
    const blob = encodeGif(
      imageData(2, 2, [
        [255, 0, 0, 255],
        [0, 255, 0, 255],
        [0, 0, 255, 255],
        [0, 0, 0, 0],
      ]),
    );
    expect(blob.type).toBe("image/gif");

    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(String.fromCharCode(...bytes.slice(0, 6))).toBe("GIF89a");
    expect(bytes[6] | (bytes[7] << 8)).toBe(2);
    expect(bytes[8] | (bytes[9] << 8)).toBe(2);
    expect(bytes[10]).toBe(0xf7);
    expect(bytes[bytes.length - 1]).toBe(0x3b);
    // 全局色表后的图形控制扩展：透明色标志 + 透明索引 255
    expect(Array.from(bytes.slice(13 + 768, 13 + 768 + 8))).toEqual([
      0x21, 0xf9, 0x04, 0x01, 0x00, 0x00, 0xff, 0x00,
    ]);
  });

  it("拒绝超出 GIF 16 位尺寸上限的图像", () => {
    const tooWide = {
      width: 65536,
      height: 1,
      data: new Uint8ClampedArray(4),
    } as ImageData;
    expect(() => encodeGif(tooWide)).toThrow("GIF 尺寸超出支持范围");
  });
});

describe("encodeAnimatedGif（动画 GIF89a 编码器）", () => {
  it("输出循环扩展、逐帧延迟与背景透明处置", async () => {
    const frames = [
      {
        imageData: imageData(2, 1, [
          [255, 0, 0, 255],
          [0, 255, 0, 255],
        ]),
        durationMs: 120,
      },
      {
        imageData: imageData(2, 1, [
          [0, 0, 255, 255],
          [255, 255, 255, 255],
        ]),
        durationMs: 235,
      },
    ];
    const blob = encodeAnimatedGif(frames, 3);
    expect(blob.type).toBe("image/gif");

    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(String.fromCharCode(...bytes.slice(0, 6))).toBe("GIF89a");
    expect(bytes[6] | (bytes[7] << 8)).toBe(2);
    expect(bytes[8] | (bytes[9] << 8)).toBe(1);
    expect(bytes[10]).toBe(0xf7);
    expect(bytes[11]).toBe(0xff);
    expect(Array.from(bytes.slice(781, 800))).toEqual([
      0x21, 0xff, 0x0b, 0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
      0x03, 0x01, 0x03, 0x00, 0x00,
    ]);

    const gces: number[][] = [];
    for (let index = 0; index <= bytes.length - 8; index++) {
      if (
        bytes[index] === 0x21 &&
        bytes[index + 1] === 0xf9 &&
        bytes[index + 2] === 0x04
      ) {
        gces.push(Array.from(bytes.slice(index, index + 8)));
      }
    }
    expect(gces).toEqual([
      [0x21, 0xf9, 0x04, 0x09, 0x0c, 0x00, 0xff, 0x00],
      [0x21, 0xf9, 0x04, 0x09, 0x18, 0x00, 0xff, 0x00],
    ]);
    expect(bytes[bytes.length - 1]).toBe(0x3b);
  });

  it("拒绝空帧列表与混合尺寸帧", () => {
    expect(() => encodeAnimatedGif([])).toThrow("动画 GIF 至少需要一帧");

    const frames = [
      { imageData: imageData(1, 1, [[255, 0, 0, 255]]), durationMs: 10 },
      {
        imageData: imageData(2, 1, [
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ]),
        durationMs: 10,
      },
    ];
    expect(() => encodeAnimatedGif(frames)).toThrow("动画 GIF 每帧尺寸必须一致");
  });
});

describe("encodeSvg（内嵌 PNG 位图包装器）", () => {
  it("生成自包含 SVG，并保留尺寸与 PNG data URL", async () => {
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const blob = encodeSvg(png, 2, 3);
    expect(blob.type).toBe("image/svg+xml");

    const text = await blob.text();
    expect(text.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(text).toContain('width="2" height="3"');
    expect(text).toContain('viewBox="0 0 2 3"');
    expect(text).toContain("<image");
    expect(text).toContain("data:image/png;base64,");
  });
});
