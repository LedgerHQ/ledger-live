import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/cardano/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { ScreenName } from "~/const";

export type CardanoUndelegationFlowParamList = {
  [ScreenName.CardanoUndelegationSummary]: {
    accountId: AnyAccountId;
    transaction?: Transaction;
    /** The user chose to replace a vote delegation whose effect is unknown. */
    replaceUnknownVote?: boolean;
  };
  [ScreenName.CardanoUndelegationSelectDevice]: {
    replaceUnknownVote?: boolean;
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
  };
  [ScreenName.CardanoUndelegationConnectDevice]: {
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
  [ScreenName.CardanoUndelegationValidationError]: {
    replaceUnknownVote?: boolean;
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
  [ScreenName.CardanoUndelegationValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
};
