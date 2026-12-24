import type { DeregistrationKind } from "@ledgerhq/live-common/families/cardano/drep";

const DEPOSIT_COPY = {
  messageKey: "cardano.unDelegation.deposit.message",
  prepareKey: "cardano.unDelegation.deposit.prepare",
} as const;

export const COPY = {
  undelegate: {
    titleKey: "cardano.unDelegation.flow.title",
    messageKey: "cardano.unDelegation.message",
    successKey: "cardano.unDelegation.flow.steps.confirmation.success",
    prepareKey: "cardano.unDelegation.prepare",
  },
  stopVote: {
    ...DEPOSIT_COPY,
    titleKey: "cardano.voteDelegation.stop",
    successKey: "cardano.unDelegation.deposit.stopVoteSuccess",
  },
  recoverDeposit: {
    ...DEPOSIT_COPY,
    titleKey: "cardano.voteDelegation.recoverDeposit",
    successKey: "cardano.unDelegation.deposit.recoverDepositSuccess",
  },
} as const satisfies Record<DeregistrationKind, unknown>;
