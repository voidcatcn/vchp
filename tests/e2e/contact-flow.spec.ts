/**
 * 完整联系页 E2E 流程（桌面浏览器）。
 *
 * 路径：首页 → 联系 → 打开对话框 → 错答 → 正解 → 复制 → mailto
 *
 * Chromium 使用真实剪贴板权限；WebKit / Firefox 通过包装 navigator.clipboard.writeText
 * 捕获实际写入内容。移动端跳过完整流程。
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

test.describe("联系页流程", () => {
  test.skip(({ isMobile }) => isMobile === true, "移动端不跑完整联系流程");

  // 完整流程涉及多次 page navigation + 异步解密，移动 webkit 启动慢，30s 不够
  test.describe.configure({ mode: "default", timeout: 60_000 });

  test("完整流程：首页 → 联系 → 验证 → 复制", async ({ page, context, browserName }) => {
    const canReadClipboard = browserName === "chromium";
    if (canReadClipboard) {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    } else {
      await page.addInitScript(() => {
        const clipboard = navigator.clipboard;
        if (!clipboard?.writeText) return;
        const original = clipboard.writeText.bind(clipboard);
        Object.defineProperty(window, "__copiedText", {
          configurable: true,
          writable: true,
          value: "",
        });
        clipboard.writeText = async (text: string) => {
          await original(text);
          (window as Window & { __copiedText?: string }).__copiedText = text;
        };
      });
    }

    // 1. 首页
    await page.goto("/");
    await expect(page).toHaveTitle(/VoidCat/);
    await expect(page.getByText("VoidCat").first()).toBeVisible();

    // 2. 导航到联系页
    await page.getByRole("link", { name: /联系/ }).click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(page.getByText("想和 VoidCat 说点什么")).toBeVisible();

    // 3. 打开验证对话框
    await page.getByRole("button", { name: /解密所有/ }).click();
    await expect(page.getByText("人机验证")).toBeVisible();

    // 4. 错答 '3'
    const input = page.locator('input[inputmode="numeric"]');
    await input.fill("3");
    await page.locator("form").evaluate((f) => (f as HTMLFormElement).requestSubmit());
    await expect(page.getByText("答案不对哦")).toBeVisible();

    // 5. 正解 '2'，明文显示
    await input.fill("2");
    await page.locator("form").evaluate((f) => (f as HTMLFormElement).requestSubmit());
    await expect(page.getByText(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)).toBeVisible();
    await expect(page.getByRole("button", { name: /微信/ })).toContainText(/\S/);

    // 6. 复制 Email
    await page.getByRole("button", { name: /Email/ }).click();
    await expect(page.getByText("已复制")).toBeVisible();
    const clip = canReadClipboard
      ? await page.evaluate(() => navigator.clipboard.readText())
      : await page.evaluate(
          () => (window as Window & { __copiedText?: string }).__copiedText ?? "",
        );
    expect(clip).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  });

  test("公开卡片（GitHub）无需验证：点击直接跳转 GitHub", async ({ page }) => {
    await page.goto("/contact");
    const githubLink = page.getByRole("link", { name: /GitHub/ });
    await expect(githubLink).toHaveAttribute("href", "https://github.com/voidcatcn");
    await expect(githubLink).toHaveAttribute("target", "_blank");
    await expect(githubLink).toHaveAttribute("rel", "noopener noreferrer");
  });
});
