<script setup lang="ts">
import { RouterLink } from "vue-router";
import { ArrowRight } from "@lucide/vue";
import { toolGroups } from "@/lib/tools";
import { useSeo } from "@/composables/useSeo";
import CardSpotlight from "@/components/inspira/CardSpotlight.vue";

useSeo({
  title: "工具",
  description:
    "浏览器本地运行的工具集：加密、转换、网络、开发、加速与趣味小工具，按需连接自托管服务。",
  path: "/tools",
});
</script>

<template>
  <main class="mt-6 flex w-full flex-col items-center gap-6">
    <div class="flex flex-col items-center gap-2 text-center">
      <h1
        class="text-[clamp(2.6rem,6vw,4.8rem)] font-semibold leading-none tracking-[-0.06em]"
      >
        工具
      </h1>
      <p class="text-muted-foreground">
        工具优先在浏览器本地运行，需要联网的服务会明确标注喵～
      </p>
    </div>

    <!-- 工具分组卡片：加密 / 转换 / 网络 / 开发 / 其他 / 加速六个「文件夹」 -->
    <div class="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
      <CardSpotlight
        v-for="group in toolGroups"
        :key="group.to"
        :gradient-color="'#9b7bf7'"
        :gradient-opacity="0.18"
      >
        <RouterLink :to="group.to" class="group flex h-full flex-col gap-3 p-5">
          <div class="flex items-center justify-between">
            <component :is="group.icon" class="size-5 text-[var(--brand-violet)]" />
            <ArrowRight
              class="size-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--brand-cat)]"
            />
          </div>
          <div class="flex flex-col gap-1">
            <span class="text-base font-semibold tracking-tight">{{ group.label }}</span>
            <span class="text-sm leading-snug text-muted-foreground">
              {{ group.description }}
            </span>
          </div>
        </RouterLink>
      </CardSpotlight>
    </div>
  </main>
</template>
