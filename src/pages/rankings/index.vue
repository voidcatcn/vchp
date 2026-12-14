<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { ArrowRight, Crown, Trophy } from "@lucide/vue";
import {
  getAllRankings,
  sortRankingItems,
  tierOf,
  type RankingCategory,
} from "@/lib/rankings";
import { useSeo } from "@/composables/useSeo";
import VoidPageShell from "@/components/void/VoidPageShell.vue";
import VoidPageHeader from "@/components/void/VoidPageHeader.vue";
import VoidPanel from "@/components/void/VoidPanel.vue";

useSeo({
  title: "排名",
  description:
    "各种东西的排名榜：美食、动漫、游戏、软件……按分数排列，可切换分数与等级展示喵～",
  path: "/rankings",
});

/** 分类卡片汇总：条目数 / 平均分 / 最高等级 */
function summarize(category: RankingCategory) {
  const items = category.items;
  const count = items.length;
  if (count === 0) {
    return { count: 0, avg: null, topTier: null };
  }
  const avg = Math.round(items.reduce((sum, item) => sum + item.score, 0) / count);
  const topScore = Math.max(...items.map((item) => item.score));
  return { count, avg, topTier: tierOf(topScore) };
}

const rankings = getAllRankings();
const cards = computed(() =>
  rankings.map((category) => {
    const sorted = sortRankingItems(category.items);
    return { category, ...summarize(category), top: sorted[0] ?? null };
  }),
);
</script>

<template>
  <VoidPageShell>
    <VoidPageHeader
      title="排名"
      description="各种东西的排名榜，点进去看详细排行喵～（数据在 config/rankings.toml）"
      :icon="Trophy"
    />

    <!-- 分类卡片：美食 / 动漫 / 游戏 / 软件…… -->
    <div v-if="cards.length" class="grid w-full gap-4 sm:grid-cols-2">
      <VoidPanel
        v-for="card in cards"
        :key="card.category.id"
        tone="violet"
        interactive
        :padded="false"
      >
        <RouterLink
          :to="`/rankings/${card.category.id}`"
          class="ranking-card group"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <span class="ranking-card__icon">
                <Trophy class="size-5" />
              </span>
              <span class="text-base font-semibold tracking-tight">
                {{ card.category.name }}
              </span>
            </div>
            <ArrowRight
              class="size-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--brand-cat)]"
            />
          </div>

          <p
            v-if="card.category.description"
            class="text-sm leading-6 text-muted-foreground"
          >
            {{ card.category.description }}
          </p>

          <!-- 榜首预览 -->
          <div
            v-if="card.top"
            class="ranking-card__top"
          >
            <Crown class="size-3.5 shrink-0 text-[var(--brand-cat)]" />
            <span class="truncate">TOP1 · {{ card.top.name }}</span>
            <span class="ml-auto shrink-0 font-semibold tabular-nums text-foreground">
              {{ card.top.score }}
            </span>
          </div>

          <div
            class="mt-auto flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
          >
            <span>{{ card.count }} 项</span>
            <template v-if="card.avg !== null">
              <span class="text-muted-foreground/60">·</span>
              <span>平均 {{ card.avg }} 分</span>
              <span v-if="card.topTier" class="text-muted-foreground/60">·</span>
              <span
                v-if="card.topTier"
                class="rounded-full border px-2 py-0.5 font-medium"
                :class="card.topTier.badgeClass"
              >
                {{ card.topTier.label }}
              </span>
            </template>
          </div>
        </RouterLink>
      </VoidPanel>
    </div>

    <VoidPanel v-else tone="neutral" class="py-10 text-center">
      <p class="text-muted-foreground">
        还没有任何排名，去「其他工具 → 排名生成」创建一个吧喵～
      </p>
    </VoidPanel>
  </VoidPageShell>
</template>

<style scoped>
.ranking-card {
  display: flex;
  min-height: 13.5rem;
  height: 100%;
  flex-direction: column;
  gap: 0.85rem;
  padding: 1.25rem;
}

.ranking-card__icon {
  display: grid;
  place-items: center;
  width: 2.35rem;
  height: 2.35rem;
  border: 1px solid color-mix(in srgb, var(--brand-violet) 28%, var(--border));
  border-radius: 0.8rem;
  background: color-mix(in srgb, var(--brand-violet) 9%, transparent);
  color: var(--brand-violet);
}

.ranking-card__top {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  border-top: 1px solid color-mix(in srgb, var(--border) 70%, transparent);
  padding-top: 0.8rem;
  color: var(--muted-foreground);
  font-size: 0.75rem;
}
</style>
