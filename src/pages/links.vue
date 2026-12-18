<script setup lang="ts">
import type { Component } from "vue";
import { h, ref } from "vue";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Link2, Plus, ExternalLink, ArrowRight } from "@lucide/vue";
import { getAllLinks } from "@/lib/links";
import { siteConfig } from "virtual:site-config";
import { useSeo } from "@/composables/useSeo";
import VoidPageShell from "@/components/void/VoidPageShell.vue";
import VoidPageHeader from "@/components/void/VoidPageHeader.vue";
import VoidPanel from "@/components/void/VoidPanel.vue";
import ShimmerButton from "@/components/inspira/ShimmerButton.vue";

useSeo({
  title: "友链",
  description: `${siteConfig.name} 的友链墙。想交换友链？fork 仓库修改 TOML 并提交 PR 即可。`,
  path: "/links",
});

// 本项目 GitHub 仓库地址（与 about.vue 保持一致）
const REPO_URL = siteConfig.repoUrl;
// 友链数据文件路径：贡献者修改的就是这个文件
const LINKS_TOML = "config/links.toml";

// lucide 已移除品牌图标，GitHub 用内联 SVG 保留品牌识别度（与 contact.vue 一致）
const GithubIcon: Component = {
  name: "GithubIcon",
  render() {
    return h(
      "svg",
      {
        viewBox: "0 0 24 24",
        fill: "currentColor",
        class: "size-5",
        "aria-hidden": "true",
      },
      [
        h("path", {
          d: "M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.73 1.27 3.4.97.11-.76.41-1.27.74-1.56-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.41-5.25 5.69.42.36.79 1.07.79 2.16 0 1.56-.01 2.82-.01 3.2 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z",
        }),
      ],
    );
  },
};

// 友链列表（已按优先级 + 首字母排序）
const links = getAllLinks();

// 封面加载失败的 URL 集合：加载失败后回退为占位图标，避免破图
const failedCovers = ref(new Set<string>());

function onCoverError(url: string) {
  failedCovers.value = new Set(failedCovers.value).add(url);
}

// 添加友链说明弹窗开关
const addDialogOpen = ref(false);

// 添加步骤：fork → 改 TOML → 提 PR → 等审核
const addSteps = [
  { title: "Fork 仓库", desc: "点击右上角 Fork，把仓库复制到你的账号下" },
  { title: "修改 TOML", desc: `编辑 ${LINKS_TOML}，在 [[links]] 列表末尾追加你的站点` },
  { title: "提交 PR", desc: "创建 Pull Request，标题以 [友链] 开头即可触发自动检测" },
  { title: "等待审核", desc: "链接检测通过后，站长会人工审核并合并" },
] as const;
</script>

<template>
  <VoidPageShell>
    <VoidPageHeader
      title="友链"
      description="认识的、喜欢的、值得推荐的站点都在这喵～"
      :icon="Link2"
    >
      <template #actions>
        <ShimmerButton
          class="!text-[var(--primary-foreground)]"
          border-radius="1rem"
          background="var(--primary)"
          shimmer-color="rgba(255,255,255,.72)"
          @click="addDialogOpen = true"
        >
          <span class="inline-flex items-center gap-2">
            <Plus class="size-4" />
            添加友链
          </span>
        </ShimmerButton>
      </template>
    </VoidPageHeader>

    <!-- 友链卡片列表：按优先级排序，同优先级按名称字母排序 -->
    <div
      v-if="links.length"
      class="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <VoidPanel
        v-for="link in links"
        :key="link.url"
        tone="violet"
        interactive
        :padded="false"
      >
        <a
          :href="link.url"
          target="_blank"
          rel="noopener noreferrer"
          class="friend-card group"
        >
          <div class="friend-card__cover">
            <img
              v-if="link.cover && !failedCovers.has(link.cover)"
              :src="link.cover"
              :alt="`${link.name} 封面`"
              class="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
              @error="onCoverError(link.cover)"
            />
            <Link2 v-else class="size-5" />
          </div>
          <div class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span
              class="truncate font-semibold transition-colors group-hover:text-[var(--brand-cat)]"
            >
              {{ link.name }}
            </span>
            <span class="truncate text-xs text-muted-foreground">{{ link.url }}</span>
          </div>
          <ExternalLink class="size-4 shrink-0 text-muted-foreground/60" />
        </a>
      </VoidPanel>
    </div>

    <VoidPanel v-else tone="neutral" class="py-10 text-center">
      <p class="text-muted-foreground">还没有友链，快来抢占位置喵～</p>
    </VoidPanel>

    <!-- 添加友链操作说明弹窗 -->
    <Dialog v-model:open="addDialogOpen">
      <DialogContent>
        <div class="flex flex-col gap-1.5 text-center">
          <DialogTitle>添加友链</DialogTitle>
          <DialogDescription>
            通过 GitHub Pull Request 提交你的站点，审核通过后就会出现在这里喵～
          </DialogDescription>
        </div>

        <ol class="flex flex-col gap-3">
          <li
            v-for="(step, index) in addSteps"
            :key="step.title"
            class="flex items-start gap-3"
          >
            <span
              class="flex size-6 shrink-0 items-center justify-center rounded-none border border-[color-mix(in_srgb,var(--brand-cat)_32%,var(--border))] bg-[color-mix(in_srgb,var(--brand-cat)_10%,transparent)] text-xs font-semibold text-[var(--brand-cat)]"
            >
              {{ index + 1 }}
            </span>
            <div class="flex flex-col gap-0.5">
              <span class="text-sm font-medium">{{ step.title }}</span>
              <span class="text-xs text-muted-foreground">{{ step.desc }}</span>
            </div>
          </li>
        </ol>

        <div class="flex flex-col gap-2">
          <Button
            as="a"
            :href="`${REPO_URL}/edit/main/${LINKS_TOML}`"
            target="_blank"
            rel="noopener noreferrer"
            class="w-full"
          >
            <GithubIcon />
            直接编辑 links.toml
          </Button>
          <Button
            as="a"
            :href="REPO_URL"
            target="_blank"
            rel="noopener noreferrer"
            variant="outline"
            class="w-full"
          >
            <ArrowRight class="size-4" />
            查看仓库
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  </VoidPageShell>
</template>

<style scoped>
.friend-card {
  display: flex;
  min-height: 5.75rem;
  height: 100%;
  align-items: center;
  gap: 0.8rem;
  padding: 1rem;
}

.friend-card__cover {
  display: grid;
  flex: none;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--brand-violet) 24%, var(--border));
  border-radius: 0;
  background: color-mix(in srgb, var(--brand-violet) 9%, transparent);
  color: var(--brand-violet);
}
</style>
