import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import { normalizeBorrowMarkets } from "./borrowMarkets.internals";
import type { BorrowAssetTarget } from "../types";

/**
 * The Borrow role an asset page shows for the funded currencies it aggregates: the first funded
 * collateral in flag order, else the first funded loan currency in flag order.
 */
export function resolveBorrowAssetTarget({
  markets,
  fundedCurrencyIds,
}: Readonly<{
  markets: unknown;
  fundedCurrencyIds: ReadonlySet<CryptoOrTokenCurrencyId>;
}>): BorrowAssetTarget | undefined {
  const enabledMarkets = normalizeBorrowMarkets(markets);
  const collateralIds = [...enabledMarkets.values()].flat();
  const collateralId = collateralIds.find(id => fundedCurrencyIds.has(id));
  if (collateralId) return { role: "collateral", currencyId: collateralId };
  const loanId = [...enabledMarkets.keys()].find(id => fundedCurrencyIds.has(id));
  return loanId ? { role: "loan", currencyId: loanId } : undefined;
}
