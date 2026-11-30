import { z } from "zod";
import {
  AggregatedAssetIdSchema,
  CryptoAssetMetaSchema,
  type AggregatedAssetId,
  type CryptoAssetMeta,
} from "@domain/entity-aggregated-asset";
import { InterestRateSchema } from "@domain/entity-interest-rate";
import { NetworkInfoSchema, type ApiAsset, type CurrenciesOrder } from "../schema";
import type { PartialMarketItemResponse } from "../market";
import type { AssetsData } from "../types";

/** A validated response whose currencies are still wire-shaped, awaiting `convertApiAssets`. */
export type ValidatedAssetsResponse = Omit<AssetsData, "cryptoOrTokenCurrencies"> & {
  cryptoOrTokenCurrencies: Record<string, ApiAsset>;
};

export type DroppedItemCounts = Record<
  "cryptoAssets" | "networks" | "interestRates" | "metaCurrencyIds",
  number
>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseEach<T>(
  raw: unknown,
  schema: z.ZodType<T>,
): { items: [string, T][]; dropped: number } {
  const items: [string, T][] = [];
  let dropped = 0;
  for (const [key, value] of Object.entries(isRecord(raw) ? raw : {})) {
    const parsed = schema.safeParse(value);
    if (parsed.success) items.push([key, parsed.data]);
    else dropped++;
  }
  return { items, dropped };
}

function parseCurrenciesOrder(raw: unknown): { order: CurrenciesOrder; dropped: number } {
  const rawOrder = isRecord(raw) ? raw : {};
  const rawIds = Array.isArray(rawOrder.metaCurrencyIds) ? rawOrder.metaCurrencyIds : [];
  const metaCurrencyIds = rawIds.flatMap(entry => {
    const id = AggregatedAssetIdSchema.safeParse(entry);
    return id.success ? [id.data] : [];
  });
  const textOrEmpty = z.string().catch("");
  return {
    order: {
      key: textOrEmpty.parse(rawOrder.key),
      order: textOrEmpty.parse(rawOrder.order),
      metaCurrencyIds,
    },
    dropped: rawIds.length - metaCurrencyIds.length,
  };
}

function reportDroppedItems(dropped: DroppedItemCounts): void {
  if (Object.values(dropped).some(count => count > 0)) {
    console.warn("DADA response: dropped invalid items", dropped);
  }
}

/**
 * Validates a DADA response item by item: an invalid item is dropped and counted, never fatal,
 * and unknown fields are ignored. `cryptoOrTokenCurrencies` and `markets` are not validated.
 */
export function parseAssetsResponse(raw: unknown): ValidatedAssetsResponse {
  const response = isRecord(raw) ? raw : {};
  const cryptoAssets = parseEach(response.cryptoAssets, CryptoAssetMetaSchema);
  const networks = parseEach(response.networks, NetworkInfoSchema);
  const interestRates = parseEach(response.interestRates, InterestRateSchema);
  const currenciesOrder = parseCurrenciesOrder(response.currenciesOrder);

  reportDroppedItems({
    cryptoAssets: cryptoAssets.dropped,
    networks: networks.dropped,
    interestRates: interestRates.dropped,
    metaCurrencyIds: currenciesOrder.dropped,
  });

  // fromEntries defines own properties, so a wire key such as "__proto__" stays a key.
  const brandedCryptoAssets: Record<AggregatedAssetId, CryptoAssetMeta> = Object.fromEntries(
    cryptoAssets.items.map(([key, meta]) => [AggregatedAssetIdSchema.parse(key), meta]),
  );

  return {
    cryptoAssets: brandedCryptoAssets,
    networks: Object.fromEntries(networks.items),
    interestRates: Object.fromEntries(interestRates.items),
    currenciesOrder: currenciesOrder.order,
    markets: isRecord(response.markets)
      ? (response.markets as Record<string, PartialMarketItemResponse>)
      : {},
    cryptoOrTokenCurrencies: isRecord(response.cryptoOrTokenCurrencies)
      ? (response.cryptoOrTokenCurrencies as Record<string, ApiAsset>)
      : {},
  };
}
