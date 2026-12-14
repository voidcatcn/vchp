<script setup lang="ts">
import LiquidGlassSegmented from "@/components/liquid-glass-bridge/LiquidGlassSegmented.vue";
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { Award, Crown, Medal, Trophy } from "@lucide/vue";
import { getRankingById, sortRankingItems, tierOf } from "@/lib/rankings";
import { useSeo } from "@/composables/useSeo";
import VoidPageShell from "@/components/void/VoidPageShell.vue";
import VoidPageHeader from "@/components/void/VoidPageHeader.vue";
import VoidPanel from "@/components/void/VoidPanel.vue";

const route = useRoute<"/rankings/[id]">();

/** 当前分类（按 URL id 查找；未命中显示未找到提示） */
const category = computed(() => getRankingById(String(route.params.id ?? "")));

useSeo({
  title: computed(() => (category.value ? `${category.value.name}排名` : "排名不存在")),
  description: computed(
    () => category.value?.description ?? "这个排名分类不存在，可能被删掉了喵～",
  ),
  path: computed(() => `/rankings/${String(route.params.id ?? "")}`),
});

/** 展示模式：分数 / 等级（记忆用户偏好到 localStorage） */
type DisplayMode = "score" | "tier";
const MODE_KEY = "rankings:display-mode";

function initialMode(): DisplayMode {
  try {
    return localStorage.getItem(MODE_KEY) === "tier" ? "tier" : "score";
  } catch {
    return "score";
  }
}

const mode = ref<DisplayMode>(initialMode());
watch(mode, (value) => {
  try {
    localStorage.setItem(MODE_KEY, value);
  } catch {
    // 隐私模式下 localStorage 不可用，静默忽略
  }
});

/** 条目按分数从高到低排列 */
const sortedItems = computed(() =>
  category.value ? sortRankingItems(category.value.items) : [],
);
</script>

<template>
  <VoidPageShell>
    <template v-if="category">
      <VoidPageHeader
        :title="category.name"
        :description="category.description ?? undefined"
        back-to="/rankings"
        back-label="返回全部排名"
        :icon="Trophy"
      />

      <div class="flex w-full justify-start sm:justify-end">
        <LiquidGlassSegmented
          :model-value="mode"
          label="排名展示模式"
          :options="[
            { value: 'score', label: '分数' },
            { value: 'tier', label: '等级' },
          ]"
          @update:model-value="(value) => (mode = value as 'score' | 'tier')"
        />
      </div>

      <!-- 排名列表：名次 / 名称 / 简介 / 评价 / 分数或等级 -->
      <VoidPanel
        v-if="sortedItems.length"
        tone="cat"
        :padded="false"
        class="ranking-list-panel"
      >
        <div class="ranking-list" role="list">
          <div
            v-for="(item, index) in sortedItems"
            :key="item.name"
            role="listitem"
            class="ranking-row"
          >
            <!-- 名次 -->
            <span
              class="ranking-row__rank"
              :class="
                index === 0
                  ? 'ranking-row__rank--first'
                  : index === 1
                    ? 'ranking-row__rank--second'
                    : index === 2
                      ? 'ranking-row__rank--third'
                      : 'ranking-row__rank--default'
              "
            >
              <Crown v-if="index === 0" class="size-3.5" />
              <Medal v-else-if="index === 1" class="size-3.5" />
              <Award v-else-if="index === 2" class="size-3.5" />
              {{ index + 1 }}
            </span>

            <!-- 名称 / 简介 / 评价 -->
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <span class="truncate font-semibold">{{ item.name }}</span>
              <span v-if="item.brief" class="text-sm text-muted-foreground">
                {{ item.brief }}
              </span>
              <span
                v-if="item.comment"
                class="text-xs leading-relaxed text-muted-foreground/80"
              >
                <span class="text-muted-foreground/50">评价：</span>{{ item.comment }}
              </span>
              <div
                class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted/70"
                role="img"
                :aria-label="`分数 ${item.score}，等级 ${tierOf(item.score).label}`"
              >
                <div
                  class="h-full rounded-full transition-colors"
                  :class="tierOf(item.score).barClass"
                  :style="{ width: `${item.score}%` }"
                />
              </div>
            </div>

            <!-- 分数或等级 -->
            <template v-if="mode === 'score'">
              <span class="mt-0.5 shrink-0 text-lg font-semibold tabular-nums">
                {{ item.score }}
              </span>
            </template>
            <template v-else>
              <span
                class="mt-0.5 shrink-0 rounded-full border px-2.5 py-0.5 text-sm font-medium"
                :class="tierOf(item.score).badgeClass"
              >
                {{ tierOf(item.score).label }}
              </span>
            </template>
          </div>
        </div>
      </VoidPanel>

      <VoidPanel v-else tone="neutral" class="py-10 text-center">
        <p class="text-muted-foreground">
          这个分类还没有项目，去「其他工具 → 排名生成」里添加吧喵～
        </p>
      </VoidPanel>
    </template>

    <!-- 分类不存在 -->
    <template v-else>
      <VoidPageHeader
        title="排名不存在"
        description="这个排名分类可能已经被删除，或者链接有误。"
        back-to="/rankings"
        back-label="返回全部排名"
        :icon="Trophy"
      />
      <VoidPanel tone="neutral" class="py-10 text-center">
        <RouterLink
          to="/rankings"
          class="text-sm text-[var(--brand-cat)] underline-offset-4 hover:underline"
        >
          返回全部排名
        </RouterLink>
      </VoidPanel>
    </template>
  </VoidPageShell>
</template>

<style scoped>
.ranking-list-panel {
  overflow: hidden;
}

.ranking-list {
  display: flex;
  flex-direction: column;
}

.ranking-row {
  display: flex;
  align-items: flex-start;
  gap: 0.9rem;
  padding: 1.1rem 1.25rem;
}

.ranking-row + .ranking-row {
  border-top: 1px solid color-mix(in srgb, var(--border) 72%, transparent);
}

.ranking-row:hover {
  background: color-mix(in srgb, var(--brand-cat) 4%, transparent);
}

.ranking-row__rank {
  display: flex;
  min-width: 1.9rem;
  height: 1.9rem;
  align-items: center;
  justify-content: center;
  gap: 0.2rem;
  border-radius: 0.65rem;
  padding-inline: 0.4rem;
  font-size: 0.78rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.ranking-row__rank--first {
  background: color-mix(in srgb, var(--brand-cat) 17%, transparent);
  color: var(--brand-cat);
}

.ranking-row__rank--second {
  background: color-mix(in srgb, var(--brand-violet) 15%, transparent);
  color: color-mix(in srgb, var(--brand-violet) 72%, var(--foreground));
}

.ranking-row__rank--third {
  background: color-mix(in srgb, var(--brand-cat-soft) 15%, transparent);
  color: var(--brand-cat-soft);
}

.ranking-row__rank--default {
  background: color-mix(in srgb, var(--muted) 82%, transparent);
  color: var(--muted-foreground);
}

@media (max-width: 640px) {
  .ranking-row {
    gap: 0.7rem;
    padding: 1rem;
  }
}
</style>
