<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { Menu, X } from "@lucide/vue";
import { navItems } from "@/lib/nav";

const open = ref(false);
const rootRef = ref<HTMLDivElement | null>(null);
const triggerRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<HTMLElement | null>(null);
const route = useRoute();

function onDocumentPointerDown(event: PointerEvent) {
  if (!rootRef.value?.contains(event.target as Node)) open.value = false;
}

function openMenu() {
  open.value = true;
  void nextTick(() => {
    menuRef.value?.querySelector<HTMLElement>("a")?.focus();
  });
}

function closeMenu(returnFocus = false) {
  open.value = false;
  if (returnFocus) triggerRef.value?.focus();
}

function toggleMenu() {
  if (open.value) closeMenu(true);
  else openMenu();
}

function closeAfterNavigation() {
  // 让 RouterLink 先完成路由跳转，再卸载菜单，避免点击目标被同步移除。
  window.setTimeout(() => closeMenu(), 0);
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== "Escape") return;
  event.preventDefault();
  closeMenu(true);
}

watch(open, (visible) => {
  if (visible) document.addEventListener("pointerdown", onDocumentPointerDown);
  else document.removeEventListener("pointerdown", onDocumentPointerDown);
});

watch(
  () => route.fullPath,
  () => closeMenu(),
);

onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onDocumentPointerDown);
});
</script>

<template>
  <div ref="rootRef" class="mobile-nav" @keydown="onKeydown">
    <button
      ref="triggerRef"
      type="button"
      class="mobile-nav-trigger"
      :aria-label="open ? '关闭导航菜单' : '打开导航菜单'"
      :aria-expanded="open"
      aria-controls="mobile-nav-menu"
      @click="toggleMenu"
    >
      <X v-if="open" class="size-4" />
      <Menu v-else class="size-4" />
    </button>

    <Transition name="mobile-menu">
      <nav
        v-if="open"
        id="mobile-nav-menu"
        ref="menuRef"
        class="mobile-nav-panel"
        aria-label="移动端主导航"
      >
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="mobile-nav-link"
          @click="closeAfterNavigation"
        >
          <component :is="item.icon" class="size-3.5 shrink-0" />
          {{ item.label }}
        </RouterLink>
      </nav>
    </Transition>
  </div>
</template>

<style scoped>
.mobile-nav {
  position: relative;
}

.mobile-nav-trigger {
  position: relative;
  z-index: 60;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 1px solid var(--border);
  border-radius: 0;
  color: var(--brand-blue);
  background: transparent;
}

.mobile-nav-trigger:hover {
  border-color: var(--primary);
  background: color-mix(in srgb, var(--primary) 8%, transparent);
}

.mobile-nav-panel {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  z-index: 70;
  display: flex;
  width: 16rem;
  flex-direction: column;
  border: 1px solid var(--border);
  background: var(--popover);
  padding: 0.375rem;
  box-shadow: 0 16px 32px rgb(0 0 0 / 0.16);
}

.mobile-nav-link {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  border-bottom: 1px solid color-mix(in srgb, var(--border) 70%, transparent);
  padding: 0.85rem 0.7rem;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.78rem;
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

.mobile-menu-enter-active,
.mobile-menu-leave-active {
  transform-origin: top right;
  transition:
    opacity 150ms ease,
    transform 150ms ease;
}

.mobile-menu-enter-from,
.mobile-menu-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .mobile-menu-enter-active,
  .mobile-menu-leave-active {
    transition: none;
  }
}
</style>
