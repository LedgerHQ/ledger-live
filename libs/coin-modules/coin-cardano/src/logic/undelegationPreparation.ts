import type { CardanoAccount } from "../types";
import { findLatestVote, getVoteDelegationEffect } from "./voteDelegationEffect";

export type UndelegationPreparation =
  | "notNeeded"
  | "needed"
  /** An operation waits for confirmation. */
  | "pending"
  /** The history holds an Abstain vote that the synced delegation does not show. */
  | "voteNotSynced";

type PreparationAccount = Pick<
  CardanoAccount,
  "currency" | "operations" | "pendingOperations" | "cardanoResources"
>;

/**
 * Whether the undelegation would be rejected: it must withdraw the rewards, and the protocol allows
 * a withdrawal only with a vote delegation in force before the transaction.
 */
export function isVoteRequiredToUndelegate(
  account: Pick<CardanoAccount, "currency" | "operations" | "cardanoResources">,
): boolean {
  const hasRewards = account.cardanoResources.delegation?.rewards.gt(0) ?? false;
  return hasRewards && getVoteDelegationEffect(account) === "notEffective";
}

function isAbstainVoteMissingFromDelegation({ operations }: PreparationAccount): boolean {
  const vote = findLatestVote(operations);
  if (vote?.target.type !== "abstain") return false;
  return !operations.some(
    ({ type, date, hasFailed }) => type === "UNDELEGATE" && !hasFailed && date > vote.date,
  );
}

/**
 * Whether an Abstain vote must be recorded before the account can undelegate.
 *
 * An "unknown" vote delegation may be in force, so it is replaced only with `replaceUnknownVote`.
 */
export function getUndelegationPreparation(
  account: PreparationAccount,
  { replaceUnknownVote = false }: { replaceUnknownVote?: boolean } = {},
): UndelegationPreparation {
  const hasRewards = account.cardanoResources.delegation?.rewards.gt(0) ?? false;
  const replacesUnknownVote =
    replaceUnknownVote && hasRewards && getVoteDelegationEffect(account) === "unknown";
  if (!isVoteRequiredToUndelegate(account) && !replacesUnknownVote) return "notNeeded";
  if (account.pendingOperations.length > 0) return "pending";
  return isAbstainVoteMissingFromDelegation(account) ? "voteNotSynced" : "needed";
}

export const canPrepareUndelegation = (preparation: UndelegationPreparation): boolean =>
  preparation === "needed" || preparation === "voteNotSynced";
