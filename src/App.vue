<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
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

const ambientRef = ref<HTMLElement | null>(null);
const clickRippleRef = ref<HTMLElement | null>(null);
let pointerEnabled = false;
let pointerRaf = 0;
let hasPointer = false;
let lastPointerX = 0;
let lastPointerY = 0;
let pendingX = 0;
let pendingY = 0;
let pendingAngle = 0;
let pendingWake = 0;
let wakeTimer: ReturnType<typeof setTimeout> | undefined;

function applyPointer() {
  const ambient = ambientRef.value;
  if (ambient) {
    ambient.style.setProperty("--pointer-x", `${pendingX}px`);
    ambient.style.setProperty("--pointer-y", `${pendingY}px`);
    ambient.style.setProperty("--pointer-angle", `${pendingAngle}deg`);
    ambient.style.setProperty("--wake-strength", pendingWake.toFixed(2));
  }
  pointerRaf = 0;
}

function handlePointerMove(event: PointerEvent) {
  if (!pointerEnabled || event.pointerType === "touch") return;

  const dx = event.clientX - lastPointerX;
  const dy = event.clientY - lastPointerY;
  const distance = Math.hypot(dx, dy);

  if (!hasPointer) {
    hasPointer = true;
    pendingWake = 0;
  } else if (distance > 0.6) {
    pendingAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
    pendingWake = Math.min(0.9, Math.max(0.14, distance / 28));
  }

  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
  pendingX = event.clientX;
  pendingY = event.clientY;

  if (!pointerRaf) pointerRaf = requestAnimationFrame(applyPointer);

  clearTimeout(wakeTimer);
  wakeTimer = setTimeout(() => {
    ambientRef.value?.style.setProperty("--wake-strength", "0");
  }, 140);
}

