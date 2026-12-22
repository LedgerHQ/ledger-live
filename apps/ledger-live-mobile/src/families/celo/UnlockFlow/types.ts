import { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/celo/types";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type CeloUnlockFlowParamList = {
  [ScreenName.CeloUnlockAmount]: {
    accountId: AnyAccountId;
    transaction: Transaction;
  };
  [ScreenName.CeloUnlockSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction | null;
    status?: TransactionStatus;
  };
  [ScreenName.CeloUnlockConnectDevice]: {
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
  [ScreenName.CeloUnlockValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
  [ScreenName.CeloUnlockValidationError]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
};
