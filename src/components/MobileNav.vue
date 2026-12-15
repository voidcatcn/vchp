<script setup lang="ts">
import { ref } from "vue";
import { RouterLink } from "vue-router";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Menu, X } from "@lucide/vue";
import { navItems } from "@/lib/nav";

const open = ref(false);
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        class="mobile-nav-trigger lg:hidden"
        :aria-label="open ? '关闭导航菜单' : '打开导航菜单'"
        :aria-expanded="open"
      >
        <X v-if="open" class="size-4" />
        <Menu v-else class="size-4" />
      </Button>
    </PopoverTrigger>

    <PopoverContent
      side="bottom"
      align="end"
      :side-offset="8"
      class="w-64 rounded-none border-border bg-popover p-1.5 shadow-xl"
    >
      <div class="flex flex-col">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="mobile-nav-link"
          @click="open = false"
        >
          <component :is="item.icon" class="size-3.5 shrink-0" />
          {{ item.label }}
        </RouterLink>
      </div>
    </PopoverContent>
  </Popover>
</template>

<style scoped>
.mobile-nav-trigger {
  position: fixed;
  top: 0.95rem;
  right: 4.25rem;
  z-index: 60;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--border);
  border-radius: 0;
  color: var(--primary);
  background: color-mix(in srgb, var(--background) 92%, transparent);
  backdrop-filter: blur(18px);
}

.mobile-nav-trigger:hover {
  border-color: var(--primary);
  background: color-mix(in srgb, var(--primary) 8%, transparent);
}

.mobile-nav-link {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  border-bottom: 1px solid color-mix(in srgb, var(--border) 70%, transparent);
  padding: 0.7rem 0.65rem;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  transition:
    background-color 150ms ease,
    color 150ms ease,
    padding-left 150ms ease;
}

.mobile-nav-link:last-child {
  border-bottom: 0;
}

.mobile-nav-link:hover,
.mobile-nav-link.router-link-active {
  background: var(--muted);
  color: var(--primary);
  padding-left: 0.85rem;
}
</style>