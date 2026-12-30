import type { DeregistrationKind } from "@ledgerhq/live-common/families/cardano/drep";
import { VOTE_DELEGATION_TRACKING } from "../VoteDelegationFlow/analytics";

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
} as const satisfies Record<DeregistrationKind, unknown>;

export const getTrackingProperties = (kind: DeregistrationKind) =>
  kind === "undelegate" ? undefined : VOTE_DELEGATION_TRACKING;

export const getDeviceTrackingParams = (kind: DeregistrationKind) => {
  const screenTrackingProperties = getTrackingProperties(kind);
  return (
    screenTrackingProperties && {
      analyticsPropertyFlow: screenTrackingProperties.flow,
      screenTrackingProperties,
    }
  );
};
