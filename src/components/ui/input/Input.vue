<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { computed, ref, useAttrs } from "vue";
import { cn } from "@/lib/utils";

defineOptions({ inheritAttrs: false });

const props = defineProps<{
  type?: string;
  class?: HTMLAttributes["class"];
}>();
const [model, modifiers] = defineModel<string | number | null>();
const attrs = useAttrs();
const inputEl = ref<HTMLInputElement | null>(null);

const displayValue = computed(() =>
  Object.prototype.hasOwnProperty.call(attrs, "value")
    ? (attrs.value as string | number | null)
    : (model.value ?? ""),
);

const domAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest.value;
  delete rest["onUpdate:modelValue"];
  return rest;
});

function focus() {
  inputEl.value?.focus();
}

defineExpose({ focus });

function onInput(event: Event) {
  let value: string | number = (event.target as HTMLInputElement).value;
  if (modifiers.trim) value = value.trim();
  if (modifiers.number && value !== "") value = Number(value);
  model.value = value;
}
</script>

<template>
  <input
    ref="inputEl"
    :value="displayValue"
    v-bind="domAttrs"
    :type="type ?? 'text'"
    data-slot="input"
    :class="
      cn(
        'flex h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
        props.class,
      )
    "
    @input="onInput"
  />
</template>
