<script setup lang="ts">
import { ref } from "vue";
import { Button } from "@/components/ui/button";
import { Check, Copy, X } from "@lucide/vue";
import { copyTextToClipboard } from "@/lib/browser";

/**
 * 复制按钮：点击把 text 写入剪贴板，成功后短暂显示「已复制」反馈。
 * 与联系页复制交互保持一致，三个工具页共用。
 */
const props = defineProps<{
  text: string;
  disabled?: boolean;
}>();

const copyState = ref<"idle" | "copied" | "failed">("idle");
let timer: ReturnType<typeof setTimeout> | undefined;

async function handleCopy() {
  if (!props.text) return;
  copyState.value = (await copyTextToClipboard(props.text)) ? "copied" : "failed";
  clearTimeout(timer);
  timer = setTimeout(() => {
    copyState.value = "idle";
  }, 1500);
}
</script>

<template>
  <Button
    type="button"
    variant="outline"
    :disabled="disabled"
    class="border-border bg-card text-card-foreground hover:bg-card/80 dark:bg-card dark:text-card-foreground dark:hover:bg-card/80"
    @click="handleCopy"
  >
    <Check v-if="copyState === 'copied'" class="size-4 text-emerald-500" />
    <X v-else-if="copyState === 'failed'" class="size-4 text-destructive" />
    <Copy v-else class="size-4" />
    {{ copyState === "copied" ? "已复制" : copyState === "failed" ? "复制失败" : "复制" }}
  </Button>
</template>
