<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "@inspira-ui/plugins";

const props = withDefaults(
  defineProps<{
    class?: HTMLAttributes["class"];
    width?: "narrow" | "default" | "wide" | "full";
  }>(),
  {
    class: "",
    width: "default",
  },
);
</script>

<template>
  <main :class="cn('void-page-shell', `void-page-shell--${props.width}`, props.class)">
    <div class="void-page-shell__wash" aria-hidden="true">
      <div class="void-page-shell__orbit" />
    </div>
    <div class="void-page-shell__content">
      <slot />
    </div>
  </main>
</template>

<style scoped>
.void-page-shell {
  --void-page-width: 68rem;
  position: relative;
  isolation: isolate;
  width: 100%;
  min-height: 100dvh;
  overflow: clip;
  padding: clamp(5.5rem, 9vw, 8rem) clamp(1rem, 4vw, 2.5rem) 8rem;
}

.void-page-shell--narrow {
  --void-page-width: 48rem;
}

.void-page-shell--wide {
  --void-page-width: 76rem;
}

.void-page-shell--full {
  --void-page-width: 92rem;
}

.void-page-shell__wash {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
}

.void-page-shell__wash::before,
.void-page-shell__wash::after {
  position: absolute;
  border-radius: 999px;
  filter: blur(10px);
  content: "";
}

.void-page-shell__wash::before {
  top: -26rem;
  left: -18rem;
  width: min(72vw, 62rem);
  aspect-ratio: 1;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--brand-violet) 18%, transparent),
    transparent 68%
  );
}

.void-page-shell__wash::after {
  top: 8rem;
  right: -24rem;
  width: min(64vw, 52rem);
  aspect-ratio: 1;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--brand-cat) 13%, transparent),
    transparent 70%
  );
}

.void-page-shell__orbit {
  position: absolute;
  top: -13rem;
  right: -14rem;
  width: min(54vw, 46rem);
  aspect-ratio: 1;
  border: 1px dashed color-mix(in srgb, var(--brand-violet) 34%, transparent);
  border-radius: 50%;
  opacity: 0.62;
  animation: void-page-orbit 90s linear infinite;
}

.void-page-shell__orbit::after {
  position: absolute;
  top: 50%;
  left: -0.28rem;
  width: 0.56rem;
  height: 0.56rem;
  border-radius: 50%;
  background: var(--brand-cat);
  box-shadow: 0 0 20px color-mix(in srgb, var(--brand-cat) 72%, transparent);
  content: "";
}

@keyframes void-page-orbit {
  to {
    transform: rotate(360deg);
  }
}

.void-page-shell__content {
  display: flex;
  flex-direction: column;
  gap: clamp(2rem, 4vw, 3.25rem);
  width: min(100%, var(--void-page-width));
  margin-inline: auto;
}

@media (max-width: 640px) {
  .void-page-shell {
    padding: 5rem 1rem 7rem;
  }

  .void-page-shell__content {
    gap: 1.75rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .void-page-shell__wash {
    filter: none;
  }

  .void-page-shell__orbit {
    animation: none;
  }
}
</style>