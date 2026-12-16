/**
 * 旧版 / 新版界面切换测试。
 */
import { beforeEach, describe, expect, it } from "vitest";
import {
  LEGACY_VERSION_CLASS,
  SITE_VERSION_KEY,
  getInitialSiteVersion,
  useSiteVersion,
} from "@/composables/useSiteVersion";

beforeEach(() => {
  localStorage.clear();
  const { setVersion } = useSiteVersion();
  setVersion("modern");
  localStorage.clear();
});

describe("useSiteVersion", () => {
  it("默认使用 modern 且不挂载旧版 class", () => {
    const { version } = useSiteVersion();
    expect(version.value).toBe("modern");
    expect(document.documentElement.classList.contains(LEGACY_VERSION_CLASS)).toBe(false);
  });

  it("可切到 legacy 并持久化", () => {
    const { version, setVersion } = useSiteVersion();
    setVersion("legacy");

    expect(version.value).toBe("legacy");
    expect(document.documentElement.classList.contains(LEGACY_VERSION_CLASS)).toBe(true);
    expect(localStorage.getItem(SITE_VERSION_KEY)).toBe("legacy");
  });

  it("可双向切回 modern", () => {
    const { version, setVersion } = useSiteVersion();
    setVersion("legacy");
    setVersion("modern");

    expect(version.value).toBe("modern");
    expect(document.documentElement.classList.contains(LEGACY_VERSION_CLASS)).toBe(false);
    expect(localStorage.getItem(SITE_VERSION_KEY)).toBe("modern");
  });

  it("toggleVersion 双向切换", () => {
    const { version, toggleVersion } = useSiteVersion();
    toggleVersion();
    expect(version.value).toBe("legacy");
    toggleVersion();
    expect(version.value).toBe("modern");
  });

  it("getInitialSiteVersion 读取旧版状态并忽略非法值", () => {
    localStorage.setItem(SITE_VERSION_KEY, "legacy");
    expect(getInitialSiteVersion()).toBe("legacy");
    localStorage.setItem(SITE_VERSION_KEY, "bad");
    expect(getInitialSiteVersion()).toBe("modern");
  });
});