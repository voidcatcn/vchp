<script setup lang="ts">
import type { PrimitiveProps } from "reka-ui";
import type { HTMLAttributes } from "vue";
import { computed, useAttrs } from "vue";
import type { ButtonVariants } from ".";
import { Primitive } from "reka-ui";
import { cn } from "@/lib/utils";
import { buttonVariants } from ".";
import LiquidGlassButton from "@/components/liquid-glass-bridge/LiquidGlassButton.vue";
import { useThemePreset } from "@/composables/useThemePreset";
import { isTestRuntime } from "@/lib/runtime";

interface Props extends PrimitiveProps {
  variant?: ButtonVariants["variant"];
  size?: ButtonVariants["size"];
  class?: HTMLAttributes["class"];
}

const props = withDefaults(defineProps<Props>(), {
  as: "button",
});

const { preset } = useThemePreset();
const attrs = useAttrs();

const useLiquidGlass = computed(
  () =>
    !isTestRuntime &&
    preset.value === "liquid-glass" &&
    props.as === "button" &&
    !props.asChild &&
    props.variant !== "link" &&
    props.variant !== "ghost",
);

const liquidGlassSize = computed(() => {
  if (props.size === "default" || props.size === "sm") return "sm" as const;
  if (props.size === "lg" || props.size === "icon-lg") return "md" as const;
  return "sm" as const;
});

const liquidGlassClass = computed(() => {
  const variantClass =
    props.variant === "default"
      ? "!border-white/35 !bg-[#0b75d1] !text-white"
      : props.variant === "destructive"
        ? "!border-white/30 !bg-destructive !text-white"
        : props.variant === "secondary"
          ? "!bg-white/50 !text-neutral-900 dark:!bg-white/10 dark:!text-white"
          : "";

  const sizeClass = props.size?.startsWith("icon")
    ? props.size === "icon-xs"
      ? "!h-6 !w-6 !px-0"
      : props.size === "icon-sm"
        ? "!h-7 !w-7 !px-0"
        : props.size === "icon-lg"
          ? "!h-9 !w-9 !px-0"
          : "!h-8 !w-8 !px-0"
    : props.size === "xs"
      ? "!h-6 !px-2 text-xs"
      : "";

  return cn(variantClass, sizeClass);
});

/** 原版 GlassButton 自己绘制宿主表面，移除旧的卡片底色，避免覆盖 WebGL 玻璃。 */
function withoutSolidSurface(className: unknown): string {
  return String(className ?? "")
    .split(/\s+/)
    .filter(
      (token) =>
        !/^(?:(?:dark|hover|focus|active):)*bg-(?:card|background|popover|input)(?:\/.*)?$/.test(
          token,
        ),
    )
    .join(" ");
}

const liquidGlassClassName = computed(() =>
  cn(
    liquidGlassClass.value,
    withoutSolidSurface(attrs.class),
    withoutSolidSurface(props.class),
  ),
);
</script>

<template>
  <LiquidGlassButton
    v-if="useLiquidGlass"
    v-bind="$attrs"
    :glass-class="liquidGlassClassName"
    :material="
      props.variant === 'default' || props.variant === 'destructive' ? 'tinted' : 'clear'
    "
    :size="liquidGlassSize"
  >
    <slot />
  </LiquidGlassButton>

  <Primitive
    v-else
    data-slot="button"
    :data-variant="variant ?? 'default'"
    :data-size="size ?? 'default'"
    :as="as"
    :as-child="asChild"
    :class="cn(buttonVariants({ variant, size }), props.class)"
  >
    <slot />
  </Primitive>
</template>
