<script setup lang="ts">
import { ref } from "vue";
import { ExternalLink, Gamepad2 } from "@lucide/vue";
import { formatPrice, type SteamGame } from "@/lib/games";
import VoidPanel from "@/components/void/VoidPanel.vue";

const props = defineProps<{
  game: SteamGame;
}>();

const imageFailed = ref(false);
</script>

<template>
  <VoidPanel tone="violet" interactive :padded="false" class="h-full">
    <a
      :href="props.game.url"
      target="_blank"
      rel="noopener noreferrer"
      class="group flex h-full flex-col overflow-hidden rounded-[inherit] text-card-foreground"
    >
      <div class="relative aspect-[616/353] overflow-hidden bg-muted">
        <img
          v-if="props.game.image && !imageFailed"
          :src="props.game.image"
          :alt="`${props.game.name} 封面`"
          class="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          loading="lazy"
          decoding="async"
          @error="imageFailed = true"
        />
        <div
          v-else
          class="flex size-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,var(--color-muted),var(--color-card))] text-muted-foreground"
        >
          <Gamepad2 class="size-8" aria-hidden="true" />
        </div>

        <span
          v-if="props.game.discounted"
          class="absolute top-2.5 left-2.5 rounded-md bg-[var(--brand-cat)] px-2 py-1 text-xs font-bold text-[#1c0f06] shadow-sm"
        >
          -{{ props.game.discountPercent }}%
        </span>
      </div>

      <div class="flex flex-1 flex-col gap-3 p-3.5">
        <div class="flex items-start gap-2">
          <h3 class="line-clamp-2 min-w-0 flex-1 text-sm leading-snug font-semibold">
            {{ props.game.name }}
          </h3>
          <ExternalLink
            class="mt-0.5 size-3.5 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-[var(--brand-cat)]"
            aria-hidden="true"
          />
        </div>

        <div class="mt-auto flex items-end gap-2">
          <span class="text-sm font-semibold">
            {{ formatPrice(props.game.finalPrice, props.game.currency) }}
          </span>
          <span
            v-if="props.game.discounted && props.game.originalPrice !== null"
            class="text-xs text-muted-foreground line-through"
          >
            {{ formatPrice(props.game.originalPrice, props.game.currency) }}
          </span>
          <span class="ml-auto text-[11px] text-muted-foreground">
            {{ props.game.discounted ? "折扣中" : "新品" }}
          </span>
        </div>
      </div>
    </a>
  </VoidPanel>
</template>
