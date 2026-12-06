<script setup lang="ts">
import type { ComponentType } from "react";
import { computed, useAttrs } from "vue";
import { applyReactInVue } from "veaury";
import "@/lib/veaury";
import GlassSwitchHost from "./react/GlassSwitchHost";

defineOptions({ inheritAttrs: false });

withDefaults(
  defineProps<{
    checked: boolean;
    disabled?: boolean;
    size?: "sm" | "md" | "lg";
    glassClass?: string;
  }>(),
  {
    disabled: false,
    size: "md",
  },
);

const emit = defineEmits<{ "update:checked": [value: boolean] }>();

const attrs = useAttrs();
const reactAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest.class;
  delete rest.className;
  return rest;
});

const ReactGlassSwitch = applyReactInVue(
  GlassSwitchHost as unknown as ComponentType<Record<string, unknown>>,
);
</script>

<template>
  <span class="inline-flex" :class="glassClass">
    <ReactGlassSwitch
      v-bind="reactAttrs"
      :checked="checked"
      :disabled="disabled"
      :size="size"
      label=""
      color="#3291ff"
      @change="emit('update:checked', $event)"
    />
  </span>
</template>
