<script setup lang="ts">
import type { ComponentType } from "react";
import { applyReactInVue } from "veaury";
import "@/lib/veaury";
import GlassCheckboxHost from "./react/GlassCheckboxHost";

defineOptions({ inheritAttrs: false });

withDefaults(
  defineProps<{
    checked: boolean;
    disabled?: boolean;
    size?: "sm" | "md" | "lg";
    label?: string;
  }>(),
  { disabled: false, size: "md" },
);

const emit = defineEmits<{ "update:checked": [value: boolean] }>();

const ReactGlassCheckbox = applyReactInVue(
  GlassCheckboxHost as unknown as ComponentType<Record<string, unknown>>,
);
</script>

<template>
  <span class="inline-flex [&_label]:sr-only" data-liquid-glass-control>
    <ReactGlassCheckbox
      :checked="checked"
      :disabled="disabled"
      :size="size"
      :label="label ?? ''"
      color="#3291ff"
      @change="emit('update:checked', $event)"
    />
  </span>
</template>
