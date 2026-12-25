import { CardanoNoRewardsToClaim, CardanoVoteDelegationRequired } from "../errors";
import type { CardanoAccount } from "../types";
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
