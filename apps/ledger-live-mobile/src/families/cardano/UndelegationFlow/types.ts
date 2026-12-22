import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/cardano/types";
import type { Operation } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { ScreenName } from "~/const";

export type CardanoUndelegationFlowParamList = {
  [ScreenName.CardanoUndelegationSummary]: {
    accountId: string;
    transaction?: Transaction;
    /** The user chose to replace a vote delegation whose effect is unknown. */
    replaceUnknownVote?: boolean;
  };
  [ScreenName.CardanoUndelegationSelectDevice]: {
    replaceUnknownVote?: boolean;
    accountId: string;
    parentId?: string;
    transaction?: Transaction;
    status?: TransactionStatus;
  };
  [ScreenName.CardanoUndelegationConnectDevice]: {
    replaceUnknownVote?: boolean;
    device: Device;
    accountId: string;
    parentId?: string;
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
    accountId: string;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
  [ScreenName.CardanoUndelegationValidationSuccess]: {
    accountId: string;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
};
