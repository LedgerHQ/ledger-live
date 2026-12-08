import type { Account } from "@ledgerhq/types-live";
import { isCantonAccount } from "@ledgerhq/coin-canton/bridge/serialization";
import type { AccountGate } from "@domain/entity-account-gate";

/** Onboarding for `isCantonAccount(account) && !account.cantonResources.isOnboarded`, as the Canton add-account and onboard flows decide. */
export default function cantonAccountGate(account: Account): AccountGate | null {
  return isCantonAccount(account) && !account.cantonResources.isOnboarded
    ? { type: "onboarding" }
    : null;
}
