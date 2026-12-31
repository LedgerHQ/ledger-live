import type { CardanoAccount } from "../types";
import { getVoteDelegationEffect } from "./voteDelegationEffect";

export type DeregistrationKind =
  | "undelegate"
  /** No pool, and the vote delegation is or may be in force. */
  | "stopVote"
  | "recoverDeposit";

/** What the stake key deregistration does for the user, or undefined when no key is registered. */
export function getDeregistrationKind(
  account: Pick<CardanoAccount, "currency" | "operations" | "cardanoResources">,
): DeregistrationKind | undefined {
  const { delegation } = account.cardanoResources;
  if (!delegation?.status) return undefined;
  if (delegation.poolId) return "undelegate";
  return getVoteDelegationEffect(account) === "notEffective" ? "recoverDeposit" : "stopVote";
}
