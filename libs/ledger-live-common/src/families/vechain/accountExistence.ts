import type { Account } from "@ledgerhq/types-live";
import { isAccountEmpty } from "@ledgerhq/coin-vechain";
import type { AccountExistence } from "@domain/entity-account-existence";

/** Exists by the VeChain scan rule (an empty VTHO does not count): a sync overrides `Account.used` with the generic one. */
export default function vechainAccountExistence(account: Account): AccountExistence {
  return { used: !isAccountEmpty(account) };
}
