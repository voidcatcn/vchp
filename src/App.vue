<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { RouterLink, RouterView, useRoute } from "vue-router";
import { Button } from "@/components/ui/button";
import { Sun, Moon } from "@lucide/vue";
import MobileNav from "@/components/MobileNav.vue";
import NationalDayBanner from "@/components/NationalDayBanner.vue";
import MidAutumnBanner from "@/components/MidAutumnBanner.vue";
import LaborDayBanner from "@/components/LaborDayBanner.vue";
import {
  applyMidAutumnClass,
  applySolarTermTheme,
  getActiveSolarTerm,
  isLaborDayActive,
  isMidAutumnActive,
  isNationalDayActive,
} from "@/lib/festival";
import { navItems } from "@/lib/nav";
import { useBannerSettings } from "@/composables/useBannerSettings";
import { useThemePreset } from "@/composables/useThemePreset";
import { useSiteVersion } from "@/composables/useSiteVersion";
import { useCookieConsent } from "@/composables/useCookieConsent";
import { useAppUpdate } from "@/composables/useAppUpdate";
import { siteConfig } from "virtual:site-config";
import { isTestRuntime } from "@/lib/runtime";

const SilkBackground = defineAsyncComponent(
  () => import("@/components/inspira/bg-silk/SilkBackground.vue"),
);
const FluidCursor = defineAsyncComponent(
  () => import("@/components/inspira/fluid-cursor/FluidCursor.vue"),
);
const CookieConsentDialog = defineAsyncComponent(
  () => import("@/components/CookieConsentDialog.vue"),
);
const SolarTermBanner = defineAsyncComponent(
  () => import("@/components/SolarTermBanner.vue"),
);

const THEME_KEY = "theme";
type Theme = "dark" | "light";

function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // 隐私模式或用户禁用存储时，回退到系统配色。
  }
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
  try {
    localStorage.setItem(THEME_KEY, val);
  } catch {
    // 存储不可用时仅保留本次会话主题。
  }
});

const { preset: themePreset } = useThemePreset();
const { version: siteVersion } = useSiteVersion();
const isLegacy = computed(() => siteVersion.value === "legacy");
const { isVisible: isBannerVisible, dismiss: dismissBanner } = useBannerSettings();
const { open: cookieDialogOpen, needsPrompt: needsCookiePrompt } = useCookieConsent();
const appUpdate = useAppUpdate();
const nationalDayActive = isNationalDayActive();
const laborDayActive = isLaborDayActive();
const solarTerm = getActiveSolarTerm();
const solarTermVisible = computed(
  () => solarTerm !== null && isBannerVisible("solar-term", solarTerm.dateKey),
);

watch(
  () => solarTermVisible.value,
  (visible) => applySolarTermTheme(visible ? solarTerm : null),
  { immediate: true },
);

function dismissSolarTerm() {
  if (solarTerm) dismissBanner("solar-term", solarTerm.dateKey);
}

const midAutumnActive = ref(false);
onMounted(async () => {
  // 关闭中秋横幅时不请求外部农历 API；非中秋月份由 festival.ts 的日期窗口短路。
  if (!isBannerVisible("mid-autumn")) return;
  const active = await isMidAutumnActive();
  midAutumnActive.value = active;
  applyMidAutumnClass(active);
});

const cookieDialogRequested = ref(false);
let cookiePromptTimer: number | undefined;
let cookiePromptLoadListener: (() => void) | undefined;

function cancelCookiePrompt() {
  if (cookiePromptTimer !== undefined) {
    window.clearTimeout(cookiePromptTimer);
    cookiePromptTimer = undefined;
  }
  if (cookiePromptLoadListener) {
    window.removeEventListener("load", cookiePromptLoadListener);
    cookiePromptLoadListener = undefined;
  }
}

function scheduleCookiePrompt() {
  if (!needsCookiePrompt || cookieDialogRequested.value) return;
  const show = () => {
    cookiePromptTimer = window.setTimeout(() => {
      cookiePromptTimer = undefined;
      cookieDialogRequested.value = true;
    }, 700);
  };
  if (document.readyState === "complete") {
    show();
  } else {
    cookiePromptLoadListener = () => {
      cookiePromptLoadListener = undefined;
      show();
    };
    window.addEventListener("load", cookiePromptLoadListener, { once: true });
  }
}

watch(cookieDialogOpen, (isOpen) => {
  if (!isOpen) return;
  cookieDialogRequested.value = true;
  cancelCookiePrompt();
});

const railLinkClass = "rail-link";
const route = useRoute();
const openToolGroup = ref<string | null>(null);

