<script setup lang="ts">
import type { ComponentType } from "react";
import { applyReactInVue } from "veaury";
import "@/lib/veaury";
import GlassCardHost from "./react/GlassCardHost";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    material?: "clear" | "tinted";
    tint?: number;
    blur?: number;
    live?: boolean;
    glassClass?: string;
  }>(),
  {
    material: "clear",
    blur: 3,
    live: false,
  },
);

const ReactGlassCard = applyReactInVue(
  GlassCardHost as unknown as ComponentType<Record<string, unknown>>,
);

const reactProps = {
  get hostClassName() {
    return props.glassClass;
  },
  get material() {
    return props.material;
  },
  get tint() {
    return props.tint;
  },
  get blur() {
    return props.blur;
  },
  get live() {
    return props.live;
  },
};
</script>

<template>
  <ReactGlassCard v-bind="reactProps">
    <slot />
  </ReactGlassCard>
</template>
