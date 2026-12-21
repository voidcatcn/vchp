/**
 * 二十四节气彩蛋 E2E。
 *
 * 覆盖：节气当日自动触发、URL 指定节气预览、节气笺内容、关闭后主题清理。
 */
import { expect, test } from "./fixtures";
import { mockDate } from "./helpers";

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

test("立春当日：自动应用当令色板、显示节气横幅并展开节气笺", async ({ page }) => {
  await mockDate(page, 2026, 1, 4); // 2026-02-04
  await page.goto(BASE + "/");

  await expect(page.locator("html")).toHaveClass(/egg-solar-term/);
  await expect(page.locator("html")).toHaveAttribute("data-solar-term", "lichun");
  const accent = await page
    .locator("html")
    .evaluate((el) => getComputedStyle(el).getPropertyValue("--solar-accent").trim());
  expect(accent).toContain("oklch");

  const trigger = page.getByRole("button", { name: "展开立春节气笺" });
  await expect(trigger).toBeVisible();
  await expect(page.getByText("东风解冻，春气始建")).toBeVisible();

  await trigger.click();
  await expect(page.getByRole("heading", { name: "立春" })).toBeVisible();
  await expect(page.getByText("一候", { exact: true })).toBeVisible();
  await expect(page.getByText("东风解冻", { exact: true })).toBeVisible();
  await expect(page.getByText("节气小事")).toBeVisible();
  await expect(page.locator(".solar-term-sheet__term.is-current")).toContainText("立春");

  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "立春" })).toBeHidden();

  await page.getByRole("button", { name: "关闭节气彩蛋" }).click();
  await expect(page.locator("html")).not.toHaveClass(/egg-solar-term/);
  await expect(page.locator("html")).not.toHaveAttribute("data-solar-term");
  await expect(trigger).toHaveCount(0);
});

test("任意日期通过 ?egg=cn_jieqi_dongzhi 预览冬至", async ({ page }) => {
  await mockDate(page, 2026, 0, 1); // 2026-01-01
  await page.goto(BASE + "/?egg=cn_jieqi_dongzhi");

  await expect(page.locator("html")).toHaveClass(/egg-solar-term/);
  await expect(page.locator("html")).toHaveAttribute("data-solar-term", "dongzhi");
  const trigger = page.getByRole("button", { name: "展开冬至节气笺" });
  await expect(trigger).toBeVisible();
  await expect(page.getByText("日南至，一阳来复")).toBeVisible();
  await trigger.click();
  await expect(page.getByRole("heading", { name: "冬至" })).toBeVisible();
  await expect(page.getByText("2026年12月22日")).toBeVisible();
});

test("设置页可关闭并重新启用二十四节气彩蛋", async ({ page }) => {
  await mockDate(page, 2026, 1, 4);
  await page.goto(BASE + "/about?egg=cn_jieqi_lichun");

  const toggle = page.getByRole("switch", { name: "二十四节气彩蛋横幅开关" });
  await expect(toggle).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/egg-solar-term/);

  await toggle.click();
  await expect(page.locator("html")).not.toHaveClass(/egg-solar-term/);
  await expect(page.locator(".solar-term-banner")).toHaveCount(0);

  await toggle.click();
  await expect(page.locator("html")).toHaveClass(/egg-solar-term/);
  await expect(page.getByRole("button", { name: "展开立春节气笺" })).toHaveCount(1);
});

test("非节气日且无参数：不触发节气主题与横幅", async ({ page }) => {
  await mockDate(page, 2026, 2, 15); // 2026-03-15
  await page.goto(BASE + "/");

  await expect(page.locator("html")).not.toHaveClass(/egg-solar-term/);
  await expect(page.locator("html")).not.toHaveAttribute("data-solar-term");
  await expect(page.getByRole("button", { name: /展开.*节气笺/ })).toHaveCount(0);
});
