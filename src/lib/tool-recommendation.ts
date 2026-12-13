/**
 * “猜你想用”推荐统计。
 *
 * 分数 = 使用次数 × 2 + 访问次数 × 0.2。
 * 有记录时按分数降序选择；完全没有记录时才随机抽取。
 * 数据只保存在当前浏览器的 localStorage，不上传。
 */
import { pickRandomTool, toolItems, type ToolInfo } from "./tools";

export const TOOL_STATS_STORAGE_KEY = "tools:recommendation-stats:v1";

export interface ToolActivity {
  uses: number;
  visits: number;
}

export type ToolActivityMap = Record<string, ToolActivity>;

const toolPaths = new Set(toolItems.map((tool) => tool.to));
let memoryStats: ToolActivityMap = {};

function toCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 0;
}

/** 读取经过清洗的本地统计；localStorage 不可用时回退到内存 */
export function loadToolActivity(): ToolActivityMap {
  if (typeof localStorage === "undefined") return { ...memoryStats };
  try {
    const raw = localStorage.getItem(TOOL_STATS_STORAGE_KEY);
    if (!raw) {
      memoryStats = {};
      return {};
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const result: ToolActivityMap = {};
    for (const [path, value] of Object.entries(parsed)) {
      if (!toolPaths.has(path) || typeof value !== "object" || value === null) continue;
      const record = value as Record<string, unknown>;
      result[path] = {
        uses: toCount(record.uses),
        visits: toCount(record.visits),
      };
    }
    memoryStats = result;
    return { ...result };
  } catch {
    memoryStats = {};
    return {};
  }
}

function saveToolActivity(stats: ToolActivityMap): void {
  memoryStats = stats;
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(TOOL_STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // 隐私模式或存储空间不足时仅保留内存统计。
  }
}

function bump(path: string, field: keyof ToolActivity): void {
  if (!toolPaths.has(path)) return;
  const stats = loadToolActivity();
  const current = stats[path] ?? { uses: 0, visits: 0 };
  stats[path] = { ...current, [field]: current[field] + 1 };
  saveToolActivity(stats);
}

/** 记录一次工具页访问 */
export function recordToolVisit(path: string): void {
  bump(path, "visits");
}

/** 记录一次工具实际交互/使用 */
export function recordToolUse(path: string): void {
  bump(path, "uses");
}

/** 计算单个工具推荐分数 */
export function toolRecommendationScore(activity?: ToolActivity): number {
  if (!activity) return 0;
  return activity.uses * 2 + activity.visits * 0.2;
}

/** 按使用/访问加权排序，没有记录时随机抽取 */
export function pickRecommendedTool(
  stats: ToolActivityMap = loadToolActivity(),
  random: () => number = Math.random,
): ToolInfo {
  const ranked = toolItems.map((tool, order) => ({
    tool,
    order,
    score: toolRecommendationScore(stats[tool.to]),
  }));
  if (!ranked.some((item) => item.score > 0)) return pickRandomTool(random);
  ranked.sort((a, b) => b.score - a.score || a.order - b.order);
  return ranked[0]!.tool;
}
/** 返回按权重排序的前 N 个工具；完全无记录时随机返回 N 个不重复工具 */
export function pickTopRecommendedTools(
  limit = 3,
  stats: ToolActivityMap = loadToolActivity(),
  random: () => number = Math.random,
): ToolInfo[] {
  const count = Math.max(0, Math.min(limit, toolItems.length));
  if (count === 0) return [];
  const ranked = toolItems.map((tool, order) => ({
    tool,
    order,
    score: toolRecommendationScore(stats[tool.to]),
  }));
  if (!ranked.some((item) => item.score > 0)) {
    const pool = [...toolItems];
    const picked: ToolInfo[] = [];
    while (picked.length < count) {
      const index = Math.max(
        0,
        Math.min(pool.length - 1, Math.floor(random() * pool.length)),
      );
      picked.push(pool.splice(index, 1)[0]!);
    }
    return picked;
  }
  ranked.sort((a, b) => b.score - a.score || a.order - b.order);
  return ranked.slice(0, count).map((item) => item.tool);
}
