import { beforeEach, describe, expect, it } from "vitest";
import {
  loadToolActivity,
  pickRecommendedTool,
  recordToolUse,
  recordToolVisit,
  TOOL_STATS_STORAGE_KEY,
  toolRecommendationScore,
} from "@/lib/tool-recommendation";
import { toolItems } from "@/lib/tools";

beforeEach(() => {
  localStorage.clear();
});

describe("toolRecommendationScore", () => {
  it("使用次数权重为 2，访问次数权重为 0.2", () => {
    expect(toolRecommendationScore({ uses: 2, visits: 3 })).toBeCloseTo(4.6);
  });

  it("没有统计时分数为 0", () => {
    expect(toolRecommendationScore()).toBe(0);
  });
});

describe("pickRecommendedTool", () => {
  it("有统计时选择加权分数最高的工具", () => {
    const first = toolItems[0]!;
    const second = toolItems[1]!;
    const picked = pickRecommendedTool({
      [first.to]: { uses: 1, visits: 0 },
      [second.to]: { uses: 0, visits: 6 },
    });
    expect(picked).toBe(first);
  });

  it("同分时保持工具列表顺序", () => {
    const first = toolItems[0]!;
    const second = toolItems[1]!;
    const picked = pickRecommendedTool({
      [first.to]: { uses: 1, visits: 0 },
      [second.to]: { uses: 1, visits: 0 },
    });
    expect(picked).toBe(first);
  });

  it("完全没有统计时随机抽取", () => {
    expect(pickRecommendedTool({}, () => 0)).toBe(toolItems[0]);
    expect(pickRecommendedTool({}, () => 0.999999)).toBe(toolItems.at(-1));
  });
});

describe("本地统计", () => {
  it("分别累计访问与使用次数", () => {
    const path = toolItems[0]!.to;
    recordToolVisit(path);
    recordToolVisit(path);
    recordToolUse(path);
    expect(loadToolActivity()[path]).toEqual({ uses: 1, visits: 2 });
    expect(localStorage.getItem(TOOL_STATS_STORAGE_KEY)).toContain(path);
  });

  it("忽略非工具路径与损坏数据", () => {
    recordToolUse("/not-a-tool");
    expect(loadToolActivity()).toEqual({});
    localStorage.setItem(TOOL_STATS_STORAGE_KEY, "{broken");
    expect(loadToolActivity()).toEqual({});
  });
});
