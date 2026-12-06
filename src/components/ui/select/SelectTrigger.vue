<script setup lang="ts">
import type { SelectTriggerProps } from "reka-ui";
import type { HTMLAttributes } from "vue";
import { computed } from "vue";
import { ChevronDown } from "@lucide/vue";
import { SelectIcon, SelectTrigger, useForwardProps } from "reka-ui";
import { cn } from "@/lib/utils";
import LiquidGlassSurface from "@/components/liquid-glass-bridge/LiquidGlassSurface.vue";
import { useThemePreset } from "@/composables/useThemePreset";
import { isTestRuntime } from "@/lib/runtime";

const props = withDefaults(
  defineProps<
    SelectTriggerProps & {
      class?: HTMLAttributes["class"];
      size?: "sm" | "default";
      /** 无障碍名称（同时便于测试定位） */
      ariaLabel?: string;
    }
  >(),
  { size: "default" },
);

const delegatedProps = computed(() => {
  const { class: _, size: __, ariaLabel: ___, ...delegated } = props;
  return delegated;
});
const forwardedProps = useForwardProps(delegatedProps.value);
const { preset } = useThemePreset();
const useLiquidGlass = computed(() => !isTestRuntime && preset.value === "liquid-glass");
</script>

<template>
  <SelectTrigger
    data-slot="select-trigger"
    :data-size="size"
    :aria-label="ariaLabel"
    v-bind="forwardedProps"
    :class="
      cn(
        `border-input data-[placeholder]:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 flex w-full items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,
        props.class,
        useLiquidGlass &&
          'relative isolate !border-transparent !bg-transparent !shadow-none',
      )
    "
  >
    <LiquidGlassSurface
      v-if="useLiquidGlass"
      glass-class="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
    />
    <slot />
    <SelectIcon as-child>
      <ChevronDown class="size-4 opacity-50" />
    </SelectIcon>
  </SelectTrigger>
</template>
