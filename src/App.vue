<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { RouterLink, RouterView } from "vue-router";
import { Button } from "@/components/ui/button";
import { Sun, Moon } from "@lucide/vue";
import MobileNav from "@/components/MobileNav.vue";
import NationalDayBanner from "@/components/NationalDayBanner.vue";
import MidAutumnBanner from "@/components/MidAutumnBanner.vue";
import LaborDayBanner from "@/components/LaborDayBanner.vue";
import {
  applyMidAutumnClass,
  isLaborDayActive,
  isMidAutumnActive,
  isNationalDayActive,
} from "@/lib/festival";
import CookieConsentDialog from "@/components/CookieConsentDialog.vue";
import { navItems } from "@/lib/nav";
import { useBannerSettings } from "@/composables/useBannerSettings";
import { useThemePreset } from "@/composables/useThemePreset";

const THEME_KEY = "theme";
type Theme = "dark" | "light";

function getInitialTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

const theme = ref<Theme>(getInitialTheme());
applyTheme(theme.value);

function toggleTheme() {
  theme.value = theme.value === "dark" ? "light" : "dark";
}

watch(theme, (val) => {
  applyTheme(val);
  localStorage.setItem(THEME_KEY, val);
});

const { preset: themePreset } = useThemePreset();
const { isVisible: isBannerVisible, dismiss: dismissBanner } = useBannerSettings();
const nationalDayActive = isNationalDayActive();
const laborDayActive = isLaborDayActive();

const midAutumnActive = ref(false);
onMounted(async () => {
  const active = await isMidAutumnActive();
  midAutumnActive.value = active;
  applyMidAutumnClass(active);
});

const desktopNavLinkClass = "site-nav__link";
</script>

<template>
  <div class="site-frame" :data-theme-preset="themePreset">
    <a href="#main-content" class="skip-link">跳到主要内容</a>
    <header class="site-header">
      <RouterLink to="/" class="site-brand" aria-label="VoidCat 主页">
        <span class="site-brand__mark" aria-hidden="true">V</span>
        <span class="site-brand__name">VoidCat</span>
      </RouterLink>

      <nav class="site-nav" aria-label="主导航">
        <template v-for="item in navItems" :key="item.to">
          <div v-if="item.groups?.length" class="site-nav__group group">
            <RouterLink :to="item.to" :class="desktopNavLinkClass" :aria-label="item.label">
              <component :is="item.icon" class="size-3.5 shrink-0" />
              <span>{{ item.label }}</span>
            </RouterLink>

            <div
              class="tool-dropdown invisible absolute top-full left-0 z-50 w-60 origin-top translate-y-1 scale-[0.98] pt-3 opacity-0 group-hover:visible group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:scale-100 group-focus-within:opacity-100"
            >
              <div class="site-tools-menu">
                <template v-for="groupItem in item.groups" :key="groupItem.to">
                  <RouterLink :to="groupItem.to" class="site-tools-menu__group" :aria-label="groupItem.label">
                    <component :is="groupItem.icon" class="size-3.5 shrink-0" />
                    {{ groupItem.label }}
                  </RouterLink>
                  <div class="site-tools-menu__children">
                    <RouterLink
                      v-for="child in groupItem.items"
                      :key="child.to"
                      :to="child.to"
                      class="site-tools-menu__item"
                      :aria-label="child.label"
                    >
                      <component :is="child.icon" class="size-3.5 shrink-0" />
                      {{ child.label }}
                    </RouterLink>
                  </div>
                </template>
              </div>
            </div>
          </div>

          <RouterLink v-else :to="item.to" :class="desktopNavLinkClass" :aria-label="item.label">
            <component :is="item.icon" class="size-3.5 shrink-0" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </template>
      </nav>

      <div class="site-header__actions">
        <MobileNav />
        <Button
          variant="ghost"
          size="icon"
          class="site-theme-toggle"
          :aria-label="theme === 'dark' ? '切换到浅色模式' : '切换到暗色模式'"
          @click="toggleTheme"
        >
          <Sun v-if="theme === 'dark'" class="size-4" />
          <Moon v-else class="size-4" />
        </Button>
      </div>
    </header>

    <div
      v-if="
        (nationalDayActive && isBannerVisible('national-day')) ||
        (midAutumnActive && isBannerVisible('mid-autumn')) ||
        (laborDayActive && isBannerVisible('labor-day'))
      "
      class="site-banners"
    >
      <NationalDayBanner
        v-if="nationalDayActive && isBannerVisible('national-day')"
        @close="dismissBanner('national-day')"
      />
      <MidAutumnBanner
        v-if="midAutumnActive && isBannerVisible('mid-autumn')"
        @close="dismissBanner('mid-autumn')"
      />
      <LaborDayBanner
        v-if="laborDayActive && isBannerVisible('labor-day')"
        @close="dismissBanner('labor-day')"
      />
    </div>

    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>

    <CookieConsentDialog />
  </div>
