/**
 * 活动主题测试：其他预设已删除，运行时始终为 Void。
 */
import { beforeEach, describe, expect, it } from "vitest";
import {
  THEME_PRESET_KEY,
  VOID_CLASS,
  applyThemePreset,
  getInitialThemePreset,
  useThemePreset,
} from "@/composables/useThemePreset";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("theme-liquid-glass", "theme-endfield");
  const { setPreset } = useThemePreset();
  setPreset("void");
});

describe("useThemePreset", () => {
  it("默认且始终使用 Void 主题", () => {
    const { preset } = useThemePreset();
    expect(preset.value).toBe("void");
    expect(document.documentElement.classList.contains(VOID_CLASS)).toBe(true);
  });

  it("旧预设值会迁移为 Void，并清除已删除主题 class", () => {
    document.documentElement.classList.add("theme-liquid-glass", "theme-endfield");
    const { preset, setPreset } = useThemePreset();
    setPreset("liquid-glass");

    expect(preset.value).toBe("void");
    expect(localStorage.getItem(THEME_PRESET_KEY)).toBe("void");
    expect(document.documentElement.classList.contains(VOID_CLASS)).toBe(true);
    expect(document.documentElement.classList.contains("theme-liquid-glass")).toBe(false);
    expect(document.documentElement.classList.contains("theme-endfield")).toBe(false);
  });

  it.each(["rice", "liquid-glass", "endfield", "whatever"])(
    "getInitialThemePreset 忽略旧值 %s",
    (saved) => {
      localStorage.setItem(THEME_PRESET_KEY, saved);
      expect(getInitialThemePreset()).toBe("void");
    },
  );

  it("applyThemePreset 只保留 Void class", () => {
    document.documentElement.classList.add("theme-liquid-glass", "theme-endfield");
    applyThemePreset("endfield");
    expect(document.documentElement.classList.contains(VOID_CLASS)).toBe(true);
    expect(document.documentElement.classList.contains("theme-liquid-glass")).toBe(false);
    expect(document.documentElement.classList.contains("theme-endfield")).toBe(false);
  });
});