/**
 * 游戏资讯数据层。
 *
 * 全部在浏览器端运行，不依赖自建后端：
 * - Mojang 版本清单允许跨域，直接请求官方接口；
 * - Steam / Epic 的公开接口不返回 CORS 头，改由 Jina Reader 只读转发官方 JSON。
 *
 * 页面只消费这里归一化后的数据，第三方响应结构变化时无需改动视图。
 */

const STEAM_FEATURED_URL =
  "https://store.steampowered.com/api/featuredcategories?cc=CN&l=schinese";
const EPIC_FREE_GAMES_URL =
  "https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=zh-CN&country=CN&allowCountries=CN";
const MINECRAFT_MANIFEST_URL =
  "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json";
const READER_PREFIX = "https://r.jina.ai/";

export const GAMES_CACHE_KEY = "games-dashboard:v1";
export const GAMES_CACHE_TTL_MS = 15 * 60 * 1000;

export interface SteamGame {
  id: number;
  name: string;
  image: string;
  url: string;
  discounted: boolean;
  discountPercent: number;
  originalPrice: number | null;
  finalPrice: number | null;
  currency: string;
}

export interface EpicFreeGame {
  id: string;
  title: string;
  description: string;
  image: string;
  url: string;
  seller: string;
  status: "active" | "upcoming";
  startDate: string;
  endDate: string;
  originalPrice: number | null;
  currency: string;
}

export interface MinecraftVersion {
  id: string;
  type: string;
  releaseTime: string;
  url: string;
}

export interface MinecraftDashboard {
  release: MinecraftVersion;
  snapshot: MinecraftVersion;
  recentReleases: MinecraftVersion[];
}

export interface GamesDashboardData {
  steamNew: SteamGame[];
  steamSpecials: SteamGame[];
  epicFree: EpicFreeGame[];
  minecraft: MinecraftDashboard | null;
}

export interface GamesCache {
  version: 1;
  updatedAt: number;
  data: GamesDashboardData;
}

export function createEmptyGamesData(): GamesDashboardData {
  return {
    steamNew: [],
    steamSpecials: [],
    epicFree: [],
    minecraft: null,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return isRecord(value) ? value : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** 解析 Jina Reader 的文本包装，只取其中的 Markdown Content JSON。 */
export function parseReaderJson<T>(content: string): T {
  const marker = "Markdown Content:";
  const markerIndex = content.indexOf(marker);
  const body = content.slice(markerIndex >= 0 ? markerIndex + marker.length : 0).trim();
  const objectStart = body.indexOf("{");
  const arrayStart = body.indexOf("[");
  const start = [objectStart, arrayStart]
    .filter((index) => index >= 0)
    .sort((a, b) => a - b)[0];
  const end = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));

  if (start === undefined || end < start) {
    throw new Error("数据源未返回可解析的 JSON");
  }

  return JSON.parse(body.slice(start, end + 1)) as T;
}
async function fetchReaderJson<T>(
  url: string,
  fetcher: typeof fetch,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetcher(`${READER_PREFIX}${url}`, {
    signal,
    headers: { Accept: "text/plain" },
  });
  if (!response.ok) {
    throw new Error(`只读代理返回 HTTP ${response.status}`);
  }
  return parseReaderJson<T>(await response.text());
}

function normalizeSteamItems(value: unknown): SteamGame[] {
  return asArray(value).flatMap((item) => {
    const record = asRecord(item);
    if (!record) return [];

    const id = asNumber(record.id);
    const name = asString(record.name);
    if (id === null || !name) return [];

    const discountPercent = asNumber(record.discount_percent) ?? 0;
    return [
      {
        id,
        name,
        image:
          asString(record.large_capsule_image) ||
          asString(record.header_image) ||
          asString(record.small_capsule_image),
        url: `https://store.steampowered.com/app/${id}`,
        discounted: record.discounted === true && discountPercent > 0,
        discountPercent,
        originalPrice: asNumber(record.original_price),
        finalPrice: asNumber(record.final_price),
        currency: asString(record.currency) || "CNY",
      },
    ];
  });
}

