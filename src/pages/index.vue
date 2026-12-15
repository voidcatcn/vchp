<script setup lang="ts">
import { RouterLink } from "vue-router";
import { ArrowUpRight } from "@lucide/vue";
import BorderBeam from "@/components/inspira/BorderBeam.vue";
import CardSpotlight from "@/components/inspira/CardSpotlight.vue";
import { siteConfig } from "virtual:site-config";
import { useSeo } from "@/composables/useSeo";
import { pickTopRecommendedTools } from "@/lib/tool-recommendation";

const recommendedTools = pickTopRecommendedTools();

const avatarSrc =
  "https://weavatar.com/avatar/e1cad362d957b3e7a66c699453f58d6c82ab49a4f286651aed582d45356446c5?s=512";

useSeo({
  title: "个人主页",
  description: "VoidCat 的个人主页",
  path: "/",
});
</script>

<template>
  <main id="main-content" class="home-void home-editorial">
    <section class="home-layout">
      <div class="home-copy">
        <span class="home-rule" aria-hidden="true" />

        <h1
          class="home-title"
          :aria-label="siteConfig.name"
          data-void="Void"
          data-cat="Cat"
        />

        <p class="home-motto">开源即自由，自由即万物</p>

        <CardSpotlight
          class="guess-panel rounded-none border border-border bg-card text-foreground"
          slot-class="h-full w-full"
          :gradient-color="'#ff7a36'"
          :gradient-opacity="0.11"
        >
          <section class="guess-content" aria-labelledby="guess-title">
            <h2 id="guess-title" class="guess-title">猜你想用</h2>
            <ol class="guess-list">
              <li v-for="tool in recommendedTools" :key="tool.to">
                <RouterLink :to="tool.to" class="guess-item">
                  <component :is="tool.icon" class="size-4 shrink-0" />
                  <span>{{ tool.label }}</span>
                  <ArrowUpRight class="guess-item__arrow size-3.5" aria-hidden="true" />
                </RouterLink>
              </li>
            </ol>
          </section>
        </CardSpotlight>
      </div>

      <div class="home-art">
        <div class="portrait-frame">
          <BorderBeam
            :size="240"
            :duration="12000"
            :border-width="1"
            color-from="var(--brand-cat)"
            color-to="var(--brand-violet)"
          />
          <img
            :src="avatarSrc"
            :alt="`${siteConfig.name} 头像`"
            class="home-avatar portrait-image"
            loading="eager"
            decoding="async"
            fetchpriority="high"
            width="512"
            height="512"
          />
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.home-editorial {
  width: 100%;
  overflow-x: clip;
}

.home-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(20rem, 0.72fr);
  align-items: center;
  gap: clamp(3rem, 8vw, 8rem);
  width: min(100%, 1320px);
  min-height: 100dvh;
  margin-inline: auto;
  padding: 7rem clamp(1rem, 4vw, 3rem) 4rem;
  box-sizing: border-box;
}

.home-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
}

.home-rule {
  width: 4.5rem;
  height: 2px;
  margin-bottom: clamp(1.5rem, 3vw, 2.5rem);
  background: var(--primary);
}

.home-title {
  display: flex;
  flex-direction: column;
  color: var(--foreground);
  font-family: var(--font-display);
  font-size: clamp(4.6rem, 9vw, 6rem);
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 0.74;
}

.home-title::before {
  color: var(--foreground);
  content: attr(data-void);
}

.home-title::after {
  color: var(--primary);
  content: attr(data-cat);
  font-style: italic;
}

.home-motto {
  width: min(100%, 34rem);
  margin-top: clamp(2rem, 4vw, 3.2rem);
  border-top: 1px solid var(--border);
  padding-top: 1rem;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: clamp(0.78rem, 1vw, 0.9rem);
  font-weight: 500;
  letter-spacing: 0.06em;
}

.guess-panel {
  width: min(100%, 30rem);
  margin-top: clamp(2.5rem, 5vw, 4.5rem);
  border-radius: 0;
}

.guess-content {
  padding: 1.15rem;
}

.guess-title {
  color: var(--primary);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.guess-list {
  margin-top: 0.75rem;
}

.guess-list li {
  border-top: 1px solid color-mix(in srgb, var(--border) 74%, transparent);
}

.guess-list li:last-child {
  border-bottom: 1px solid color-mix(in srgb, var(--border) 74%, transparent);
}

.guess-item {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.65rem;
  padding: 0.78rem 0.15rem;
  color: var(--muted-foreground);
  font-size: 0.9rem;
  font-weight: 600;
  transition:
    color 160ms ease,
    padding-left 160ms ease,
    background-color 160ms ease;
}

.guess-item__arrow {
  opacity: 0.45;
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.guess-item:hover,
.guess-item:focus-visible {
  padding-left: 0.45rem;
  color: var(--primary);
}

.guess-item:hover .guess-item__arrow,
.guess-item:focus-visible .guess-item__arrow {
  opacity: 1;
  transform: translate(2px, -2px);
}

.home-art {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: center;
}

.portrait-frame {
  position: relative;
  width: min(100%, 28rem);
  aspect-ratio: 4 / 5;
  border: 1px solid var(--border);
  background: var(--card);
  padding: 0.65rem;
}

.portrait-frame::before {
  position: absolute;
  top: 2.5rem;
  bottom: 2.5rem;
  left: -0.85rem;
  width: 2px;
  background: var(--primary);
  content: "";
}

.portrait-frame::after {
  position: absolute;
  top: -0.35rem;
  right: -0.35rem;
  width: 0.7rem;
  height: 0.7rem;
  border: 1px solid var(--primary);
  background: var(--background);
  content: "";
}

.portrait-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.82) contrast(1.04);
}

@media (max-width: 920px) {
  .home-layout {
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: clamp(3rem, 8vw, 5rem);
    padding-top: 6.5rem;
    padding-bottom: 4.5rem;
  }

  .home-title {
    font-size: clamp(4.6rem, 18vw, 6rem);
  }

  .home-art {
    justify-content: flex-start;
    padding-left: 0.85rem;
  }

  .portrait-frame {
    width: min(100%, 24rem);
  }
}

@media (max-width: 520px) {
  .home-title {
    font-size: clamp(4.2rem, 19vw, 6rem);
  }

  .home-motto {
    width: 100%;
  }

  .guess-panel {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .guess-item,
  .guess-item__arrow {
    transition: none;
  }
}
</style>