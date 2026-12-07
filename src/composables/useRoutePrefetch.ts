/**
 * 路由 chunk 预取（导航悬停 / 聚焦）。
 *
 * 页面组件按路由懒加载；仅在用户明确指向目标导航时预取该路由 chunk，
 * 避免空闲时批量下载全部页面、浪费移动端流量和主线程资源。
 */
import type { RouteRecordRaw } from "vue-router";
import { routes } from "vue-router/auto-routes";

const warmed = new Set<string>();

/** 从路由记录取懒加载器（eager 页面为组件对象，无 loader，跳过） */
function routeLoader(record: RouteRecordRaw): (() => Promise<unknown>) | null {
  const loader = record.components?.default;
  return typeof loader === "function" ? (loader as () => Promise<unknown>) : null;
}

function loadByPath(path: string): void {
  if (warmed.has(path)) return;
  warmed.add(path);
  const stack: RouteRecordRaw[] = [...routes];
  while (stack.length) {
    const record = stack.pop()!;
    if (record.path === path) {
      const loader = routeLoader(record);
      if (loader) void loader();
      return;
    }
    if (record.children) stack.push(...record.children);
  }
}

export function useRoutePrefetch() {
  return {
    /** 导航悬停 / 聚焦时预取目标路由 chunk（幂等） */
    prefetchRoute: loadByPath,
  };
}
