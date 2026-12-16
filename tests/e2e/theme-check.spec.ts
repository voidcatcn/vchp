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

test("只保留 VoidCat 主题，旧主题值迁移为 Void", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme-preset", "endfield"));
  await page.goto(BASE + "/about");

  const classes = await page.evaluate(() => document.documentElement.className);
  expect(classes).toContain("theme-void");
  expect(classes).not.toContain("theme-endfield");
  expect(classes).not.toContain("theme-liquid-glass");
  await expect(page.getByText("Rice")).toHaveCount(0);
  await expect(page.getByText("Liquid Glass")).toHaveCount(0);
  await expect(page.getByText("Endfield")).toHaveCount(0);
});

test("旧版本 / 新版本可双向切换并持久化", async ({ page }) => {
  await page.goto(BASE + "/about");

  await page.getByRole("radio", { name: "切换到旧版本" }).click();
  await expect(page.locator("html")).toHaveClass(/version-legacy/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/version-legacy/);

  await page.getByRole("radio", { name: "切换到新版本" }).click();
  await expect(page.locator("html")).not.toHaveClass(/version-legacy/);
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/version-legacy/);
});