export function normalizeSteamCategories(raw: unknown): {
  steamNew: SteamGame[];
  steamSpecials: SteamGame[];
} {
  const root = asRecord(raw);
  return {
    steamNew: normalizeSteamItems(asRecord(root?.new_releases)?.items),
    steamSpecials: normalizeSteamItems(asRecord(root?.specials)?.items),
  };
}

interface EpicPromotionWindow {
  status: "active" | "upcoming";
  startDate: string;
  endDate: string;
}

function readPromotionWindows(value: unknown): Array<{
  startDate: string;
  endDate: string;
}> {
  return asArray(value).flatMap((group) => {
    const offers = asArray(asRecord(group)?.promotionalOffers);
    return offers.flatMap((offer) => {
      const record = asRecord(offer);
      if (!record) return [];
      const discount = asRecord(record.discountSetting);
      if (asNumber(discount?.discountPercentage) !== 0) return [];
      const startDate = asString(record.startDate);
      const endDate = asString(record.endDate);
      return startDate && endDate ? [{ startDate, endDate }] : [];
    });
  });
}

function findEpicFreeWindow(
  promotions: unknown,
  now: number,
): EpicPromotionWindow | null {
  const record = asRecord(promotions);
  if (!record) return null;

  const active = readPromotionWindows(record.promotionalOffers)
    .filter((offer) => {
      const start = Date.parse(offer.startDate);
      const end = Date.parse(offer.endDate);
      return Number.isFinite(start) && Number.isFinite(end) && start <= now && end > now;
    })
    .sort((a, b) => Date.parse(a.endDate) - Date.parse(b.endDate))[0];

  if (active) return { status: "active", ...active };

  const upcoming = readPromotionWindows(record.upcomingPromotionalOffers)
    .filter((offer) => Date.parse(offer.startDate) > now)
    .sort((a, b) => Date.parse(a.startDate) - Date.parse(b.startDate))[0];

  return upcoming ? { status: "upcoming", ...upcoming } : null;
}

function epicPageSlug(record: Record<string, unknown>): string {
  const productSlug = asString(record.productSlug).replace(/\/home$/, "");
  if (productSlug) return productSlug;

  const offerMappings = asArray(record.offerMappings);
  const catalogMappings = asArray(asRecord(record.catalogNs)?.mappings);
  return (
    asString(asRecord(offerMappings[0])?.pageSlug) ||
    asString(asRecord(catalogMappings[0])?.pageSlug) ||
    asString(record.urlSlug)
  );
}

function epicImage(record: Record<string, unknown>): string {
  const images = asArray(record.keyImages).map(asRecord).filter(Boolean);
  const byType = (type: string) =>
    asString(images.find((image) => asString(image?.type) === type)?.url);

  return (
    byType("OfferImageWide") ||
    byType("Thumbnail") ||
    byType("featuredMedia") ||
    byType("OfferImageTall")
  );
}

export function normalizeEpicFreeGames(
  raw: unknown,
  now: number = Date.now(),
): EpicFreeGame[] {
  const root = asRecord(raw);
  const catalog = asRecord(asRecord(root?.data)?.Catalog);
  const searchStore = asRecord(catalog?.searchStore);

  return asArray(searchStore?.elements)
    .flatMap((element) => {
      const record = asRecord(element);
      if (!record) return [];

      const window = findEpicFreeWindow(record.promotions, now);
      if (!window) return [];

      const id = asString(record.id);
      const title = asString(record.title);
      const slug = epicPageSlug(record);
      if (!id || !title) return [];

      const price = asRecord(asRecord(record.price)?.totalPrice);
      return [
        {
          id,
          title,
          description: asString(record.description),
          image: epicImage(record),
          url: slug ? `https://store.epicgames.com/zh-CN/p/${slug}` : "",
          seller: asString(asRecord(record.seller)?.name),
          status: window.status,
          startDate: window.startDate,
          endDate: window.endDate,
          originalPrice: asNumber(price?.originalPrice),
          currency: asString(price?.currencyCode) || "CNY",
        } satisfies EpicFreeGame,
      ];
    })
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === "active" ? -1 : 1;
      const aTime = Date.parse(a.status === "active" ? a.endDate : a.startDate);
      const bTime = Date.parse(b.status === "active" ? b.endDate : b.startDate);
      return aTime - bTime;
    });
}

