<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { Wrench } from "@lucide/vue";
import { toolGroups } from "@/lib/tools";
import VoidPageShell from "@/components/void/VoidPageShell.vue";
import VoidPageHeader from "@/components/void/VoidPageHeader.vue";
import VoidPanel from "@/components/void/VoidPanel.vue";

/**
 * 工具详情页统一骨架：页面标题 + 描述 + 返回 + 侧边工具导航 + 内容层。
 * 所有工具页共用，避免重复页面壳。
 */
const props = withDefaults(
  defineProps<{
    title: string;
    description?: string;
    /** 返回目标（同时用于定位所属工具分组） */
    backTo?: string;
    backLabel?: string;
    /** 宽模式：在线 IDE 等需要更大编辑区域的页面 */
    wide?: boolean;
  }>(),
  {
    backTo: "/tools",
    backLabel: "返回全部工具",
    wide: false,
  },
);

/** 当前工具所属分组；分组页之外默认无侧栏 */
const group = computed(() => toolGroups.find((g) => g.to === props.backTo));
const route = useRoute();
const mobileNav = ref<HTMLElement | null>(null);

/** 移动端横向工具条较窄时，把当前工具滚到可见区域中央。 */
function revealActiveMobileTool() {
  const nav = mobileNav.value;
  const active = nav?.querySelector<HTMLElement>(
    ".tool-mobile-nav__item.router-link-active",
  );
  if (!nav || !active) return;

  const navRect = nav.getBoundingClientRect();
  const activeRect = active.getBoundingClientRect();
  if (activeRect.left >= navRect.left && activeRect.right <= navRect.right) return;

  const activeCenter =
    activeRect.left - navRect.left + nav.scrollLeft + activeRect.width / 2;
  nav.scrollLeft = Math.max(0, activeCenter - nav.clientWidth / 2);
}

onMounted(() => {
  void nextTick(revealActiveMobileTool);
});

watch(
  () => route.fullPath,
  () => {
    void nextTick(revealActiveMobileTool);
  },
);
</script>

<template>
  <VoidPageShell :width="props.wide ? 'wide' : 'default'">
    <div class="tool-page-layout">
      <!-- 桌面端：当前分组的全部工具 -->
      <aside v-if="group" class="tool-sidebar hidden lg:block">
        <VoidPanel tone="violet" :padded="false" class="tool-nav-panel">
          <nav aria-label="当前分组工具" class="tool-nav">
            <RouterLink :to="group.to" class="tool-nav__group">
              <component :is="group.icon" class="size-4 shrink-0" />
              {{ group.label }}工具
            </RouterLink>
            <div class="tool-nav__divider" />
            <RouterLink
              v-for="tool in group.items"
              :key="tool.to"
              :to="tool.to"
              class="tool-nav__item"
            >
              <component :is="tool.icon" class="size-4 shrink-0" />
              {{ tool.label }}
            </RouterLink>
          </nav>
        </VoidPanel>
      </aside>

      <div class="tool-main">
        <VoidPageHeader
          :title="props.title"
          :description="props.description"
          :back-to="props.backTo"
          :back-label="props.backLabel"
          :icon="group?.icon ?? Wrench"
        />

        <!-- 移动端：横向工具切换 -->
        <nav
          v-if="group"
          ref="mobileNav"
          class="tool-mobile-nav flex w-full gap-1.5 overflow-x-auto pb-1 lg:hidden"
          aria-label="当前分组工具"
        >
          <RouterLink
            v-for="tool in group.items"
            :key="tool.to"
            :to="tool.to"
            class="tool-mobile-nav__item"
          >
            <component :is="tool.icon" class="size-3.5 shrink-0" />
            {{ tool.label }}
          </RouterLink>
        </nav>

        <div class="tool-slot">
          <slot />
        </div>
      </div>
    </div>
  </VoidPageShell>
</template>

<style scoped>
.tool-page-layout {
  display: grid;
  grid-template-columns: 12.5rem minmax(0, 1fr);
  gap: clamp(1.75rem, 4vw, 3rem);
  align-items: start;
}

.tool-sidebar {
  position: sticky;
  top: 2rem;
  min-width: 0;
}

.tool-nav-panel {
  overflow: hidden;
}

.tool-nav {
  display: flex;
  flex-direction: column;
  padding: 0;
}

.tool-nav__group,
.tool-nav__item {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  border-bottom: 1px solid color-mix(in srgb, var(--border) 68%, transparent);
  padding: 0.7rem 0.8rem;
  color: var(--muted-foreground);
  font-size: 0.8rem;
  font-weight: 600;
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.tool-nav__group {
  color: var(--foreground);
}

.tool-nav__group:hover,
.tool-nav__item:hover,
.tool-nav__group.router-link-active,
.tool-nav__item.router-link-active {
  background: var(--muted);
  color: var(--primary);
}

.tool-nav__divider {
  display: none;
}

.tool-main {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1.6rem;
}

.tool-slot {
  display: flex;
  width: 100%;
  justify-content: center;
}

.tool-mobile-nav__item {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 0.35rem;
  border: 1px solid var(--border);
  border-radius: 0;
  background: var(--card);
  padding: 0.45rem 0.7rem;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 600;
}

.tool-mobile-nav__item.router-link-active {
  border-color: color-mix(in srgb, var(--brand-cat) 40%, var(--border));
  background: var(--muted);
  color: var(--primary);
}

/* 工具页内部通用面板：方角、细线、无光晕。 */
.tool-slot :deep(.rounded-2xl),
.tool-slot :deep(.rounded-xl) {
  border-radius: 0;
}

.tool-slot :deep(.rounded-2xl.border.border-border.bg-card) {
  border-radius: 0;
  border-color: var(--border);
  background: var(--card);
  box-shadow: none;
}

.tool-slot :deep(.rounded-2xl.border.border-border.bg-card:hover) {
  border-color: var(--primary);
}

/* 默认按钮在移除旧主题后应恢复主操作语义，覆盖页面里遗留的 bg-card 覆写。 */
.tool-slot :deep([data-slot="button"][data-variant="default"][class~="bg-card"]) {
  border-color: var(--primary);
  background: var(--primary);
  color: var(--primary-foreground);
}

.tool-slot
  :deep(
    [data-slot="button"][data-variant="default"][class~="bg-card"]:hover:not(:disabled)
  ) {
  border-color: color-mix(in srgb, var(--primary) 86%, var(--foreground));
  background: color-mix(in srgb, var(--primary) 86%, var(--foreground));
}

@media (max-width: 1023px) {
  .tool-page-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
