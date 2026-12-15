<script setup lang="ts">
import type { Component, HTMLAttributes } from "vue";
import { RouterLink } from "vue-router";
import { ArrowLeft } from "@lucide/vue";
import { cn } from "@inspira-ui/plugins";

const props = withDefaults(
  defineProps<{
    title: string;
    description?: string;
    backTo?: string;
    backLabel?: string;
    icon?: Component;
    align?: "left" | "center";
    class?: HTMLAttributes["class"];
  }>(),
  {
    description: "",
    backTo: "",
    backLabel: "返回",
    align: "left",
    class: "",
  },
);
</script>

<template>
  <header
    :class="
      cn(
        'void-page-header',
        props.align === 'center' ? 'void-page-header--center' : '',
        props.class,
      )
    "
  >
    <div class="void-page-header__main">
      <RouterLink v-if="props.backTo" :to="props.backTo" class="void-page-back">
        <ArrowLeft class="size-3.5" aria-hidden="true" />
        {{ props.backLabel }}
      </RouterLink>

      <div class="void-page-header__heading">
        <span v-if="props.icon" class="void-page-header__icon" aria-hidden="true">
          <component :is="props.icon" class="size-5" />
        </span>

        <div class="void-page-header__copy">
          <h1>{{ props.title }}</h1>
          <p v-if="props.description">{{ props.description }}</p>
          <slot name="meta" />
        </div>
      </div>
    </div>

    <div v-if="$slots.actions" class="void-page-header__actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<style scoped>
.void-page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2.5rem;
  width: 100%;
  border-bottom: 1px solid var(--border);
  padding-bottom: 1.5rem;
}

.void-page-header__main {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1.1rem;
}

.void-page-back {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 0.35rem;
  width: fit-content;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  transition:
    color 160ms ease,
    transform 160ms ease;
}

.void-page-back:hover,
.void-page-back:focus-visible {
  color: var(--primary);
  transform: translateX(-2px);
}

.void-page-header__heading {
  display: flex;
  align-items: flex-start;
  gap: 0.9rem;
  min-width: 0;
}

.void-page-header__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 2.6rem;
  height: 2.6rem;
  margin-top: 0.35rem;
  border: 1px solid var(--border);
  color: var(--primary);
}

.void-page-header__copy {
  min-width: 0;
}

.void-page-header h1 {
  max-width: 18ch;
  color: var(--foreground);
  font-family: var(--font-display);
  font-size: clamp(3rem, 6.2vw, 6rem);
  font-weight: 600;
  letter-spacing: -0.035em;
  line-height: 0.9;
  text-wrap: balance;
}

.void-page-header p {
  max-width: 62ch;
  margin-top: 0.9rem;
  color: var(--muted-foreground);
  font-size: clamp(0.92rem, 1.2vw, 1.02rem);
  line-height: 1.75;
  text-wrap: pretty;
}

.void-page-header__actions {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  gap: 0.75rem;
  padding-bottom: 0.1rem;
}

.void-page-header--center {
  align-items: center;
  text-align: center;
}

.void-page-header--center .void-page-header__main {
  align-items: center;
}

.void-page-header--center .void-page-back {
  align-self: center;
}

.void-page-header--center .void-page-header__heading {
  flex-direction: column;
  align-items: center;
}

.void-page-header--center h1,
.void-page-header--center p {
  margin-inline: auto;
}

@media (max-width: 760px) {
  .void-page-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 1.15rem;
  }

  .void-page-header__actions {
    width: 100%;
    justify-content: flex-start;
  }

  .void-page-header__icon {
    width: 2.2rem;
    height: 2.2rem;
    margin-top: 0.2rem;
  }

  .void-page-header h1 {
    font-size: clamp(2.9rem, 14vw, 4.8rem);
  }
}
</style>