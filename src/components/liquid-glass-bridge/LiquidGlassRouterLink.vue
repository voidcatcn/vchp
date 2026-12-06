<script setup lang="ts">
import type { ComponentType } from "react";
import { computed, useAttrs, type HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";
import { isTestRuntime } from "@/lib/runtime";
import { RouterLink, useRoute, useRouter, type RouteLocationRaw } from "vue-router";
import { applyReactInVue } from "veaury";
import "@/lib/veaury";
import GlassLinkHost from "./react/GlassLinkHost";

const props = withDefaults(
  defineProps<{
    to: RouteLocationRaw;
    class?: HTMLAttributes["class"];
    activeClass?: string;
  }>(),
  { activeClass: "router-link-active" },
);

const attrs = useAttrs();
const route = useRoute();
const router = useRouter();
const href = computed(() => router.resolve(props.to).href);
const active = computed(() => route.path === router.resolve(props.to).path);
const hostClassName = computed(() =>
  cn(props.class, active.value ? props.activeClass : ""),
);

const ReactGlassLink = applyReactInVue(
  GlassLinkHost as unknown as ComponentType<Record<string, unknown>>,
);

const reactProps = computed(() => {
  const normalized = { ...attrs };
  delete normalized.onPointerenter;
  delete normalized.onPointerleave;
  delete normalized.onFocusin;
  delete normalized.onFocusout;
  return {
    ...normalized,
  href: href.value,
  hostClassName: hostClassName.value,
    ariaCurrent: active.value ? "page" : undefined,
  };
});
</script>

<template>
  <RouterLink v-if="isTestRuntime" :to="to" :class="hostClassName">
    <slot />
  </RouterLink>
  <ReactGlassLink v-else v-bind="reactProps">
    <slot />
  </ReactGlassLink>
</template>
