import { expect, test } from "@playwright/test";

const CONSENT_COOKIE = encodeURIComponent(
  JSON.stringify({
    necessary: true,
    statistics: { umami: false, clarity: false },
  }),
);

test("检测到远端紧急更新后清理缓存并自动刷新", async ({ page, context }) => {
  await context.addCookies([
    {
      name: "cookie_consent",
      value: CONSENT_COOKIE,
      url: "http://127.0.0.1:4173",
    },
  ]);

  await page.goto("/");
  const currentVersion = await page.evaluate(async () => {
    const response = await fetch("/version.json", { cache: "no-store" });
    const manifest = (await response.json()) as { version: string };
    return manifest.version;
  });
  const emergencyVersion = `${currentVersion}-emergency`;

  await page.route("**/version.json*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ version: emergencyVersion }),
    }),
  );

  await page.evaluate(async () => {
    (window as Window & { __updateMarker?: boolean }).__updateMarker = true;
    await caches.open("emergency-test-cache");
  });

  const reloaded = page.waitForEvent("framenavigated", {
    predicate: (frame) => frame === page.mainFrame(),
  });
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await reloaded;
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(500);

  const state = await page.evaluate(async () => ({
    marker: (window as Window & { __updateMarker?: boolean }).__updateMarker,
    cacheKeys: await caches.keys(),
    reloadedVersion: sessionStorage.getItem("app:update-reload-version"),
  }));

  expect(state.marker).toBeUndefined();
  expect(state.cacheKeys).not.toContain("emergency-test-cache");
  expect(state.reloadedVersion).toBe(emergencyVersion);
});
