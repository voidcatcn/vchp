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
    <circle
      class="void-cat-mark__orbit"
      cx="12"
      cy="12"
      r="10.4"
      stroke="currentColor"
      stroke-width="0.55"
      stroke-linecap="round"
      stroke-dasharray="0.4 2.4"
      opacity="0.48"
    />

    <path
      d="M4.9 9.2 4.5 5c-.1-.8.8-1.2 1.3-.6l3.1 3.2c1-.3 2-.5 3.1-.5s2.1.2 3.1.5l3.1-3.2c.5-.6 1.4-.2 1.3.6l-.4 4.2c.6.9.9 1.9.9 3v3.2c0 3.1-2.5 5.6-5.6 5.6H9.6C6.5 20.9 4 18.4 4 15.3v-3.2c0-1.1.3-2.1.9-3Z"
      stroke="currentColor"
      stroke-width="1.35"
      stroke-linejoin="round"
    />

    <circle class="void-cat-mark__eye void-cat-mark__eye--left" cx="9.1" cy="12.2" r="1.05" />
    <circle class="void-cat-mark__eye void-cat-mark__eye--right" cx="14.9" cy="12.2" r="1.05" />

    <path
      d="M12 14.4v1.1m0 0-1.2.9m1.2-.9 1.2.9M5.1 13.3 2.9 12m2.4 3.2-2.2.6m15.8-2.5 2.2-1.3m-2.4 3.2 2.2.6"
      stroke="currentColor"
      stroke-width="1.05"
      stroke-linecap="round"
      stroke-linejoin="round"
      opacity="0.8"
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

.void-cat-mark__eye--left {
  fill: var(--brand-cat, #f2a35b);
}

.void-cat-mark__eye--right {
  fill: var(--brand-violet, #9b7bf7);
}

.void-cat-mark--animated .void-cat-mark__eye {
  transform-box: fill-box;
  transform-origin: center;
  animation: void-cat-blink 6.4s infinite;
}

.void-cat-mark--animated .void-cat-mark__orbit {
  transform-box: view-box;
  transform-origin: center;
  animation: void-cat-orbit 18s linear infinite;
}

@keyframes void-cat-blink {
  0%,
  44%,
  48%,
  100% {
    transform: scaleY(1);
  }
  46% {
    transform: scaleY(0.08);
  }
}

@keyframes void-cat-orbit {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .void-cat-mark--animated .void-cat-mark__eye,
  .void-cat-mark--animated .void-cat-mark__orbit {
    animation: none;
  }
}
</style>