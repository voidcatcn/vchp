<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { computed } from "vue";
import { cn } from "@inspira-ui/plugins";
import CardSpotlight from "@/components/inspira/CardSpotlight.vue";
import BorderBeam from "@/components/inspira/BorderBeam.vue";

const props = withDefaults(
  defineProps<{
    class?: HTMLAttributes["class"];
    contentClass?: HTMLAttributes["class"];
    tone?: "violet" | "cat" | "neutral";
    padded?: boolean;
    interactive?: boolean;
    beam?: boolean;
  }>(),
  {
    class: "",
    contentClass: "",
    tone: "violet",
    padded: true,
    interactive: false,
    beam: false,
  },
);

const glowColor = computed(() => {
  if (props.tone === "cat") return "#f2a35b";
  if (props.tone === "neutral") return "#b9a9c1";
  return "#9b7bf7";
});
</script>

<template>
  <CardSpotlight
    :class="
      cn(
        'void-panel border text-foreground',
        `void-panel--${props.tone}`,
        props.interactive ? 'void-panel--interactive' : '',
        props.class,
      )
    "
    :slot-class="cn('relative z-10 h-full w-full', props.contentClass)"
    :gradient-color="glowColor"
    :gradient-opacity="0.2"
  >
    <BorderBeam
      v-if="props.beam"
      :size="240"
      :duration="9000"
      :border-width="1.25"
      color-from="var(--brand-cat)"
      color-to="var(--brand-violet)"
    />
    <div :class="cn('h-full w-full', props.padded ? 'p-5 sm:p-6' : '')">
      <slot />
    </div>
  </CardSpotlight>
</template>

<style scoped>
.void-panel {
  --void-panel-accent: var(--brand-violet);
  position: relative;
  border-color: color-mix(in srgb, var(--void-panel-accent) 24%, var(--border));
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, var(--card) 88%, transparent),
      color-mix(in srgb, var(--brand-void) 13%, var(--card))
    );
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.06),
    0 28px 90px -58px color-mix(in srgb, var(--void-panel-accent) 72%, transparent);
}

.void-panel::before {
  position: absolute;
  top: 0;
  right: 1.35rem;
  z-index: 20;
  width: 3.5rem;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--void-panel-accent) 82%, transparent)
  );
  pointer-events: none;
  content: "";
}

.void-panel::after {
  position: absolute;
  top: 0.55rem;
  right: 0.55rem;
  z-index: 20;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 50%;
  background: var(--void-panel-accent);
  box-shadow: 0 0 14px color-mix(in srgb, var(--void-panel-accent) 76%, transparent);
  pointer-events: none;
  content: "";
}

.void-panel--cat {
  --void-panel-accent: var(--brand-cat);
}

.void-panel--neutral {
  --void-panel-accent: var(--muted-foreground);
}

.void-panel--interactive {
  transition:
    border-color 200ms ease,
    box-shadow 200ms ease,
    transform 200ms ease;
}

.void-panel--interactive:hover,
.void-panel--interactive:focus-within {
  border-color: color-mix(in srgb, var(--void-panel-accent) 58%, var(--border));
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.08),
    0 34px 100px -54px color-mix(in srgb, var(--void-panel-accent) 84%, transparent);
  transform: translateY(-2px);
}

@media (prefers-reduced-motion: reduce) {
  .void-panel--interactive {
    transition: none;
  }

  .void-panel--interactive:hover,
  .void-panel--interactive:focus-within {
    transform: none;
  }
}
</style>