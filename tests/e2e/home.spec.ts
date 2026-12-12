import { expect, test } from "./fixtures";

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
