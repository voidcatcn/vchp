<script setup lang="ts">
import type { Component, HTMLAttributes } from "vue";
import { cn } from "@inspira-ui/plugins";

const props = withDefaults(
  defineProps<{
    title: string;
    id?: string;
    icon?: Component;
    class?: HTMLAttributes["class"];
  }>(),
  {
    id: undefined,
    icon: undefined,
    class: "",
  },
);
</script>

<template>
  <div :class="cn('void-section-header', props.class)">
    <div class="void-section-header__title">
      <span v-if="props.icon" class="void-section-header__icon" aria-hidden="true">
        <component :is="props.icon" class="size-3.5" />
      </span>
      <h2 :id="props.id">{{ props.title }}</h2>
    </div>
    <slot name="actions" />
  </div>
</template>

<style scoped>
.void-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 2rem;
}

.void-section-header__title {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.void-section-header__icon {
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 1px solid color-mix(in srgb, var(--brand-violet) 30%, transparent);
  border-radius: 0.6rem;
  background: color-mix(in srgb, var(--brand-violet) 10%, transparent);
  color: var(--brand-cat);
}

.void-section-header h2 {
  color: var(--foreground);
  font-size: 0.82rem;
  font-weight: 650;
  letter-spacing: 0.1em;
}
</style>