function openToolsGroup(path: string) {
  openToolGroup.value = path;
}

function closeToolsGroup(path?: string) {
  if (path && openToolGroup.value !== path) return;
  openToolGroup.value = null;
}

function onToolsGroupFocusOut(event: FocusEvent, path: string) {
  const group = event.currentTarget as HTMLElement | null;
  const next = event.relatedTarget;
  if (group && next instanceof Node && group.contains(next)) return;
  closeToolsGroup(path);
}

watch(
  () => route.fullPath,
  () => closeToolsGroup(),
);

// 装饰性 WebGL 只在桌面精细指针设备、页面加载完成且首屏稳定后启用；
// 触屏设备不创建 WebGL 上下文，改用已有 --void-sky 渐变背景。
const effectsReady = ref(false);
let effectsScheduled = false;
let effectsTimeout: number | undefined;
let loadListener: (() => void) | undefined;

function cancelScheduledEffects() {
  if (effectsTimeout !== undefined) {
    window.clearTimeout(effectsTimeout);
    effectsTimeout = undefined;
  }
  if (loadListener) {
    window.removeEventListener("load", loadListener);
    loadListener = undefined;
  }
}

function scheduleEffects() {
  if (isTestRuntime || effectsScheduled || isLegacy.value) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
    .connection;
  if (reduceMotion || connection?.saveData) return;

  effectsScheduled = true;
  const enable = () => {
    if (isLegacy.value) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    effectsReady.value = true;
  };
  const queueEnable = () => {
    effectsTimeout = window.setTimeout(enable, 700);
  };

  if (document.readyState === "complete") {
    queueEnable();
  } else {
    loadListener = () => {
      loadListener = undefined;
      queueEnable();
    };
    window.addEventListener("load", loadListener, { once: true });
  }
}

onMounted(() => {
  appUpdate.start();
  scheduleEffects();
  scheduleCookiePrompt();
});

onBeforeUnmount(() => {
  appUpdate.stop();
  cancelScheduledEffects();
  cancelCookiePrompt();
});

watch(isLegacy, (legacy) => {
  if (legacy || effectsReady.value) return;
  effectsScheduled = false;
  scheduleEffects();
});
</script>

<template>
  <div
    class="site-frame"
    :data-theme-preset="themePreset"
    :data-site-version="siteVersion"
  >
    <a href="#main-content" class="skip-link">跳到主要内容</a>

    <div class="site-silk" aria-hidden="true">
      <SilkBackground
        v-if="effectsReady && !isLegacy"
        :hue="0"
        :saturation="1"
        :brightness="1"
        :speed="0.35"
        :frame-rate="24"
        :pixel-ratio="0.5"
        :interactive="false"
      />
    </div>
    <FluidCursor
      v-if="effectsReady && !isLegacy"
      class="site-fluid-cursor z-[1]"
      :sim-resolution="96"
      :dye-resolution="512"
      :capture-resolution="320"
      :density-dissipation="5.8"
      :velocity-dissipation="2.5"
      :pressure-iterations="10"
      :curl="2.4"
      :splat-radius="0.13"
      :splat-force="3000"
      :color-update-speed="7"
      :shading="true"
      :transparent="true"
    />

    <aside v-if="!isLegacy" class="site-rail" aria-label="VoidCat 系统导航">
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
          <div
            v-if="item.groups?.length"
            class="rail-nav__group"
            @mouseenter="openToolsGroup(item.to)"
            @mouseleave="closeToolsGroup(item.to)"
            @focusin="openToolsGroup(item.to)"
            @focusout="onToolsGroupFocusOut($event, item.to)"
          >
            <RouterLink
              :to="item.to"
              :class="railLinkClass"
              :aria-label="item.label"
              @click="closeToolsGroup(item.to)"
            >
              <component :is="item.icon" class="size-4 shrink-0" />
              <span>{{ item.label }}</span>
            </RouterLink>

            <div
              class="tool-dropdown absolute top-0 left-full z-50 w-64 origin-left pl-3"
              :class="
                openToolGroup === item.to
                  ? 'visible translate-x-0 scale-100 opacity-100'
                  : 'invisible translate-x-1 scale-[0.98] opacity-0'
              "
            >
              <div class="site-tools-menu">
                <template v-for="groupItem in item.groups" :key="groupItem.to">
                  <RouterLink
                    :to="groupItem.to"
                    class="site-tools-menu__group"
                    :aria-label="groupItem.label"
                    @click="closeToolsGroup(item.to)"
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
                      @click="closeToolsGroup(item.to)"
                    >
                      <component :is="child.icon" class="size-3.5 shrink-0" />
                      {{ child.label }}
                    </RouterLink>
                  </div>
                </template>
              </div>
            </div>
          </div>

          <RouterLink
            v-else
            :to="item.to"
            :class="railLinkClass"
            :aria-label="item.label"
          >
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

    <header v-if="!isLegacy" class="site-mobile-bar">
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

    <Button
      v-if="isLegacy"
      variant="outline"
      size="icon"
      class="legacy-theme-toggle"
      :aria-label="theme === 'dark' ? '切换到浅色模式' : '切换到暗色模式'"
      @click="toggleTheme"
    >
      <Sun v-if="theme === 'dark'" class="size-4" />
      <Moon v-else class="size-4" />
    </Button>

    <div class="site-main" :class="{ 'site-main--legacy': isLegacy }">
      <div
        v-if="
          (nationalDayActive && isBannerVisible('national-day')) ||
          (midAutumnActive && isBannerVisible('mid-autumn')) ||
          (laborDayActive && isBannerVisible('labor-day')) ||
          solarTermVisible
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
        <SolarTermBanner
          v-if="solarTermVisible && solarTerm"
          :term="solarTerm"
          @close="dismissSolarTerm"
        />
      </div>

      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </div>

    <nav v-if="isLegacy" class="legacy-dock" aria-label="旧版主导航">
      <RouterLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="legacy-dock__link"
        :aria-label="item.label"
      >
        <component :is="item.icon" class="size-4 shrink-0" />
        <span class="legacy-dock__label">{{ item.label }}</span>
      </RouterLink>
    </nav>

    <CookieConsentDialog v-if="cookieDialogRequested" />
  </div>
