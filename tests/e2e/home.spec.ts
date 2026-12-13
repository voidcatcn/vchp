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
