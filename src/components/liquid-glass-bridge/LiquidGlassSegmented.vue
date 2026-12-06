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
  <div v-if="isTestRuntime" role="tablist" :aria-label="label" class="flex gap-1">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="tab"
      :aria-selected="modelValue === option.value"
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
    v-bind="{ className: 'w-full' }"
    @value-change="emit('update:modelValue', $event)"
  />
</template>
