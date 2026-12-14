<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import {
  ArrowUpRight,
  Boxes,
  CircleAlert,
  Clock3,
  ExternalLink,
  Gamepad2,
  Gift,
  History,
  LoaderCircle,
  RefreshCw,
  Sparkles,
} from "@lucide/vue";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import SteamGameCard from "@/components/games/SteamGameCard.vue";
import { useSeo } from "@/composables/useSeo";
import VoidPageShell from "@/components/void/VoidPageShell.vue";
import VoidPageHeader from "@/components/void/VoidPageHeader.vue";
import VoidSectionHeader from "@/components/void/VoidSectionHeader.vue";
import BorderBeam from "@/components/inspira/BorderBeam.vue";
import {
  createEmptyGamesData,
  fetchEpicFreeGames,
  fetchMinecraftVersions,
  fetchSteamDashboard,
  formatPrice,
  isGamesCacheStale,
  loadGamesCache,
  saveGamesCache,
  type EpicFreeGame,
  type GamesDashboardData,
} from "@/lib/games";

useSeo({
  title: "游戏",
  description:
    "Steam 新品与特惠、Epic 免费游戏、Minecraft 最新版本，一页汇总公开商店资讯。",
  path: "/games",
});

type SourceId = "steam" | "epic" | "minecraft";
type SourceStatus = "idle" | "loading" | "success" | "error";

const sourceLabels: Record<SourceId, string> = {
  steam: "Steam",
  epic: "Epic",
  minecraft: "Minecraft",
};

const data = ref<GamesDashboardData>(createEmptyGamesData());
const status = reactive<Record<SourceId, SourceStatus>>({
  steam: "idle",
  epic: "idle",
  minecraft: "idle",
});
const errors = reactive<Record<SourceId, string>>({
  steam: "",
  epic: "",
  minecraft: "",
});
const loading = ref(false);
const updatedAt = ref<number | null>(null);
let activeController: AbortController | null = null;
let disposed = false;

const visibleSteamNew = computed(() => data.value.steamNew.slice(0, 6));
const visibleSteamSpecials = computed(() => data.value.steamSpecials.slice(0, 6));
const visibleEpicGames = computed(() => data.value.epicFree.slice(0, 3));
const hasLoadError = computed(() => Object.values(errors).some(Boolean));
const loadErrorText = computed(() =>
  (Object.entries(errors) as Array<[SourceId, string]>)
    .filter(([, message]) => message)
    .map(([source, message]) => `${sourceLabels[source]}：${message}`)
    .join("；"),
);
const updatedLabel = computed(() => {
  if (!updatedAt.value) return "尚未同步";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(updatedAt.value));
});

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "时间待定" : dateFormatter.format(date);
}

function promoLabel(game: EpicFreeGame): string {
  return game.status === "active"
    ? `领取截止 ${formatDate(game.endDate)}`
    : `${formatDate(game.startDate)} 开始`;
}

function epicLink(game: EpicFreeGame): string {
  return game.url || "https://store.epicgames.com/zh-CN/free-games";
}

function errorMessage(reason: unknown): string {
  if (reason instanceof DOMException && reason.name === "AbortError") {
    return "请求超时";
  }
  return reason instanceof Error && reason.message ? reason.message : "请求失败";
}

async function refresh(): Promise<void> {
  if (loading.value) return;

  loading.value = true;
  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  const timeout = window.setTimeout(() => controller.abort(), 25_000);

  for (const source of Object.keys(status) as SourceId[]) {
    status[source] = "loading";
    errors[source] = "";
  }

  const [steamResult, epicResult, minecraftResult] = await Promise.allSettled([
    fetchSteamDashboard(fetch, controller.signal),
    fetchEpicFreeGames(fetch, controller.signal),
    fetchMinecraftVersions(fetch, controller.signal),
  ]);
  window.clearTimeout(timeout);

  if (disposed) return;

  let successCount = 0;
  const next: GamesDashboardData = {
    ...data.value,
    steamNew: [...data.value.steamNew],
    steamSpecials: [...data.value.steamSpecials],
    epicFree: [...data.value.epicFree],
  };

  if (steamResult.status === "fulfilled") {
    next.steamNew = steamResult.value.steamNew;
    next.steamSpecials = steamResult.value.steamSpecials;
    status.steam = "success";
    successCount += 1;
  } else {
    status.steam = "error";
    errors.steam = errorMessage(steamResult.reason);
  }

  if (epicResult.status === "fulfilled") {
    next.epicFree = epicResult.value;
    status.epic = "success";
    successCount += 1;
  } else {
    status.epic = "error";
    errors.epic = errorMessage(epicResult.reason);
  }

  if (minecraftResult.status === "fulfilled") {
    next.minecraft = minecraftResult.value;
    status.minecraft = "success";
    successCount += 1;
  } else {
    status.minecraft = "error";
    errors.minecraft = errorMessage(minecraftResult.reason);
  }

  if (successCount > 0) {
    updatedAt.value = Date.now();
    data.value = next;
    saveGamesCache(next, updatedAt.value);
  }

  loading.value = false;
  activeController = null;
}

