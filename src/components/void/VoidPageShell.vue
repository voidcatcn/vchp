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
  <main id="main-content" :class="cn('void-page-shell', `void-page-shell--${props.width}`, props.class)">
    <div class="void-page-shell__content">
      <slot />
    </div>
  </main>
</template>

<style scoped>
.void-page-shell {
  --void-page-width: 68rem;
  position: relative;
  width: 100%;
  min-height: 100dvh;
  padding: 7rem clamp(1rem, 4vw, 3rem) 6rem;
}

.void-page-shell--narrow {
  --void-page-width: 46rem;
}

.void-page-shell--wide {
  --void-page-width: 80rem;
}

.void-page-shell--full {
  --void-page-width: 94rem;
}

.void-page-shell__content {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: clamp(2rem, 4vw, 3rem);
  width: min(100%, var(--void-page-width));
  margin-inline: auto;
}

.void-page-shell__content::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: clamp(-2.5rem, -3vw, -1rem);
  width: 1px;
  background: color-mix(in srgb, var(--border) 72%, transparent);
  content: "";
}

@media (max-width: 720px) {
  .void-page-shell {
    padding: 6.25rem 1rem 4.5rem;
  }

  .void-page-shell__content {
    gap: 1.75rem;
  }

  .void-page-shell__content::before {
    display: none;
  }
}
</style>