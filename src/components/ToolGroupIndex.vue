<script setup lang="ts">
import { RouterLink } from "vue-router";
import { ArrowLeft, ArrowRight } from "@lucide/vue";
import type { ToolGroup } from "@/lib/tools";
import { useSeo } from "@/composables/useSeo";
import CardSpotlight from "@/components/inspira/CardSpotlight.vue";

/** 工具分组首页：返回全部工具 + 分组标题 + 组内工具卡片 */
const props = defineProps<{ group: ToolGroup }>();

useSeo({
  title: `${props.group.label}工具`,
  description: props.group.description,
  path: props.group.to,
});
</script>

<template>
  <main class="mt-6 flex w-full flex-col items-center gap-6">
    <div class="flex w-full max-w-2xl flex-col items-center gap-2 text-center">
      <RouterLink
        to="/tools"
        class="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background/45 px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:border-[var(--brand-cat)]/40 hover:text-[var(--brand-cat)]"
      >
        <ArrowLeft class="size-4" />
        返回全部工具
      </RouterLink>
      <h1
        class="text-[clamp(2.4rem,5vw,4rem)] font-semibold leading-none tracking-[-0.055em]"
      >
        {{ group.label }}工具
      </h1>
      <p class="text-muted-foreground">{{ group.description }}</p>
    </div>

    <!-- 分组内工具卡片 -->
    <div
      class="grid w-full gap-3"
      :class="
        group.items.length === 1 ? 'max-w-md sm:grid-cols-1' : 'max-w-2xl sm:grid-cols-3'
      "
    >
      <CardSpotlight
        v-for="tool in group.items"
        :key="tool.to"
        :gradient-color="'#f2a35b'"
        :gradient-opacity="0.16"
      >
        <RouterLink :to="tool.to" class="group flex h-full flex-col gap-3 p-5">
          <div class="flex items-center justify-between">
            <component :is="tool.icon" class="size-5 text-[var(--brand-cat)]" />
            <ArrowRight
              class="size-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--brand-cat)]"
            />
          </div>
          <div class="flex flex-col gap-1">
            <span class="text-base font-semibold tracking-tight">{{ tool.label }}</span>
            <span class="text-sm leading-snug text-muted-foreground">
              {{ tool.description }}
            </span>
          </div>
        </RouterLink>
      </CardSpotlight>
    </div>
  </main>
</template>
