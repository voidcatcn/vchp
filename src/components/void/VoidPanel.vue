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
  return "#a99da8";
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
    :gradient-opacity="0.13"
  >
    <BorderBeam
      v-if="props.beam"
      :size="220"
      :duration="11000"
      :border-width="1"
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
  --void-panel-accent: var(--border);
  position: relative;
  border-radius: 0;
  border-color: var(--border);
  background: var(--card);
  box-shadow: none;
}

.void-panel::before {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 20;
  width: 2px;
  height: 2.6rem;
  background: var(--void-panel-accent);
  pointer-events: none;
  content: "";
}

.void-panel--cat {
  --void-panel-accent: var(--brand-cat);
}

.void-panel--violet {
  --void-panel-accent: var(--brand-violet);
}

.void-panel--neutral {
  --void-panel-accent: var(--border);
}

.void-panel--interactive {
  transition:
    border-color 180ms ease,
    background-color 180ms ease,
    transform 180ms ease;
}

.void-panel--interactive:hover,
.void-panel--interactive:focus-within {
  border-color: color-mix(in srgb, var(--void-panel-accent) 62%, var(--border));
  background: color-mix(in srgb, var(--card) 94%, var(--void-panel-accent));
  transform: translateX(3px);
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