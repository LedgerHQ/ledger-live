import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import { isRecord, parseCurrencyId } from "../internals";

export type BorrowMarkets = ReadonlyMap<
  CryptoOrTokenCurrencyId,
  readonly CryptoOrTokenCurrencyId[]
>;

function parseCurrencyIds(raw: readonly unknown[]): CryptoOrTokenCurrencyId[] {
  return raw.flatMap(value => {
    const id = parseCurrencyId(value);
    return id ? [id] : [];
  });
}

/**
 * Keeps the `borrowMarkets` entries that enable a market: a loan currency id mapped to a non-empty
 * list of collateral currency ids, in flag order.
 */
export function normalizeBorrowMarkets(raw: unknown): BorrowMarkets {
  const markets = new Map<CryptoOrTokenCurrencyId, readonly CryptoOrTokenCurrencyId[]>();
  if (!isRecord(raw)) return markets;
  for (const [rawLoanId, rawCollateralIds] of Object.entries(raw)) {
    const loanId = parseCurrencyId(rawLoanId);
    if (!loanId || !Array.isArray(rawCollateralIds)) continue;
    const collateralIds = parseCurrencyIds(rawCollateralIds);
    if (collateralIds.length > 0) markets.set(loanId, collateralIds);
  }
  return markets;
}
