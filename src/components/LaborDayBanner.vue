<script setup lang="ts">
import { Button } from "@/components/ui/button";
// 劳动节彩蛋横幅：仅当日期命中劳动节（5.1-5.5）或 ?egg=cn_labor_day 时由 App.vue 渲染。
// 红橙渐变胶囊 + 锤子图标，浅深色主题下均清晰可读。
import { Hammer, X } from "@lucide/vue";
const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <div
    role="status"
    class="mt-6 flex items-center gap-2 rounded-none bg-linear-to-r from-red-500 via-orange-400 to-red-500 px-4 py-1.5 text-sm font-medium text-white shadow-none shadow-red-500/30 ring-1 ring-orange-300/60"
  >
    <Hammer class="size-4" aria-hidden="true" />
    <span>劳动人民万岁</span>

    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      class="-mr-1 rounded-none text-current transition-colors hover:bg-white/20 hover:text-current focus-visible:ring-2 focus-visible:ring-white/60"
      aria-label="关闭横幅"
      @click="emit('close')"
    >
      <X class="size-3.5" aria-hidden="true" />
    </Button>
  </div>
</template>
