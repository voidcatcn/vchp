import { describe, expect, it } from "vitest";
import {
  formatPrice,
  normalizeEpicFreeGames,
  normalizeMinecraftManifest,
  normalizeSteamCategories,
  parseReaderJson,
} from "@/lib/games";

describe("Steam 商店数据归一化", () => {
  it("提取新品、特惠、折扣与人民币价格", () => {
    const result = normalizeSteamCategories({
      new_releases: {
        items: [
          {
            id: 101,
            name: "New Game",
            large_capsule_image: "https://cdn.example/new.jpg",
            discounted: true,
            discount_percent: 20,
            original_price: 10000,
            final_price: 8000,
            currency: "CNY",
          },
        ],
      },
      specials: {
        items: [
          {
            id: 202,
            name: "Sale Game",
            header_image: "https://cdn.example/sale.jpg",
            discounted: true,
            discount_percent: 75,
            original_price: 27900,
            final_price: 6975,
            currency: "CNY",
          },
        ],
      },
    });

    expect(result.steamNew[0]).toMatchObject({
      id: 101,
      name: "New Game",
      discounted: true,
      discountPercent: 20,
      originalPrice: 10000,
      finalPrice: 8000,
      url: "https://store.steampowered.com/app/101",
    });
    expect(result.steamSpecials[0]).toMatchObject({
      id: 202,
      name: "Sale Game",
      discountPercent: 75,
      finalPrice: 6975,
    });
  });

  it("忽略缺少 id 或名称的条目", () => {
    expect(
      normalizeSteamCategories({
        specials: { items: [{ name: "invalid" }, { id: 1 }] },
      }),
    ).toEqual({ steamNew: [], steamSpecials: [] });
  });
});

describe("Epic 免费游戏归一化", () => {
  const now = Date.parse("2026-12-04T12:00:00Z");
  const raw = {
    data: {
      Catalog: {
        searchStore: {
          elements: [
            {
              id: "active-free",
              title: "Active Free",
              description: "免费领取",
              productSlug: "active-free/home",
              seller: { name: "Studio A" },
              keyImages: [{ type: "OfferImageWide", url: "https://cdn.example/a.jpg" }],
              price: {
                totalPrice: {
                  originalPrice: 5600,
                  currencyCode: "CNY",
                },
              },
              promotions: {
                promotionalOffers: [
                  {
                    promotionalOffers: [
                      {
                        startDate: "2026-12-03T16:00:00Z",
                        endDate: "2026-12-10T16:00:00Z",
                        discountSetting: { discountPercentage: 0 },
                      },
                    ],
                  },
                ],
                upcomingPromotionalOffers: [],
              },
            },
            {
              id: "upcoming-free",
              title: "Upcoming Free",
              catalogNs: { mappings: [{ pageSlug: "upcoming-free-page" }] },
              seller: { name: "Studio B" },
              keyImages: [{ type: "Thumbnail", url: "https://cdn.example/b.jpg" }],
              price: { totalPrice: { originalPrice: 9900, currencyCode: "CNY" } },
              promotions: {
                promotionalOffers: [],
                upcomingPromotionalOffers: [
                  {
                    promotionalOffers: [
                      {
                        startDate: "2026-12-10T16:00:00Z",
                        endDate: "2026-12-17T16:00:00Z",
                        discountSetting: { discountPercentage: 0 },
                      },
                    ],
                  },
                ],
              },
            },
            {
              id: "normal-discount",
              title: "Not Free",
              promotions: {
                promotionalOffers: [
                  {
                    promotionalOffers: [
                      {
                        startDate: "2026-12-01T00:00:00Z",
                        endDate: "2026-12-12T00:00:00Z",
                        discountSetting: { discountPercentage: 70 },
                      },
                    ],
                  },
                ],
              },
            },
          ],
        },
      },
    },
  };

  it("只保留 0% 促销，并区分当前免费与即将免费", () => {
    const games = normalizeEpicFreeGames(raw, now);

    expect(games).toHaveLength(2);
    expect(games[0]).toMatchObject({
      id: "active-free",
      status: "active",
      title: "Active Free",
      seller: "Studio A",
      url: "https://store.epicgames.com/zh-CN/p/active-free",
      originalPrice: 5600,
    });
    expect(games[1]).toMatchObject({
      id: "upcoming-free",
      status: "upcoming",
      url: "https://store.epicgames.com/zh-CN/p/upcoming-free-page",
    });
  });

  it("缺少促销数据时返回空列表", () => {
    expect(
      normalizeEpicFreeGames({ data: { Catalog: { searchStore: {} } } }, now),
    ).toEqual([]);
  });
});

describe("Minecraft 版本清单归一化", () => {
  it("返回最新正式版、快照与最近正式版列表", () => {
    const result = normalizeMinecraftManifest({
      latest: { release: "1.21.4", snapshot: "1.22-snapshot-1" },
      versions: [
        {
          id: "1.22-snapshot-1",
          type: "snapshot",
          releaseTime: "2026-12-03T20:29:10+08:00",
          url: "https://example.com/snapshot.json",
        },
        {
          id: "1.21.4",
          type: "release",
          releaseTime: "2026-12-01T20:00:00+08:00",
          url: "https://example.com/release.json",
        },
        {
          id: "1.21.3",
          type: "release",
          releaseTime: "2026-11-01T20:00:00+08:00",
          url: "https://example.com/old.json",
        },
      ],
    });

    expect(result.release.id).toBe("1.21.4");
    expect(result.snapshot.id).toBe("1.22-snapshot-1");
    expect(result.recentReleases.map((version) => version.id)).toEqual([
      "1.21.4",
      "1.21.3",
    ]);
  });

  it("缺少 latest 指向的版本时抛错", () => {
    expect(() =>
      normalizeMinecraftManifest({
        latest: { release: "1.21.4", snapshot: "1.22-snapshot-1" },
        versions: [],
      }),
    ).toThrow("Minecraft 版本清单缺少最新版本信息");
  });
});

describe("Reader JSON 与价格格式", () => {
  it("能从 Jina Reader 文本包装中取出 JSON", () => {
    expect(
      parseReaderJson<{ ok: boolean }>(
        'Title: Demo\n\nURL Source: https://example.com\n\nMarkdown Content:\n{"ok":true}',
      ),
    ).toEqual({ ok: true });
  });

  it("无 JSON 内容时抛错", () => {
    expect(() => parseReaderJson("plain text")).toThrow("数据源未返回可解析的 JSON");
  });

  it("价格按分转人民币并处理免费与未知", () => {
    expect(formatPrice(0, "CNY")).toBe("免费");
    expect(formatPrice(null, "CNY")).toBe("暂无价格");
    expect(formatPrice(19836, "CNY")).toMatch(/198\.36/);
  });
});
