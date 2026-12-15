<script setup lang="ts">
import { RouterLink } from "vue-router";
import { ArrowUpRight } from "@lucide/vue";
import BorderBeam from "@/components/inspira/BorderBeam.vue";
import VoidPanel from "@/components/void/VoidPanel.vue";
import { siteConfig } from "virtual:site-config";
import { useSeo } from "@/composables/useSeo";
import { pickTopRecommendedTools } from "@/lib/tool-recommendation";

const recommendedTools = pickTopRecommendedTools();
const logoSrc =
  "https://weavatar.com/avatar/e1cad362d957b3e7a66c699453f58d6c82ab49a4f286651aed582d45356446c5?s=512";

useSeo({
  title: "个人主页",
  description: "VoidCat 的个人主页",
  path: "/",
});
</script>

<template>
  <main id="main-content" class="home-void home-os">
    <section class="os-home">
      <div class="os-home__copy">
        <h1 class="home-title">
          <span class="home-title__void">Void</span><span class="home-title__cat">Cat</span>
        </h1>

        <p class="home-motto">开源即自由，自由即万物</p>

        <VoidPanel tone="cat" :padded="false" class="guess-panel">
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
        </VoidPanel>
      </div>

      <div class="os-home__core">
        <div class="logo-core">
          <span class="logo-core__ring logo-core__ring--outer" aria-hidden="true" />
          <span class="logo-core__ring logo-core__ring--inner" aria-hidden="true" />

          <div class="logo-core__frame">
            <BorderBeam
              :size="220"
              :duration="10000"
              :border-width="1"
              color-from="var(--brand-cat)"
              color-to="var(--brand-blue)"
            />
            <img
              :src="logoSrc"
              :alt="`${siteConfig.name} logo`"
              class="home-avatar logo-core__image"
              loading="eager"
              decoding="async"
              fetchpriority="high"
              width="512"
              height="512"
            />
          </div>

          <span class="logo-core__status" aria-hidden="true" />
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.home-os {
  display: flex;
  width: 100%;
  min-height: 100dvh;
  align-items: center;
  padding: 2rem clamp(1rem, 3vw, 2.5rem) 3rem;
  box-sizing: border-box;
}

.os-home {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(19rem, 0.85fr);
  align-items: center;
  gap: clamp(2.5rem, 7vw, 7rem);
  width: min(100%, 82rem);
  margin-inline: auto;
}

.os-home__copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
}

.home-title {
  color: var(--foreground);
  font-family: var(--font-sans);
  font-size: clamp(3.7rem, 7.5vw, 6rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 0.86;
}

.home-title__void {
  color: var(--foreground);
}

.home-title__cat {
  color: var(--primary);
}

.home-motto {
  margin-top: 1.2rem;
  border-left: 2px solid var(--brand-blue);
  padding-left: 0.8rem;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: clamp(0.74rem, 0.95vw, 0.86rem);
  font-weight: 500;
  letter-spacing: 0.045em;
}

.guess-panel {
  width: min(100%, 32rem);
  margin-top: clamp(2rem, 5vh, 3.5rem);
}

.guess-content {
  padding: 1rem 1.1rem 1.05rem;
}

.guess-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--brand-blue);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.1em;
}

.guess-title::before {
  width: 0.42rem;
  height: 0.42rem;
  border-radius: 50%;
  background: var(--brand-blue);
  box-shadow: 0 0 12px color-mix(in srgb, var(--brand-blue) 76%, transparent);
  content: "";
}

.guess-list {
  margin-top: 0.6rem;
}

.guess-list li {
  border-top: 1px solid color-mix(in srgb, var(--border) 76%, transparent);
}

.guess-list li:last-child {
  border-bottom: 1px solid color-mix(in srgb, var(--border) 76%, transparent);
}

.guess-item {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.65rem;
  padding: 0.72rem 0.15rem;
  color: var(--muted-foreground);
  font-size: 0.86rem;
  font-weight: 650;
  transition:
    color 160ms ease,
    padding-left 160ms ease,
    background-color 160ms ease;
}