</template>

<style>
/* ===== Legacy site version ===== */
html.version-legacy.theme-void body {
  background-color: #08040e;
  background-image:
    radial-gradient(
      circle at 12% 18%,
      rgb(255 255 255 / 0.95) 0 0.7px,
      rgb(253 186 116 / 0.88) 1.6px,
      transparent 9px
    ),
    radial-gradient(
      circle at 78% 14%,
      rgb(255 255 255 / 0.98) 0 0.8px,
      rgb(196 181 253 / 0.9) 1.8px,
      transparent 10px
    ),
    radial-gradient(circle at 91% 44%, rgb(253 186 116 / 0.76) 1.4px, transparent 8px),
    radial-gradient(circle at 29% 63%, rgb(233 213 255 / 0.86) 1.6px, transparent 8px),
    radial-gradient(circle at 67% 84%, rgb(253 186 116 / 0.7) 1.4px, transparent 7px),
    linear-gradient(155deg, #050109 0%, #0d0518 54%, #10061e 100%);
  background-attachment: fixed;
}

html.version-legacy.theme-void:not(.dark) body {
  background-color: #f5efe7;
  background-image:
    radial-gradient(
      circle at 12% 18%,
      rgb(255 255 255 / 0.9) 1.6px,
      rgb(253 186 116 / 0.5) 4px,
      transparent 9px
    ),
    radial-gradient(circle at 78% 14%, rgb(196 181 253 / 0.55) 1.8px, transparent 10px),
    radial-gradient(circle at 91% 44%, rgb(253 186 116 / 0.45) 1.4px, transparent 8px),
    linear-gradient(155deg, #fbf7f2 0%, #f2e9f3 54%, #fff8ef 100%);
}

.legacy-theme-toggle {
  position: fixed;
  top: 1rem;
  right: 1rem;
  z-index: 60;
  width: 2.5rem;
  height: 2.5rem;
  border: 1px solid color-mix(in srgb, var(--border) 70%, transparent);
  border-radius: 9999px !important;
  background: color-mix(in srgb, var(--card) 66%, transparent);
  color: var(--foreground);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
}

.legacy-dock {
  position: fixed;
  bottom: 1rem;
  left: 50%;
  z-index: 60;
  display: flex;
  max-width: calc(100vw - 1rem);
  align-items: center;
  gap: 0.25rem;
  overflow-x: auto;
  border: 1px solid color-mix(in srgb, var(--border) 74%, transparent);
  border-radius: 9999px;
  background: color-mix(in srgb, var(--card) 78%, transparent);
  padding: 0.42rem;
  transform: translateX(-50%);
  -webkit-backdrop-filter: blur(18px);
  backdrop-filter: blur(18px);
}

.legacy-dock__link {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 0.4rem;
  border-radius: 9999px;
  padding: 0.52rem 0.8rem;
  color: var(--muted-foreground);
  font-size: 0.8rem;
  font-weight: 600;
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.legacy-dock__link:hover {
  background: var(--muted);
  color: var(--foreground);
}

.legacy-dock__link.router-link-active {
  background: var(--primary);
  color: var(--primary-foreground);
}

.site-main--legacy {
  margin-left: 0;
  padding: 1.25rem 1rem 7rem;
}

html.version-legacy .void-page-shell {
  min-height: auto;
  padding: 0.5rem 0 1rem;
}

html.version-legacy .void-page-shell__content {
  align-items: center;
  gap: 1.45rem;
  max-width: 64rem;
}

html.version-legacy .void-page-header {
  align-items: center;
  flex-direction: column;
  border: 0;
  background: transparent;
  clip-path: none;
  padding: 0 0 1rem;
  text-align: center;
}

html.version-legacy .void-page-header__main {
  align-items: center;
}

html.version-legacy .void-page-header__heading {
  align-items: center;
  flex-direction: column;
}

html.version-legacy .void-page-header__icon {
  display: none;
}

html.version-legacy .void-page-header h1 {
  font-family: var(--font-sans);
  font-size: clamp(2.35rem, 5vw, 3.5rem);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1;
  text-align: center;
}

html.version-legacy .void-page-header p {
  margin-inline: auto;
  text-align: center;
}

html.version-legacy .void-page-header__actions {
  width: auto;
  justify-content: center;
}

html.version-legacy .void-page-back {
  align-self: center;
}

html.version-legacy .void-panel {
  border-color: var(--border) !important;
  border-radius: 1rem !important;
  background: color-mix(in srgb, var(--card) 82%, transparent) !important;
  clip-path: none !important;
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
}

html.version-legacy .void-panel--interactive:hover {
  transform: translateY(-2px) !important;
}

html.version-legacy .home-os {
  min-height: auto;
  align-items: flex-start;
  padding: 0.5rem 0 1rem;
}

html.version-legacy .os-home {
  display: flex;
  max-width: 60rem;
  flex-direction: column;
  align-items: center;
  gap: 1.25rem;
}

html.version-legacy .os-home__core {
  order: -1;
  justify-content: center;
  padding: 0;
}

html.version-legacy .logo-core {
  width: 12rem;
}

html.version-legacy .logo-core__ring {
  display: none;
}

html.version-legacy .logo-core__frame {
  width: 100%;
  overflow: hidden;
  border: 2px solid color-mix(in srgb, var(--border) 72%, transparent);
  border-radius: 50%;
  background: var(--card);
  padding: 0.35rem;
  clip-path: none;
}

html.version-legacy .logo-core__image {
  border-radius: 50%;
}

html.version-legacy .os-home__copy {
  align-items: center;
}

html.version-legacy .home-title {
  color: var(--foreground);
  font-family: var(--font-sans);
  font-size: clamp(2.8rem, 5vw, 4rem);
  font-weight: 500;
  letter-spacing: -0.035em;
  line-height: 1.05;
  text-align: center;
}

html.version-legacy .home-title__cat {
  color: var(--foreground);
}

html.version-legacy .home-motto {
  border-left: 0;
  padding-left: 0;
  font-family: var(--font-sans);
  font-size: 1rem;
  letter-spacing: 0;
  text-align: center;
}

html.version-legacy .guess-panel {
  width: min(100%, 32rem);
  margin-top: 1.25rem;
}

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
  opacity: 0.36;
}

html:not(.dark) .site-fluid-cursor {
  opacity: 0.18;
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
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--border);
  background: var(--popover);
  padding: 0.65rem;
  scrollbar-color: var(--border) transparent;
  scrollbar-width: thin;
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
  z-index: 2;
  min-height: 100dvh;
  margin-left: 10.75rem;
}

.site-main.site-main--legacy {
  margin-left: 0;
  padding: 1.25rem 1rem 7rem;
}

.site-banners {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0.75rem 1rem 0;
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
  position: fixed;
  top: 1rem;
  left: calc(10.75rem - 1rem);
  width: min(25rem, calc(100vw - 9.75rem));
  height: calc(100dvh - 2rem);
  padding: 0 0 0 1rem;
  box-sizing: border-box;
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
    -webkit-backdrop-filter: blur(18px);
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

@media (max-width: 1023px) {
  .site-main.site-main--legacy {
    padding-top: 1.25rem;
  }
}

@media (max-width: 640px) {
  .legacy-dock {
    right: 0.5rem;
    bottom: 0.75rem;
    left: 0.5rem;
    max-width: none;
    justify-content: space-between;
    transform: none;
  }

  .legacy-dock__link {
    flex: 1;
    justify-content: center;
    padding: 0.68rem;
  }

  .legacy-dock__label {
    display: none;
  }
}
</style>
