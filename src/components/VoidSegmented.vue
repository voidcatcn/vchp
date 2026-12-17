<script setup lang="ts">
import { ref } from "vue";

const props = defineProps<{
  modelValue: string;
  options: { value: string; label: string }[];
  label: string;
}>();

const emit = defineEmits<{ "update:modelValue": [value: string] }>();
const rootRef = ref<HTMLDivElement | null>(null);

function select(value: string) {
  if (value !== props.modelValue) emit("update:modelValue", value);
}

function onKeydown(event: KeyboardEvent, index: number) {
  const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
  if (!keys.includes(event.key) || props.options.length === 0) return;
  event.preventDefault();

  let next = index;
  if (event.key === "Home") next = 0;
  else if (event.key === "End") next = props.options.length - 1;
  else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    next = (index - 1 + props.options.length) % props.options.length;
  } else {
    next = (index + 1) % props.options.length;
  }

  const option = props.options[next];
  if (!option) return;
  select(option.value);
  requestAnimationFrame(() => {
    const buttons = rootRef.value?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    buttons?.[next]?.focus();
  });
}
</script>

<template>
  <div ref="rootRef" class="void-segmented" role="radiogroup" :aria-label="label">
    <button
      v-for="(option, index) in options"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="modelValue === option.value"
      :tabindex="modelValue === option.value ? 0 : -1"
      class="void-segmented__item"
      @click="select(option.value)"
      @keydown="onKeydown($event, index)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.void-segmented {
  display: inline-flex;
  gap: 0.125rem;
  width: auto;
  border: 1px solid var(--border);
  border-radius: 0;
  background: var(--card);
  padding: 2px;
}

.void-segmented__item {
  min-width: 4rem;
  height: 2rem;
  border-radius: 0;
  padding: 0 0.85rem;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.void-segmented__item[aria-checked="true"] {
  background: var(--primary);
  color: var(--primary-foreground);
}
</style>
