import { CardanoNoRewardsToClaim, CardanoVoteDelegationRequired } from "../errors";
import type { CardanoAccount, CardanoOperation } from "../types";
import { getVoteDelegationEffect } from "./voteDelegationEffect";

/**
 * Why the account cannot claim its staking rewards, as of the last sync, or undefined if it can try.
 *
 * An "unknown" vote delegation does not block the claim: it may be in effect, and a rejected
 * transaction costs nothing.
 */
export function getClaimRewardError(
  account: Pick<CardanoAccount, "currency" | "operations" | "cardanoResources">,
): Error | undefined {
  const delegation = account.cardanoResources.delegation;
  if (!delegation?.status || !delegation.rewards.gt(0)) return new CardanoNoRewardsToClaim();
  if (getVoteDelegationEffect(account) === "notEffective") {
    return new CardanoVoteDelegationRequired();
  }
  return undefined;
}

export type ClaimRewardAction = "hidden" | "pending" | "noRewards" | "available";

/** What an account page offers for the claim. A missing vote delegation does not disable it. */
export function getClaimRewardAction(
  account: Pick<
    CardanoAccount,
    "currency" | "operations" | "pendingOperations" | "cardanoResources"
  >,
): ClaimRewardAction {
  const { delegation } = account.cardanoResources;
  if (!delegation?.poolId && !delegation?.rewards.gt(0)) return "hidden";
  if (account.pendingOperations.length > 0) return "pending";
  return getClaimRewardError(account) instanceof CardanoNoRewardsToClaim
    ? "noRewards"
    : "available";
}

/**
 * The formatted amount an operation claimed, or undefined when it is not a claim. A claim moves only
 * the fee, so it is stored as a "FEES" operation.
 */
export function getClaimedRewards({
  type,
  extra,
  hasFailed,
}: Pick<CardanoOperation, "type" | "extra" | "hasFailed">): string | undefined {
  return type === "FEES" && !hasFailed ? extra?.rewards : undefined;
}