function normalizeMinecraftVersion(value: unknown): MinecraftVersion | null {
  const record = asRecord(value);
  const id = asString(record?.id);
  if (!record || !id) return null;

  return {
    id,
    type: asString(record.type),
    releaseTime: asString(record.releaseTime),
    url: asString(record.url),
  };
}

export function normalizeMinecraftManifest(raw: unknown): MinecraftDashboard {
  const root = asRecord(raw);
  const latest = asRecord(root?.latest);
  const versions = asArray(root?.versions)
    .map(normalizeMinecraftVersion)
    .filter((version): version is MinecraftVersion => version !== null);
  const releaseId = asString(latest?.release);
  const snapshotId = asString(latest?.snapshot);
  const release = versions.find((version) => version.id === releaseId);
  const snapshot = versions.find((version) => version.id === snapshotId);

  if (!release || !snapshot) {
    throw new Error("Minecraft 版本清单缺少最新版本信息");
  }

  return {
    release,
    snapshot,
    recentReleases: versions.filter((version) => version.type === "release").slice(0, 4),
  };
}

export async function fetchSteamDashboard(
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<{ steamNew: SteamGame[]; steamSpecials: SteamGame[] }> {
  const raw = await fetchReaderJson<unknown>(STEAM_FEATURED_URL, fetcher, signal);
  const data = normalizeSteamCategories(raw);
  if (!data.steamNew.length && !data.steamSpecials.length) {
    throw new Error("Steam 数据为空");
  }
  return data;
}

export async function fetchEpicFreeGames(
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<EpicFreeGame[]> {
  return normalizeEpicFreeGames(
    await fetchReaderJson<unknown>(EPIC_FREE_GAMES_URL, fetcher, signal),
  );
}

export async function fetchMinecraftVersions(
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<MinecraftDashboard> {
  const response = await fetcher(MINECRAFT_MANIFEST_URL, { signal });
  if (!response.ok) {
    throw new Error(`Mojang 接口返回 HTTP ${response.status}`);
  }
  return normalizeMinecraftManifest(await response.json());
}

export function loadGamesCache(): GamesCache | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const value = localStorage.getItem(GAMES_CACHE_KEY);
    if (!value) return null;
    const parsed = asRecord(JSON.parse(value) as unknown);
    if (parsed?.version !== 1 || !isRecord(parsed.data)) return null;
    return parsed as unknown as GamesCache;
  } catch {
    return null;
  }
}

export function saveGamesCache(data: GamesDashboardData, updatedAt = Date.now()): void {
  if (typeof localStorage === "undefined") return;
  try {
    const payload: GamesCache = { version: 1, updatedAt, data };
    localStorage.setItem(GAMES_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // 隐私模式或存储已满时只跳过缓存，不阻断页面。
  }
}

export function isGamesCacheStale(
  cache: GamesCache,
  now: number = Date.now(),
  ttl = GAMES_CACHE_TTL_MS,
): boolean {
  return now - cache.updatedAt > ttl;
}

export function formatPrice(
  amountInCents: number | null,
  currency: string = "CNY",
): string {
  if (amountInCents === null) return "暂无价格";
  if (amountInCents === 0) return "免费";
  try {
    return new Intl.NumberFormat("zh-CN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amountInCents / 100);
  } catch {
    return `${(amountInCents / 100).toFixed(2)} ${currency}`;
  }
}
