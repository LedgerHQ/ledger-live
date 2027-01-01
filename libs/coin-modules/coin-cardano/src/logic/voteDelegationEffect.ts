import type { Operation } from "@ledgerhq/types-live";
import { getNetworkParameters } from "../networks";
import type { CardanoAccount, CardanoDelegation, CardanoOperation } from "../types";
import { getCurrentVoteDelegation } from "./currentVoteDelegation";
import { isSameVoteTarget, type VoteTarget } from "./voteTarget";

export type VoteDelegationEffect = "effective" | "notEffective" | "unknown";

export type CastVote = { date: Date; target: VoteTarget };

export function findLatestVote(accountOperations: Operation[]): CastVote | undefined {
  const operations = accountOperations as CardanoOperation[];
  return operations.reduce<CastVote | undefined>((latest, { date, extra, hasFailed }) => {
    const target = extra?.voteTarget;
    if (!target || hasFailed || (latest && latest.date >= date)) return latest;
    return { date, target };
  }, undefined);
}

/**
 * Whether the vote delegation is in force. A DRep's retirement ends it for good, yet the backend
 * keeps reporting it.
 *
 * "unknown" is not "notEffective": the delegation may be in force, and a new vote would replace it.
 *
 * @param findVote called only when the result depends on the vote, because it scans the history
 */
export function resolveVoteDelegationEffect(
  delegation: CardanoDelegation | undefined,
  findVote: () => CastVote | undefined,
  currencyId: string,
): VoteDelegationEffect {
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
  const vote = findVote();
  const isVoteForCurrentDRep =
    vote?.target.type === "drep" && vote.target.dRepId === current.dRepId;
  if (current.retired === undefined || Number.isNaN(registeredAt) || !isVoteForCurrentDRep) {
    return "unknown";
  }

  // Equal dates: a DRep can register and vote for itself in one transaction.
  if (vote.date.getTime() >= registeredAt) return "effective";

  const { protocol10StartTime } = getNetworkParameters(currencyId);
  const mayPredateFirstRegistration = registeredAt < protocol10StartTime;
  return mayPredateFirstRegistration ? "unknown" : "notEffective";
}

/** The account's vote delegation effect, as of the last sync. */
export function getVoteDelegationEffect(
  account: Pick<CardanoAccount, "currency" | "operations" | "cardanoResources">,
): VoteDelegationEffect {
  return resolveVoteDelegationEffect(
    account.cardanoResources?.delegation,
    () => findLatestVote(account.operations),
    account.currency.id,
  );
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
