import { createApp } from "vue";
import { createRouter, createWebHistory } from "vue-router";
import { routes } from "vue-router/auto-routes";
import { createHead } from "@unhead/vue/client";
import { recordToolUse, recordToolVisit } from "@/lib/tool-recommendation";
import App from "./App.vue";
import {
  applyLaborDayClass,
  applyMidAutumnClass,
  applyNationalDayClass,
  isMidAutumnParamActive,
} from "@/lib/festival";

import "./assets/index.css";

const router = createRouter({
  history: createWebHistory(),
  routes,
});

let trackedToolUsePath = "";
router.afterEach((to) => {
  recordToolVisit(to.path);
  trackedToolUsePath = "";
});

// 工具页内首次交互计为一次“使用”，导航与弹窗交互不计入。
document.addEventListener(
  "pointerdown",
  (event) => {
    const path = router.currentRoute.value.path;
    if (!path.startsWith("/tools/") || trackedToolUsePath === path) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || !target.closest("main") || target.closest("nav, [role='dialog']")) {
      return;
    }
    if (!target.closest("button, input, textarea, select, a[download]")) return;
    recordToolUse(path);
    trackedToolUsePath = path;
  },
  true,
);

const head = createHead();

// 国庆彩蛋：日期或 ?egg=cn_birthday 命中时给 <html> 打上 egg-cn-birthday class。
// 挂在 mount 之前，保证渲染/水合时主题样式已就位（首屏防闪烁由 index.html 内联脚本兜底）。
applyNationalDayClass();
applyLaborDayClass();

// 中秋彩蛋：参数命中同步生效（日期命中需异步调香港天文台农历 API，由 App.vue 处理）
if (isMidAutumnParamActive()) applyMidAutumnClass(true);

// 纯客户端渲染（SPA）：静态 HTML 为空壳，无需 SSR/hydrate。
createApp(App).use(router).use(head).mount("#app");
