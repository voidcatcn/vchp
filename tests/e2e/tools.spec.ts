/**
 * /tools 工具页 E2E 测试。
 *
 * 覆盖：
 * - 桌面端：悬停导航「工具」出现纵向子菜单，点击直达工具页
 * - 移动端：悬浮菜单包含「工具」入口
 * - 各工具页：哈希计算、对称/非对称真实加解密往返、随机转盘等
 */
import { expect, test } from "./fixtures";
// 预置 cookie 同意状态（统计开启）：避免 Cookie 选择弹窗遮挡交互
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

test.describe("工具页入口", () => {
  test("桌面端：悬停「工具」弹出纵向子菜单并可点击进入", async ({ page, isMobile }) => {
    test.skip(isMobile, "桌面端专属交互（移动端用悬浮菜单）");
    await page.goto("/");

    const toolsLink = page.getByRole("link", { name: "工具" });
    await expect(toolsLink).toBeVisible();
    await toolsLink.hover();

    const submenu = page.locator(".tool-dropdown");
    await expect(submenu).toBeVisible();
    const menuText = (await submenu.textContent()) ?? "";
    for (const label of [
      "单向加密",
      "加密",
      "转换",
      "对称加密",
      "非对称加密",
      "图片转换",
      "视频转换",
      "文档转换",
    ]) {
      expect(menuText).toContain(label);
    }

    const firstItem = submenu.locator('a[href="/tools/encryption/hash"]');
    const viewport = page.viewportSize();
    expect(viewport).not.toBeNull();
    const menuBox = await submenu.boundingBox();
    expect(menuBox).not.toBeNull();
    expect(menuBox!.x).toBeGreaterThanOrEqual(0);
    expect(menuBox!.y).toBeGreaterThanOrEqual(0);
    expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(viewport!.width);
    expect(menuBox!.y + menuBox!.height).toBeLessThanOrEqual(viewport!.height);

    const hitInsideMenu = await firstItem.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const hit = document.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      );
      return Boolean(hit?.closest(".tool-dropdown"));
    });
    expect(hitInsideMenu).toBe(true);

    await toolsLink.hover();
    await expect(submenu).toBeVisible();
    await firstItem.click();
    await expect(page).toHaveURL(/\/tools\/encryption\/hash$/);
    await expect(submenu).toBeHidden();
  });

  test("桌面端：进入工具总览页后详细导航自动收起", async ({ page, isMobile }) => {
    test.skip(isMobile, "桌面端专属交互（移动端用悬浮菜单）");
    await page.goto("/");

    const toolsLink = page.getByRole("link", { name: "工具" });
    const submenu = page.locator(".tool-dropdown");
    await toolsLink.hover();
    await expect(submenu).toBeVisible();
    await toolsLink.click();
    await expect(page).toHaveURL(/\/tools$/);
    await expect(submenu).toBeHidden();
  });

  test("移动端：悬浮菜单包含「工具」入口并指向总览页", async ({ page, isMobile }) => {
    test.skip(!isMobile, "移动端专属交互");
    await page.goto("/");
    await page.getByRole("button", { name: "打开导航菜单" }).click();

    const toolsLink = page.getByRole("link", { name: "工具" });
    await expect(toolsLink).toBeVisible();
    await expect(toolsLink).toHaveAttribute("href", "/tools");
    await toolsLink.click();
    await expect(page).toHaveURL(/\/tools$/);
  });
});

test.describe("旧地址兼容", () => {
  test("旧 /tools/hash 自动跳转到新的加密分组地址", async ({ page }) => {
    await page.goto("/tools/hash");
    await expect(page).toHaveURL(/\/tools\/encryption\/hash$/, { timeout: 10_000 });
  });
});

