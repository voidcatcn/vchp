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
  border-bottom: 1px solid color-mix(in srgb, var(--border) 76%, transparent);
  padding-bottom: 0.55rem;
}

.void-section-header__title {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.void-section-header__icon {
  display: grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  color: var(--primary);
}

.void-section-header h2 {
  color: var(--foreground);
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 650;
  letter-spacing: 0.08em;
}
</style>