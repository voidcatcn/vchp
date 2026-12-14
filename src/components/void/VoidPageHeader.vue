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
        <ArrowLeft class="size-4" aria-hidden="true" />
        {{ props.backLabel }}
      </RouterLink>

      <div class="void-page-header__heading">
        <div v-if="props.icon" class="void-page-header__icon" aria-hidden="true">
          <span class="void-page-header__ear void-page-header__ear--left" />
          <span class="void-page-header__ear void-page-header__ear--right" />
          <component :is="props.icon" class="size-6" />
        </div>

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
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2rem;
  width: 100%;
  padding-bottom: 1.6rem;
}

.void-page-header::after {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 1px;
  background:
    radial-gradient(
      circle at 72% 50%,
      var(--brand-cat) 0 2px,
      transparent 2.6px
    ),
    linear-gradient(
      90deg,
      color-mix(in srgb, var(--brand-cat) 55%, transparent),
      color-mix(in srgb, var(--brand-violet) 38%, transparent) 32%,
      transparent 88%
    );
  content: "";
}

.void-page-header__main {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1.25rem;
}

.void-page-back {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 0.4rem;
  width: fit-content;
  border: 1px solid color-mix(in srgb, var(--border) 78%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--card) 62%, transparent);
  padding: 0.45rem 0.8rem;
  color: var(--muted-foreground);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  backdrop-filter: blur(16px);
  transition:
    border-color 180ms ease,
    color 180ms ease,
    transform 180ms ease;
}

.void-page-back:hover,
.void-page-back:focus-visible {
  border-color: color-mix(in srgb, var(--brand-cat) 52%, transparent);
  color: var(--brand-cat);
  transform: translateX(-2px);
}

.void-page-header__heading {
  display: flex;
  align-items: flex-start;
  gap: clamp(1rem, 2vw, 1.5rem);
  min-width: 0;
}

.void-page-header__icon {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  margin-top: 0.25rem;
  border: 1px solid color-mix(in srgb, var(--brand-violet) 42%, transparent);
  border-radius: 1.1rem;
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, var(--brand-violet) 22%, transparent),
      color-mix(in srgb, var(--brand-cat) 11%, transparent)
    ),
    color-mix(in srgb, var(--card) 72%, transparent);
  color: var(--brand-cat-soft);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.12),
    0 20px 60px -34px var(--brand-violet);
}

.void-page-header__ear {
  position: absolute;
  top: -0.42rem;
  width: 1rem;
  height: 0.82rem;
  background: linear-gradient(
    150deg,
    color-mix(in srgb, var(--brand-cat) 72%, var(--brand-violet)),
    color-mix(in srgb, var(--brand-violet) 64%, transparent)
  );
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
  filter: drop-shadow(0 0 8px color-mix(in srgb, var(--brand-violet) 55%, transparent));
}

.void-page-header__ear--left {
  left: 0.48rem;
  transform: rotate(-9deg);
}

.void-page-header__ear--right {
  right: 0.48rem;
  transform: rotate(9deg);
}

.void-page-header__copy {
  min-width: 0;
}

.void-page-header h1 {
  max-width: 18ch;
  background: linear-gradient(
    112deg,
    var(--foreground) 15%,
    color-mix(in srgb, var(--brand-cat-soft) 82%, var(--foreground)) 62%,
    color-mix(in srgb, var(--brand-violet) 58%, var(--foreground))
  );
  background-clip: text;
  color: transparent;
  font-size: clamp(2.9rem, 6vw, 5.6rem);
  font-weight: 700;
  letter-spacing: -0.065em;
  line-height: 0.94;
  text-wrap: balance;
}

.void-page-header p {
  max-width: 58ch;
  margin-top: 1rem;
  color: var(--muted-foreground);
  font-size: clamp(0.95rem, 1.3vw, 1.08rem);
  line-height: 1.75;
  text-wrap: pretty;
}

.void-page-header__actions {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  gap: 0.75rem;
  padding-bottom: 0.15rem;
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
    gap: 1.25rem;
  }

  .void-page-header__actions {
    width: 100%;
    justify-content: flex-start;
  }

  .void-page-header__icon {
    width: 3rem;
    height: 3rem;
  }

  .void-page-header h1 {
    font-size: clamp(2.7rem, 13vw, 4.3rem);
  }
}
</style>