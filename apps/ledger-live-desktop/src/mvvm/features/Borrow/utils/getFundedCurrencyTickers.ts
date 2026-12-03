import {
  CryptoOrTokenCurrencyIdSchema,
  type CryptoOrTokenCurrencyId,
} from "@domain/entity-currency";
import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import type { AccountLike } from "@ledgerhq/types-live";

export function getFundedCurrencyTickers(
  accounts: readonly AccountLike[],
): ReadonlyMap<CryptoOrTokenCurrencyId, string> {
  const fundedCurrencyTickers = new Map<CryptoOrTokenCurrencyId, string>();
  for (const account of accounts) {
    if (!account.balance.gt(0)) continue;
    const currency = getAccountCurrency(account);
    const parsedId = CryptoOrTokenCurrencyIdSchema.safeParse(currency.id);
    if (parsedId.success) fundedCurrencyTickers.set(parsedId.data, currency.ticker);
  }
  return fundedCurrencyTickers;
}
