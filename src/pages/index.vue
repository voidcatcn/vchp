<script setup lang="ts">
import { RouterLink } from "vue-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import AuroraBackground from "@/components/inspira/AuroraBackground.vue";
import BorderBeam from "@/components/inspira/BorderBeam.vue";
import Meteors from "@/components/inspira/Meteors.vue";
import CardSpotlight from "@/components/inspira/CardSpotlight.vue";
import VoidCatMark from "@/components/void/VoidCatMark.vue";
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
  <main class="home-void w-full">
    <AuroraBackground class="home-hero min-h-[100dvh] h-auto">
      <Meteors :count="14" class="home-meteors" />

      <div class="home-layout">
        <section class="home-copy">
          <div class="home-brand-mark" aria-hidden="true">
            <VoidCatMark animated />
          </div>
          <h1 class="home-name">{{ siteConfig.name }}</h1>
          <p class="home-motto">开源即自由，自由即万物</p>

          <CardSpotlight
            class="guess-panel border-border/70 bg-card/75 text-foreground dark:bg-card/75"
            slot-class="h-full w-full"
            :gradient-color="'#f2a35b'"
            :gradient-opacity="0.16"
          >
            <section class="guess-content" aria-labelledby="guess-title">
              <h2 id="guess-title" class="guess-title">
                <VoidCatMark class="guess-title__mark" />
                <span>猜你想用</span>
              </h2>
              <ol class="guess-list">
                <li v-for="tool in recommendedTools" :key="tool.to">
                  <RouterLink :to="tool.to" class="guess-item">
                    <component :is="tool.icon" class="size-4 shrink-0" />
                    <span>{{ tool.label }}</span>
                  </RouterLink>
                </li>
              </ol>
            </section>
          </CardSpotlight>
        </section>

        <section class="home-portrait" aria-label="头像">
          <div class="home-portrait-frame">
            <span class="home-portrait-ear home-portrait-ear--left" aria-hidden="true" />
            <span class="home-portrait-ear home-portrait-ear--right" aria-hidden="true" />
            <span class="home-portrait-orbit" aria-hidden="true" />
            <BorderBeam
              :size="320"
              :duration="7200"
              :border-width="1.5"
              color-from="var(--brand-cat)"
              color-to="var(--brand-violet)"
            />
            <Avatar class="home-avatar">
              <AvatarImage
                :src="avatarSrc"
                :alt="`${siteConfig.name} 头像`"
                loading="eager"
                decoding="async"
                fetchpriority="high"
                width="512"
                height="512"
              />
              <AvatarFallback>VC</AvatarFallback>
            </Avatar>
          </div>
        </section>
      </div>
    </AuroraBackground>
  </main>
</template>

<style scoped>
.home-void {
  --brand-cat: #f2a35b;
  --brand-cat-soft: #ffd19a;
  --brand-violet: #9b7bf7;
  --brand-void: #12091f;
  overflow-x: clip;
}

.home-hero {
  position: relative;
}

.home-meteors {
  opacity: 0.5;
  background-color: var(--brand-cat);
  box-shadow: 0 0 0 1px rgb(255 255 255 / 0.08);
  mask-image: linear-gradient(to bottom, black 0 70%, transparent 100%);
}

.home-meteors::before {
  background-image: linear-gradient(to right, var(--brand-cat), transparent);
}

.home-layout {
  position: relative;
  z-index: 10;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(320px, 0.9fr);
  align-items: center;
  gap: clamp(3rem, 7vw, 8rem);
  width: min(100%, 1240px);
  min-height: 100dvh;
  margin-inline: auto;
  padding: clamp(2rem, 5vw, 5rem) clamp(2rem, 5vw, 5rem) clamp(7rem, 11vh, 9rem);
  box-sizing: border-box;
}

.home-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}

.home-brand-mark {
  display: grid;
  place-items: center;
  width: 2.8rem;
  height: 2.8rem;
  margin-bottom: 1.35rem;
  border: 1px solid color-mix(in srgb, var(--brand-cat) 38%, transparent);
  border-radius: 0.95rem;
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, var(--brand-cat) 15%, transparent),
      color-mix(in srgb, var(--brand-violet) 18%, transparent)
    ),
    color-mix(in srgb, var(--card) 64%, transparent);
  color: var(--brand-cat-soft);
  box-shadow:
    0 0 0 0.3rem color-mix(in srgb, var(--brand-violet) 7%, transparent),
    0 22px 60px -34px var(--brand-cat);
}

.home-brand-mark :deep(svg) {
  width: 1.65rem;
  height: 1.65rem;
}

.home-name {
  max-width: 100%;
  background: linear-gradient(
    112deg,
    var(--foreground) 10%,
    color-mix(in srgb, var(--brand-cat-soft) 78%, var(--foreground)) 58%,
    color-mix(in srgb, var(--brand-violet) 70%, var(--foreground))
  );
  background-clip: text;
  color: transparent;
  font-size: clamp(4.5rem, 10vw, 9.5rem);
  font-weight: 700;
  letter-spacing: -0.085em;
  line-height: 0.82;
  text-wrap: balance;
}

