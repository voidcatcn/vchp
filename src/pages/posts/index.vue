<script setup lang="ts">
import { ref, computed } from "vue";
import { getAllPosts, getPost, type Post, type PostMeta } from "@/lib/posts";
import { RouterLink } from "vue-router";
import { FileText, Search } from "@lucide/vue";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { siteConfig } from "virtual:site-config";
import { useSeo } from "@/composables/useSeo";
import VoidPageShell from "@/components/void/VoidPageShell.vue";
import VoidPageHeader from "@/components/void/VoidPageHeader.vue";
import VoidPanel from "@/components/void/VoidPanel.vue";

useSeo({
  title: "博客",
  description: `${siteConfig.name} 的博客文章列表。记录技术、工具与思考。`,
  path: "/posts",
});

const allPosts = getAllPosts();
const searchQuery = ref("");
const deepSearch = ref(false);
// 详细搜索所需正文：getPost 现为构建期预渲染数据的同步读取，可立即全量加载
const deepPosts: Post[] = allPosts
  .map((p) => getPost(p.id))
  .filter((p): p is Post => p !== null);

// 去 HTML 标签，转小写，用于正文搜索
function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").toLowerCase();
}

const filteredPosts = computed<PostMeta[]>(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return allPosts;
  // 详细搜索：标题 + 简介 + 正文
  if (deepSearch.value) {
    return deepPosts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.desc.toLowerCase().includes(q) ||
        stripHtml(p.content).includes(q),
    );
  }
  // 默认搜索：标题 + 简介
  return allPosts.filter(
    (p) => p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q),
  );
});
</script>

<template>
  <VoidPageShell>
    <VoidPageHeader :title="`${siteConfig.name}的博客`" :icon="FileText" />

    <!-- 搜索区 -->
    <VoidPanel tone="violet" :padded="false">
      <div class="flex flex-col gap-3 p-4 sm:p-5">
        <div class="relative" role="search" aria-label="搜索博客">
          <Search
            class="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--brand-cat)]"
          />
          <Input
            v-model="searchQuery"
            aria-label="搜索博客标题或简介"
            placeholder="搜索博客标题或简介..."
            class="h-11 rounded-xl border-[color-mix(in_srgb,var(--brand-violet)_24%,var(--border))] bg-background/35 pl-10"
          />
        </div>
        <label
          class="flex min-h-7 w-fit cursor-pointer items-center gap-2 text-sm text-muted-foreground"
        >
          <Checkbox v-model="deepSearch" />
          详细搜索（含正文）
        </label>
      </div>
    </VoidPanel>

    <!-- 列表 -->
    <TransitionGroup
      v-if="filteredPosts.length"
      name="card"
      tag="div"
      class="grid w-full grid-cols-1 gap-4 lg:grid-cols-2"
    >
      <VoidPanel
        v-for="(post, index) in filteredPosts"
        :key="post.id"
        tone="cat"
        interactive
        :padded="false"
        :class="index === 0 ? 'lg:col-span-2' : ''"
      >
        <RouterLink
          :to="`/posts/${post.id}`"
          class="post-card group"
          :class="index === 0 ? 'post-card--featured' : ''"
        >
          <!-- 封面缩略图：固定尺寸，不随卡片宽度变高 -->
          <div
            class="post-card__cover"
            :class="index === 0 ? 'post-card__cover--featured' : ''"
          >
            <img
              v-if="post.cover"
              :src="post.cover"
              :alt="post.name"
              class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
              loading="lazy"
            />
            <div
              v-else
              class="flex h-full w-full items-center justify-center text-muted-foreground"
            >
              <FileText class="size-8" />
            </div>
          </div>

          <!-- 内容区 -->
          <div class="flex min-w-0 flex-1 flex-col gap-2 p-4 sm:p-5">
            <h2
              class="font-semibold leading-tight tracking-[-0.02em] transition-colors group-hover:text-[var(--brand-cat)]"
              :class="index === 0 ? 'text-2xl sm:text-3xl' : 'text-lg'"
            >
              {{ post.name }}
            </h2>
            <p
              v-if="post.desc"
              class="line-clamp-2 text-sm leading-6 text-muted-foreground"
            >
              {{ post.desc }}
            </p>
            <div class="flex flex-wrap items-center gap-1.5">
              <span
                v-for="t in post.tag"
                :key="t"
                class="rounded-none border border-[color-mix(in_srgb,var(--brand-violet)_24%,var(--border))] bg-[color-mix(in_srgb,var(--brand-violet)_8%,transparent)] px-2 py-0.5 text-[11px] text-muted-foreground"
              >
                {{ t }}
              </span>
            </div>
            <div
              class="mt-auto flex items-center gap-1.5 pt-2 text-xs text-muted-foreground"
            >
              <time :datetime="post.createTime">{{ post.createTime }}</time>
              <span aria-hidden="true">·</span>
              <span>{{ post.wordCount }} 字</span>
            </div>
          </div>
        </RouterLink>
      </VoidPanel>
    </TransitionGroup>

    <VoidPanel v-else tone="neutral" class="py-12 text-center">
      <p class="text-muted-foreground">没有匹配的博客</p>
    </VoidPanel>
  </VoidPageShell>
</template>

<style scoped>
.post-card {
  display: flex;
  height: 100%;
  flex-direction: column;
  overflow: hidden;
}

.post-card__cover {
  width: 100%;
  aspect-ratio: 16 / 10;
  flex: none;
  overflow: hidden;
  background: color-mix(in srgb, var(--brand-void) 16%, var(--muted));
}

@media (min-width: 768px) {
  .post-card--featured {
    min-height: 17rem;
    flex-direction: row;
  }

  .post-card__cover--featured {
    width: 42%;
    aspect-ratio: auto;
  }
}
</style>
