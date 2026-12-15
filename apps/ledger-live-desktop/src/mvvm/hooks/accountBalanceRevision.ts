import type { Account } from "@ledgerhq/types-live";

export function accountBalanceRevision(account: Account): string {
  return [account, ...(account.subAccounts ?? [])].map(item => item.balance.toFixed()).join(":");
}
