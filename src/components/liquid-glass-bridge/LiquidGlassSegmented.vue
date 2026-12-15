<script setup lang="ts">
import type { ComponentType } from "react";
import { applyReactInVue } from "veaury";
import "@/lib/veaury";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import { isTestRuntime } from "@/lib/runtime";

defineProps<{
  modelValue: string;
  options: { value: string; label: string }[];
  label: string;
}>();

const emit = defineEmits<{ "update:modelValue": [value: string] }>();

const ReactGlassTabs = applyReactInVue(
  GlassTabs as unknown as ComponentType<Record<string, unknown>>,
);
</script>

<template>
  <div class="void-segmented">
    <div v-if="isTestRuntime" role="tablist" :aria-label="label" class="flex">
      <button
        v-for="option in options"
        :key="option.value"
        type="button"
        role="tab"
        :aria-selected="modelValue === option.value"
        class="void-segmented__item"
        @click="emit('update:modelValue', option.value)"
      >
        {{ option.label }}
      </button>
    </div>

    <ReactGlassTabs
      v-else
      :options="options"
      :value="modelValue"
      :aria-label="label"
      size="md"
      v-bind="{ className: 'w-auto' }"
      @value-change="emit('update:modelValue', $event)"
    />
  </div>
</template>

<style scoped>
.void-segmented {
  display: inline-flex;
}

.void-segmented :deep([data-slot="segmented-control"]) {
  gap: 0;
  width: auto;
  border: 1px solid var(--border);
  border-radius: 0;
  background: var(--card);
  padding: 2px;
}

.void-segmented :deep([data-slot="segmented-control"] canvas) {
  display: none;
}

.void-segmented :deep([data-slot="segmented-control-item"]),
.void-segmented__item {
  min-width: 4rem;
  height: 2rem;
  border-radius: 0;
  padding: 0 0.85rem;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.void-segmented :deep([data-slot="segmented-control-item"][data-checked]),
.void-segmented__item[aria-selected="true"] {
  background: var(--primary);
  color: var(--primary-foreground);
}

.void-segmented :deep([data-glass-highlight]) {
  display: none;
}

.void-segmented__item {
  transition:
    background-color 150ms ease,
    color 150ms ease;
}
</style>