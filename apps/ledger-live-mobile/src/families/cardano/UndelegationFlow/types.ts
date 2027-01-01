import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/cardano/types";
import type { DeregistrationKind } from "@ledgerhq/live-common/families/cardano/drep";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { ScreenName } from "~/const";

export type FlowKind = DeregistrationKind | "claimRewards";

type DeregistrationParams = {
  /** What the user chose on the account page. Defaults to "undelegate". */
  kind?: FlowKind;
};

type ReviewedDelegation = { rewards: string; poolId?: string; isVoteUnknown?: boolean };

export type CardanoUndelegationFlowParamList = {
  [ScreenName.CardanoUndelegationSummary]: DeregistrationParams & {
    accountId: AnyAccountId;
    transaction?: Transaction;
    /** The user chose to replace a vote delegation whose effect is unknown. */
    replaceUnknownVote?: boolean;
  };
  [ScreenName.CardanoUndelegationSelectDevice]: DeregistrationParams & {
    reviewed?: ReviewedDelegation;
    replaceUnknownVote?: boolean;
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
    analyticsPropertyFlow?: string;
    screenTrackingProperties?: Record<string, unknown>;
  };
  [ScreenName.CardanoUndelegationConnectDevice]: DeregistrationParams & {
    reviewed?: ReviewedDelegation;
    replaceUnknownVote?: boolean;
    device: Device;
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    status: TransactionStatus;
    appName?: string;
    selectDeviceLink?: boolean;
    onSuccess?: (payload: unknown) => void;
    onError?: (error: Error) => void;
    analyticsPropertyFlow?: string;
    forceSelectDevice?: boolean;
  };
  [ScreenName.CardanoUndelegationValidationError]: DeregistrationParams & {
    replaceUnknownVote?: boolean;
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
  [ScreenName.CardanoUndelegationValidationSuccess]: DeregistrationParams & {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
};
