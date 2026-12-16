import { ref } from "vue";

/** 站点界面版本：legacy 为旧版，modern 为当前 VoidCat OS。 */
export type SiteVersion = "legacy" | "modern";

/** 局部存储 key */
export const SITE_VERSION_KEY = "site-version";

/** 旧版界面挂载在 <html> 上的 class */
export const LEGACY_VERSION_CLASS = "version-legacy";

function readStoredVersion(): SiteVersion {
  try {
    return localStorage.getItem(SITE_VERSION_KEY) === "legacy" ? "legacy" : "modern";
  } catch {
    return "modern";
  }
}

export function getInitialSiteVersion(): SiteVersion {
  return readStoredVersion();
}

export function applySiteVersion(version: SiteVersion): void {
  document.documentElement.classList.toggle(
    LEGACY_VERSION_CLASS,
    version === "legacy",
  );
}

const version = ref<SiteVersion>(getInitialSiteVersion());
applySiteVersion(version.value);

export function useSiteVersion() {
  function setVersion(next: SiteVersion) {
    version.value = next;
    applySiteVersion(next);
    try {
      localStorage.setItem(SITE_VERSION_KEY, next);
    } catch {
      // 隐私模式下仅当前会话生效
    }
  }

  function toggleVersion() {
    setVersion(version.value === "legacy" ? "modern" : "legacy");
  }

  return { version, setVersion, toggleVersion };
}