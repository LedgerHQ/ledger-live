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

function recordOrEmpty(value: unknown, path: string, malformed: string[]): Record<string, unknown> {
  if (isRecord(value)) return value;
  if (value !== undefined) malformed.push(path);
  return {};
}

function parseEach<T>(
  raw: Record<string, unknown>,
  schema: z.ZodType<T>,
): { items: [string, T][]; dropped: number } {
  const items: [string, T][] = [];
  let dropped = 0;
  for (const [key, value] of Object.entries(raw)) {
    const parsed = schema.safeParse(value);
    if (parsed.success) items.push([key, parsed.data]);
    else dropped++;
  }
  return { items, dropped };
}

function arrayOrEmpty(value: unknown, path: string, malformed: string[]): unknown[] {
  if (Array.isArray(value)) return value;
  if (value !== undefined) malformed.push(path);
  return [];
}

function parseCurrenciesOrder(
  raw: unknown,
  malformed: string[],
): { order: CurrenciesOrder; dropped: number } {
  const rawOrder = recordOrEmpty(raw, "currenciesOrder", malformed);
  const rawIds = arrayOrEmpty(
    rawOrder.metaCurrencyIds,
    "currenciesOrder.metaCurrencyIds",
    malformed,
  );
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

function reportInvalidData(dropped: DroppedItemCounts, malformed: string[]): void {
  if (malformed.length > 0) {
    console.warn("DADA response: replaced malformed containers with empty ones", malformed);
  }
  if (Object.values(dropped).some(count => count > 0)) {
    console.warn("DADA response: dropped invalid items", dropped);
  }
}

/**
 * Validates a DADA response item by item: an invalid item is dropped and counted, a malformed
 * container is replaced with an empty one and reported, neither is fatal, and unknown fields are
 * ignored. `cryptoOrTokenCurrencies` and `markets` are not validated.
 */
export function parseAssetsResponse(raw: unknown): ValidatedAssetsResponse {
  const malformed: string[] = [];
  const response = recordOrEmpty(raw, "body", malformed);
  const container = (key: string) => recordOrEmpty(response[key], key, malformed);
  const cryptoAssets = parseEach(container("cryptoAssets"), CryptoAssetMetaSchema);
  const networks = parseEach(container("networks"), NetworkInfoSchema);
  const interestRates = parseEach(container("interestRates"), InterestRateSchema);
  const currenciesOrder = parseCurrenciesOrder(response.currenciesOrder, malformed);
  const markets = container("markets") as Record<string, PartialMarketItemResponse>;
  const cryptoOrTokenCurrencies = container("cryptoOrTokenCurrencies") as Record<string, ApiAsset>;

  reportInvalidData(
    {
      cryptoAssets: cryptoAssets.dropped,
      networks: networks.dropped,
      interestRates: interestRates.dropped,
      metaCurrencyIds: currenciesOrder.dropped,
    },
    malformed,
  );

  // fromEntries defines own properties, so a wire key such as "__proto__" stays a key.
  const brandedCryptoAssets: Record<AggregatedAssetId, CryptoAssetMeta> = Object.fromEntries(
    cryptoAssets.items.map(([key, meta]) => [AggregatedAssetIdSchema.parse(key), meta]),
  );

  return {
    cryptoAssets: brandedCryptoAssets,
    networks: Object.fromEntries(networks.items),
    interestRates: Object.fromEntries(interestRates.items),
    currenciesOrder: currenciesOrder.order,
    markets,
    cryptoOrTokenCurrencies,
  };
}
