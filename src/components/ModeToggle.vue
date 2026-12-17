<script setup lang="ts">
import VoidSegmented from "@/components/VoidSegmented.vue";

const props = defineProps<{
  modelValue: "text" | "file";
}>();

const emit = defineEmits<{
  "update:modelValue": [value: "text" | "file"];
}>();

const options = [
  { value: "text", label: "文本" },
  { value: "file", label: "文件" },
];
</script>

<template>
  <VoidSegmented
    :model-value="props.modelValue"
    label="输入方式"
    :options="options"
    @update:model-value="emit('update:modelValue', $event as 'text' | 'file')"
  />
</template>