onMounted(() => {
  const cache = loadGamesCache();
  if (cache) {
    data.value = cache.data;
    updatedAt.value = cache.updatedAt;
    for (const source of Object.keys(status) as SourceId[]) status[source] = "success";
  }

  if (!cache || isGamesCacheStale(cache)) void refresh();
});

onBeforeUnmount(() => {
  disposed = true;
  activeController?.abort();
});
</script>

<template>
  <VoidPageShell width="wide">
    <VoidPageHeader
      title="游戏"
      description="Steam 新品与折扣、Epic 免费领取、Minecraft 最新版本，一页看完今天值得关注的内容喵～"
      :icon="Gamepad2"
    >
      <template #actions>
        <div class="flex flex-wrap items-center gap-3">
          <div class="text-xs text-muted-foreground">更新于 {{ updatedLabel }}</div>
          <Button
            variant="outline"
            size="lg"
            :disabled="loading"
            aria-label="刷新游戏资讯"
            @click="refresh"
          >
            <LoaderCircle v-if="loading" class="size-4 animate-spin" />
            <RefreshCw v-else class="size-4" />
            刷新
          </Button>
        </div>
      </template>
    </VoidPageHeader>

    <Alert v-if="hasLoadError" variant="destructive">
      <CircleAlert class="size-4" />
      <AlertTitle>部分数据暂时没有更新</AlertTitle>
      <AlertDescription>
        {{ loadErrorText }}。页面会保留上一次成功获取的数据，稍后可以再刷新试试。
      </AlertDescription>
    </Alert>

    <div class="grid w-full gap-4 lg:grid-cols-[1.35fr_0.9fr]">
      <section
        class="relative overflow-hidden rounded-3xl border border-[color-mix(in_srgb,var(--brand-violet)_32%,transparent)] bg-[#0d0715] p-5 text-white shadow-2xl"
      >
        <BorderBeam
          :size="260"
          :duration="10000"
          :border-width="1.25"
          color-from="var(--brand-cat)"
          color-to="var(--brand-violet)"
        />
      >
        <div
          class="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-[color-mix(in_srgb,var(--brand-violet)_20%,transparent)] blur-3xl"
        />
        <div class="relative flex flex-col gap-4">
          <div class="flex items-start justify-between gap-4">
            <div>
              <div
                class="mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-[var(--brand-cat-soft)] uppercase"
              >
                <Gift class="size-4" aria-hidden="true" />
                Epic Games · Free Now
              </div>
              <h2 class="text-2xl font-semibold">本周免费游戏</h2>
              <p class="mt-1 text-sm text-white/55">领取后永久入库，别错过限时窗口。</p>
            </div>
            <a
              href="https://store.epicgames.com/zh-CN/free-games"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              免费游戏页
              <ArrowUpRight class="size-3.5" aria-hidden="true" />
            </a>
          </div>

          <div
            v-if="visibleEpicGames.length"
            class="grid gap-3"
            :class="
              visibleEpicGames.length > 1
                ? 'sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2'
                : ''
            "
          >
            <a
              v-for="game in visibleEpicGames"
              :key="game.id"
              :href="epicLink(game)"
              target="_blank"
              rel="noopener noreferrer"
              class="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--brand-cat)_45%,transparent)] hover:bg-white/[0.09]"
              :class="
                visibleEpicGames.length === 1 ? 'sm:grid sm:grid-cols-[1.15fr_1fr]' : ''
              "
            >
              <div
                class="relative aspect-video overflow-hidden bg-white/5"
                :class="
                  visibleEpicGames.length === 1
                    ? 'sm:aspect-auto sm:h-full sm:min-h-52'
                    : ''
                "
              >
                <img
                  v-if="game.image"
                  :src="game.image"
                  :alt="`${game.title} 封面`"
                  class="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  loading="lazy"
                  decoding="async"
                />
                <div
                  v-else
                  class="flex size-full items-center justify-center text-white/35"
                >
                  <Gift class="size-8" aria-hidden="true" />
                </div>
                <span
                  class="absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
                  :class="
                    game.status === 'active'
                      ? 'bg-[var(--brand-cat)] text-[#1c0f06]'
                      : 'bg-white/15 text-white/80 backdrop-blur'
                  "
                >
                  {{ game.status === "active" ? "免费领取中" : "即将免费" }}
                </span>
              </div>
              <div
                class="flex flex-col gap-2 p-3.5"
                :class="visibleEpicGames.length === 1 ? 'sm:justify-center sm:p-5' : ''"
              >
                <h3 class="line-clamp-1 text-sm font-semibold">{{ game.title }}</h3>
                <div class="flex items-center gap-2 text-xs text-white/50">
                  <Clock3 class="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{{ promoLabel(game) }}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs text-white/45">
                    原价
                    <span class="line-through">
                      {{ formatPrice(game.originalPrice, game.currency) }}
                    </span>
                  </span>
                  <span
                    class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-cat-soft)]"
                  >
                    {{ game.status === "active" ? "去领取" : "查看详情" }}
                    <ExternalLink class="size-3" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </a>
          </div>

          <div
            v-else-if="status.epic === 'loading'"
            class="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"
          >
            <div
              v-for="index in 2"
              :key="index"
              class="h-56 animate-pulse rounded-2xl border border-white/10 bg-white/[0.05]"
            />
          </div>

          <div
            v-else
            class="flex min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] text-center"
          >
            <Gift class="size-6 text-white/30" aria-hidden="true" />
            <p class="text-sm text-white/60">当前暂无 Epic 免费游戏</p>
            <a
              href="https://store.epicgames.com/zh-CN/free-games"
              target="_blank"
              rel="noopener noreferrer"
              class="text-xs text-[var(--brand-cat-soft)] underline-offset-4 hover:underline"
            >
              打开 Epic 免费游戏页
            </a>
          </div>
        </div>
      </section>

      <section
        class="relative overflow-hidden rounded-3xl border border-[color-mix(in_srgb,var(--brand-cat)_28%,transparent)] bg-[#120c08] p-5 text-white shadow-2xl"
      >
        <div
          class="pointer-events-none absolute -right-16 -bottom-20 size-64 rounded-full bg-[color-mix(in_srgb,var(--brand-cat)_17%,transparent)] blur-3xl"
        />
        <div class="relative flex h-full flex-col gap-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div
                class="mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-[var(--brand-cat)] uppercase"
              >
                <Boxes class="size-4" aria-hidden="true" />
                Minecraft · Java Edition
              </div>
              <h2 class="text-2xl font-semibold">最新版本</h2>
            </div>
            <Sparkles class="size-5 text-[var(--brand-cat)]/70" aria-hidden="true" />
          </div>

          <template v-if="data.minecraft">
            <div class="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
              <div class="flex items-end justify-between gap-3">
                <div>
                  <span class="text-xs text-white/45">正式版</span>
                  <div
                    class="mt-1 text-4xl font-semibold tracking-tight text-[var(--brand-cat-soft)]"
                  >
                    {{ data.minecraft.release.id }}
                  </div>
                </div>
                <span class="mb-1 inline-flex items-center gap-1 text-xs text-white/45">
                  <Clock3 class="size-3.5" aria-hidden="true" />
                  {{ formatDate(data.minecraft.release.releaseTime) }}
                </span>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div class="rounded-xl border border-white/10 bg-black/10 p-3">
                <span class="text-[11px] text-white/40">开发版</span>
                <p class="mt-1 truncate text-sm font-semibold text-white/85">
                  {{ data.minecraft.snapshot.id }}
                </p>
              </div>
              <div class="rounded-xl border border-white/10 bg-black/10 p-3">
                <span class="text-[11px] text-white/40">版本类型</span>
                <p class="mt-1 text-sm font-semibold text-white/85">Java Edition</p>
              </div>
            </div>

            <div v-if="data.minecraft.recentReleases.length" class="flex flex-col gap-2">
              <span class="flex items-center gap-1.5 text-[11px] text-white/40">
                <History class="size-3.5" aria-hidden="true" />
                最近正式版
              </span>
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="version in data.minecraft.recentReleases"
                  :key="version.id"
                  class="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs text-white/60"
                >
                  {{ version.id }}
                </span>
              </div>
            </div>

            <a
              href="https://www.minecraft.net/zh-hans/download"
              target="_blank"
              rel="noopener noreferrer"
              class="mt-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-[color-mix(in_srgb,var(--brand-cat)_30%,transparent)] bg-[color-mix(in_srgb,var(--brand-cat)_10%,transparent)] px-3 py-2.5 text-sm font-medium text-[var(--brand-cat-soft)] transition-colors hover:bg-[color-mix(in_srgb,var(--brand-cat)_16%,transparent)]"
            >
              前往 Minecraft 下载页
              <ArrowUpRight class="size-4" aria-hidden="true" />
            </a>
          </template>

          <div
            v-else-if="status.minecraft === 'loading'"
            class="flex flex-1 animate-pulse flex-col gap-3"
          >
            <div class="h-28 rounded-2xl bg-white/[0.06]" />
            <div class="grid grid-cols-2 gap-2.5">
              <div class="h-16 rounded-xl bg-white/[0.05]" />
              <div class="h-16 rounded-xl bg-white/[0.05]" />
            </div>
            <div class="mt-auto h-10 rounded-xl bg-white/[0.05]" />
          </div>

          <div
            v-else
            class="flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-5 text-center"
          >
            <Boxes class="size-6 text-white/30" aria-hidden="true" />
            <p class="text-sm text-white/60">版本信息暂时不可用</p>
            <Button
              type="button"
              class="text-xs text-[var(--brand-cat)] underline-offset-4 hover:underline"
              @click="refresh"
            >
              重新获取
            </Button>
          </div>
        </div>
      </section>
    </div>

    <section class="flex w-full flex-col gap-3">
      <div class="flex items-end justify-between gap-4">
        <VoidSectionHeader title="新品上架" :icon="Sparkles" />
        <a
          href="https://store.steampowered.com/explore/new/"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          探索更多
          <ArrowUpRight class="size-3.5" aria-hidden="true" />
        </a>
      </div>

      <div v-if="visibleSteamNew.length" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <SteamGameCard v-for="game in visibleSteamNew" :key="game.id" :game="game" />
      </div>
      <div
        v-else-if="status.steam === 'loading'"
        class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div
          v-for="index in 6"
          :key="index"
          class="h-64 animate-pulse rounded-2xl border border-border bg-card"
        />
      </div>
      <div
        v-else
        class="flex min-h-36 items-center justify-center rounded-2xl border border-dashed border-border bg-card/40 text-sm text-muted-foreground"
      >
        暂无 Steam 新品数据
      </div>
    </section>

    <section class="flex w-full flex-col gap-3">
      <div class="flex items-end justify-between gap-4">
        <VoidSectionHeader title="限时特惠" :icon="Clock3" />
        <a
          href="https://store.steampowered.com/specials/"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          全部特惠
          <ArrowUpRight class="size-3.5" aria-hidden="true" />
        </a>
      </div>

      <div
        v-if="visibleSteamSpecials.length"
        class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        <SteamGameCard v-for="game in visibleSteamSpecials" :key="game.id" :game="game" />
      </div>
      <div
        v-else-if="status.steam === 'loading'"
        class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div
          v-for="index in 6"
          :key="index"
          class="h-64 animate-pulse rounded-2xl border border-border bg-card"
        />
      </div>
      <div
        v-else
        class="flex min-h-36 items-center justify-center rounded-2xl border border-dashed border-border bg-card/40 text-sm text-muted-foreground"
      >
        暂无 Steam 特惠数据
      </div>
    </section>

    <footer
      class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground/60"
    >
      <span>Steam Store</span>
      <span aria-hidden="true">·</span>
      <span>Epic Games Store</span>
      <span aria-hidden="true">·</span>
      <span>Mojang Version Manifest</span>
    </footer>
  </VoidPageShell>
</template>
