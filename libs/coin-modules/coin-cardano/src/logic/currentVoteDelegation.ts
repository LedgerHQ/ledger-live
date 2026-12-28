import type { CardanoDelegation } from "../types";
import { voteTargetFromBackend } from "./voteTarget";

export type CurrentVoteDelegation =
  | { type: "none" }
  | { type: "abstain" }
  | { type: "noConfidence" }
  | {
      type: "drep";
      /** CIP-129 DRep ID. */
      dRepId: string;
      name?: string;
      /** Absent when unknown. */
      retired?: boolean;
    }
  | { type: "unsupported" };

/** The account's current vote delegation. "unsupported" is a delegation this code cannot read. */
export function getCurrentVoteDelegation(
  delegation: CardanoDelegation | undefined,
): CurrentVoteDelegation {
  const dRepHex = delegation?.dRepHex;
  if (!dRepHex) return { type: "none" };

  const target = voteTargetFromBackend(dRepHex);
  if (!target) return { type: "unsupported" };
  if (target.type !== "drep") return target;

  return {
    type: "drep",
    dRepId: target.dRepId,
    ...(delegation.dRepName && { name: delegation.dRepName }),
    ...(delegation.dRepRetired !== undefined && { retired: delegation.dRepRetired }),
  };
}
