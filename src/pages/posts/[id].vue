<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, defineAsyncComponent } from "vue";
import { useRoute, RouterLink } from "vue-router";
import { FileText } from "@lucide/vue";
import { getPost, type Post } from "@/lib/posts";
import { integrations } from "virtual:integrations";
import { siteConfig } from "virtual:site-config";
import { useSeo } from "@/composables/useSeo";
import TableOfContentsList from "@/components/TableOfContentsList.vue";
import MobileTocButton from "@/components/MobileTocButton.vue";
import CommentDrawer from "@/components/CommentDrawer.vue";
import CommentButton from "@/components/CommentButton.vue";
import VoidPageShell from "@/components/void/VoidPageShell.vue";
import VoidPageHeader from "@/components/void/VoidPageHeader.vue";
import VoidPanel from "@/components/void/VoidPanel.vue";

// 异步加载评论区：@giscus/vue 独立成 chunk，由 onMounted 中预拉 import 触发
const Giscus = defineAsyncComponent(() => import("@giscus/vue"));

const route = useRoute<"/posts/[id]">();
// 数据来自构建期预渲染（posts-data.ts），同步即可拿到，无需 loading/error 状态
const post = ref<Post | null>(getPost(route.params.id as string));

// 评论区抽屉开关：独立浮动按钮（CommentButton）点击后切换
const commentOpen = ref(false);

// 动态 SEO 元数据：post 在 setup 阶段即就绪，title/meta/JSON-LD 同步注入
const seoTitle = computed(() => post.value?.name ?? "博客文章");
const seoDescription = computed(
  () => post.value?.desc ?? `阅读 ${siteConfig.name} 的博客文章`,
);
const seoImage = computed(() => post.value?.cover ?? undefined);
const seoPath = computed(() => `/posts/${route.params.id}`);
const seoPublishedTime = computed(() => post.value?.createTime ?? undefined);
const seoTags = computed(() => post.value?.tag ?? []);
const seoWordCount = computed(() => post.value?.wordCount ?? undefined);

useSeo({
  title: seoTitle,
  description: seoDescription,
  image: seoImage,
  path: seoPath,
  type: "article",
  publishedTime: seoPublishedTime,
  tags: seoTags,
  wordCount: seoWordCount,
});

// 监听 <html> 的 dark class 变化，同步 Giscus 主题
const isDark = ref(document.documentElement.classList.contains("dark"));
let observer: MutationObserver | null = null;

