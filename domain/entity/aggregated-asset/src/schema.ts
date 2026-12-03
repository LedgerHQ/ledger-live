import { z } from "zod";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";

/** Identifier of an aggregated asset, such as `urn:crypto:meta-currency:usd_coin` or `bitcoin`. */
export const AggregatedAssetIdSchema = z.string().brand<"AggregatedAssetId">();

/**
 * An aggregated asset: one logical asset grouping several per-network currencies.
 *
 * `assetsIds` maps a network id to the currency id that represents this asset on that network,
 * which is what makes it "aggregated" rather than a single currency.
 */
export const CryptoAssetMetaSchema = z.object({
  /** Asset identifier */
  id: AggregatedAssetIdSchema,
  /** Asset ticker symbol */
  ticker: z.string(),
  /** Asset display name */
  name: z.string(),
  /** Keys stay unbranded so `Object.keys` callers need not re-brand network ids. */
  assetsIds: z.record(z.string(), CryptoOrTokenCurrencyIdSchema),
});
