import { CLAIM_PROPERTIES, CLAIM_SCREEN_PROPERTIES } from "../claimAnalytics";
import { VOTE_DELEGATION_TRACKING } from "../VoteDelegationFlow/analytics";
import type { FlowKind } from "./types";

const DEPOSIT_COPY = {
  messageKey: "cardano.undelegation.deposit.message",
  prepareKey: "cardano.undelegation.deposit.prepare",
} as const;

export const COPY = {
  undelegate: {
    titleKey: "cardano.undelegation.undelegate",
    messageKey: "cardano.undelegation.undelegationMessage",
    successTitleKey: "cardano.undelegation.verificationSuccessTitle",
    successDescriptionKey: "cardano.delegation.flow.steps.verification.success.text",
    prepareKey: "cardano.undelegation.prepare",
  },
  stopVote: {
    ...DEPOSIT_COPY,
    titleKey: "cardano.voteDelegation.stop",
    successTitleKey: "cardano.undelegation.deposit.stopVoteSuccess.title",
    successDescriptionKey: "cardano.undelegation.deposit.stopVoteSuccess.description",
  },
  recoverDeposit: {
    ...DEPOSIT_COPY,
    titleKey: "cardano.voteDelegation.recoverDeposit",
    successTitleKey: "cardano.undelegation.deposit.recoverDepositSuccess.title",
    successDescriptionKey: "cardano.undelegation.deposit.recoverDepositSuccess.description",
  },
  claimRewards: {
    titleKey: "cardano.claimRewards.title",
    successTitleKey: "cardano.claimRewards.success.title",
    successDescriptionKey: "cardano.claimRewards.success.description",
    prepareKey: "cardano.claimRewards.prepare",
  },
} as const satisfies Record<FlowKind, unknown>;

export const getTrackingProperties = (kind: FlowKind) => {
  if (kind === "claimRewards") return CLAIM_PROPERTIES;
  return kind === "undelegate" ? undefined : VOTE_DELEGATION_TRACKING;
};

export const getScreenTrackingProperties = (kind: FlowKind) =>
  kind === "claimRewards" ? CLAIM_SCREEN_PROPERTIES : getTrackingProperties(kind);

export const getTrackingCategory = (kind: FlowKind, isPreparation: boolean) => {
  if (kind === "claimRewards") {
    return isPreparation ? "CardanoPrepareClaimRewards" : "CardanoClaimRewards";
  }
  return isPreparation ? "CardanoPrepareUndelegation" : "CardanoUndelegation";
};

export const getDeviceTrackingParams = (kind: FlowKind, isPreparation = false) => {
  const screenTrackingProperties =
    kind === "claimRewards"
      ? // The device screens name their category after the route, which the undelegation shares.
        { ...CLAIM_SCREEN_PROPERTIES, category: getTrackingCategory(kind, isPreparation) }
      : getTrackingProperties(kind);
  return (
    screenTrackingProperties && {
      analyticsPropertyFlow: screenTrackingProperties.flow,
      screenTrackingProperties,
    }
  );
};
