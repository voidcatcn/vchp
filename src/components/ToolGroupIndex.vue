<script setup lang="ts">
import { RouterLink } from "vue-router";
import { ArrowRight } from "@lucide/vue";
import type { ToolGroup } from "@/lib/tools";
import { useSeo } from "@/composables/useSeo";
import VoidPageShell from "@/components/void/VoidPageShell.vue";
import VoidPageHeader from "@/components/void/VoidPageHeader.vue";
import VoidPanel from "@/components/void/VoidPanel.vue";

/** 工具分组首页：返回全部工具 + 分组标题 + 组内工具卡片 */
const props = defineProps<{ group: ToolGroup }>();

useSeo({
  title: `${props.group.label}工具`,
  description: props.group.description,
  path: props.group.to,
});
</script>

<template>
  <VoidPageShell>
    <VoidPageHeader
      :title="`${group.label}工具`"
      :description="group.description"
      back-to="/tools"
      back-label="返回全部工具"
      :icon="group.icon"
    />

    <!-- 分组内工具卡片 -->
    <div
      class="grid w-full gap-4"
      :class="
        group.items.length === 1
          ? 'max-w-xl sm:grid-cols-1'
          : group.items.length === 4
            ? 'sm:grid-cols-2 xl:grid-cols-4'
            : 'sm:grid-cols-3'
      "
    >
      <VoidPanel
        v-for="tool in group.items"
        :key="tool.to"
        tone="cat"
        interactive
        :padded="false"
      >
        <RouterLink :to="tool.to" class="group-tool-card group">
          <div class="flex items-center justify-between">
            <span class="group-tool-card__icon">
              <component :is="tool.icon" class="size-5" />
            </span>
            <ArrowRight
              class="size-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--brand-cat)]"
            />
          </div>
          <div class="flex flex-col gap-1">
            <span class="text-base font-semibold tracking-tight">{{ tool.label }}</span>
            <span class="text-sm leading-6 text-muted-foreground">
              {{ tool.description }}
            </span>
          </div>
        </RouterLink>
      </VoidPanel>
    </div>
  </VoidPageShell>
</template>

<style scoped>
.group-tool-card {
  display: flex;
  min-height: 11.5rem;
  height: 100%;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.25rem;
  padding: 1.25rem;
}

.group-tool-card__icon {
  display: grid;
  place-items: center;
  width: 2.4rem;
  height: 2.4rem;
  border: 1px solid color-mix(in srgb, var(--brand-cat) 30%, var(--border));
  border-radius: 0;
  background: color-mix(in srgb, var(--brand-cat) 9%, transparent);
  color: var(--brand-cat);
}
</style>
