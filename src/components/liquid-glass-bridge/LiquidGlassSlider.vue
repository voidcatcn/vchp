<script setup lang="ts">
import type { ComponentType } from "react";
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";
import { applyReactInVue } from "veaury";
import "@/lib/veaury";
import GlassRangeSliderHost from "./react/GlassRangeSliderHost";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    modelValue: number;
    min?: number;
    max?: number;
    step?: number;
    disabled?: boolean;
    class?: HTMLAttributes["class"];
  }>(),
  { min: 0, max: 100, step: 1, disabled: false },
);

const emit = defineEmits<{ "update:modelValue": [value: number] }>();

const ReactGlassSlider = applyReactInVue(
  GlassRangeSliderHost as unknown as ComponentType<Record<string, unknown>>,
);

const reactProps = {
  get value() {
    return props.modelValue;
  },
  get min() {
    return props.min;
  },
  get max() {
    return props.max;
  },
  get step() {
    return props.step;
  },
  get disabled() {
    return props.disabled;
  },
  get label() {
    return "";
  },
  get showValue() {
    return false;
  },
  get className() {
    return cn(props.class);
  },
};
</script>

<template>
  <div class="w-full" data-liquid-glass-control>
    <ReactGlassSlider v-bind="reactProps" @change="emit('update:modelValue', $event)" />
  </div>
</template>
