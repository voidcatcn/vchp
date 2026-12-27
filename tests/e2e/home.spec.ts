import { expect, test } from "./fixtures";
import { TOOL_STATS_STORAGE_KEY } from "../../src/lib/tool-recommendation";
import { toolItems } from "../../src/lib/tools";

const BASE = "http://127.0.0.1:4173";

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    {
      name: "cookie_consent",
      value: encodeURIComponent(
        JSON.stringify({ necessary: true, statistics: { umami: false, clarity: false } }),
      ),
      domain: "127.0.0.1",
      path: "/",
    },
  ]);
});

test("首页展示名称、格言和 Top3 工具列表", async ({ page }) => {
  await page.goto(BASE + "/");
  await expect(page.locator(".home-avatar")).toBeVisible();
  const items = page.locator(".guess-item");
  await expect(items).toHaveCount(3);
  const labels = await items.allInnerTexts();
  for (const label of labels) {
    expect(toolItems.some((tool) => tool.label === label.trim())).toBe(true);
  }
  const text = await page.locator("main.home-void").innerText();
  const allowedText = [
    "VoidCat",
    "开源即自由，自由即万物",
    "猜你想用",
    ...labels.map((label) => label.trim()),
  ];
  let remaining = text;
  for (const allowed of allowedText) remaining = remaining.replace(allowed, "");
  expect(remaining.trim()).toBe("");
});

test("桌面端主框架铺满视口且不留旧版空白带", async ({ page, isMobile }) => {
  test.skip(isMobile, "桌面端布局检查");
  await page.goto(BASE + "/");

  // 节气日会插入横幅；首页主框架检查先关闭横幅，避免日期相关高度影响断言。
  const closeSolarTerm = page.getByRole("button", { name: "关闭节气彩蛋" });
  if (await closeSolarTerm.isVisible()) {
    await closeSolarTerm.click();
    await expect(closeSolarTerm).toBeHidden();
  }

  const layout = await page.evaluate(() => {
    const app = document.querySelector("#app")!.getBoundingClientRect();
    const frame = document.querySelector(".site-frame")!.getBoundingClientRect();
    const main = document.querySelector(".site-main")!.getBoundingClientRect();
    return {
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      appLeft: app.left,
      appWidth: app.width,
      frameLeft: frame.left,
      frameWidth: frame.width,
      mainLeft: main.left,
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
    };
  });

  expect(layout.appLeft).toBe(0);
  expect(layout.appWidth).toBe(layout.viewportWidth);
  expect(layout.frameLeft).toBe(0);
  expect(layout.frameWidth).toBe(layout.viewportWidth);
  expect(layout.mainLeft).toBeCloseTo(172, 0);
  expect(layout.scrollWidth).toBe(layout.viewportWidth);
  expect(layout.scrollHeight).toBe(layout.viewportHeight);
});

test("点击 Top3 中的工具进入对应页面", async ({ page }) => {
  await page.goto(BASE + "/");
  const first = page.locator(".guess-item").first();
  const href = await first.getAttribute("href");
  expect(href).toMatch(/^\/tools\//);
  await first.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test("猜你想用按使用×2 + 访问×0.2 排序 Top3", async ({ page }) => {
  const target = toolItems[2]!;
  const other = toolItems[0]!;
  await page.addInitScript(
    ({ key, targetPath, otherPath }) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          [targetPath]: { uses: 1, visits: 0 },
          [otherPath]: { uses: 0, visits: 1 },
        }),
      );
    },
    { key: TOOL_STATS_STORAGE_KEY, targetPath: target.to, otherPath: other.to },
  );
  await page.goto(BASE + "/");
  await expect(page.locator(".guess-item").first()).toHaveAttribute("href", target.to);
  await expect(page.locator(".guess-item")).toHaveCount(3);
});

test("localStorage 被禁用时仍能渲染首页并切换主题", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(String(error)));
  await page.addInitScript(() => {
    Storage.prototype.getItem = function () {
      throw new DOMException("storage disabled", "SecurityError");
    };
    Storage.prototype.setItem = function () {
      throw new DOMException("storage disabled", "SecurityError");
    };
  });

  await page.goto(BASE + "/");
  await expect(page.locator(".home-avatar")).toBeVisible();
  await expect(page.locator("main.home-void").getByText("VoidCat").first()).toBeVisible();

  const wasDark = await page
    .locator("html")
    .evaluate((el) => el.classList.contains("dark"));
  await page
    .getByRole("button", { name: /切换到.*模式/ })
    .first()
    .click();
  await expect
    .poll(() => page.locator("html").evaluate((el) => el.classList.contains("dark")))
    .toBe(!wasDark);
  expect(pageErrors).toEqual([]);
});
