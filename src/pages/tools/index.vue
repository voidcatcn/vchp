<script setup lang="ts">
import { RouterLink } from "vue-router";
import { ArrowRight, Wrench } from "@lucide/vue";
import { toolGroups } from "@/lib/tools";
import { useSeo } from "@/composables/useSeo";
import VoidPageShell from "@/components/void/VoidPageShell.vue";
import VoidPageHeader from "@/components/void/VoidPageHeader.vue";
import VoidPanel from "@/components/void/VoidPanel.vue";

useSeo({
  title: "工具",
  description:
    "浏览器本地运行的工具集：加密、转换、网络、开发、加速与趣味小工具，按需连接自托管服务。",
  path: "/tools",
});
</script>

<template>
  <VoidPageShell>
    <VoidPageHeader
      title="工具"
      description="工具优先在浏览器本地运行，需要联网的服务会明确标注喵～"
      :icon="Wrench"
    />

    <!-- 工具分组卡片：加密 / 转换 / 网络 / 开发 / 其他 / 加速 -->
    <div class="grid w-full gap-4 sm:grid-cols-2">
      <VoidPanel
        v-for="group in toolGroups"
        :key="group.to"
        tone="violet"
        interactive
        :padded="false"
      >
        <RouterLink :to="group.to" class="tool-group-card group">
          <div class="flex items-center justify-between">
            <span class="tool-group-card__icon">
              <component :is="group.icon" class="size-5" />
            </span>
            <ArrowRight
              class="size-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--brand-cat)]"
            />
          </div>
          <div class="flex flex-col gap-1">
            <span class="text-base font-semibold tracking-tight">{{ group.label }}</span>
            <span class="text-sm leading-6 text-muted-foreground">
              {{ group.description }}
            </span>
          </div>
        </RouterLink>
      </VoidPanel>
    </div>
  </VoidPageShell>
</template>

<style scoped>
.tool-group-card {
  display: flex;
  min-height: 12.5rem;
  height: 100%;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.4rem;
  padding: 1.25rem;
}

.tool-group-card__icon {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border: 1px solid color-mix(in srgb, var(--brand-violet) 30%, var(--border));
  border-radius: 0.85rem;
  background: color-mix(in srgb, var(--brand-violet) 9%, transparent);
  color: var(--brand-violet);
}
</style>
