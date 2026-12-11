import { countervaluesApi, toCvsLanguage } from "@shared/api-services";
import type { MarketAssetAbout } from "@domain/entity-market-asset-about";
import {
  describeSchemaFailure,
  MARKET_ASSET_ABOUT_KEEP_UNUSED_DATA_FOR,
  MARKET_ASSET_ABOUT_TAGS,
} from "./internals";
import { CurrencyDetailsWireSchema, type CurrencyDetailsWire } from "./schema";
import { transformCurrencyDetails } from "./transform";

export type GetMarketAssetAboutArgs = Readonly<{
  /** Ledger id of the asset, as returned by the markets endpoints. */
  ledgerId: string;
  /** The app language; mapped to one CVS accepts. */
  lang: string;
}>;

/**
 * Description and links of one asset, served by the Countervalues Service
 * (`GET /v3/currencies`). The query returns `null` when the asset has neither a description nor a
 * secure link.
 */
export const marketAssetAboutApi = countervaluesApi
  .enhanceEndpoints({ addTagTypes: MARKET_ASSET_ABOUT_TAGS })
  .injectEndpoints({
    endpoints: build => ({
      getMarketAssetAbout: build.query<MarketAssetAbout | null, GetMarketAssetAboutArgs>({
        query: ({ ledgerId, lang }) => ({
          url: "/v3/currencies",
          params: { id: ledgerId, language: toCvsLanguage(lang) },
        }),
        providesTags: ["MarketAssetAbout"],
        rawResponseSchema: CurrencyDetailsWireSchema,
        transformResponse: (wire: CurrencyDetailsWire) => transformCurrencyDetails(wire),
        catchSchemaFailure: describeSchemaFailure,
        extraOptions: { maxRetries: 0 },
        keepUnusedDataFor: MARKET_ASSET_ABOUT_KEEP_UNUSED_DATA_FOR,
      }),
    }),
  });

export const { useGetMarketAssetAboutQuery } = marketAssetAboutApi;
