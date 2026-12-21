/**
 * App shell + 路由导航测试。
 *
 * 关注：首页渲染、底部导航、路由切换。
 * 注意：App.vue 用 <Transition mode="out-in"> 包裹 RouterView，
 *       happy-dom 不真正播放动画，但仍要走 onAfterEnter 钩子，
 *       单纯 flushPromises 不够；通过调 router.push 并多轮 nextTick
 *       等待过渡完成。
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter, RouterLink } from "vue-router";
import { nextTick } from "vue";
import { routes } from "vue-router/auto-routes";
import App from "@/App.vue";
import MobileNav from "@/components/MobileNav.vue";

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
});

async function mountAt(initialRoute: string) {
  const router = createRouter({ history: createMemoryHistory(), routes });
  await router.push(initialRoute);
  await router.isReady();
  const wrapper = mount(App, {
    global: { plugins: [router] },
    attachTo: document.body,
  });
  // 等 Transition 钩子完成
  await nextTick();
  await flushPromises();
  await nextTick();
  return { wrapper, router };
}

async function waitTransitionSettled() {
  // Transition mode="out-in" 至少两轮 nextTick（leave + enter）
  for (let i = 0; i < 5; i++) {
    await nextTick();
    await flushPromises();
  }
}

describe("App shell", () => {
  it("'/' 渲染 VoidCat 主页", async () => {
    const { wrapper } = await mountAt("/");
    expect(wrapper.text()).toContain("VoidCat");
    expect(wrapper.text()).toContain("开源即自由，自由即万物");
    expect(wrapper.text()).toContain("猜你想用");
  });

  it("'/' 包含底部导航的「主页」与「联系」链接", async () => {
    const { wrapper } = await mountAt("/");
    const labels = wrapper
      .findAll("nav a")
      .map((link) => link.attributes("aria-label"))
      .filter(Boolean);
    expect(labels).toContain("主页");
    expect(labels).toContain("联系");
  });

  it("桌面导航「工具」入口：可点击进总览，悬停子菜单包含全部工具链接", async () => {
    const { wrapper } = await mountAt("/");
    // 点击「工具」进入总览页
    const toolsLink = wrapper.find('a[href="/tools"]');
    expect(toolsLink.exists()).toBe(true);

    // 悬停子菜单按加密 / 转换两个分组分级展示
    for (const href of ["/tools/encryption", "/tools/conversion"]) {
      expect(wrapper.find(`a[href="${href}"]`).exists()).toBe(true);
    }
    // 七个工具链接常驻 DOM（显示/隐藏由悬停、焦点与路由状态控制）
    for (const href of [
      "/tools/encryption/hash",
      "/tools/encryption/symmetric",
      "/tools/encryption/asymmetric",
      "/tools/conversion/image",
      "/tools/conversion/video",
      "/tools/conversion/document",
      "/tools/conversion/lunar-calendar",
    ]) {
      expect(wrapper.find(`a[href="${href}"]`).exists()).toBe(true);
    }
  });

  it("路由切换后收起桌面工具子菜单", async () => {
    const { wrapper, router } = await mountAt("/");
    const group = wrapper.find(".rail-nav__group");
    const submenu = wrapper.find(".tool-dropdown");

    await group.trigger("mouseenter");
    expect(submenu.classes()).toContain("visible");

    await router.push("/tools");
    await nextTick();
    expect(submenu.classes()).toContain("invisible");
    expect(submenu.classes()).not.toContain("visible");
  });
  it("调 router.push('/contact') 切换到联系页面", async () => {
    const { wrapper, router } = await mountAt("/");
    await router.push("/contact");
    await waitTransitionSettled();
    expect(wrapper.text()).toContain("想和 VoidCat 说点什么");
  });
});

describe("移动端导航（MobileNav）", () => {
  it("渲染顶部导航按钮，带「打开导航菜单」无障碍标签", async () => {
    const { wrapper } = await mountAt("/");
    const trigger = wrapper.find('button[aria-label="打开导航菜单"]');
    expect(trigger.exists()).toBe(true);
  });

  it("点击按钮展开垂直导航菜单", async () => {
    const { wrapper } = await mountAt("/");
    await wrapper.find('button[aria-label="打开导航菜单"]').trigger("click");
    await nextTick();
    await flushPromises();

    const menu = wrapper.find('nav[aria-label="移动端主导航"]');
    expect(menu.exists()).toBe(true);
    const labels = menu.findAll("a").map((a) => a.text().trim());
    expect(labels).toEqual([
      "主页",
      "联系",
      "博客",
      "友链",
      "排名",
      "工具",
      "游戏",
      "设置",
    ]);
  });

  it("点击菜单项：链接指向对应路由并收起菜单", async () => {
    const { wrapper, router } = await mountAt("/");
    await wrapper.find('button[aria-label="打开导航菜单"]').trigger("click");
    await nextTick();
    await flushPromises();

    const menu = wrapper.find('nav[aria-label="移动端主导航"]');
    const link = menu.findAll("a").find((a) => a.text().includes("联系"))!;
    expect(link.attributes("href")).toBe("/contact");

    const contactLink = wrapper
      .findComponent(MobileNav)
      .findAllComponents(RouterLink)
      .find((item) => item.props("to") === "/contact")!;

    await vi.waitFor(async () => {
      await contactLink.trigger("click");
      await nextTick();
      expect(wrapper.find('nav[aria-label="移动端主导航"]').exists()).toBe(false);
    });
    expect(router.currentRoute.value.path).toBe("/contact");
  });

  it("点击菜单之外：菜单收起且导航不跳转", async () => {
    const { wrapper, router } = await mountAt("/");
    await wrapper.find('button[aria-label="打开导航菜单"]').trigger("click");
    await nextTick();
    await flushPromises();
    expect(wrapper.find('nav[aria-label="移动端主导航"]').exists()).toBe(true);

    wrapper
      .find('button[aria-label*="模式"]')
      .element.dispatchEvent(
        new PointerEvent("pointerdown", { bubbles: true, cancelable: true }),
      );
    await nextTick();
    await flushPromises();
    await nextTick();

    expect(wrapper.find('nav[aria-label="移动端主导航"]').exists()).toBe(false);
    expect(router.currentRoute.value.path).toBe("/");
  });
});
