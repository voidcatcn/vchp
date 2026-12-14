<script setup lang="ts">
withDefaults(
  defineProps<{
    animated?: boolean;
  }>(),
  {
    animated: false,
  },
);
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
    :class="['void-cat-mark', animated ? 'void-cat-mark--animated' : '']"
  >
    <path
      d="M4.3 5.2 8.15 7.45 12 4.65l3.85 2.8L19.7 5.2"
      stroke="currentColor"
      stroke-width="1.45"
      stroke-linecap="round"
      stroke-linejoin="round"
    />

    <path
      d="M6.25 9.05 12 20 17.75 9.05"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
      stroke-linejoin="round"
    />

    <circle
      class="void-cat-mark__orbit"
      cx="12"
      cy="10.3"
      r="3.35"
      stroke="var(--brand-violet, #9b7bf7)"
      stroke-width="0.6"
      stroke-linecap="round"
      stroke-dasharray="0.5 2.1"
      opacity="0.58"
    />

    <circle
      class="void-cat-mark__void"
      cx="12"
      cy="10.3"
      r="1.15"
      fill="var(--brand-cat, #f2a35b)"
    />
  </svg>
</template>

<style scoped>
.void-cat-mark {
  display: block;
  width: 1em;
  height: 1em;
  overflow: visible;
  color: currentColor;
}

.void-cat-mark--animated .void-cat-mark__orbit {
  transform-box: view-box;
  transform-origin: 12px 10.3px;
  animation: void-cat-orbit 9s linear infinite;
}

.void-cat-mark--animated .void-cat-mark__void {
  transform-box: fill-box;
  transform-origin: center;
  animation: void-cat-pulse 3.2s ease-in-out infinite;
}

@keyframes void-cat-orbit {
  to {
    transform: rotate(360deg);
  }
}

@keyframes void-cat-pulse {
  0%,
  100% {
    opacity: 0.72;
    transform: scale(0.88);
  }
  50% {
    opacity: 1;
    transform: scale(1.12);
  }
}

@media (prefers-reduced-motion: reduce) {
  .void-cat-mark--animated .void-cat-mark__orbit,
  .void-cat-mark--animated .void-cat-mark__void {
    animation: none;
  }
}
</style>