onMounted(() => {
  // 预拉 Giscus chunk：进入博客详情页就开始后台下载评论组件 chunk，
  // 用户点评论按钮时 chunk 已就绪，只需等待 Giscus iframe 内部加载。
  void import("@giscus/vue");
  observer = new MutationObserver(() => {
    isDark.value = document.documentElement.classList.contains("dark");
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
});

onUnmounted(() => {
  observer?.disconnect();
});

// 同组件不同 id 时同步刷新（预渲染数据本地读取，无网络/异步开销）
watch(
  () => route.params.id,
  (id) => {
    post.value = getPost(id as string);
  },
);
</script>

<template>
  <!--
    单根组件：包一个根 div 让 App.vue 的 <Transition> 能正常动画。
    App.vue 用 <RouterView><Transition> 包装，要求每个路由组件有单一根元素。
  -->
  <div>
    <VoidPageShell width="wide">
      <div v-if="post" class="article-layout">
        <article class="article-main">
          <VoidPageHeader
            :title="post.name"
            :description="post.desc"
            back-to="/posts"
            back-label="返回列表"
            :icon="FileText"
          >
            <template #meta>
              <div class="article-meta">
                <time :datetime="post.createTime">{{ post.createTime }}</time>
                <span aria-hidden="true">·</span>
                <span>{{ post.wordCount }} 字</span>
                <span v-for="t in post.tag" :key="t" class="article-tag">
                  {{ t }}
                </span>
              </div>
            </template>
          </VoidPageHeader>

          <VoidPanel
            v-if="post.cover"
            tone="cat"
            beam
            :padded="false"
            class="article-cover-panel"
          >
            <img
              :src="post.cover"
              :alt="post.name"
              class="article-cover"
              loading="eager"
              decoding="async"
            />
          </VoidPanel>

          <!-- 正文：prose 排版 + shiki 高亮（HTML 已在构建期渲染好） -->
          <VoidPanel tone="neutral" :padded="false" class="article-content-panel">
            <div class="prose dark:prose-invert max-w-none" v-html="post.content" />
          </VoidPanel>

          <!-- 文章底部 Giscus 评论区（保留供直接访问/无 JS 用户） -->
          <div class="comments-frame">
            <Giscus
              :repo="integrations.giscus.repo"
              :repo-id="integrations.giscus.repoId"
              :category="integrations.giscus.category"
              :category-id="integrations.giscus.categoryId"
              :mapping="integrations.giscus.mapping"
              strict="0"
              reactions-enabled="1"
              emit-metadata="0"
              input-position="top"
              :theme="isDark ? 'dark' : 'light'"
              :lang="integrations.giscus.lang"
              loading="lazy"
            />
          </div>
        </article>

        <!-- 右列：桌面端 CommentButton + TOC 卡片 -->
        <aside
          v-if="post.headings.length > 0"
          class="article-aside hidden self-stretch lg:block"
        >
          <div class="article-aside__inner">
            <CommentButton v-model:open="commentOpen" />
            <VoidPanel tone="violet" :padded="false" class="toc-panel">
              <TableOfContentsList :headings="post.headings" />
            </VoidPanel>
          </div>
        </aside>
      </div>

      <template v-else>
        <VoidPageHeader
          title="找不到这篇文章"
          back-to="/posts"
          back-label="返回博客列表"
          :icon="FileText"
        />
        <VoidPanel tone="neutral" class="py-10 text-center">
          <RouterLink to="/posts" class="text-[var(--brand-cat)] hover:underline">
            返回博客列表
          </RouterLink>
        </VoidPanel>
      </template>
    </VoidPageShell>

    <!-- 移动端浮动按钮 + 抽屉：lg 以下显示。 -->
    <MobileTocButton v-if="post" :headings="post.headings" />

    <!-- 评论区 Dialog：中央悬浮，shadcn Dialog z-50 自动高于 TOC。 -->
    <CommentDrawer v-model:open="commentOpen" :is-dark="isDark" />
  </div>
</template>

<style scoped>
.article-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 14rem;
  gap: clamp(2rem, 4vw, 3.5rem);
  align-items: start;
}

.article-main {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1.4rem;
}

.article-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
  margin-top: 1rem;
  color: var(--muted-foreground);
  font-size: 0.82rem;
}

.article-tag {
  border: 1px solid color-mix(in srgb, var(--brand-violet) 28%, var(--border));
  border-radius: 0;
  background: color-mix(in srgb, var(--brand-violet) 9%, transparent);
  padding: 0.18rem 0.55rem;
  color: color-mix(in srgb, var(--brand-violet) 62%, var(--foreground));
}

.article-cover-panel {
  overflow: hidden;
}

.article-cover {
  width: 100%;
  max-height: 34rem;
  aspect-ratio: 16 / 8;
  object-fit: cover;
}

.article-content-panel {
  padding: clamp(1.25rem, 4vw, 3rem);
}

.article-content-panel :deep(.prose) {
  max-width: 72ch;
  margin-inline: auto;
}

.article-content-panel :deep(.table-scroll) {
  max-width: 100%;
  margin-block: 1.25rem;
  overflow-x: auto;
  overscroll-behavior-inline: contain;
  scrollbar-width: thin;
}

.article-content-panel :deep(.table-scroll table) {
  width: max-content;
  min-width: 100%;
  margin-block: 0;
  font-variant-numeric: tabular-nums;
}

.comments-frame {
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--brand-violet) 18%, var(--border));
  border-radius: 0;
  background: color-mix(in srgb, var(--card) 58%, transparent);
  padding: 0.8rem;
}

.article-aside {
  min-width: 0;
}

.article-aside__inner {
  position: sticky;
  top: 2rem;
  display: flex;
  max-height: calc(100dvh - 4rem);
  flex-direction: column;
  gap: 0.75rem;
  overflow-y: auto;
}

.toc-panel {
  overflow: hidden;
}

@media (max-width: 1023px) {
  .article-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .article-cover {
    aspect-ratio: 4 / 3;
  }

  .article-content-panel {
    padding: 1.25rem;
  }
}
</style>
