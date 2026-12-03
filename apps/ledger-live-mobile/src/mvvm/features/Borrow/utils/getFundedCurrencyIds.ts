import {
  CryptoOrTokenCurrencyIdSchema,
  type CryptoOrTokenCurrencyId,
} from "@domain/entity-currency";
import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import type { AccountLike } from "@ledgerhq/types-live";

export function getFundedCurrencyIds(
  accounts: readonly AccountLike[],
): ReadonlySet<CryptoOrTokenCurrencyId> {
  const fundedCurrencyIds = new Set<CryptoOrTokenCurrencyId>();
  for (const account of accounts) {
    if (!account.balance.gt(0)) continue;
    const parsedId = CryptoOrTokenCurrencyIdSchema.safeParse(getAccountCurrency(account).id);
    if (parsedId.success) fundedCurrencyIds.add(parsedId.data);
  }
  return fundedCurrencyIds;
}
