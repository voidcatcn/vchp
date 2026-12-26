import { describe, expect, it, vi } from "vitest";
import {
  clearRuntimeCaches,
  fetchRemoteVersion,
  isUpdateAvailable,
  useAppUpdate,
} from "@/composables/useAppUpdate";

function createStorage(): Storage {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
    key: (index) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
}

describe("应用紧急更新检测", () => {
  it("仅当远端版本与当前构建不同才触发更新", () => {
    expect(isUpdateAvailable("old", "new")).toBe(true);
    expect(isUpdateAvailable("same", "same")).toBe(false);
    expect(isUpdateAvailable("same", "")).toBe(false);
    expect(isUpdateAvailable("same", null)).toBe(false);
  });

  it("读取版本清单时绕过 HTTP 缓存", async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      json: async () => ({ version: "remote-version" }),
    })) as unknown as typeof fetch;

    await expect(fetchRemoteVersion(fetcher)).resolves.toBe("remote-version");
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringContaining("/version.json"),
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("清理全部运行时 Cache Storage", async () => {
    const deleted: string[] = [];
    const cacheStorage = {
      keys: async () => ["old-cache", "other-cache"],
      delete: async (key: string) => {
        deleted.push(key);
        return true;
      },
    } as unknown as CacheStorage;

    await clearRuntimeCaches(cacheStorage);
    expect(deleted).toEqual(["old-cache", "other-cache"]);
  });

  it("发现紧急更新后清缓存并刷新，且同一版本不重复刷新", async () => {
    const reload = vi.fn();
    const storage = createStorage();
    const deleted: string[] = [];
    const cacheStorage = {
      keys: async () => ["old-cache"],
      delete: async (key: string) => {
        deleted.push(key);
        return true;
      },
    } as unknown as CacheStorage;
    const fetcher = vi.fn(async () => ({
      ok: true,
      json: async () => ({ version: "remote-version" }),
    })) as unknown as typeof fetch;

    const monitor = useAppUpdate({
      currentVersion: "local-version",
      fetcher,
      cacheStorage,
      reload,
      storage,
    });

    await monitor.checkForUpdate();
    expect(deleted).toEqual(["old-cache"]);
    expect(reload).toHaveBeenCalledTimes(1);

    await monitor.checkForUpdate();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("版本一致时不清理缓存也不刷新", async () => {
    const reload = vi.fn();
    const cacheStorage = {
      keys: vi.fn(async () => ["old-cache"]),
      delete: vi.fn(async () => true),
    } as unknown as CacheStorage;
    const fetcher = vi.fn(async () => ({
      ok: true,
      json: async () => ({ version: "same-version" }),
    })) as unknown as typeof fetch;

    const monitor = useAppUpdate({
      currentVersion: "same-version",
      fetcher,
      cacheStorage,
      reload,
      storage: createStorage(),
    });

    await monitor.checkForUpdate();
    expect(cacheStorage.keys).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });
});