.guess-item > svg:first-child {
  color: var(--brand-blue);
}

.guess-item__arrow {
  opacity: 0.42;
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.guess-item:hover,
.guess-item:focus-visible {
  padding-left: 0.4rem;
  color: var(--primary);
}

.guess-item:hover .guess-item__arrow,
.guess-item:focus-visible .guess-item__arrow {
  opacity: 1;
  transform: translate(2px, -2px);
}

.os-home__core {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: center;
}

.logo-core {
  position: relative;
  display: grid;
  width: min(100%, 25rem);
  aspect-ratio: 1;
  place-items: center;
  isolation: isolate;
}

.logo-core__ring {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.logo-core__ring--outer {
  inset: 0;
  border: 1px dashed color-mix(in srgb, var(--brand-blue) 44%, transparent);
  animation: logo-orbit 36s linear infinite;
}

.logo-core__ring--outer::after {
  position: absolute;
  top: 50%;
  left: -0.26rem;
  width: 0.52rem;
  height: 0.52rem;
  border-radius: 50%;
  background: var(--primary);
  box-shadow: 0 0 18px color-mix(in srgb, var(--primary) 82%, transparent);
  content: "";
}

.logo-core__ring--inner {
  inset: 11%;
  border: 1px solid color-mix(in srgb, var(--brand-violet) 36%, transparent);
}

.logo-core__frame {
  position: relative;
  width: 73%;
  aspect-ratio: 1;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--brand-blue) 42%, var(--border));
  background: var(--card);
  padding: 0.45rem;
  clip-path: polygon(
    0 0,
    calc(100% - 1rem) 0,
    100% 1rem,
    100% 100%,
    1rem 100%,
    0 calc(100% - 1rem)
  );
}

.logo-core__frame::after {
  position: absolute;
  right: 0;
  left: 0;
  top: 0;
  height: 28%;
  background: linear-gradient(
    180deg,
    transparent,
    color-mix(in srgb, var(--brand-blue) 18%, transparent),
    transparent
  );
  content: "";
  pointer-events: none;
  animation: logo-scan 4.6s ease-in-out infinite alternate;
}

.logo-core__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.94) contrast(1.05);
}

.logo-core__status {
  position: absolute;
  right: 15%;
  bottom: 15%;
  z-index: 3;
  width: 0.72rem;
  height: 0.72rem;
  border: 1px solid var(--background);
  border-radius: 50%;
  background: var(--brand-blue);
  box-shadow: 0 0 20px color-mix(in srgb, var(--brand-blue) 88%, transparent);
  animation: core-led 2.8s ease-in-out infinite;
}

@keyframes logo-orbit {
  to {
    transform: rotate(360deg);
  }
}

@keyframes logo-scan {
  from {
    transform: translateY(-110%);
  }
  to {
    transform: translateY(300%);
  }
}

@keyframes core-led {
  0%,
  100% {
    opacity: 0.52;
    transform: scale(0.84);
  }
  50% {
    opacity: 1;
    transform: scale(1.1);
  }
}

@media (max-width: 920px) {
  .home-os {
    align-items: flex-start;
    padding: 1.5rem 1rem 3rem;
  }

  .os-home {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.5rem;
  }

  .home-title {
    font-size: clamp(3.4rem, 17vw, 5.2rem);
  }

  .guess-panel {
    width: 100%;
  }

  .os-home__core {
    justify-content: flex-start;
    padding-left: 0.65rem;
  }

  .logo-core {
    width: min(100%, 20rem);
  }
}

@media (max-width: 420px) {
  .home-title {
    font-size: clamp(3.1rem, 18vw, 4.3rem);
  }
}

@media (prefers-reduced-motion: reduce) {
  .logo-core__ring--outer,
  .logo-core__frame::after,
  .logo-core__status,
  .guess-item,
  .guess-item__arrow {
    animation: none;
    transition: none;
  }
}
</style>