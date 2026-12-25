import type { Operation } from "@ledgerhq/types-live";
import { getNetworkParameters } from "../networks";
import type { CardanoAccount, CardanoOperation } from "../types";
import { getCurrentVoteDelegation } from "./currentVoteDelegation";
import { isSameVoteTarget, type VoteTarget } from "./voteTarget";

export type VoteDelegationEffect = "effective" | "notEffective" | "unknown";

type CastVote = { date: Date; target: VoteTarget };

export function findLatestVote(accountOperations: Operation[]): CastVote | undefined {
  const operations = accountOperations as CardanoOperation[];
  return operations.reduce<CastVote | undefined>((latest, { date, extra, hasFailed }) => {
    const target = extra?.voteTarget;
    if (!target || hasFailed || (latest && latest.date >= date)) return latest;
    return { date, target };
  }, undefined);
}

/**
 * Whether the account's vote delegation is in force, as of the last sync. A DRep's retirement ends
 * it for good, yet the backend keeps reporting it.
 *
 * "unknown" is not "notEffective": the delegation may be in force, and a new vote would replace it.
 */
export function getVoteDelegationEffect(
  account: Pick<CardanoAccount, "currency" | "operations" | "cardanoResources">,
): VoteDelegationEffect {
  const delegation = account.cardanoResources?.delegation;
  const current = getCurrentVoteDelegation(delegation);
  switch (current.type) {
    case "none":
      return "notEffective";
    case "abstain":
    case "noConfidence":
      return "effective";
    case "unsupported":
      return "unknown";
  }

  if (current.retired) return "notEffective";

  const registeredAt = Date.parse(delegation?.dRepRegisteredAt ?? "");
  const vote = findLatestVote(account.operations);
  const isVoteForCurrentDRep =
    vote?.target.type === "drep" && vote.target.dRepId === current.dRepId;
  if (current.retired === undefined || Number.isNaN(registeredAt) || !isVoteForCurrentDRep) {
    return "unknown";
  }

  // Equal dates: a DRep can register and vote for itself in one transaction.
  if (vote.date.getTime() >= registeredAt) return "effective";

  const { protocol10StartTime } = getNetworkParameters(account.currency.id);
  const mayPredateFirstRegistration = registeredAt < protocol10StartTime;
  return mayPredateFirstRegistration ? "unknown" : "notEffective";
}

/**
 * Whether a vote for `target` would change nothing. A DRep that registered again after the vote is
 * still reported as the current one, but only a new vote counts for it.
 */
export function isVoteAlreadyInForce(
  account: Pick<CardanoAccount, "currency" | "operations" | "cardanoResources">,
  target: VoteTarget,
): boolean {
  return (
    isSameVoteTarget(target, account.cardanoResources?.delegation?.dRepHex) &&
    getVoteDelegationEffect(account) !== "notEffective"
  );
}
