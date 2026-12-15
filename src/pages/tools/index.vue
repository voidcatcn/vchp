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

    <!-- 工具模块甲板：首组双行，其后按密度错落排列 -->
    <div class="tool-deck">
      <VoidPanel
        v-for="(group, index) in toolGroups"
        :key="group.to"
        tone="violet"
        interactive
        :padded="false"
        :class="[
          index === 0
            ? 'sm:col-span-2 lg:col-span-7 lg:row-span-2'
            : index < 3
              ? 'lg:col-span-5'
              : 'lg:col-span-4',
        ]"
      >
        <RouterLink
          :to="group.to"
          class="tool-group-card group"
          :class="index === 0 ? 'tool-group-card--feature' : ''"
          :aria-labelledby="`tool-group-${index}-title`"
          :aria-describedby="`tool-group-${index}-desc`"
        >
          <span
            v-if="index === 0"
            class="tool-group-card__ghost"
            aria-hidden="true"
          >
            <component :is="group.icon" class="size-full" />
          </span>
          <div class="flex items-center justify-between">
            <span class="tool-group-card__icon">
              <component
                :is="group.icon"
                :class="index === 0 ? 'size-7' : 'size-5'"
              />
            </span>
            <ArrowRight
              class="size-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--brand-cat)]"
            />
          </div>
          <ul v-if="index === 0" class="tool-group-card__items">
            <li v-for="tool in group.items" :key="tool.to">
              <component :is="tool.icon" class="size-3.5 shrink-0" />
              {{ tool.label }}
            </li>
          </ul>
          <div class="flex flex-col gap-1">
            <span
              :id="`tool-group-${index}-title`"
              class="font-semibold tracking-tight"
              :class="index === 0 ? 'text-2xl' : 'text-base'"
            >
              {{ group.label }}
            </span>
            <span
              :id="`tool-group-${index}-desc`"
              class="leading-6 text-muted-foreground"
              :class="index === 0 ? 'max-w-md text-sm' : 'text-sm'"
            >
              {{ group.description }}
            </span>
          </div>
        </RouterLink>
      </VoidPanel>
    </div>
  </VoidPageShell>
</template>

<style scoped>
.tool-deck {
  display: grid;
  grid-auto-rows: minmax(11rem, auto);
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 0.8rem;
}

.tool-group-card {
  position: relative;
  display: flex;
  min-height: 11rem;
  height: 100%;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.2rem;
  padding: 1.15rem;
}

.tool-group-card--feature {
  min-height: 22.8rem;
  overflow: hidden;
  padding: 1.4rem;
}

.tool-group-card__items {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem 1rem;
  color: var(--muted-foreground);
  font-size: 0.78rem;
  font-weight: 600;
}

.tool-group-card__items li {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.tool-group-card__items svg {
  color: var(--brand-blue);
}

.tool-group-card__ghost {
  position: absolute;
  top: 50%;
  right: 1.5rem;
  width: 10rem;
  height: 10rem;
  color: var(--brand-blue);
  opacity: 0.075;
  pointer-events: none;
  transform: translateY(-50%) rotate(-8deg);
}

.tool-group-card__icon {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border: 1px solid color-mix(in srgb, var(--brand-blue) 34%, var(--border));
  background: color-mix(in srgb, var(--brand-blue) 7%, transparent);
  color: var(--brand-blue);
}

.tool-group-card--feature .tool-group-card__icon {
  width: 4rem;
  height: 4rem;
  border-color: color-mix(in srgb, var(--primary) 42%, var(--border));
  background: color-mix(in srgb, var(--primary) 7%, transparent);
  color: var(--primary);
}

@media (max-width: 1023px) {
  .tool-deck {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .tool-deck {
    grid-auto-rows: auto;
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
