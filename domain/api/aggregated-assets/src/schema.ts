import { z } from "zod";
import { AggregatedAssetIdSchema, CryptoAssetMetaSchema } from "@domain/entity-aggregated-asset";
import { InterestRateSchema } from "@domain/entity-interest-rate";
import type { PartialMarketItemResponse } from "./market";

// Raw DADA API wire-format shapes for currency assets
export interface ApiTokenCurrency {
  type: "token_currency";
  id: string;
  contractAddress: string;
  name: string;
  ticker: string;
  units: Array<{ code: string; name: string; magnitude: number }>;
  standard: string;
  parentCurrency?: string | null;
  tokenIdentifier?: string;
  symbol?: string;
  delisted?: boolean;
  disableCountervalue?: boolean;
  descriptor?: unknown;
}

export interface ApiCryptoCurrency {
  type: "crypto_currency";
  id: string;
  name: string;
  ticker: string;
  units: Array<{ code: string; name: string; magnitude: number }>;
  chainId?: string | null;
  confirmationsNeeded?: number;
  symbol?: string;
  coinType?: number;
  family?: string;
  hasSegwit?: boolean;
  hasTokens?: boolean;
  hrp?: string | null;
  disableCountervalue?: boolean;
}

export type ApiAsset = ApiTokenCurrency | ApiCryptoCurrency;

/**
 * A network's id and display name.
 *
 * Not an entity: a network *is* a chain, already modelled by @domain/entity-currency-crypto.
 * This is the wire shape only; resolve to the existing crypto currency rather than duplicating
 * the concept.
 */
export const NetworkInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export type NetworkInfo = z.infer<typeof NetworkInfoSchema>;

/**
 * The server-provided ordering.
 *
 * Not an entity: this is response metadata, not a business object.
 */
export const CurrenciesOrderSchema = z.object({
  /** Sorting key (e.g. "marketCap") */
  key: z.string(),
  /** Sort order (e.g. "desc") */
  order: z.string(),
  metaCurrencyIds: z.array(AggregatedAssetIdSchema),
});

export type CurrenciesOrder = z.infer<typeof CurrenciesOrderSchema>;

/** What DADA sends, before validation: ids are plain strings until the response is parsed. */
export interface RawApiResponse {
  cryptoAssets: Record<string, z.input<typeof CryptoAssetMetaSchema>>;
  networks: Record<string, z.input<typeof NetworkInfoSchema>>;
  cryptoOrTokenCurrencies: Record<string, ApiAsset>;
  interestRates: Record<string, z.input<typeof InterestRateSchema>>;
  markets: Record<string, PartialMarketItemResponse>;
  currenciesOrder: z.input<typeof CurrenciesOrderSchema>;
}
