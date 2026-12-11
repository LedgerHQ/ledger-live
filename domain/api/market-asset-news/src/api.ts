import { countervaluesApi, toCvsLanguage } from "@shared/api-services";
import { z } from "zod";
import {
  MarketAssetNewsItemSchema,
  type MarketAssetNewsItem,
} from "@domain/entity-market-asset-news";
import {
  DEFAULT_NEWS_LIMIT,
  describeSchemaFailure,
  MARKET_ASSET_NEWS_KEEP_UNUSED_DATA_FOR,
  MARKET_ASSET_NEWS_TAGS,
} from "./internals";

export type GetMarketAssetNewsArgs = Readonly<{
  /** CoinGecko id of the asset, as returned by the markets endpoints. */
  marketId: string;
  /** The app language; mapped to one CVS accepts. */
  lang: string;
  limit?: number;
}>;

function keepValidNews(items: readonly unknown[]): MarketAssetNewsItem[] {
  return items.flatMap(item => {
    const parsed = MarketAssetNewsItemSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/**
 * News of one asset, served by the Countervalues Service (`GET /v3/markets/news/{id}`), newest
 * first. An item with a missing field or a link that is not https is dropped, not the list.
 * The endpoint is not deployed yet (BACK-13291): until it is, the query fails with a 404.
 */
export const marketAssetNewsApi = countervaluesApi
  .enhanceEndpoints({ addTagTypes: MARKET_ASSET_NEWS_TAGS })
  .injectEndpoints({
    endpoints: build => ({
      getMarketAssetNews: build.query<MarketAssetNewsItem[], GetMarketAssetNewsArgs>({
        query: ({ marketId, lang, limit = DEFAULT_NEWS_LIMIT }) => ({
          url: `/v3/markets/news/${encodeURIComponent(marketId)}`,
          params: { lang: toCvsLanguage(lang), limit },
        }),
        providesTags: ["MarketAssetNews"],
        rawResponseSchema: z.array(z.unknown()),
        transformResponse: (items: unknown[]) => keepValidNews(items),
        catchSchemaFailure: describeSchemaFailure,
        extraOptions: { maxRetries: 0 },
        keepUnusedDataFor: MARKET_ASSET_NEWS_KEEP_UNUSED_DATA_FOR,
      }),
    }),
  });

export const { useGetMarketAssetNewsQuery } = marketAssetNewsApi;
