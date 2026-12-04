import type { Account, AccountLike } from "@ledgerhq/types-live";

export function getAccountFamily(
  account: AccountLike,
  parentAccount: Account | null | undefined,
): string | undefined {
  return account.type === "Account" ? account.currency.family : parentAccount?.currency.family;
}
