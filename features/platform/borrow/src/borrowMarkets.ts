import { isRecord } from "./internals";
import type { BorrowAssetRole, BorrowAssetTarget, BorrowMarkets } from "./types";

/**
 * Keeps the `borrowMarkets` entries that enable a market: a loan currency id mapped to a non-empty
 * list of collateral currency ids. Remote flag values are not validated at runtime.
 */
export function normalizeBorrowMarkets(raw: unknown): BorrowMarkets {
  if (!isRecord(raw)) return {};
  const markets: Record<string, string[]> = {};
  for (const [loanCurrencyId, collaterals] of Object.entries(raw)) {
    if (!Array.isArray(collaterals)) continue;
    const collateralIds = collaterals.filter(
      (id): id is string => typeof id === "string" && id !== "",
    );
    if (collateralIds.length > 0) markets[loanCurrencyId] = collateralIds;
  }
  return markets;
}

export function getBorrowAssetRole(
  markets: BorrowMarkets,
  currencyId: string,
): BorrowAssetRole | undefined {
  const isCollateral = Object.values(markets).some(ids => ids.includes(currencyId));
  if (isCollateral) return "collateral";
  return Object.hasOwn(markets, currencyId) ? "loan" : undefined;
}

/**
 * The Borrow role an asset page shows for the funded currencies it aggregates: the first funded
 * collateral in flag order, else the first funded loan currency in flag order.
 */
export function resolveBorrowAssetTarget({
  markets,
  fundedCurrencyIds,
}: Readonly<{
  markets: unknown;
  fundedCurrencyIds: ReadonlySet<string>;
}>): BorrowAssetTarget | undefined {
  const enabledMarkets = normalizeBorrowMarkets(markets);
  const collateralIds = Object.values(enabledMarkets).flat();
  const collateralId = collateralIds.find(id => fundedCurrencyIds.has(id));
  if (collateralId) return { role: "collateral", currencyId: collateralId };
  const loanId = Object.keys(enabledMarkets).find(id => fundedCurrencyIds.has(id));
  return loanId ? { role: "loan", currencyId: loanId } : undefined;
}