</template>

<style>
.site-frame {
  min-height: 100dvh;
}

.skip-link {
  position: fixed;
  top: 0.75rem;
  left: 50%;
  z-index: 100;
  border: 1px solid var(--primary);
  background: var(--popover);
  padding: 0.55rem 0.8rem;
  color: var(--foreground);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  transform: translate(-50%, -160%);
  transition: transform 160ms ease;
}

.skip-link:focus-visible {
  transform: translate(-50%, 0);
}

.site-header {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  z-index: 50;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: clamp(1rem, 3vw, 2.5rem);
  height: 4.25rem;
  border-bottom: 1px solid var(--border);
  background: color-mix(in srgb, var(--background) 92%, transparent);
  padding: 0 clamp(1rem, 4vw, 3rem);
  backdrop-filter: blur(18px);
}

.site-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  color: var(--foreground);
}

.site-brand:focus-visible,
.site-nav__link:focus-visible,
.site-tools-menu__group:focus-visible,
.site-tools-menu__item:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 3px;
}

.site-brand__mark {
  display: grid;
  place-items: center;
  width: 1.85rem;
  height: 1.85rem;
  border: 1px solid var(--primary);
  color: var(--primary);
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-style: italic;
  line-height: 1;
}

.site-brand__name {
  font-family: var(--font-display);
  font-size: 1.12rem;
  font-weight: 600;
  letter-spacing: -0.04em;
}

.site-nav {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: center;
  gap: 0.15rem;
}

.site-nav__group {
  position: relative;
}

.site-nav__link {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 1.45rem 0.65rem;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.035em;
  transition: color 160ms ease;
}

.site-nav__link::after {
  position: absolute;
  right: 0.65rem;
  bottom: -1px;
  left: 0.65rem;
  height: 2px;
  background: var(--primary);
  content: "";
  opacity: 0;
  transform: scaleX(0);
  transform-origin: left;
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.site-nav__link:hover,
.site-nav__link.router-link-active {
  color: var(--foreground);
}

.site-nav__link.router-link-active::after {
  opacity: 1;
  transform: scaleX(1);
}

.site-tools-menu {
  border: 1px solid var(--border);
  background: var(--popover);
  padding: 0.65rem;
}

.site-tools-menu__group,
.site-tools-menu__item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--muted-foreground);
  font-size: 0.72rem;
  font-weight: 600;
  transition:
    background-color 150ms ease,
    color 150ms ease,
    padding-left 150ms ease;
}

.site-tools-menu__group {
  padding: 0.45rem 0.55rem;
  color: var(--foreground);
  font-family: var(--font-mono);
  letter-spacing: 0.04em;
}

.site-tools-menu__children {
  display: flex;
  flex-direction: column;
  border-left: 1px solid var(--border);
  margin: 0 0 0.45rem 0.8rem;
  padding-left: 0.55rem;
}

.site-tools-menu__item {
  padding: 0.4rem 0.5rem;
}

.site-tools-menu__group:hover,
.site-tools-menu__item:hover,
.site-tools-menu__group.router-link-active,
.site-tools-menu__item.router-link-active {
  background: var(--muted);
  color: var(--primary);
}

.site-tools-menu__item:hover {
  padding-left: 0.7rem;
}

.site-header__actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.site-theme-toggle {
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--border);
  border-radius: 0;
  color: var(--primary);
}

.site-theme-toggle:hover {
  border-color: var(--primary);
  background: color-mix(in srgb, var(--primary) 8%, transparent);
}

.site-banners {
  display: flex;
  justify-content: center;
  padding-top: 5rem;
}

.tool-dropdown {
  transition-property: opacity, transform, scale;
  transition-duration: 180ms;
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}

@media (max-width: 1023px) {
  .site-header {
    grid-template-columns: auto 1fr auto;
  }

  .site-nav {
    display: none;
  }

  .site-brand__name {
    font-size: 1rem;
  }
}

@media (max-width: 420px) {
  .site-brand__name {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tool-dropdown,
  .site-nav__link,
  .site-nav__link::after,
  .site-tools-menu__group,
  .site-tools-menu__item {
    transition: none;
  }
}
</style>