import type { z } from "zod";
import { MarketAssetNewsItemSchema, MarketAssetNewsSchema } from "./schema";
import type { MarketAssetNewsItem } from "./types";

type MarketAssetNewsOverrides = Partial<z.input<typeof MarketAssetNewsItemSchema>>;

const HOUR_IN_MS = 3_600_000;

export function mockMarketAssetNewsItem(
  overrides: MarketAssetNewsOverrides = {},
): MarketAssetNewsItem {
  return MarketAssetNewsItemSchema.parse({
    title: "Spot ETF inflows hit a monthly high as institutional demand returns",
    url: "https://www.theblock.co/",
    source: "The Block",
    publishedAt: new Date(Date.now() - 21 * HOUR_IN_MS).toISOString(),
    imageUrl: "https://picsum.photos/seed/ll-news-1/160/160",
    ...overrides,
  });
}

export function mockMarketAssetNews(): MarketAssetNewsItem[] {
  return MarketAssetNewsSchema.parse([
    mockMarketAssetNewsItem(),
    mockMarketAssetNewsItem({
      title: "Network upgrade scheduled for next quarter: what developers need to know",
      url: "https://www.coindesk.com/",
      source: "CoinDesk",
      publishedAt: new Date(Date.now() - 30 * HOUR_IN_MS).toISOString(),
      imageUrl: "https://picsum.photos/seed/ll-news-2/160/160",
    }),
    mockMarketAssetNewsItem({
      title: "Analysts weigh in on volatility ahead of key macro data release",
      url: "https://cointelegraph.com/",
      source: "Cointelegraph",
      publishedAt: new Date(Date.now() - 52 * HOUR_IN_MS).toISOString(),
      imageUrl: "https://picsum.photos/seed/ll-news-3/160/160",
    }),
  ]);
}
