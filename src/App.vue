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
import { siteConfig } from "virtual:site-config";
import SilkBackground from "@/components/inspira/bg-silk/SilkBackground.vue";
import FluidCursor from "@/components/inspira/fluid-cursor/FluidCursor.vue";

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

const railLinkClass = "rail-link";

const motionAllowed = ref(
  typeof window === "undefined" ||
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
);</script>

<template>
  <div class="site-frame" :data-theme-preset="themePreset">
    <a href="#main-content" class="skip-link">跳到主要内容</a>

    <div class="site-silk" aria-hidden="true">
      <SilkBackground
        v-if="motionAllowed"
        :hue="0"
        :saturation="1"
        :brightness="1"
        :speed="0.35"
        :frame-rate="30"
        :pixel-ratio="0.75"
        :interactive="false"
      />
    </div>
    <FluidCursor
      v-if="motionAllowed"
      class="site-fluid-cursor z-[45]"
      :sim-resolution="96"
      :dye-resolution="720"
      :capture-resolution="384"
      :density-dissipation="4.2"
      :velocity-dissipation="1.8"
      :pressure-iterations="16"
      :curl="5"
      :splat-radius="0.18"
      :splat-force="5200"
      :color-update-speed="12"
      :shading="true"
      :transparent="true"
    />

    <aside class="site-rail" aria-label="VoidCat 系统导航">
      <RouterLink to="/" class="rail-brand" aria-label="VoidCat 主页">
        <img
          :src="siteConfig.ogImage"
          alt="VoidCat logo"
          class="rail-brand__logo"
          width="48"
          height="48"
          decoding="async"
        />
        <span class="rail-brand__name">VoidCat</span>
      </RouterLink>

      <nav class="rail-nav" aria-label="主导航">
        <template v-for="item in navItems" :key="item.to">
          <div v-if="item.groups?.length" class="rail-nav__group group">
            <RouterLink :to="item.to" :class="railLinkClass" :aria-label="item.label">
              <component :is="item.icon" class="size-4 shrink-0" />
              <span>{{ item.label }}</span>
            </RouterLink>

            <div
              class="tool-dropdown invisible absolute top-0 left-full z-50 w-64 origin-left translate-x-1 scale-[0.98] pl-3 opacity-0 group-hover:visible group-hover:translate-x-0 group-hover:scale-100 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-x-0 group-focus-within:scale-100 group-focus-within:opacity-100"
            >
              <div class="site-tools-menu">
                <template v-for="groupItem in item.groups" :key="groupItem.to">
                  <RouterLink
                    :to="groupItem.to"
                    class="site-tools-menu__group"
                    :aria-label="groupItem.label"
                  >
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

          <RouterLink v-else :to="item.to" :class="railLinkClass" :aria-label="item.label">
            <component :is="item.icon" class="size-4 shrink-0" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </template>
      </nav>

      <div class="rail-system">
        <Button
          variant="ghost"
          class="rail-theme-toggle"
          :aria-label="theme === 'dark' ? '切换到浅色模式' : '切换到暗色模式'"
          @click="toggleTheme"
        >
          <Sun v-if="theme === 'dark'" class="size-4" />
          <Moon v-else class="size-4" />
          <span>{{ theme === "dark" ? "浅色模式" : "暗色模式" }}</span>
        </Button>
      </div>
    </aside>

    <header class="site-mobile-bar">
      <RouterLink to="/" class="mobile-brand" aria-label="VoidCat 主页">
        <img
          :src="siteConfig.ogImage"
          alt="VoidCat logo"
          class="mobile-brand__logo"
          width="36"
          height="36"
          decoding="async"
        />
        <span>VoidCat</span>
      </RouterLink>

      <div class="site-mobile-bar__actions">
        <MobileNav />
        <Button
          variant="ghost"
          size="icon"
          class="mobile-theme-toggle"
          :aria-label="theme === 'dark' ? '切换到浅色模式' : '切换到暗色模式'"
          @click="toggleTheme"
        >
          <Sun v-if="theme === 'dark'" class="size-4" />
          <Moon v-else class="size-4" />
        </Button>
      </div>
    </header>

    <div class="site-main">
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
    </div>

    <CookieConsentDialog />
  </div>
</template>

<style>
.site-frame {
  position: relative;
  min-height: 100dvh;
  overflow-x: clip;
  isolation: isolate;
}

.site-silk {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  opacity: 0.16;
  mix-blend-mode: screen;
}

.site-silk > * {
  pointer-events: none;
}

html:not(.dark) .site-silk {
  opacity: 0.08;
  mix-blend-mode: multiply;
}

