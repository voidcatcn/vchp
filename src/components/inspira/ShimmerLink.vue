<script setup lang="ts">
import { useRouter, type RouteLocationRaw } from "vue-router";
import ShimmerButton from "@/components/inspira/ShimmerButton.vue";

const props = defineProps<{
  to: RouteLocationRaw;
  class?: string;
}>();

const router = useRouter();
</script>

<template>
  <ShimmerButton type="button" :class="props.class" @click="router.push(props.to)">
    <slot />
  </ShimmerButton>
</template>
