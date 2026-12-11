import type { ContentCardEligibilityEvaluation } from "LLD/features/DynamicContent/utils/filterEligibleContentCards";

export type InspectCardStatus =
  | { kind: "missing-id" }
  | { kind: "unevaluated" }
  | { kind: "blocked"; blockedBy: string; reason: string }
  | { kind: "eligible" };

export const cardId = (card: { id?: string | null }) =>
  typeof card.id === "string" && card.id.length > 0 ? card.id : "";

export const inspectCardStatus = (
  id: string,
  evaluation: ContentCardEligibilityEvaluation | undefined,
): InspectCardStatus => {
  if (!id) return { kind: "missing-id" };
  if (!evaluation) return { kind: "unevaluated" };
  if (evaluation.result.eligible === false) {
    return {
      kind: "blocked",
      blockedBy: evaluation.result.blockedBy,
      reason: evaluation.result.reason,
    };
  }
  return { kind: "eligible" };
};
