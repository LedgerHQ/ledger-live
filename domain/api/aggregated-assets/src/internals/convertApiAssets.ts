import { CryptoCurrencySchema, findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { convertApiToken } from "@domain/api-currency-token";
import { ApiAssetSchema, type ApiCryptoCurrency } from "../schema";

function synthesiseCryptoCurrency(asset: ApiCryptoCurrency) {
  return CryptoCurrencySchema.safeParse({
    type: "CryptoCurrency" as const,
    id: asset.id,
    name: asset.name,
    ticker: asset.ticker,
    units: asset.units,
    managerAppName: asset.name,
    coinType: asset.coinType ?? 0,
    scheme: asset.id.toLowerCase(),
    color: "#999999",
    family: asset.family ?? asset.id,
    explorerViews: [],
    symbol: asset.symbol,
    supportsSegwit: asset.hasSegwit,
  });
}

/**
 * Converts the wire currency map to app currencies, one item at a time.
 *
 * Deliberately lenient, and load-bearing: a token whose parent chain is unknown is silently
 * skipped, and a crypto missing from the local registry is *synthesised* rather than dropped, so
 * assets DADA knows about but the CAL does not still render. Only an item failing the wire schema,
 * or whose synthesised currency fails `CryptoCurrencySchema`, is dropped and counted.
 */
export function convertApiAssets(apiAssets: Record<string, unknown>): {
  currencies: Record<string, CryptoOrTokenCurrency>;
  dropped: number;
} {
  const currencies: [string, CryptoOrTokenCurrency][] = [];
  let dropped = 0;
  for (const [key, raw] of Object.entries(apiAssets)) {
    const asset = ApiAssetSchema.safeParse(raw);
    if (!asset.success) {
      dropped++;
      continue;
    }
    if (asset.data.type === "token_currency") {
      const token = convertApiToken(asset.data);
      if (token) currencies.push([key, token]);
      continue;
    }
    const known = findCryptoCurrencyById(asset.data.id);
    if (known) {
      currencies.push([key, known]);
      continue;
    }
    const synthesised = synthesiseCryptoCurrency(asset.data);
    if (synthesised.success) currencies.push([key, synthesised.data]);
    else dropped++;
  }
  // fromEntries defines own properties, so a wire key such as "__proto__" stays a key.
  return { currencies: Object.fromEntries(currencies), dropped };
}
