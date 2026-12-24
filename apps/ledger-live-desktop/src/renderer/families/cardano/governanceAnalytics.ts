import type { Transaction } from "@ledgerhq/live-common/families/cardano/types";
import { track } from "@shared/analytics";

type VoteTarget = Pick<NonNullable<Transaction["voteTarget"]>, "type">;

export const GOVERNANCE_PROPERTIES = { flow: "governance", currency: "ADA" } as const;

export const getVoteProperties = (voteTarget: VoteTarget) => ({
  ...GOVERNANCE_PROPERTIES,
  vote_target: voteTarget.type,
});

export const trackGovernanceButton = (page: string, button: string, voteTarget?: VoteTarget) =>
  track("button_clicked2", {
    ...(voteTarget ? getVoteProperties(voteTarget) : GOVERNANCE_PROPERTIES),
    page,
    button,
  });
