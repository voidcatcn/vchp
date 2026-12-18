/**
 * 移动端响应式回归测试（仅 mobile-iphone-se 375×667）。
 *
 * 保护 commit ff13632 修复的 contact 对话框输入框溢出问题：
 * - input 宽度不能超出视口
 * - 页面不能出现横向滚动
 * - 提交按钮可见
 */
import { expect, test } from "./fixtures";
// 预置 cookie 同意状态（统计开启）：避免 Cookie 选择弹窗遮挡交互
// （弹窗自身流程由 tests/e2e/cookie-consent.spec.ts 覆盖）
test.beforeEach(async ({ context }) => {
  await context.addCookies([
    {
      name: "cookie_consent",
      value: encodeURIComponent(
        JSON.stringify({ necessary: true, statistics: { umami: true, clarity: true } }),
      ),
      domain: "127.0.0.1",
      path: "/",
    },
  ]);
});

test.describe("移动端响应式", () => {
  // 断言依赖 375 视口宽度；desktop project 视口 1280+ 必然失败。
  // 用 isMobile 限制只在 mobile-iphone-se project 跑。
  test("触屏设备不初始化 WebGL 装饰层", async ({ page, isMobile }) => {
    test.skip(!isMobile, "仅在 mobile 视口运行");
    await page.goto("/");
    await page.waitForTimeout(1500);

    expect(await page.locator("canvas").count()).toBe(0);
  });

  test("博客页长标题在移动端保持单行", async ({ page, isMobile }) => {
    test.skip(!isMobile, "仅在 mobile 视口运行");
    await page.goto("/posts");
    await page.evaluate(() => document.fonts.ready);

    const metrics = await page.locator(".void-page-header h1").evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        height: element.getBoundingClientRect().height,
        lineHeight: Number.parseFloat(style.lineHeight),
      };
    });

    expect(metrics.height).toBeLessThan(metrics.lineHeight * 1.5);
  });

  test("联系页单列卡片间距保持一致", async ({ page, isMobile }) => {
    test.skip(!isMobile, "仅在 mobile 视口运行（375px 断言）");
    await page.goto("/contact");

    const cards = page.locator("[data-contact-card]");
    await expect(cards).toHaveCount(3);
    const boxes = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom };
      }),
    );
    const gaps = boxes.slice(1).map((box, index) => box.top - boxes[index].bottom);
    for (const gap of gaps) {
      expect(Math.abs(gap - gaps[0])).toBeLessThanOrEqual(1);
    }
  });

  test("文章宽表格在移动端内部横向滚动且不裁切正文", async ({ page, isMobile }) => {
    test.skip(!isMobile, "仅在 mobile 视口运行（375px 断言）");
    await page.goto("/posts/ai-agent");

    const scrollers = page.locator(".table-scroll");
    await expect(scrollers).toHaveCount(2);
    const metrics = await scrollers.nth(1).evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      right: element.getBoundingClientRect().right,
      viewport: window.innerWidth,
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
    }));

    expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth);
    expect(metrics.right).toBeLessThanOrEqual(metrics.viewport);
    expect(metrics.pageOverflow).toBe(false);
  });

  test("联系页对话框输入框在 375px 视口下不溢出", async ({ page, isMobile }) => {
    test.skip(!isMobile, "仅在 mobile 视口运行（375px 断言）");
    await page.goto("/contact");
    await page.getByRole("button", { name: /解密所有/ }).click();

    const input = page.locator('input[inputmode="numeric"]');
    await expect(input).toBeVisible();

    const box = await input.boundingBox();
    expect(box).not.toBeNull();
    // input 必须在视口宽度内
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(375);

    // 页面不应有横向滚动
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflows).toBe(false);

    // 提交按钮可见
    await expect(page.getByRole("button", { name: /提交/ })).toBeVisible();
  });
});
