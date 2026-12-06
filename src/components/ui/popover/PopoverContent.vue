<script setup lang="ts">
import { computed, type HTMLAttributes } from "vue";
import {
  PopoverContent,
  type PopoverContentEmits,
  type PopoverContentProps,
  PopoverPortal,
  useForwardPropsEmits,
} from "reka-ui";
import { cn } from "@/lib/utils";
import LiquidGlassSurface from "@/components/liquid-glass-bridge/LiquidGlassSurface.vue";
import { useThemePreset } from "@/composables/useThemePreset";
import { isTestRuntime } from "@/lib/runtime";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<PopoverContentProps & { class?: HTMLAttributes["class"] }>(),
  {
    align: "center",
    sideOffset: 4,
  },
);

const emits = defineEmits<PopoverContentEmits>();

const delegatedProps = computed(() => {
  const { class: _, ...delegated } = props;
  return delegated;
});

const forwarded = useForwardPropsEmits(delegatedProps, emits);
const { preset } = useThemePreset();
const useLiquidGlass = computed(() => !isTestRuntime && preset.value === "liquid-glass");
</script>

<template>
  <PopoverPortal>
    <PopoverContent
      v-bind="forwarded"
      :class="
        cn(
          'z-50 w-72 origin-[var(--reka-popover-content-transform-origin)] rounded-md border border-border bg-popover p-4 text-popover-foreground shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
          props.class,
          useLiquidGlass &&
            'isolate rounded-[26px] !border-transparent !bg-transparent !shadow-none',
        )
      "
    >
      <LiquidGlassSurface
        v-if="useLiquidGlass"
        glass-class="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
        :blur="10.25"
        :tint="0.6"
      />
      <slot />
    </PopoverContent>
  </PopoverPortal>
</template>
