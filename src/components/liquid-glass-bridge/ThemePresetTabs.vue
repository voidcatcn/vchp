<script setup lang="ts">
import type { ComponentType } from "react";
import { applyReactInVue } from "veaury";
import "@/lib/veaury";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import { useThemePreset, type ThemePreset } from "@/composables/useThemePreset";

const { preset, setPreset } = useThemePreset();

const options: { value: ThemePreset; label: string }[] = [
  { value: "liquid-glass", label: "Liquid Glass" },
  { value: "rice", label: "Rice" },
  { value: "void", label: "Void" },
  { value: "endfield", label: "Endfield" },
];

const ReactGlassTabs = applyReactInVue(
  GlassTabs as unknown as ComponentType<Record<string, unknown>>,
);
const reactProps = { className: "max-w-full" };

function handleChange(value: string) {
  setPreset(value as ThemePreset);
}
</script>

<template>
  <div class="flex w-full justify-center">
    <ReactGlassTabs
      aria-label="选择主题"
      :options="options"
      :value="preset"
      size="lg"
      v-bind="reactProps"
      @value-change="handleChange"
    />
  </div>
</template>
