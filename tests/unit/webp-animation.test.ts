import { describe, expect, it } from "vitest";
import { parseAnimatedWebp } from "@/lib/conversion/webp-animation";

const ANIMATED_WEBP_BASE64 =
  "UklGRoQAAABXRUJQVlA4WAoAAAACAAAABwAABwAAQU5JTQYAAAD/////AABBTk1GKAAAAAAAAAAAAAcAAAcAAHgAAAJWUDhMDwAAAC8HwAEABxD1j/4HIqL/AQBBTk1GKAAAAAAAAAAAAAcAAAcAAOYAAABWUDhMDwAAAC8HwAEABxDR//4HIqL/AQA=";

const LAYERED_WEBP_BASE64 =
  "UklGRrgAAABXRUJQVlA4WAoAAAASAAAABwAABwAAQU5JTQYAAAAAAAAAAABBTk1GKAAAAAEAAAEAAAMAAAMAAHgAAANWUDhMDwAAAC8DwAAQBxD9j5YHIqL/AQBBTk1GXAAAAAIAAAIAAAMAAAMAAOYAAABBTFBICgAAAAEH0PKICERE/wNWUDggMgAAANABAJ0BKgQABAABQCYloAJ0ugH4AAOwAP7pIh/7z5+58/c+f9Gf/5T98jj+Rx/8oEAA";

function bytesFromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

describe("parseAnimatedWebp（动态 WebP RIFF 解析）", () => {
  it("读取画布、循环、背景色与每帧合成参数", () => {
    const parsed = parseAnimatedWebp(bytesFromBase64(ANIMATED_WEBP_BASE64));
    expect(parsed).not.toBeNull();
    expect(parsed).toMatchObject({
      width: 8,
      height: 8,
      loopCount: 0,
      backgroundColor: [255, 255, 255, 255],
    });
    expect(parsed!.frames).toHaveLength(2);
    expect(parsed!.frames[0]).toMatchObject({
      x: 0,
      y: 0,
      width: 8,
      height: 8,
      durationMs: 120,
      noBlend: true,
      disposeToBackground: false,
    });
    expect(parsed!.frames[1]).toMatchObject({
      durationMs: 230,
      noBlend: false,
      disposeToBackground: false,
    });
    expect(String.fromCharCode(...parsed!.frames[0]!.data.slice(0, 4))).toBe("VP8L");
  });

  it("保留局部帧偏移、透明背景与帧后恢复背景标记", () => {
    const parsed = parseAnimatedWebp(bytesFromBase64(LAYERED_WEBP_BASE64));
    expect(parsed).toMatchObject({
      width: 8,
      height: 8,
      backgroundColor: [0, 0, 0, 0],
      loopCount: 0,
    });
    expect(parsed!.frames).toHaveLength(2);
    expect(parsed!.frames[0]).toMatchObject({
      x: 2,
      y: 2,
      width: 4,
      height: 4,
      durationMs: 120,
      noBlend: true,
      disposeToBackground: true,
    });
    expect(parsed!.frames[1]).toMatchObject({
      x: 4,
      y: 4,
      width: 4,
      height: 4,
      durationMs: 230,
      noBlend: false,
      disposeToBackground: false,
    });
  });

  it("将 ANIM 的 BGRA 背景色转换为 RGBA", () => {
    const bytes = bytesFromBase64(ANIMATED_WEBP_BASE64);
    bytes[38] = 10;
    bytes[39] = 20;
    bytes[40] = 30;
    bytes[41] = 40;
    expect(parseAnimatedWebp(bytes)?.backgroundColor).toEqual([30, 20, 10, 40]);
  });
  it("非 WebP 或静态容器返回 null", () => {
    expect(parseAnimatedWebp(new Uint8Array([1, 2, 3, 4]))).toBeNull();
    const bytes = bytesFromBase64(ANIMATED_WEBP_BASE64);
    bytes[20] &= ~0x02;
    expect(parseAnimatedWebp(bytes)).toBeNull();
  });
});
