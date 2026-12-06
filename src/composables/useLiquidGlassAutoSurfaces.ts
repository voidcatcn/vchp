import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { onBeforeUnmount, watch } from "vue";
import DomGlassPortals, {
  type AutoGlassHost,
} from "@/components/liquid-glass-bridge/react/DomGlassPortals";
import { useThemePreset } from "@/composables/useThemePreset";
import { isTestRuntime } from "@/lib/runtime";

const SKIP_ANCESTORS =
  "button,a,input,textarea,select,label,[data-glass-host],[data-liquid-glass-control],[data-liquid-glass-skip]";

/**
 * 将原版 GlassLayer 挂到普通卡片/弹层宿主上。
 * 只处理尚未被原版组件覆盖的表面，避免玻璃叠玻璃。
 */
export function useLiquidGlassAutoSurfaces() {
  const { preset } = useThemePreset();
  let observer: MutationObserver | null = null;
  let root: Root | null = null;
  let mount: HTMLDivElement | null = null;
  let frame = 0;
  let hosts: AutoGlassHost[] = [];
  let nextId = 0;
  const ids = new WeakMap<HTMLElement, string>();
  const active = new Set<HTMLElement>();

  function isCandidate(element: HTMLElement) {
    const className = element.getAttribute("class") ?? "";
    if (element.matches("[data-glass-host][data-auto-glass]")) return true;
    if (element.closest("[data-glass-host]")) return false;
    if (element.closest(SKIP_ANCESTORS) && !element.matches("nav")) return false;
    if (element.querySelector(":scope > [data-glass-host]")) return false;
    return (
      element.matches("nav") ||
      className.includes("bg-card") ||
      className.includes("bg-popover")
    );
  }

  function applyHosts() {
    if (!root) return;
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[class*="bg-card"], [class*="bg-popover"], nav',
      ),
    ).filter(isCandidate);

    for (const element of elements) {
      if (active.has(element)) continue;
      let id = ids.get(element);
      if (!id) {
        id = "liquid-auto-" + nextId++;
        ids.set(element, id);
      }
      element.dataset.autoGlass = "";
      element.dataset.glassHost = "";
      active.add(element);
    }

    hosts = elements.map((element) => ({
      id: ids.get(element)!,
      element,
    }));
    root.render(createElement(DomGlassPortals, { hosts }));

    requestAnimationFrame(() => {
      for (const host of hosts) {
        const canvas = host.element.querySelector<HTMLElement>(":scope > canvas");
        if (canvas && host.element.firstElementChild !== canvas) {
          host.element.insertBefore(canvas, host.element.firstElementChild);
        }
      }
    });
  }

  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(applyHosts);
  }

  function stop() {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    observer = null;
    if (root) root.render(createElement(DomGlassPortals, { hosts: [] }));
    for (const element of active) {
      delete element.dataset.autoGlass;
      delete element.dataset.glassHost;
      delete element.dataset.glassReady;
      delete element.dataset.glassTone;
    }
    active.clear();
    hosts = [];
  }

  function start() {
    if (observer) return;
    mount ||= document.createElement("div");
    if (!mount.isConnected) {
      mount.style.display = "contents";
      document.body.appendChild(mount);
    }
    root ||= createRoot(mount);
    observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    schedule();
  }

  watch(
    preset,
    (value) => {
      if (!isTestRuntime && value === "liquid-glass") start();
      else stop();
    },
    { immediate: true, flush: "post" },
  );

  onBeforeUnmount(() => {
    stop();
    root?.unmount();
    root = null;
    mount?.remove();
    mount = null;
  });
}