.site-fluid-cursor {
  opacity: 0.7;
  mix-blend-mode: screen;
}

html:not(.dark) .site-fluid-cursor {
  opacity: 0.34;
  mix-blend-mode: multiply;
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
  transform: translate(-50%, -180%);
  transition: transform 160ms ease;
}

.skip-link:focus-visible {
  transform: translate(-50%, 0);
}

.site-rail {
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 60;
  display: flex;
  width: 10.75rem;
  flex-direction: column;
  border-right: 1px solid var(--border);
  background:
    linear-gradient(180deg, rgb(89 200 255 / 0.045), transparent 28%),
    color-mix(in srgb, var(--background) 96%, var(--card));
  padding: 1rem 0.9rem 0.9rem;
}

.rail-brand {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.55rem;
  color: var(--foreground);
}

.rail-brand__logo {
  width: 3.25rem;
  height: 3.25rem;
  border: 1px solid color-mix(in srgb, var(--brand-blue) 38%, var(--border));
  object-fit: cover;
  filter: saturate(0.9) contrast(1.06);
}

.rail-brand__name {
  font-family: var(--font-sans);
  font-size: 0.95rem;
  font-weight: 750;
  letter-spacing: -0.025em;
}

.rail-nav {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  gap: 0.12rem;
  margin-top: 1.3rem;
  overflow-y: auto;
}

.rail-nav__group {
  position: relative;
}

.rail-link {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  border-left: 2px solid transparent;
  padding: 0.72rem 0.65rem;
  color: var(--muted-foreground);
  font-size: 0.82rem;
  font-weight: 650;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease,
    padding-left 160ms ease;
}

.rail-link svg {
  color: var(--brand-blue);
}

.rail-link:hover,
.rail-link.router-link-active {
  border-left-color: var(--primary);
  background: color-mix(in srgb, var(--primary) 8%, transparent);
  color: var(--foreground);
  padding-left: 0.72rem;
}

.rail-system {
  border-top: 1px solid var(--border);
  margin-top: 0.8rem;
  padding-top: 0.75rem;
}

.rail-theme-toggle,
.mobile-theme-toggle {
  height: 2.75rem;
  border: 1px solid var(--border);
  border-radius: 0;
  color: var(--primary);
  background: transparent;
}

.rail-theme-toggle {
  width: 100%;
  justify-content: flex-start;
  gap: 0.5rem;
  padding-inline: 0.65rem;
  font-size: 0.76rem;
  font-weight: 650;
}

.mobile-theme-toggle {
  width: 2.75rem;
}

.rail-theme-toggle:hover,
.mobile-theme-toggle:hover {
  border-color: var(--primary);
  background: color-mix(in srgb, var(--primary) 8%, transparent);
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

.site-mobile-bar {
  display: none;
}

.site-main {
  position: relative;
  z-index: 1;
  min-height: 100dvh;
  margin-left: 10.75rem;
}

.site-banners {
  display: flex;
  justify-content: center;
  padding-top: 0.75rem;
}

.rail-brand:focus-visible,
.rail-link:focus-visible,
.site-tools-menu__group:focus-visible,
.site-tools-menu__item:focus-visible,
.mobile-brand:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 3px;
}

.tool-dropdown {
  transition-property: opacity, transform, scale;
  transition-duration: 180ms;
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}


@media (max-width: 1023px) {
  .site-rail {
    display: none;
  }

  .site-mobile-bar {
    position: fixed;
    top: 0;
    right: 0;
    left: 0;
    z-index: 60;
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 4.25rem;
    border-bottom: 1px solid var(--border);
    background: color-mix(in srgb, var(--background) 92%, transparent);
    padding: 0 1rem;
    backdrop-filter: blur(18px);
  }

  .mobile-brand {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    color: var(--foreground);
    font-family: var(--font-sans);
    font-size: 1rem;
    font-weight: 750;
    letter-spacing: -0.025em;
  }

  .mobile-brand__logo {
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid color-mix(in srgb, var(--brand-blue) 38%, var(--border));
    object-fit: cover;
  }

  .site-mobile-bar__actions {
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }

  .site-main {
    margin-left: 0;
    padding-top: 4.25rem;
  }

  .site-banners {
    padding-top: 0.75rem;
  }
}

@media (max-width: 420px) {
  .mobile-brand span {
    display: none;
  }
}

@media (hover: none), (pointer: coarse) {
  .site-fluid-cursor {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-silk,
  .site-fluid-cursor {
    display: none;
  }

  .tool-dropdown,
  .rail-link,
  .site-tools-menu__group,
  .site-tools-menu__item {
    transition: none;
  }
}
</style>