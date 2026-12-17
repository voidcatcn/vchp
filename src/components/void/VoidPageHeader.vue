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
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
  width: 100%;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--card) 86%, transparent);
  padding: 1rem 1.15rem;
  clip-path: polygon(
    0 0,
    calc(100% - 0.75rem) 0,
    100% 0.75rem,
    100% 100%,
    0.75rem 100%,
    0 calc(100% - 0.75rem)
  );
}

.void-page-header__main {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.65rem;
}

.void-page-back {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 0.35rem;
  width: fit-content;
  min-height: 2rem;
  margin: -0.35rem -0.45rem;
  padding: 0.35rem 0.45rem;
  color: var(--brand-blue);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 650;
  letter-spacing: 0.03em;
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
  align-items: center;
  gap: 0.85rem;
  min-width: 0;
}

.void-page-header__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border: 1px solid color-mix(in srgb, var(--brand-blue) 36%, var(--border));
  background: color-mix(in srgb, var(--brand-blue) 7%, transparent);
  color: var(--brand-blue);
}

.void-page-header__copy {
  min-width: 0;
}

.void-page-header h1 {
  max-width: 22ch;
  color: var(--foreground);
  font-family: var(--font-sans);
  font-size: clamp(2.1rem, 4vw, 3.35rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 0.98;
  text-wrap: balance;
}

.void-page-header p {
  max-width: 65ch;
  margin-top: 0.5rem;
  color: var(--muted-foreground);
  font-size: 0.9rem;
  line-height: 1.65;
  text-wrap: pretty;
}

.void-page-header__actions {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  gap: 0.6rem;
}

.void-page-header--center {
  text-align: center;
}

.void-page-header--center .void-page-header__main {
  align-items: center;
  width: 100%;
}

.void-page-header--center .void-page-back {
  align-self: center;
}

.void-page-header--center .void-page-header__heading {
  flex-direction: column;
}

.void-page-header--center h1,
.void-page-header--center p {
  margin-inline: auto;
}

@media (max-width: 760px) {
  .void-page-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 0.9rem;
    padding: 0.95rem;
  }

  .void-page-header__actions {
    width: 100%;
    justify-content: flex-start;
  }

  .void-page-header__icon {
    width: 2.15rem;
    height: 2.15rem;
  }

  .void-page-header h1 {
    font-size: clamp(1.75rem, 7vw, 2.35rem);
  }
}
</style>
