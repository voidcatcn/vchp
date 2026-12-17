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
    tone: "neutral",
    padded: true,
    interactive: false,
    beam: false,
  },
);

const glowColor = computed(() => {
  if (props.tone === "cat") return "#ff7a36";
  if (props.tone === "violet") return "#8b6ccf";
  return "#58c8ff";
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
    :gradient-opacity="0.12"
  >
    <BorderBeam
      v-if="props.beam"
      :size="220"
      :duration="11000"
      :border-width="1"
      color-from="var(--brand-cat)"
      color-to="var(--brand-blue)"
    />
    <div :class="cn('h-full w-full', props.padded ? 'p-4 sm:p-5' : '')">
      <slot />
    </div>
  </CardSpotlight>
</template>

<style scoped>
.void-panel {
  --void-panel-accent: var(--brand-blue);
  position: relative;
  border-radius: 0;
  border-color: var(--border);
  background: color-mix(in srgb, var(--card) 94%, transparent);
  box-shadow: none;
  clip-path: polygon(
    0 0,
    calc(100% - 0.7rem) 0,
    100% 0.7rem,
    100% 100%,
    0.7rem 100%,
    0 calc(100% - 0.7rem)
  );
}

.void-panel--cat {
  --void-panel-accent: var(--brand-cat);
}

.void-panel--violet {
  --void-panel-accent: var(--brand-violet);
}

.void-panel--neutral {
  --void-panel-accent: var(--brand-blue);
}

.void-panel--interactive {
  transition:
    border-color 170ms ease,
    background-color 170ms ease,
    transform 170ms ease;
}

.void-panel--interactive:hover,
.void-panel--interactive:focus-within {
  border-color: color-mix(in srgb, var(--void-panel-accent) 64%, var(--border));
  background: color-mix(in srgb, var(--card) 94%, var(--void-panel-accent));
  transform: translateY(-2px);
}

.void-panel--interactive:has(:focus-visible) {
  border-color: var(--void-panel-accent);
  background: color-mix(in srgb, var(--card) 92%, var(--void-panel-accent));
  box-shadow: inset 0 0 0 2px
    color-mix(in srgb, var(--void-panel-accent) 72%, transparent);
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
