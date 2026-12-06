<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { computed } from "vue";
import { X } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import LiquidGlassSurface from "@/components/liquid-glass-bridge/LiquidGlassSurface.vue";
import { useThemePreset } from "@/composables/useThemePreset";
import { isTestRuntime } from "@/lib/runtime";
import { useHintSettings } from "@/composables/useHintSettings";
import { cn } from "@/lib/utils";
import type { AlertVariants } from ".";
import { alertVariants } from ".";

const props = defineProps<{
  class?: HTMLAttributes["class"];
  variant?: AlertVariants["variant"];
  /**
   * 说明提示标识（issue #253）：传入后该 Alert 成为可关闭的说明提示——
   * 右上角出现关闭按钮，关闭后永久记忆；设置页「工具说明提示」
   * 开关可一键隐藏全部提示。不带 hint-id 的 Alert 行为不变。
   */
  hintId?: string;
}>();

const { isHintVisible, dismissHint } = useHintSettings();
const { preset } = useThemePreset();
const useLiquidGlass = computed(() => !isTestRuntime && preset.value === "liquid-glass");
</script>

<!--
  模板根节点：无 hintId 时始终渲染（普通 Alert）；
  带 hintId 时受提示设置控制（开关 / 关闭记忆）。
-->
<template>
  <div
    v-if="!hintId || isHintVisible(hintId)"
    data-slot="alert"
    :class="
      cn(
        alertVariants({ variant }),
        hintId && '[&_[data-slot=alert-description]]:pr-6',
        props.class,
      )
    "
    role="alert"
  >
    <LiquidGlassSurface
      v-if="useLiquidGlass"
      glass-class="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
    />
    <slot />
    <Button
      v-if="hintId"
      type="button"
      variant="outline"
      size="icon-xs"
      class="absolute top-1.5 right-1.5 p-0.5"
      :aria-label="'关闭提示'"
      @click="dismissHint(hintId)"
    >
      <X class="size-3.5" aria-hidden="true" />
    </Button>
  </div>
</template>
