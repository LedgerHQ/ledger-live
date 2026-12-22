import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/cardano/types";
import type { AnyAccountId, Operation } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";
import type { ScreenTrackingParams } from "~/screens/ConnectDevice";

/** The vote targets the protocol defines, as opposed to a DRep. */
export type PresetVoteTarget = Exclude<NonNullable<Transaction["voteTarget"]>, { type: "drep" }>;

type ReviewParams = { accountId: AnyAccountId; voteTarget: PresetVoteTarget };

type SigningParams = ReviewParams &
  ScreenTrackingParams & {
    transaction: Transaction;
    status: TransactionStatus;
    analyticsPropertyFlow?: string;
    forceSelectDevice?: boolean;
  };

export type CardanoVoteDelegationFlowParamList = {
  [ScreenName.CardanoVoteDelegationTarget]: { accountId: AnyAccountId };
  [ScreenName.CardanoVoteDelegationReview]: ReviewParams & {
    /** The account changed after the review: the user must check it again. */
    hasAccountChanged?: boolean;
  };
  [ScreenName.CardanoVoteDelegationSelectDevice]: SigningParams;
  [ScreenName.CardanoVoteDelegationConnectDevice]: SigningParams & {
    device: Device;
    appName?: string;
    onSuccess?: (payload: unknown) => void;
    onError?: (error: Error) => void;
  };
  [ScreenName.CardanoVoteDelegationValidationError]: SigningParams & { error: Error };
  [ScreenName.CardanoVoteDelegationValidationSuccess]: SigningParams & { result: Operation };
};
