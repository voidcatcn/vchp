<script setup lang="ts">
import type { ComponentType } from "react";
import { computed, useAttrs } from "vue";
import { applyReactInVue } from "veaury";
import "@/lib/veaury";
import GlassButtonHost from "./react/GlassButtonHost";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    material?: "clear" | "tinted";
    size?: "sm" | "md" | "lg" | "xl";
    pull?: boolean;
    glassClass?: string;
  }>(),
  {
    material: "clear",
    size: "md",
    pull: true,
  },
);

const attrs = useAttrs();
const reactProps = computed(() => {
  const rest = { ...attrs };
  delete rest.class;
  delete rest.className;
  return {
    ...rest,
    hostClassName: props.glassClass,
    material: props.material,
    size: props.size,
    pull: props.pull,
  };
});

const ReactGlassButton = applyReactInVue(
  GlassButtonHost as unknown as ComponentType<Record<string, unknown>>,
);
</script>

<template>
  <ReactGlassButton v-bind="reactProps">
    <slot />
  </ReactGlassButton>
</template>
