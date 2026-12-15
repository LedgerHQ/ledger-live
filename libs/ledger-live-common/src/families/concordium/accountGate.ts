import type { Account } from "@ledgerhq/types-live";
import { isConcordiumAccount } from "@ledgerhq/coin-concordium/bridge/serialization";
import type { AccountGate } from "@domain/entity-account-gate";

/** Onboarding for `isConcordiumAccount(account) && !account.concordiumResources.isOnboarded`, as `useConcordiumCreatableAccounts` decides. */
export default function concordiumAccountGate(account: Account): AccountGate | null {
  return isConcordiumAccount(account) && !account.concordiumResources.isOnboarded
    ? { type: "onboarding" }
    : null;
}
