<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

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
  <main
    id="main-content"
    :class="cn('void-page-shell', `void-page-shell--${props.width}`, props.class)"
  >
    <div class="void-page-shell__content">
      <slot />
    </div>
  </main>
</template>

<style scoped>
.void-page-shell {
  --void-page-width: 76rem;
  position: relative;
  width: 100%;
  min-height: 100dvh;
  padding: clamp(1.5rem, 3vw, 2.5rem) clamp(1rem, 3vw, 2.5rem) 3.5rem;
}

.void-page-shell--narrow {
  --void-page-width: 52rem;
}

.void-page-shell--wide {
  --void-page-width: 88rem;
}

.void-page-shell--full {
  --void-page-width: 100%;
}

.void-page-shell__content {
  display: flex;
  flex-direction: column;
  gap: clamp(1.25rem, 2.5vw, 2rem);
  width: min(100%, var(--void-page-width));
  margin-inline: auto;
}

@media (max-width: 640px) {
  .void-page-shell {
    padding: 1.25rem 1rem 3rem;
  }

  .void-page-shell__content {
    gap: 1.25rem;
  }
}
</style>