function handlePointerDown(event: PointerEvent) {
  if (!pointerEnabled || event.pointerType === "touch") return;
  const ripple = clickRippleRef.value;
  if (!ripple) return;

  ripple.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`;
  ripple.classList.remove("is-active");
  void ripple.offsetWidth;
  ripple.classList.add("is-active");
}

function hidePointer() {
  ambientRef.value?.style.setProperty("--wake-strength", "0");
}

onMounted(() => {
  pointerEnabled = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!pointerEnabled) return;

  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  window.addEventListener("pointerdown", handlePointerDown, { passive: true });
  document.addEventListener("pointerleave", hidePointer);
  window.addEventListener("blur", hidePointer);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(pointerRaf);
  clearTimeout(wakeTimer);
  window.removeEventListener("pointermove", handlePointerMove);
  window.removeEventListener("pointerdown", handlePointerDown);
  document.removeEventListener("pointerleave", hidePointer);
  window.removeEventListener("blur", hidePointer);
});
</script>

<template>
  <div class="site-frame" :data-theme-preset="themePreset">
    <a href="#main-content" class="skip-link">跳到主要内容</a>

    <div ref="ambientRef" class="site-ambient" aria-hidden="true">
      <div class="site-ambient__flow" />
      <span class="site-ambient__orb site-ambient__orb--blue" />
      <span class="site-ambient__orb site-ambient__orb--violet" />
      <span class="site-ambient__orb site-ambient__orb--orange" />
      <div class="site-ambient__pointer" />
      <div class="site-ambient__wake" />
      <div class="site-ambient__ripple" />
      <div ref="clickRippleRef" class="site-ambient__click-ripple" />
    </div>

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

.site-ambient {
  --pointer-x: 50vw;
  --pointer-y: 50vh;
  --ambient-blend: screen;
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  opacity: 0.9;
  pointer-events: none;
}

html:not(.dark) .site-ambient {
  --ambient-blend: multiply;
  opacity: 0.48;
}

.site-ambient__flow {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 130vmax;
  height: 130vmax;
  margin: -65vmax;
  border-radius: 50%;
  background: conic-gradient(
    from 0deg,
    transparent 0deg 15deg,
    rgb(88 200 255 / 0.16) 40deg,
    transparent 80deg,
    rgb(139 108 207 / 0.14) 140deg,
    transparent 190deg,
    rgb(255 122 54 / 0.13) 235deg,
    transparent 290deg,
    rgb(88 200 255 / 0.12) 340deg,
    transparent 360deg
  );
  -webkit-mask-image: radial-gradient(
    circle,
    transparent 0 28%,
    black 42%,
    black 58%,
    transparent 74%
  );
  mask-image: radial-gradient(
    circle,
    transparent 0 28%,
    black 42%,
    black 58%,
    transparent 74%
  );
  mix-blend-mode: var(--ambient-blend);
  opacity: 0.8;
  will-change: transform;
  animation: ambient-spin 38s linear infinite;
}

.site-ambient__orb {
  position: absolute;
  display: block;
  border-radius: 50%;
  mix-blend-mode: var(--ambient-blend);
  will-change: transform;
}

.site-ambient__orb--blue {
  top: -18%;
  right: -10%;
  width: min(46vw, 52rem);
  aspect-ratio: 1;
  background: radial-gradient(circle, rgb(88 200 255 / 0.22), transparent 68%);
  animation: ambient-float-a 22s ease-in-out infinite alternate;
}

.site-ambient__orb--violet {
  bottom: -24%;
  left: -14%;
  width: min(52vw, 60rem);
  aspect-ratio: 1;
  background: radial-gradient(circle, rgb(139 108 207 / 0.2), transparent 68%);
  animation: ambient-float-b 27s ease-in-out infinite alternate;
}

.site-ambient__orb--orange {
  top: 32%;
  left: 46%;
  width: min(30vw, 36rem);
  aspect-ratio: 1;
  background: radial-gradient(circle, rgb(255 122 54 / 0.15), transparent 68%);
  animation: ambient-float-c 20s ease-in-out infinite alternate;
}

.site-ambient__pointer {
  position: absolute;
  top: 0;
  left: 0;
  width: 34rem;
  height: 34rem;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgb(88 200 255 / 0.14),
    rgb(139 108 207 / 0.07) 38%,
    transparent 68%
  );
  mix-blend-mode: var(--ambient-blend);
  transform: translate3d(
    calc(var(--pointer-x) - 17rem),
    calc(var(--pointer-y) - 17rem),
    0
  );
  will-change: transform;
}

.site-ambient__wake {
  position: absolute;
  top: 0;
  left: 0;
  width: 28rem;
  height: 8rem;
  border-radius: 50%;
  background: radial-gradient(
    ellipse at 88% 50%,
    rgb(88 200 255 / 0.27),
    rgb(139 108 207 / 0.13) 38%,
    transparent 72%
  );
  opacity: var(--wake-strength, 0);
  pointer-events: none;
  mix-blend-mode: var(--ambient-blend);
  transform: translate3d(
      calc(var(--pointer-x) - 28rem),
      calc(var(--pointer-y) - 4rem),
      0
    )
    rotate(var(--pointer-angle, 0deg));
  transform-origin: 100% 50%;
  transition: opacity 120ms ease;
  will-change: transform, opacity;
}

.site-ambient__ripple {
  position: absolute;
  top: 0;
  left: 0;
  width: 18rem;
  height: 18rem;
  border-radius: 48% 52% 58% 42% / 45% 48% 52% 55%;
  background:
    radial-gradient(
      ellipse at 46% 48%,
      transparent 0 22%,
      rgb(88 200 255 / 0.2) 24%,
      transparent 28%
    ),
    radial-gradient(
      ellipse at 53% 51%,
      transparent 0 36%,
      rgb(139 108 207 / 0.15) 39%,
      transparent 44%
    ),
    radial-gradient(
      ellipse at 50% 50%,
      transparent 0 51%,
      rgb(255 122 54 / 0.11) 54%,
      transparent 60%
    );
  -webkit-backdrop-filter: saturate(1.24) brightness(1.08) blur(0.6px);
  backdrop-filter: saturate(1.24) brightness(1.08) blur(0.6px);
  -webkit-mask-image: radial-gradient(circle, black 0 56%, transparent 74%);
  mask-image: radial-gradient(circle, black 0 56%, transparent 74%);
  opacity: 0.72;
  pointer-events: none;
  mix-blend-mode: var(--ambient-blend);
  transform: translate3d(
    calc(var(--pointer-x) - 9rem),
    calc(var(--pointer-y) - 9rem),
    0
  );
  will-change: transform;
}

.site-ambient__click-ripple {
  position: absolute;
  top: 0;
  left: 0;
  width: 5rem;
  height: 5rem;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    transparent 0 52%,
    rgb(88 200 255 / 0.34) 56%,
    transparent 64%,
    transparent 71%,
    rgb(255 122 54 / 0.18) 75%,
    transparent 81%
  );
  opacity: 0;
  pointer-events: none;
  mix-blend-mode: var(--ambient-blend);
  will-change: transform, scale, opacity;
}

.site-ambient__click-ripple.is-active {
  animation: water-click-ripple 760ms cubic-bezier(0.2, 0.7, 0.2, 1) forwards;
}

html:not(.dark) .site-ambient__ripple {
  opacity: 0.52;
}

@keyframes water-click-ripple {
  0% {
    opacity: 0.85;
    scale: 0.2;
  }
  100% {
    opacity: 0;
    scale: 3.2;
  }
}
@keyframes ambient-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes ambient-float-a {
  to {
    transform: translate3d(-4vw, 5vh, 0) scale(1.08);
  }
}

@keyframes ambient-float-b {
  to {
    transform: translate3d(5vw, -4vh, 0) scale(1.06);
  }
}

@keyframes ambient-float-c {
  to {
    transform: translate3d(-5vw, -5vh, 0) scale(1.12);
  }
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
  .site-ambient__wake,
  .site-ambient__ripple,
  .site-ambient__click-ripple {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-ambient__flow,
  .site-ambient__orb,
  .site-ambient__click-ripple {
    animation: none;
  }

  .site-ambient__wake,
  .site-ambient__ripple {
    display: none;
  }

  .tool-dropdown,
  .rail-link,
  .site-tools-menu__group,
  .site-tools-menu__item {
    animation: none;
    transition: none;
  }
}
</style>