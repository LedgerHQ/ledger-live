import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import type { AccountLike } from "@ledgerhq/types-live";

export function getFundedCurrencyIds(accounts: readonly AccountLike[]): ReadonlySet<string> {
  return new Set(
    accounts
      .filter(account => account.balance.gt(0))
      .map(account => getAccountCurrency(account).id),
  );
}
