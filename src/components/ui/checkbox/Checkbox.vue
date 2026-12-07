<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { computed } from "vue";
import { cn } from "@/lib/utils";
import { CheckboxRoot, CheckboxIndicator } from "reka-ui";
import { Check } from "@lucide/vue";
import LiquidGlassCheckbox from "@/components/liquid-glass-bridge/LiquidGlassCheckbox.vue";
import { useThemePreset } from "@/composables/useThemePreset";
import { isTestRuntime } from "@/lib/runtime";

const props = defineProps<{
  class?: HTMLAttributes["class"];
  disabled?: boolean;
  label?: string;
}>();
const { preset } = useThemePreset();
const useLiquidGlass = computed(() => !isTestRuntime && preset.value === "liquid-glass");
// reka-ui 半选状态用 modelValue === "indeterminate" 表示（而非 indeterminate prop）
const model = defineModel<boolean | "indeterminate">();
</script>

<template>
  <LiquidGlassCheckbox
    v-if="useLiquidGlass && model !== 'indeterminate'"
    :checked="model === true"
    :disabled="props.disabled"
    :label="props.label ?? String($attrs['aria-label'] ?? '')"
    size="sm"
    @update:checked="model = $event"
  />

  <CheckboxRoot
    v-else
    v-model="model"
    :disabled="props.disabled"
    data-slot="checkbox"
    :class="
      cn(
        'peer size-4 shrink-0 rounded-[4px] border border-input shadow-xs transition-shadow outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground',
        props.class,
      )
    "
  >
    <CheckboxIndicator
      class="flex items-center justify-center text-current transition-none"
    >
      <Check class="size-3.5" />
    </CheckboxIndicator>
  </CheckboxRoot>
</template>
