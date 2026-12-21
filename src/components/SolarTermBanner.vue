<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from "vue";
import { ChevronRight, X } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import type { SolarTermOccurrence } from "@/lib/solar-terms";

const props = defineProps<{ term: SolarTermOccurrence }>();
const emit = defineEmits<{ close: [] }>();

const SolarTermDetail = defineAsyncComponent(() => import("./SolarTermDetail.vue"));
const detailOpen = ref(false);
const dialStyle = computed<Record<string, string>>(() => ({
  "--term-angle": `${props.term.dialAngle}deg`,
}));
</script>

<template>
  <div class="solar-term-banner" :data-season="term.season">
    <button
      type="button"
      class="solar-term-banner__trigger"
      :aria-label="`展开${term.name}节气笺`"
      @click="detailOpen = true"
    >
      <span class="solar-term-banner__dial" :style="dialStyle" aria-hidden="true">
        <span class="solar-term-banner__marker" />
        <span class="solar-term-banner__season">{{ term.seasonLabel }}</span>
      </span>

      <span class="solar-term-banner__copy">
        <span class="solar-term-banner__eyebrow">
          {{ term.seasonLabel }}令 · {{ term.pinyin }} · {{ term.month }}月{{
            term.day
          }}日 {{ term.timeLabel }} 交节
        </span>
        <span class="solar-term-banner__headline">
          <strong>{{ term.name }}</strong>
          <span>{{ term.epigraph }}</span>
        </span>
      </span>

      <ChevronRight class="solar-term-banner__arrow" aria-hidden="true" />
    </button>

    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      class="solar-term-banner__close"
      aria-label="关闭节气彩蛋"
      @click="emit('close')"
    >
      <X class="size-3.5" aria-hidden="true" />
    </Button>

    <SolarTermDetail
      v-if="detailOpen"
      :open="detailOpen"
      :term="term"
      @update:open="detailOpen = $event"
    />
  </div>
</template>

<style scoped>
.solar-term-banner {
  --banner-accent: var(--solar-accent, var(--primary));
  display: flex;
  width: min(100%, 44rem);
  max-width: 100%;
  align-items: stretch;
  margin-top: 1.5rem;
  border: 1px solid color-mix(in srgb, var(--banner-accent) 34%, var(--border));
  background: linear-gradient(
    105deg,
    color-mix(in srgb, var(--banner-accent) 14%, var(--card)) 0%,
    var(--card) 58%
  );
}

.solar-term-banner__trigger {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  align-items: center;
  gap: 0.75rem;
  border: 0;
  padding: 0.62rem 0.85rem;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.solar-term-banner__dial {
  position: relative;
  display: grid;
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--banner-accent) 38%, var(--border));
  border-radius: 50%;
  background:
    radial-gradient(
      circle,
      color-mix(in srgb, var(--banner-accent) 10%, var(--card)) 0 55%,
      transparent 56%
    ),
    repeating-conic-gradient(
      from -0.6deg,
      color-mix(in srgb, var(--banner-accent) 46%, var(--border)) 0 1.2deg,
      transparent 1.2deg 15deg
    );
}

.solar-term-banner__marker {
  position: absolute;
  inset: 0;
  transform: rotate(var(--term-angle));
}

.solar-term-banner__marker::before {
  position: absolute;
  top: 0.15rem;
  left: 50%;
  width: 0.35rem;
  height: 0.35rem;
  margin-left: -0.175rem;
  border-radius: 50%;
  background: var(--banner-accent);
  content: "";
}

.solar-term-banner__season {
  position: relative;
  color: var(--banner-accent);
  font-size: 0.72rem;
  font-weight: 800;
  line-height: 1;
}

.solar-term-banner__copy {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 0.16rem;
}

.solar-term-banner__eyebrow {
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.61rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  line-height: 1.35;
}

.solar-term-banner__headline {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.2rem 0.55rem;
}

.solar-term-banner__headline strong {
  color: var(--foreground);
  font-size: 1.1rem;
  font-weight: 850;
  letter-spacing: -0.025em;
  line-height: 1.15;
}

.solar-term-banner__headline > span {
  color: var(--muted-foreground);
  font-size: 0.76rem;
  font-weight: 500;
  line-height: 1.4;
}

.solar-term-banner__arrow {
  flex: none;
  width: 1rem;
  height: 1rem;
  color: color-mix(in srgb, var(--banner-accent) 72%, var(--muted-foreground));
  transition:
    color 160ms ease,
    transform 160ms ease;
}

.solar-term-banner__trigger:hover .solar-term-banner__arrow,
.solar-term-banner__trigger:focus-visible .solar-term-banner__arrow {
  color: var(--banner-accent);
  transform: translateX(2px);
}

.solar-term-banner__close {
  align-self: center;
  margin-inline: 0.1rem 0.45rem;
  color: var(--muted-foreground);
}

@media (hover: hover) {
  .solar-term-banner:hover {
    border-color: color-mix(in srgb, var(--banner-accent) 52%, var(--border));
  }
}

@media (max-width: 640px) {
  .solar-term-banner {
    width: 100%;
    margin-top: 1rem;
  }

  .solar-term-banner__trigger {
    gap: 0.55rem;
    padding: 0.58rem 0.35rem 0.58rem 0.6rem;
  }

  .solar-term-banner__dial {
    width: 2.35rem;
    height: 2.35rem;
  }

  .solar-term-banner__marker::before {
    top: 0.12rem;
    width: 0.3rem;
    height: 0.3rem;
    margin-left: -0.15rem;
  }

  .solar-term-banner__eyebrow {
    font-size: 0.55rem;
    letter-spacing: 0.025em;
  }

  .solar-term-banner__headline strong {
    font-size: 1rem;
  }

  .solar-term-banner__headline > span {
    font-size: 0.7rem;
  }

  .solar-term-banner__arrow {
    display: none;
  }

  .solar-term-banner__close {
    margin-right: 0.25rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .solar-term-banner__arrow {
    transition: none;
  }
}
</style>