.home-motto {
  position: relative;
  margin-top: clamp(1.2rem, 2.4vw, 2.1rem);
  padding-left: 1rem;
  color: var(--muted-foreground);
  font-size: clamp(1.05rem, 1.7vw, 1.55rem);
  font-weight: 500;
  letter-spacing: 0.02em;
}

.home-motto::before {
  position: absolute;
  top: 0.28em;
  bottom: 0.28em;
  left: 0;
  width: 2px;
  border-radius: 999px;
  background: linear-gradient(var(--brand-cat), var(--brand-violet));
  content: "";
}

.guess-panel {
  width: min(100%, 420px);
  margin-top: clamp(3.5rem, 9vh, 8rem);
  border-radius: 1.25rem;
}

.guess-content {
  padding: 1.2rem;
}

.guess-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--brand-cat);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.guess-title__mark {
  width: 1.1rem;
  height: 1.1rem;
}

.guess-list {
  display: grid;
  gap: 0.35rem;
  margin-top: 0.8rem;
}

.guess-item {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  border-radius: 0.8rem;
  padding: 0.72rem 0.8rem;
  color: var(--muted-foreground);
  font-size: 0.95rem;
  font-weight: 600;
  transition:
    background-color 180ms ease,
    color 180ms ease,
    transform 180ms ease;
}

.guess-item:hover,
.guess-item:focus-visible {
  background: color-mix(in srgb, var(--brand-cat) 12%, transparent);
  color: var(--brand-cat-soft);
  transform: translateX(2px);
}

.home-portrait {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
}

.home-portrait-frame {
  position: relative;
  z-index: 1;
  width: min(38vw, 500px);
  aspect-ratio: 1;
  padding: clamp(0.55rem, 1vw, 0.9rem);
  border: 1px solid color-mix(in srgb, var(--brand-cat) 46%, transparent);
  border-radius: 50%;
  background:
    radial-gradient(
      circle at 32% 22%,
      color-mix(in srgb, var(--brand-cat) 24%, transparent),
      transparent 38%
    ),
    color-mix(in srgb, var(--card) 70%, transparent);
  box-shadow:
    0 0 0 10px color-mix(in srgb, var(--brand-void) 22%, transparent),
    0 36px 100px -40px color-mix(in srgb, var(--brand-violet) 58%, transparent),
    inset 0 1px 0 rgb(255 255 255 / 0.22);
  isolation: isolate;
}

.home-portrait-frame::before {
  position: absolute;
  inset: 13%;
  z-index: -1;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--brand-cat) 24%, transparent),
    transparent 70%
  );
  filter: blur(22px);
  content: "";
}

.home-portrait-ear {
  position: absolute;
  top: -8%;
  z-index: 0;
  width: 27%;
  height: 30%;
  background: linear-gradient(
    150deg,
    color-mix(in srgb, var(--brand-cat) 82%, var(--brand-violet)),
    color-mix(in srgb, var(--brand-violet) 64%, var(--brand-void))
  );
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
  filter: drop-shadow(0 0 20px color-mix(in srgb, var(--brand-violet) 42%, transparent));
}

.home-portrait-ear::after {
  position: absolute;
  inset: 28% 18% 0;
  background: color-mix(in srgb, var(--brand-void) 84%, transparent);
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
  content: "";
}

.home-portrait-ear--left {
  left: 7%;
  transform: rotate(-7deg);
}

.home-portrait-ear--right {
  right: 7%;
  transform: rotate(7deg);
}

.home-portrait-orbit {
  position: absolute;
  inset: -2.1rem;
  z-index: 0;
  border: 1px dashed color-mix(in srgb, var(--brand-violet) 42%, transparent);
  border-radius: 50%;
  animation: home-orbit 34s linear infinite;
}

.home-portrait-orbit::after {
  position: absolute;
  top: 50%;
  right: -0.32rem;
  width: 0.64rem;
  height: 0.64rem;
  border-radius: 50%;
  background: var(--brand-cat);
  box-shadow: 0 0 18px color-mix(in srgb, var(--brand-cat) 78%, transparent);
  content: "";
}

.home-avatar {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 50%;
  background: var(--brand-void);
}

@keyframes home-orbit {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 900px) {
  .home-layout {
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    align-content: center;
    gap: clamp(2.5rem, 8vh, 5rem);
    padding: clamp(4.5rem, 10vw, 6rem) 1.5rem 7rem;
  }

  .home-copy {
    align-items: center;
    width: 100%;
  }

  .home-brand-mark {
    margin-bottom: 1rem;
  }

  .home-name,
  .home-motto {
    text-align: center;
  }

  .guess-panel {
    margin-top: clamp(2.5rem, 7vh, 4rem);
  }

  .home-portrait-frame {
    width: min(68vw, 360px);
  }
}

@media (max-width: 480px) {
  .home-name {
    font-size: clamp(3.8rem, 20vw, 5.4rem);
  }

  .home-motto {
    font-size: 1rem;
    text-align: left;
  }

  .guess-panel {
    width: min(100%, 340px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-meteors {
    opacity: 0.28;
  }

  .home-portrait-orbit {
    animation: none;
  }
}
</style>
