const UPDATE_ENDPOINT = "/version.json";
const RELOAD_STORAGE_KEY = "app:update-reload-version";
const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;

interface VersionManifest {
  version?: unknown;
}

interface AppUpdateOptions {
  currentVersion?: string;
  intervalMs?: number;
  fetcher?: typeof fetch;
  cacheStorage?: CacheStorage;
  reload?: () => void;
  storage?: Storage;
}

/** 远端版本与当前构建版本不同时，说明需要刷新到新部署。 */
export function isUpdateAvailable(
  currentVersion: string,
  remoteVersion: unknown,
): remoteVersion is string {
  return (
    typeof remoteVersion === "string" &&
    remoteVersion.length > 0 &&
    remoteVersion !== currentVersion
  );
}

/** 读取构建版本清单；失败时静默返回 null，不影响页面正常使用。 */
export async function fetchRemoteVersion(
  fetcher: typeof fetch = fetch,
): Promise<string | null> {
  try {
    const response = await fetcher(`${UPDATE_ENDPOINT}?t=${Date.now()}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const manifest = (await response.json()) as VersionManifest;
    return typeof manifest.version === "string" && manifest.version.length > 0
      ? manifest.version
      : null;
  } catch {
    return null;
  }
}

/** 清理 Cache Storage（若站点或其他脚本注册过缓存），HTTP 缓存由版本化资源 URL 规避。 */
export async function clearRuntimeCaches(cacheStorage?: CacheStorage): Promise<void> {
  const target = cacheStorage ?? (typeof caches === "undefined" ? undefined : caches);
  if (!target) return;
  try {
    const keys = await target.keys();
    await Promise.all(keys.map((key) => target.delete(key)));
  } catch {
    // 缓存 API 不可用时仍继续刷新。
  }
}

/**
 * 检测远端紧急更新：
 * - 页面挂载后立即检查一次
 * - 定时轮询
 * - 标签页重新可见或窗口重新获得焦点时检查
 * 发现新版本后清理运行时缓存并刷新到新的版本化入口资源。
 */
export function useAppUpdate(options: AppUpdateOptions = {}) {
  const currentVersion = options.currentVersion ?? __APP_BUILD_VERSION__;
  const intervalMs = options.intervalMs ?? UPDATE_CHECK_INTERVAL_MS;
  const fetcher = options.fetcher ?? fetch;
  const cacheStorage = options.cacheStorage;
  const storage =
    options.storage ??
    (typeof sessionStorage === "undefined" ? undefined : sessionStorage);
  const reload = options.reload ?? (() => window.location.reload());

  let timer: number | undefined;
  let checking = false;
  let disposed = false;
  let reloadingVersion: string | null = null;

  function readReloadedVersion(): string | null {
    try {
      return storage?.getItem(RELOAD_STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }

  function markReloadedVersion(version: string) {
    try {
      storage?.setItem(RELOAD_STORAGE_KEY, version);
    } catch {
      // 忽略隐私模式等存储异常，保留内存级防重复刷新标记。
    }
  }

  async function checkForUpdate() {
    if (checking || disposed) return;
    checking = true;
    try {
      const remoteVersion = await fetchRemoteVersion(fetcher);
      if (disposed || !isUpdateAvailable(currentVersion, remoteVersion)) return;
      if (reloadingVersion === remoteVersion || readReloadedVersion() === remoteVersion) {
        return;
      }

      reloadingVersion = remoteVersion;
      markReloadedVersion(remoteVersion);
      await clearRuntimeCaches(cacheStorage);
      reload();
    } finally {
      checking = false;
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === "visible") void checkForUpdate();
  }

  function onFocus() {
    void checkForUpdate();
  }

  function start() {
    disposed = false;
    if (timer !== undefined) return;
    void checkForUpdate();
    timer = window.setInterval(() => void checkForUpdate(), intervalMs);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);
  }

  function stop() {
    disposed = true;
    if (timer !== undefined) {
      window.clearInterval(timer);
      timer = undefined;
    }
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("focus", onFocus);
  }

  return { checkForUpdate, start, stop };
}
