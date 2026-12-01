import { z } from "zod";
import { AggregatedAssetIdSchema, CryptoAssetMetaSchema } from "@domain/entity-aggregated-asset";
import { InterestRateSchema } from "@domain/entity-interest-rate";
import type { PartialMarketItemResponse } from "./market";

const ApiUnitSchema = z.object({ code: z.string(), name: z.string(), magnitude: z.number() });

/** An optional extra: an invalid value becomes `undefined` rather than dropping the asset. */
const extra = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

export const ApiTokenCurrencySchema = z.object({
  type: z.literal("token_currency"),
  id: z.string().min(1),
  contractAddress: z.string(),
  name: z.string(),
  ticker: z.string(),
  units: z.array(ApiUnitSchema),
  standard: z.string(),
  parentCurrency: extra(z.string().nullable()),
  tokenIdentifier: extra(z.string()),
  symbol: extra(z.string()),
  delisted: extra(z.boolean()),
  disableCountervalue: extra(z.boolean()),
  ledgerSignature: extra(z.string()),
  categories: extra(z.array(z.string())),
  descriptor: z.unknown().optional(),
});

export const ApiCryptoCurrencySchema = z.object({
  type: z.literal("crypto_currency"),
  id: z.string(),
  name: z.string(),
  ticker: z.string(),
  units: z.array(ApiUnitSchema),
  chainId: extra(z.string().nullable()),
  confirmationsNeeded: extra(z.number()),
  symbol: extra(z.string()),
  coinType: extra(z.number().int()),
  family: extra(z.string()),
  hasSegwit: extra(z.boolean()),
  hasTokens: extra(z.boolean()),
  hrp: extra(z.string().nullable()),
  disableCountervalue: extra(z.boolean()),
});

/** One entry of `cryptoOrTokenCurrencies` as DADA sends it. */
export const ApiAssetSchema = z.discriminatedUnion("type", [
  ApiTokenCurrencySchema,
  ApiCryptoCurrencySchema,
]);

export type ApiTokenCurrency = z.infer<typeof ApiTokenCurrencySchema>;
export type ApiCryptoCurrency = z.infer<typeof ApiCryptoCurrencySchema>;
export type ApiAsset = z.infer<typeof ApiAssetSchema>;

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
  cryptoOrTokenCurrencies: Record<string, z.input<typeof ApiAssetSchema>>;
  interestRates: Record<string, z.input<typeof InterestRateSchema>>;
  markets: Record<string, PartialMarketItemResponse>;
  currenciesOrder: z.input<typeof CurrenciesOrderSchema>;
}