test.describe("工具页功能", () => {
  test("总览页展示加密 / 转换两个分组卡片", async ({ page }) => {
    await page.goto("/tools");
    await expect(page.getByRole("heading", { name: "工具" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^加密/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /^转换/ })).toBeVisible();
    await page.getByRole("link", { name: /^加密/ }).click();
    await expect(page).toHaveURL(/\/tools\/encryption$/);
    await expect(page.getByRole("link", { name: /^单向加密/ })).toBeVisible();
  });

  test("单向加密：上传文件计算 SHA-256", async ({ page }) => {
    await page.goto("/tools/encryption/hash");
    await page.getByRole("radio", { name: "文件" }).click();
    await page.locator('input[aria-label="选择要处理的文件"]').setInputFiles({
      name: "hello.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("abc"),
    });
    await expect(page.locator('textarea[aria-label*="SHA-256"]')).toHaveValue(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    await expect(page.getByText("hello.txt")).toBeVisible();
  });

  test("单向加密：SHA-256 计算正确", async ({ page }) => {
    await page.goto("/tools/encryption/hash");
    await page.locator("textarea").first().fill("abc");
    await expect(page.locator('textarea[aria-label*="SHA-256"]')).toHaveValue(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  test("对称加密：上传文件加密后可用同一密码解密", async ({ page }) => {
    await page.goto("/tools/encryption/symmetric");
    await page.getByRole("radio", { name: "文件" }).click();
    await page.locator('input[aria-label="选择要处理的文件"]').setInputFiles({
      name: "note.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("文件加密内容喵～"),
    });
    await page.locator('input[type="password"]').fill("hunter2");
    await page.getByRole("button", { name: "加密", exact: true }).click();

    const ciphertext = page.locator('textarea[aria-label="加密结果"]');
    await expect(ciphertext).toBeVisible();
    const payload = await ciphertext.inputValue();
    expect(payload.startsWith("v2:argon2id:AES-256-GCM:")).toBe(true);

    await page.locator('textarea[placeholder*="粘贴本工具生成的密文"]').fill(payload);
    await page.getByRole("button", { name: "解密", exact: true }).click();
    await expect(page.locator('textarea[aria-label="解密结果"]')).toHaveValue(
      "文件加密内容喵～",
    );
  });

  test("对称加密：上传密文文件后自动解密", async ({ page }) => {
    await page.goto("/tools/encryption/symmetric");
    const plaintext = "上传密文文件解密喵～";
    await page.locator('input[type="password"]').fill("hunter2");
    await page.locator("textarea").first().fill(plaintext);
    await page.getByRole("button", { name: "加密", exact: true }).click();
    const payload = await page.locator('textarea[aria-label="加密结果"]').inputValue();

    // 模拟接收方只有密文文件：重新加载后直接上传
    await page.goto("/tools/encryption/symmetric");
    await page.locator('input[type="password"]').fill("hunter2");
    await page.locator('input[aria-label="上传密文文件"]').setInputFiles({
      name: "secret.enc",
      mimeType: "text/plain",
      buffer: Buffer.from(payload, "utf8"),
    });
    await expect(page.locator('textarea[aria-label="解密结果"]')).toHaveValue(plaintext);
  });

  test("对称加密：加密后可用同一密码解密", async ({ page }) => {
    await page.goto("/tools/encryption/symmetric");
    const plaintext = "猫娘工程师的机密喵～ 42";
    await page.locator('input[type="password"]').fill("hunter2");
    await page.locator("textarea").first().fill(plaintext);
    await page.getByRole("button", { name: "加密", exact: true }).click();

    const ciphertext = page.locator('textarea[aria-label="加密结果"]');
    await expect(ciphertext).toBeVisible();
    const payload = await ciphertext.inputValue();
    expect(payload.startsWith("v2:argon2id:AES-256-GCM:")).toBe(true);

    await page.locator('textarea[placeholder*="粘贴本工具生成的密文"]').fill(payload);
    await page.getByRole("button", { name: "解密", exact: true }).click();
    await expect(page.locator('textarea[aria-label="解密结果"]')).toHaveValue(plaintext);
  });

  test("非对称加密：生成密钥对后公钥加密、私钥解密", async ({ page }) => {
    await page.goto("/tools/encryption/asymmetric");
    const plaintext = "公钥加密私钥解密喵～";
    await page.getByRole("button", { name: /生成密钥对/ }).click();

    const publicPem = page.locator('textarea[placeholder*="SPKI PEM"]');
    const privatePem = page.locator('textarea[placeholder*="PKCS#8 PEM"]');
    await expect(publicPem).toHaveValue(/-----BEGIN PUBLIC KEY-----/);
    await expect(privatePem).toHaveValue(/-----BEGIN PRIVATE KEY-----/);

    await page.locator('textarea[placeholder*="输入要加密的明文"]').fill(plaintext);
    await page.getByRole("button", { name: "加密", exact: true }).click();
    const ciphertext = page.locator('textarea[aria-label="公钥加密结果"]');
    await expect(ciphertext).toBeVisible();
    const payload = await ciphertext.inputValue();
    expect(payload.length).toBeGreaterThan(0);

    await page.locator('textarea[placeholder*="粘贴本工具生成的密文"]').fill(payload);
    await page.getByRole("button", { name: "解密", exact: true }).click();
    await expect(page.locator('textarea[aria-label="私钥解密结果"]')).toHaveValue(
      plaintext,
    );
  });
});

test.describe("转换工具页", () => {
  test("图片转换：PNG → JPEG 本地转换并出现下载按钮", async ({ page }) => {
    await page.goto("/tools/conversion/image");
    await page.locator('input[aria-label="选择要处理的文件"]').setInputFiles({
      name: "pixel.png",
      mimeType: "image/png",
      // 1×1 透明 PNG
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        "base64",
      ),
    });
    // shadcn Select：点击触发器打开下拉 → 点击 JPEG 选项
    await page.locator('[aria-label="输出格式"]').click();
    await page.locator('[role="option"]', { hasText: "JPEG" }).first().click();
    await page.getByRole("button", { name: "转换", exact: true }).click();

    await expect(page.getByText(/转换成功/)).toBeVisible();
    await expect(page.getByRole("button", { name: "下载", exact: true })).toBeVisible();
  });

  test("视频转换：页面渲染并展示文件入口", async ({ page }) => {
    await page.goto("/tools/conversion/video");
    await expect(page.getByRole("heading", { name: "视频转换" })).toBeVisible();
    await expect(page.getByText("点击选择文件")).toBeVisible();
  });

  test("文档转换：页面渲染并展示双向入口", async ({ page }) => {
    await page.goto("/tools/conversion/document");
    await expect(page.getByRole("heading", { name: "文档转换" })).toBeVisible();
    await expect(page.getByRole("radio", { name: /Markdown → DOCX/ })).toBeVisible();
    await expect(page.getByRole("radio", { name: /DOCX → Markdown/ })).toBeVisible();
  });

  test("农历公历转换：公历闰月换算并支持反向转换", async ({ page, isMobile }) => {
    await page.goto("/tools/conversion/lunar-calendar");
    await expect(page.getByRole("heading", { name: "农历公历转换" })).toBeVisible();

    if (isMobile) {
      await page.waitForTimeout(100);
      const navState = await page.locator(".tool-mobile-nav").evaluate((nav) => {
        const active = nav.querySelector<HTMLElement>(".router-link-active");
        if (!active) return null;
        const navRect = nav.getBoundingClientRect();
        const activeRect = active.getBoundingClientRect();
        return {
          left: activeRect.left,
          right: activeRect.right,
          navLeft: navRect.left,
          navRight: navRect.right,
          scrollLeft: nav.scrollLeft,
        };
      });
      expect(navState).not.toBeNull();
      expect(navState!.scrollLeft).toBeGreaterThan(0);
      expect(navState!.left).toBeGreaterThanOrEqual(navState!.navLeft - 1);
      expect(navState!.right).toBeLessThanOrEqual(navState!.navRight + 1);
    }

    await page.getByRole("button", { name: "公历日期" }).click();
    await page.getByLabel("选择年份").selectOption("2020");
    await page.getByLabel("选择月份").selectOption("5");
    await page.getByRole("button", { name: "2020年5月23日 星期六", exact: true }).click();
    const lunarSide = page.locator(".calendar-result__side--lunar");
    await expect(lunarSide).toContainText("庚子年");
    await expect(lunarSide).toContainText("闰四月初一");

    await page.getByRole("button", { name: "公历日期" }).click();
    await page.getByLabel("选择年份").selectOption("1900");
    await page.getByLabel("选择月份").selectOption("1");
    await expect(
      page.getByRole("button", { name: "1900年1月30日 星期二", exact: true }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "1900年1月31日 星期三", exact: true }),
    ).toBeEnabled();
    await page.keyboard.press("Escape");

    await page.getByRole("radio", { name: "农历 → 公历" }).click();
    await expect(page.getByLabel("农历年份")).toHaveValue("2020");
    await expect(page.getByRole("checkbox", { name: "闰月" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await expect(page.locator(".calendar-result__side--solar")).toContainText(
      "2020年5月23日",
    );

    await page.getByLabel("农历年份").fill("2023");
    await page.getByLabel("农历月份").selectOption("2");
    await page.getByRole("checkbox", { name: "闰月" }).click();
    await page.getByLabel("农历日期").selectOption("1");
    await expect(page.locator(".calendar-result__side--solar")).toContainText(
      "2023年3月22日",
    );
  });
});

test.describe("网络工具页", () => {
  test("CIDR 展开：生产环境 Rust wasm 引擎批处理展开", async ({ page }) => {
    await page.goto("/tools/network/cidr");
    await page.getByLabel("CIDR 列表").fill("192.168.1.0/30\n10.0.0.128/29");
    await page.getByRole("button", { name: "展开", exact: true }).click();
    const out = page.locator('textarea[aria-label="CIDR 展开结果"]');
    await expect(out).toBeVisible({ timeout: 10_000 });
    const value = await out.inputValue();
    expect(value).toContain("192.168.1.0");
    expect(value).toContain("192.168.1.3");
    expect(value).toContain("10.0.0.135");
    await expect(page.getByText("Rust wasm 引擎")).toBeVisible();
  });

  test("IP 归属页渲染", async ({ page }) => {
    await page.goto("/tools/network/ip");
    await expect(page.getByRole("heading", { name: "IP 归属" })).toBeVisible();
    await expect(page.locator("textarea").first()).toBeVisible();
  });

  test("本地 Ping 页渲染", async ({ page }) => {
    await page.goto("/tools/network/ping");
    await expect(page.getByRole("heading", { name: "本地 Ping" })).toBeVisible();
    await expect(page.locator("textarea").first()).toBeVisible();
  });

  test("本地测速页渲染", async ({ page }) => {
    await page.goto("/tools/network/speedtest");
    await expect(page.getByRole("heading", { name: "本地测速" })).toBeVisible();
    await expect(page.locator('input[type="url"]').first()).toBeVisible();
  });

  test("证书信息页渲染（reflect-metadata polyfill 生效）", async ({ page }) => {
    await page.goto("/tools/network/cert");
    await expect(page.getByRole("heading", { name: "证书信息" })).toBeVisible();
    await expect(page.getByRole("radio", { name: /解析 PEM/ })).toBeVisible();
  });
});

test.describe("其他工具页", () => {
  test("随机转盘：渲染抽取 / 大转盘两个 tab 与默认列表", async ({ page }) => {
    await page.goto("/tools/other/wheel");
    await expect(page.getByRole("radio", { name: "抽取" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "大转盘" })).toBeVisible();
    await expect(page.locator('input[aria-label^="选项名称"]')).toHaveCount(3);
    await expect(page.getByRole("button", { name: "增加" })).toBeVisible();
  });

  test("随机转盘：点击「转」roll 力度并给出命中结果", async ({ page }) => {
    await page.goto("/tools/other/wheel");
    await page.getByRole("radio", { name: "大转盘" }).click();
    await page.getByRole("button", { name: "转", exact: true }).click();
    // 力度 720–2160 度，旋转最长约 3s，留足超时
    await expect(page.getByText(/本次力度/)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/命中：/)).toBeVisible({ timeout: 10_000 });
  });
});
