<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { computed, useAttrs } from "vue";
import { cn } from "@/lib/utils";

defineOptions({ inheritAttrs: false });

const props = defineProps<{ class?: HTMLAttributes["class"] }>();
const [model] = defineModel<string | null>();
const attrs = useAttrs();

const displayValue = computed(() =>
  Object.prototype.hasOwnProperty.call(attrs, "value")
    ? (attrs.value as string | null)
    : (model.value ?? ""),
);

const domAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest.value;
  delete rest["onUpdate:modelValue"];
  return rest;
});

function onInput(event: Event) {
  model.value = (event.target as HTMLTextAreaElement).value;
}
</script>

<template>
  <textarea
    :value="displayValue"
    v-bind="domAttrs"
    data-slot="textarea"
    :class="
      cn(
        'flex min-h-24 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50',
        props.class,
      )
    "
    @input="onInput"
  />
</template>
