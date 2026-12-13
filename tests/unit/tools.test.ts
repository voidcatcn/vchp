import { describe, expect, it } from "vitest";
import { pickRandomTool, toolItems } from "@/lib/tools";

describe("pickRandomTool", () => {
  it("随机值为 0 时选择第一个工具", () => {
    expect(pickRandomTool(() => 0)).toBe(toolItems[0]);
  });

  it("随机值接近 1 时选择最后一个工具", () => {
    expect(pickRandomTool(() => 0.999999)).toBe(toolItems.at(-1));
  });

  it("越界随机值会被钳制到合法工具", () => {
    expect(pickRandomTool(() => 1)).toBe(toolItems.at(-1));
    expect(pickRandomTool(() => -1)).toBe(toolItems[0]);
  });
});
