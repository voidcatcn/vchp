<script setup lang="ts">
import { cn } from "@inspira-ui/plugins";
import { computed } from "vue";

interface AuroraBackgroundProps {
  radialGradient?: boolean;
  class?: string;
}

const props = withDefaults(defineProps<AuroraBackgroundProps>(), {
  radialGradient: true,
});

const styles = computed(() => {
  return {
    "--aurora":
      "repeating-linear-gradient(100deg,#2e1065_8%,#6d28d9_14%,#a78bfa_19%,#f59e0b_24%,#3b0764_31%)",
    "--dark-gradient":
      "repeating-linear-gradient(100deg,#08040e_0%,#08040e_7%,transparent_10%,transparent_12%,#08040e_16%)",
    "--white-gradient":
      "repeating-linear-gradient(100deg,#f5efe7_0%,#f5efe7_7%,transparent_10%,transparent_12%,#f5efe7_16%)",

    "--blue-300": "#f2a35b",
    "--blue-400": "#9b7bf7",
    "--blue-500": "#6d28d9",
    "--indigo-300": "#a78bfa",
    "--violet-200": "#ffd19a",
    "--black": "#08040e",
    "--white": "#f5efe7",
    "--transparent": "transparent",
    "--animate-aurora": "aurora 60s linear infinite",
  };
});
</script>

<template>
  <div>
    <div
      v-bind="props"
      :class="
        cn(
          `transition-bg relative flex min-h-[100dvh] flex-col items-center justify-center bg-transparent text-foreground`,
          props.class,
        )
      "
    >
      <div :style="styles" class="absolute inset-0 overflow-hidden">
        <div
          :class="
            cn(
              `after:animate-aurora pointer-events-none absolute -inset-2.5 [background-image:var(--white-gradient),var(--aurora)] bg-size-[300%,200%] bg-position-[50%_50%,50%_50%] opacity-20 blur-[18px] filter will-change-transform [--aurora:repeating-linear-gradient(100deg,var(--blue-500)_10%,var(--indigo-300)_15%,var(--blue-300)_20%,var(--violet-200)_25%,var(--blue-400)_30%)] [--dark-gradient:repeating-linear-gradient(100deg,var(--black)_0%,var(--black)_7%,var(--transparent)_10%,var(--transparent)_12%,var(--black)_16%)] [--white-gradient:repeating-linear-gradient(100deg,var(--white)_0%,var(--white)_7%,var(--transparent)_10%,var(--transparent)_12%,var(--white)_16%)] after:absolute after:inset-0 after:[background-image:var(--white-gradient),var(--aurora)] after:bg-size-[200%,100%] after:bg-fixed after:content-[''] dark:[background-image:var(--dark-gradient),var(--aurora)] dark:invert-0 after:dark:[background-image:var(--dark-gradient),var(--aurora)]`,
              props.radialGradient &&
                `mask-[radial-gradient(ellipse_at_100%_0%,black_10%,var(--transparent)_70%)]`,
            )
          "
        />
      </div>
      <slot />
    </div>
  </div>
</template>
