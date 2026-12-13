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

test("首页只展示名称、格言和猜你想用", async ({ page }) => {
  await page.goto(BASE + "/");
  await expect(page.locator(".home-avatar")).toBeVisible();
  const text = await page.locator("main.home-void").innerText();
  expect(text).toContain("VoidCat");
  expect(text).toContain("开源即自由，自由即万物");
  expect(text).toContain("猜你想用");
  expect(
    text
      .replace("VoidCat", "")
      .replace("开源即自由，自由即万物", "")
      .replace("猜你想用", "")
      .trim(),
  ).toBe("");
});
test("猜你想用进入一个随机工具页", async ({ page }) => {
  await page.goto(BASE + "/");
  await page.getByRole("button", { name: "猜你想用" }).click();
  await expect(page).toHaveURL(/\/tools\/[^/]+/);
});
test("猜你想用按使用×2 + 访问×0.2 选择最高分工具", async ({ page }) => {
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
  await page.getByRole("button", { name: "猜你想用" }).click();
  await expect(page).toHaveURL(new RegExp(`${target.to}$`));
});
