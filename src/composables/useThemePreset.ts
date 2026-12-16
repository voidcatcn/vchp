/**
 * 活动主题只保留 VoidCat。
 *
 * 历史上的 Rice / Liquid Glass / Endfield 预设不再提供入口，旧 localStorage
 * 值会被统一迁移为 Void。类型保留旧值是为了兼容仍读取 preset 的底层 UI 组件，
 * 但运行时 preset 始终为 `void`。
 */
import { ref } from "vue";

export type ThemePreset = "void" | "rice" | "liquid-glass" | "endfield";

export const THEME_PRESET_KEY = "theme-preset";
export const VOID_CLASS = "theme-void";

const RETIRED_THEME_CLASSES = ["theme-liquid-glass", "theme-endfield"] as const;

export function getDefaultThemePreset(): ThemePreset {
  return "void";
}

export function getInitialThemePreset(): ThemePreset {
  return "void";
}

/** 始终清除已删除主题的 class，并确保 VoidCat 主题生效。 */
export function applyThemePreset(_preset: ThemePreset = "void"): void {
  const html = document.documentElement;
  for (const className of RETIRED_THEME_CLASSES) {
    html.classList.remove(className);
  }
  html.classList.add(VOID_CLASS);
}

const preset = ref<ThemePreset>("void");
applyThemePreset(preset.value);

export function useThemePreset() {
  function setPreset(_next: ThemePreset = "void") {
    preset.value = "void";
    applyThemePreset("void");
    try {
      localStorage.setItem(THEME_PRESET_KEY, "void");
    } catch {
      // 隐私模式下仅当前会话生效
    }
  }

  return { preset, setPreset };
}